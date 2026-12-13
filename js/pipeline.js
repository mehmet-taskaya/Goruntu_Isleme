/**
 * Gerçek Zamanlı Matematiksel Görüntü İşleme Hattı (Pipeline)
 *
 * Her kareyi küçük bir çalışma çözünürlüğünde (160×120) işleyerek
 * mobil cihazlarda bile yüksek FPS ile gerçek piksel operasyonları uygular:
 *   1. Ham RGB tensörü  I ∈ {0..255}^{H×W×3}
 *   2. Gri Tonlama      Y = 0.299R + 0.587G + 0.114B
 *   3. Gaussian Filtre  (I * K_gauss) — 3×3 konvolüsyon
 *   4. Sobel Kenar      ‖∇I‖ = √(G_x² + G_y²)
 *   5. İkili Eşikleme   B(x,y) = 1[‖∇I‖ > τ]
 *   6. Aktivasyon Isı   Yerel gradyan enerjisi + false-color haritası
 */
(function (global) {
  const WIDTH = 160;
  const HEIGHT = 120;

  const STAGE_META = {
    raw: {
      step: 'ADIM 01',
      shortTitle: 'Ham RGB Görüntü',
      title: 'Ham RGB Görüntü ve Matris Temsili',
      description:
        'Dijital bir kamera görüntüsü, matematiksel olarak boyutları H × W × 3 olan üçüncü dereceden bir tensördür. Her (x, y) piksel koordinatında Kırmızı (R), Yeşil (G) ve Mavi (B) ışık şiddetlerini temsil eden 0 ile 255 arasında üç tam sayı bulunur.',
      formula:
        'I : {1,...,H} × {1,...,W} → {0,...,255}³\nI(x, y) = [ R(x,y),  G(x,y),  B(x,y) ]ᵀ'
    },
    grayscale: {
      step: 'ADIM 02',
      shortTitle: 'Gri Tonlama',
      title: 'Gri Tonlama (Doğrusal İzdüşüm)',
      description:
        'İnsan gözünün yeşil ışığa duyarlılığı kırmızı ve maviye göre daha yüksektir (ITU-R BT.601 standardı). Bu ağırlıklı doğrusal kombinasyon ile 3 kanallı renk vektörü tek bir skaler yoğunluk matrisine indirgenir ve işlem yükü 3 kat azalır.',
      formula:
        'Y(x, y) = 0.299·R(x,y) + 0.587·G(x,y) + 0.114·B(x,y)\nBoyut indirgeme:  ℝ^(H×W×3)  →  ℝ^(H×W)'
    },
    blur: {
      step: 'ADIM 03',
      shortTitle: 'Gaussian Filtre',
      title: 'Gaussian Bulanıklaştırma (2B Konvolüsyon)',
      description:
        'Kamera sensöründeki rastgele yüksek frekanslı piksel gürültüleri sahte kenarlara yol açar. Görüntü matrisi, 3×3 boyutlu bir Gaussian çekirdek (kernel) matrisi ile iki boyutlu konvolüsyon işleminden geçirilerek yumuşatılır.',
      formula:
        '(Y ∗ K)(x,y) = Σᵢ Σⱼ Y(x−i, y−j) · K(i, j)\n\n         1  ⎡ 1  2  1 ⎤\nK_G  =  ——  ⎢ 2  4  2 ⎥\n        16  ⎣ 1  2  1 ⎦'
    },
    sobel: {
      step: 'ADIM 04',
      shortTitle: 'Sobel Kenar',
      title: 'Sobel Gradyan Operatörü (Ayrık Türev)',
      description:
        'Bir nesnenin sınırları, piksel parlaklığının en hızlı değiştiği (türevin maksimum olduğu) yerlerdir. Yatay (Gₓ) ve dikey (Gᵧ) Sobel çekirdekleriyle ayrık kısmi türevler hesaplanır ve Öklid normu ile kenar şiddeti elde edilir.',
      formula:
        'Gₓ = ⎡-1  0  1⎤     Gᵧ = ⎡-1 -2 -1⎤\n     ⎢-2  0  2⎥          ⎢ 0  0  0⎥\n     ⎣-1  0  1⎦          ⎣ 1  2  1⎦\n\n‖∇I(x,y)‖ = √( (I∗Gₓ)² + (I∗Gᵧ)² )'
    },
    threshold: {
      step: 'ADIM 05',
      shortTitle: 'İkili Eşikleme',
      title: 'Eşikleme ve Kontur Segmentasyonu',
      description:
        'Gradyan büyüklüğü belirli bir τ (tau) eşik değerini aşan pikseller 1 (beyaz/aktif), altında kalanlar 0 (siyah/arka plan) olarak sınıflandırılır. Sağ paneldeki "Kenar Eşiği" sürgüsünü oynatarak τ parametresinin etkisini canlı izleyebilirsiniz.',
      formula:
        '          ⎧ 255 ,  eğer ‖∇I(x,y)‖ > τ\nB(x,y) =  ⎨\n          ⎩  0  ,  diğer durumlarda'
    },
    heatmap: {
      step: 'ADIM 06',
      shortTitle: 'Aktivasyon Haritası',
      title: 'Özellik Enerjisi & Evrişimli Sinir Ağı (CNN)',
      description:
        'Derin öğrenme modelleri (MobileNet / COCO-SSD), elle yazılmış tek bir Sobel filtresi yerine eğitimle öğrenilmiş yüzlerce evrişim filtresini (W ∗ X + b) katmanlar boyunca uygular. Bu ısı haritası yüksek doku/kenar bilgisi içeren odak bölgelerini temsil eder.',
      formula:
        'h⁽ˡ⁾ = ReLU( W⁽ˡ⁾ ∗ h⁽ˡ⁻¹⁾ + b⁽ˡ⁾ )\nP(yᵢ | x) = exp(zᵢ) / Σⱼ exp(zⱼ)   [Softmax]'
    }
  };

  class ImageProcessingPipeline {
    constructor(canvasMap) {
      this.maxDim = 160;
      this.width = WIDTH;
      this.height = HEIGHT;
      this.edgeThreshold = 45;
      this.canvases = canvasMap;
      this.contexts = {};

      Object.keys(canvasMap).forEach((key) => {
        const c = canvasMap[key];
        if (c) {
          this.contexts[key] = c.getContext('2d', { willReadFrequently: true });
        }
      });

      this._allocateBuffers(WIDTH, HEIGHT);

      // False-color (Inferno/Plasma esintili) LUT (256 renk)
      this.heatLut = this._buildHeatLut();
    }

    _allocateBuffers(w, h) {
      this.width = w;
      this.height = h;
      Object.keys(this.canvases).forEach((key) => {
        const c = this.canvases[key];
        if (c) {
          c.width = w;
          c.height = h;
        }
      });

      const size = w * h;
      this.grayBuf = new Uint8ClampedArray(size);
      this.blurBuf = new Uint8ClampedArray(size);
      this.sobelBuf = new Uint8ClampedArray(size);
      this.energyBuf = new Float32Array(size);

      this.imgGray = new ImageData(w, h);
      this.imgBlur = new ImageData(w, h);
      this.imgSobel = new ImageData(w, h);
      this.imgThreshold = new ImageData(w, h);
      this.imgHeatmap = new ImageData(w, h);
    }

    _ensureSize(srcW, srcH) {
      let targetW, targetH;
      if (srcW >= srcH) {
        targetW = this.maxDim;
        targetH = Math.max(64, Math.round((this.maxDim * srcH) / srcW));
      } else {
        targetH = this.maxDim;
        targetW = Math.max(64, Math.round((this.maxDim * srcW) / srcH));
      }
      if (targetW !== this.width || targetH !== this.height) {
        this._allocateBuffers(targetW, targetH);
      }
    }

    setEdgeThreshold(value) {
      this.edgeThreshold = Number(value) || 45;
    }

    _buildHeatLut() {
      const lut = new Uint8ClampedArray(256 * 3);
      for (let i = 0; i < 256; i++) {
        const t = i / 255;
        let r, g, b;
        if (t < 0.25) {
          const k = t / 0.25;
          r = 10 + k * 75;
          g = 8 + k * 14;
          b = 28 + k * 92;
        } else if (t < 0.55) {
          const k = (t - 0.25) / 0.3;
          r = 85 + k * 135;
          g = 22 + k * 42;
          b = 120 - k * 45;
        } else if (t < 0.82) {
          const k = (t - 0.55) / 0.27;
          r = 220 + k * 35;
          g = 64 + k * 126;
          b = 75 - k * 55;
        } else {
          const k = (t - 0.82) / 0.18;
          r = 255;
          g = 190 + k * 65;
          b = 20 + k * 195;
        }
        lut[i * 3] = r;
        lut[i * 3 + 1] = g;
        lut[i * 3 + 2] = b;
      }
      return lut;
    }

    /**
     * Video veya görsel kaynağından tek kare alıp tüm 6 aşamayı hesaplar.
     * Ayrıca merkez 5×5 piksel yoğunluk matrisi + merkez RGB değerini döndürür.
     */
    process(sourceEl, projectedStage, filterOverlayCanvas) {
      const ctxRaw = this.contexts.raw;
      if (!ctxRaw) return null;

      const srcW = sourceEl.videoWidth || sourceEl.naturalWidth || sourceEl.width;
      const srcH = sourceEl.videoHeight || sourceEl.naturalHeight || sourceEl.height;
      if (!srcW || !srcH) return null;

      this._ensureSize(srcW, srcH);
      const w = this.width;
      const h = this.height;

      ctxRaw.drawImage(sourceEl, 0, 0, srcW, srcH, 0, 0, w, h);
      const rawData = ctxRaw.getImageData(0, 0, w, h).data;

      // 2. Adım: Gri Tonlama (Y = 0.299R + 0.587G + 0.114B)
      const gray = this.grayBuf;
      const grayPixels = this.imgGray.data;
      for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
        const y = (rawData[p] * 77 + rawData[p + 1] * 150 + rawData[p + 2] * 29) >> 8;
        gray[i] = y;
        grayPixels[p] = y;
        grayPixels[p + 1] = y;
        grayPixels[p + 2] = y;
        grayPixels[p + 3] = 255;
      }
      this.contexts.grayscale.putImageData(this.imgGray, 0, 0);

      // 3. Adım: 3×3 Gaussian Konvolüsyon
      const blur = this.blurBuf;
      const blurPixels = this.imgBlur.data;
      for (let y = 0; y < h; y++) {
        const ym = y > 0 ? y - 1 : 0;
        const yp = y < h - 1 ? y + 1 : h - 1;
        const rowM = ym * w;
        const row = y * w;
        const rowP = yp * w;

        for (let x = 0; x < w; x++) {
          const xm = x > 0 ? x - 1 : 0;
          const xp = x < w - 1 ? x + 1 : w - 1;

          const sum =
            gray[rowM + xm] +
            (gray[rowM + x] << 1) +
            gray[rowM + xp] +
            (gray[row + xm] << 1) +
            (gray[row + x] << 2) +
            (gray[row + xp] << 1) +
            gray[rowP + xm] +
            (gray[rowP + x] << 1) +
            gray[rowP + xp];

          const val = sum >> 4;
          const idx = row + x;
          blur[idx] = val;

          const p = idx << 2;
          blurPixels[p] = val;
          blurPixels[p + 1] = val;
          blurPixels[p + 2] = val;
          blurPixels[p + 3] = 255;
        }
      }
      this.contexts.blur.putImageData(this.imgBlur, 0, 0);

      // 4. & 5. Adım: Sobel Gradyan & İkili Eşikleme
      const sobel = this.sobelBuf;
      const sobelPixels = this.imgSobel.data;
      const threshPixels = this.imgThreshold.data;
      const tau = this.edgeThreshold;

      for (let y = 0; y < h; y++) {
        const ym = y > 0 ? y - 1 : 0;
        const yp = y < h - 1 ? y + 1 : h - 1;
        const rowM = ym * w;
        const row = y * w;
        const rowP = yp * w;

        for (let x = 0; x < w; x++) {
          const xm = x > 0 ? x - 1 : 0;
          const xp = x < w - 1 ? x + 1 : w - 1;

          const tl = blur[rowM + xm];
          const tc = blur[rowM + x];
          const tr = blur[rowM + xp];
          const ml = blur[row + xm];
          const mr = blur[row + xp];
          const bl = blur[rowP + xm];
          const bc = blur[rowP + x];
          const br = blur[rowP + xp];

          const gx = -tl + tr - (ml << 1) + (mr << 1) - bl + br;
          const gy = -tl - (tc << 1) - tr + bl + (bc << 1) + br;

          let mag = Math.sqrt(gx * gx + gy * gy) * 0.72;
          if (mag > 255) mag = 255;

          const idx = row + x;
          const m = mag | 0;
          sobel[idx] = m;

          const p = idx << 2;
          // Sobel: koyu zemin üzerinde yüksek kontrastlı sıcak fildişi kenarlar
          sobelPixels[p] = m;
          sobelPixels[p + 1] = (m * 0.96) | 0;
          sobelPixels[p + 2] = (m * 0.9) | 0;
          sobelPixels[p + 3] = 255;

          // İkili Eşikleme: saf yüksek kontrast (fildişi / karbon)
          const active = m > tau;
          threshPixels[p] = active ? 243 : 18;
          threshPixels[p + 1] = active ? 239 : 18;
          threshPixels[p + 2] = active ? 230 : 16;
          threshPixels[p + 3] = 255;
        }
      }
      this.contexts.sobel.putImageData(this.imgSobel, 0, 0);
      this.contexts.threshold.putImageData(this.imgThreshold, 0, 0);

      // 6. Adım: Yerel Özellik Aktivasyon Isı Haritası (5×5 blok enerji ortalaması)
      const energy = this.energyBuf;
      const heatPixels = this.imgHeatmap.data;
      const lut = this.heatLut;
      const rad = 3;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let acc = 0;
          let count = 0;
          const y0 = y - rad < 0 ? 0 : y - rad;
          const y1 = y + rad >= h ? h - 1 : y + rad;
          const x0 = x - rad < 0 ? 0 : x - rad;
          const x1 = x + rad >= w ? w - 1 : x + rad;

          for (let yy = y0; yy <= y1; yy += 2) {
            const rOff = yy * w;
            for (let xx = x0; xx <= x1; xx += 2) {
              acc += sobel[rOff + xx];
              count++;
            }
          }
          const e = Math.min(255, (acc / count) * 2.1) | 0;
          const idx = y * w + x;
          energy[idx] = e;

          const lutIdx = e * 3;
          const p = idx << 2;
          heatPixels[p] = lut[lutIdx];
          heatPixels[p + 1] = lut[lutIdx + 1];
          heatPixels[p + 2] = lut[lutIdx + 2];
          heatPixels[p + 3] = 255;
        }
      }
      this.contexts.heatmap.putImageData(this.imgHeatmap, 0, 0);

      // Eğer kullanıcı bir aşamayı ana ekrana yansıttıysa oraya çiz
      if (projectedStage && projectedStage !== 'raw' && filterOverlayCanvas) {
        const srcCanvas = this.canvases[projectedStage];
        if (srcCanvas) {
          const fCtx = filterOverlayCanvas.getContext('2d');
          if (filterOverlayCanvas.width !== w || filterOverlayCanvas.height !== h) {
            filterOverlayCanvas.width = w;
            filterOverlayCanvas.height = h;
          }
          fCtx.clearRect(0, 0, w, h);
          fCtx.drawImage(srcCanvas, 0, 0, w, h);
        }
      }

      // Merkez 5×5 piksel matrisi + tam merkez RGB değerini çıkar
      const cx = (w / 2) | 0;
      const cy = (h / 2) | 0;
      const matrix = [];
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const px = cx + dx * 2;
          const py = cy + dy * 2;
          matrix.push(gray[py * w + px]);
        }
      }
      const centerOffset = (cy * w + cx) * 4;
      const centerRgb = [
        rawData[centerOffset],
        rawData[centerOffset + 1],
        rawData[centerOffset + 2]
      ];

      return { matrix, centerRgb };
    }
  }

  global.MatSeminerPipeline = {
    STAGE_META,
    ImageProcessingPipeline
  };
})(window);
