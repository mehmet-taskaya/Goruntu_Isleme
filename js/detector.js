/**
 * Hibrit Yapay Zeka Nesne Tespit Motoru (Tarayıcı İçi — TensorFlow.js)
 *
 * 1. COCO-SSD (lite_mobilenet_v2): 80 sınıf için çoklu nesne + konum kutusu (bounding box)
 * 2. MobileNet v2 (1000 ImageNet sınıfı): Merkez odak bölgesinde kalem, silgi, cetvel,
 *    gözlük, saat gibi küçük ve ayrıntılı nesneleri yüksek doğrulukla tanır.
 * 3. Kendi Nesneni Öğret (ℝ^1280 Kosinüs Benzerliği): MobileNet ara katman özellik
 *    vektörlerini birim vektöre normalize edip cos(θ) = u·v ile anlık sınıf eşleştirmesi yapar.
 */
(function (global) {
  const { translateLabel } = global.MatSeminerTranslations;

  class HybridDetector {
    constructor() {
      this.cocoModel = null;
      this.mobileNetModel = null;
      this.isReady = false;
      this.isLoading = false;

      // MobileNet odak kırpma tuvali (224×224)
      this.cropCanvas = document.createElement('canvas');
      this.cropCanvas.width = 224;
      this.cropCanvas.height = 224;
      this.cropCtx = this.cropCanvas.getContext('2d');

      // Kullanıcının öğrettiği özel sınıflar: Map<string, Float32Array[]>
      this.customClasses = new Map();
    }

    async load(onProgress) {
      if (this.isReady || this.isLoading) return;
      this.isLoading = true;

      try {
        if (onProgress) onProgress('TensorFlow.js hazırlanıyor...');
        if (global.tf && typeof global.tf.ready === 'function') {
          await global.tf.ready();
        }

        if (onProgress) onProgress('Yapay zeka modelleri indiriliyor (~14 MB)...');

        const [coco, mobilenet] = await Promise.all([
          global.cocoSsd.load({ base: 'lite_mobilenet_v2' }),
          global.mobilenet.load({ version: 2, alpha: 1.0 })
        ]);

        this.cocoModel = coco;
        this.mobileNetModel = mobilenet;
        this.isReady = true;
        this.isLoading = false;

        if (onProgress) onProgress('Modeller hazır (COCO-SSD + MobileNet v2)', true);
      } catch (err) {
        this.isLoading = false;
        throw err;
      }
    }

    /**
     * Video/görsel kaynağının merkezindeki kare bölgeyi (odak çerçevesini) 224×224'e kırpar.
     * Kalem gibi küçük nesnelerde arka plan gürültüsünü azaltarak doğruluğu ciddi oranda artırır.
     */
    _extractCenterCrop(sourceEl, cropRatio = 0.62) {
      const srcW = sourceEl.videoWidth || sourceEl.naturalWidth || sourceEl.width;
      const srcH = sourceEl.videoHeight || sourceEl.naturalHeight || sourceEl.height;
      if (!srcW || !srcH) return false;

      const minDim = Math.min(srcW, srcH);
      const cropSize = Math.max(64, Math.floor(minDim * cropRatio));
      const sx = Math.floor((srcW - cropSize) / 2);
      const sy = Math.floor((srcH - cropSize) / 2);

      this.cropCtx.drawImage(sourceEl, sx, sy, cropSize, cropSize, 0, 0, 224, 224);
      return true;
    }

    /**
     * MobileNet'in son evrişim havuzlama katmanından birim-normalize edilmiş özellik vektörü çıkarır.
     */
    _extractNormalizedEmbedding(inputEl) {
      return global.tf.tidy(() => {
        const activation = this.mobileNetModel.infer(inputEl, true);
        const flat = activation.flatten();
        const norm = flat.norm();
        const safeNorm = norm.add(1e-7);
        const normalized = flat.div(safeNorm);
        return normalized.dataSync(); // Float32Array (1280 eleman)
      });
    }

    /**
     * Kameradaki mevcut merkez görüntüyü verilen sınıf adıyla öğretir.
     */
    teachSample(className, sourceEl) {
      if (!this.isReady || !this.mobileNetModel) return 0;
      const clean = (className || '').trim();
      if (!clean) return 0;

      const ok = this._extractCenterCrop(sourceEl, 0.58);
      if (!ok) return 0;

      const vec = this._extractNormalizedEmbedding(this.cropCanvas);
      if (!this.customClasses.has(clean)) {
        this.customClasses.set(clean, []);
      }
      const list = this.customClasses.get(clean);
      list.push(new Float32Array(vec));
      return list.length;
    }

    removeCustomClass(className) {
      this.customClasses.delete(className);
    }

    getCustomClassesSummary() {
      const result = [];
      this.customClasses.forEach((samples, name) => {
        result.push({ name, count: samples.length });
      });
      return result;
    }

    /**
     * Öğretilen özel sınıflarla kosinüs benzerliğini hesaplar: cos(θ) = u · v
     */
    _matchCustomClasses() {
      if (this.customClasses.size === 0 || !this.mobileNetModel) return null;

      const currentVec = this._extractNormalizedEmbedding(this.cropCanvas);
      let bestName = null;
      let bestSim = -1;

      this.customClasses.forEach((samples, name) => {
        let maxClassSim = -1;
        for (let s = 0; s < samples.length; s++) {
          const ref = samples[s];
          let dot = 0;
          for (let i = 0; i < ref.length; i++) {
            dot += currentVec[i] * ref[i];
          }
          if (dot > maxClassSim) maxClassSim = dot;
        }
        if (maxClassSim > bestSim) {
          bestSim = maxClassSim;
          bestName = name;
        }
      });

      if (bestName && bestSim >= 0.76) {
        return {
          label: bestName,
          emoji: '✨',
          score: Math.min(0.99, bestSim),
          source: 'custom',
          raw: bestName
        };
      }
      return null;
    }

    /**
     * Seçilen moda göre anlık tespit çalıştırır.
     * @param {HTMLVideoElement|HTMLImageElement} sourceEl
     * @param {'hybrid'|'focus'|'multi'} mode
     * @param {number} minScore 0..1 arası güven eşiği
     */
    async detect(sourceEl, mode = 'hybrid', minScore = 0.35) {
      if (!this.isReady) {
        return { boxes: [], focusResults: [], customMatch: null, primary: null, ranking: [] };
      }

      let boxes = [];
      let focusResults = [];
      let customMatch = null;

      // 1) COCO-SSD (multi veya hybrid modda)
      if (mode === 'multi' || mode === 'hybrid') {
        const rawBoxes = await this.cocoModel.detect(sourceEl, 8, Math.max(0.2, minScore));
        boxes = rawBoxes
          .filter((b) => b.score >= minScore)
          .map((b) => {
            const tr = translateLabel(b.class, 'coco');
            return {
              bbox: b.bbox,
              score: b.score,
              label: tr.label,
              emoji: tr.emoji,
              raw: b.class,
              source: 'coco'
            };
          });
      }

      // 2) MobileNet Odak Tanıma + Özel KNN (focus veya hybrid modda)
      if (mode === 'focus' || mode === 'hybrid') {
        const hasCrop = this._extractCenterCrop(sourceEl, mode === 'focus' ? 0.56 : 0.62);
        if (hasCrop) {
          customMatch = this._matchCustomClasses();

          const rawClassifications = await this.mobileNetModel.classify(this.cropCanvas, 5);
          focusResults = rawClassifications.map((item) => {
            const tr = translateLabel(item.className, 'mobilenet');
            return {
              label: tr.label,
              emoji: tr.emoji,
              score: item.probability,
              priority: tr.priority,
              raw: item.className,
              source: 'focus'
            };
          });
        }
      }

      // 3) Birincil (Ana Banner) Tespiti Akıllıca Seç
      let primary = null;
      const topFocus = focusResults[0] || null;
      const topPriorityFocus = focusResults.find((f) => f.priority && f.score >= Math.max(0.18, minScore * 0.65));
      const nonPersonBox = boxes.find((b) => b.raw !== 'person');
      const topBox = nonPersonBox || boxes[0] || null;

      if (customMatch) {
        primary = {
          ...customMatch,
          subtitle: 'Kosinüs Benzerliği (ℝ¹²⁸⁰ Öğretilmiş Nesne)'
        };
      } else if (mode === 'focus') {
        const chosen = topPriorityFocus || topFocus;
        if (chosen && chosen.score >= Math.max(0.15, minScore * 0.5)) {
          primary = {
            ...chosen,
            subtitle: 'Odak Tanıma · MobileNet v2 (1000 Sınıf)'
          };
        }
      } else if (mode === 'multi') {
        if (topBox) {
          primary = {
            ...topBox,
            subtitle: `Çoklu Nesne Tespiti · ${boxes.length} nesne bulundu`
          };
        }
      } else {
        // Hibrit Mod:
        // Eğer merkez odak nesnesi kırtasiye/küçük nesne (örn. Kalem, Silgi, Gözlük, Saat) ise
        // ve güçlü olasılık taşıyorsa öncelik ver! Aksi halde COCO kutularıyla dengele.
        if (topPriorityFocus && topPriorityFocus.score >= Math.max(0.24, minScore * 0.72)) {
          primary = {
            ...topPriorityFocus,
            subtitle: 'Hibrit Odak · Küçük Nesne / Kırtasiye Tanıma'
          };
        } else if (topBox && topBox.score >= minScore) {
          primary = {
            ...topBox,
            subtitle: `Hibrit Mod · ${boxes.length} kutu + merkez odak`
          };
        } else if (topFocus && topFocus.score >= Math.max(0.22, minScore * 0.65)) {
          primary = {
            ...topFocus,
            subtitle: 'Hibrit Odak · MobileNet v2'
          };
        }
      }

      // 4) Sağ paneldeki Softmax sıralama listesini oluştur (tekrarları birleştirerek)
      const rankingMap = new Map();
      const pushRank = (item) => {
        if (!item) return;
        const key = item.label;
        const existing = rankingMap.get(key);
        if (!existing || item.score > existing.score) {
          rankingMap.set(key, item);
        }
      };

      if (customMatch) pushRank(customMatch);
      if (mode === 'focus') {
        focusResults.forEach(pushRank);
      } else if (mode === 'multi') {
        boxes.forEach(pushRank);
      } else {
        boxes.forEach(pushRank);
        focusResults.slice(0, 4).forEach(pushRank);
      }

      const ranking = Array.from(rankingMap.values())
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

      return { boxes, focusResults, customMatch, primary, ranking };
    }
  }

  global.MatSeminerDetector = {
    HybridDetector
  };
})(window);
