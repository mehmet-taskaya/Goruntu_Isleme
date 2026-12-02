/**
 * Ana Uygulama Kontrolcüsü
 * Kamera yönetimi, gerçek zamanlı döngü, overlay çizimi,
 * görüntü işleme aşamaları seçimi, özel nesne öğretme ve QR paylaşım modalı.
 */
(function (global) {
  const { STAGE_META, ImageProcessingPipeline } = global.MatSeminerPipeline;
  const { HybridDetector } = global.MatSeminerDetector;

  // DOM Elemanları
  const els = {
    video: document.getElementById('videoEl'),
    staticImg: document.getElementById('staticImgEl'),
    filterOverlayCanvas: document.getElementById('filterOverlayCanvas'),
    overlayCanvas: document.getElementById('overlayCanvas'),
    viewportWrapper: document.getElementById('viewportWrapper'),

    startOverlay: document.getElementById('startOverlay'),
    startCameraBtn: document.getElementById('startCameraBtn'),
    toggleCameraBtn: document.getElementById('toggleCameraBtn'),
    flipCameraBtn: document.getElementById('flipCameraBtn'),
    imageUploadInput: document.getElementById('imageUploadInput'),
    cameraErrorBox: document.getElementById('cameraErrorBox'),

    liveBadge: document.getElementById('liveBadge'),
    fpsChip: document.getElementById('fpsChip'),
    resChip: document.getElementById('resChip'),
    modelStatusPill: document.getElementById('modelStatusPill'),
    modelStatusText: document.getElementById('modelStatusText'),

    primaryBanner: document.getElementById('primaryDetectionBanner'),
    primaryEmoji: document.getElementById('primaryEmoji'),
    primaryLabel: document.getElementById('primaryLabel'),
    primarySub: document.getElementById('primarySub'),
    primaryConf: document.getElementById('primaryConf'),

    activeFilterBanner: document.getElementById('activeFilterBanner'),
    activeFilterLabel: document.getElementById('activeFilterLabel'),
    clearFilterBtn: document.getElementById('clearFilterBtn'),

    modeTabs: Array.from(document.querySelectorAll('.mode-tab')),
    predictionsList: document.getElementById('predictionsList'),
    confSlider: document.getElementById('confThresholdSlider'),
    confVal: document.getElementById('confThresholdVal'),
    edgeSlider: document.getElementById('edgeThresholdSlider'),
    edgeVal: document.getElementById('edgeThresholdVal'),

    pixelMatrixGrid: document.getElementById('pixelMatrixGrid'),
    centerRgbReadout: document.getElementById('centerRgbReadout'),

    customClassName: document.getElementById('customClassName'),
    teachClassBtn: document.getElementById('teachClassBtn'),
    customClassesList: document.getElementById('customClassesList'),

    pipelineActiveToggle: document.getElementById('pipelineActiveToggle'),
    stageTiles: Array.from(document.querySelectorAll('.stage-tile')),
    detailStepBadge: document.getElementById('detailStepBadge'),
    detailTitle: document.getElementById('detailTitle'),
    detailDescription: document.getElementById('detailDescription'),
    detailFormula: document.getElementById('detailFormula'),
    projectStageBtn: document.getElementById('projectStageBtn'),

    qrBtn: document.getElementById('qrBtn'),
    qrModal: document.getElementById('qrModal'),
    closeQrBtn: document.getElementById('closeQrBtn'),
    qrcodeContainer: document.getElementById('qrcodeContainer'),
    qrUrlInput: document.getElementById('qrUrlInput'),
    copyUrlBtn: document.getElementById('copyUrlBtn'),
    qrLocalWarning: document.getElementById('qrLocalWarning')
  };

  // Uygulama Durumu
  const state = {
    sourceType: 'none', // 'none' | 'camera' | 'image'
    facingMode: 'environment',
    stream: null,
    mode: 'hybrid', // 'hybrid' | 'focus' | 'multi'
    minScore: 0.35,
    selectedStage: 'raw',
    projectedStage: null, // Ana ekrana yansıtılan aşama (null = normal video)
    pipelineEnabled: true,

    isDetecting: false,
    lastDetectTime: 0,
    lastMatrixTime: 0,
    rafId: null,
    frameCount: 0,
    fpsLastTime: performance.now(),
    lastDetectionResult: null
  };

  const overlayCtx = els.overlayCanvas.getContext('2d');

  const pipeline = new ImageProcessingPipeline({
    raw: document.getElementById('canvasRaw'),
    grayscale: document.getElementById('canvasGray'),
    blur: document.getElementById('canvasBlur'),
    sobel: document.getElementById('canvasSobel'),
    threshold: document.getElementById('canvasThreshold'),
    heatmap: document.getElementById('canvasHeatmap')
  });

  const detector = new HybridDetector();

  // 5x5 Piksel Matrisi Hücrelerini Başlat
  const matrixCells = [];
  function initPixelMatrix() {
    els.pixelMatrixGrid.innerHTML = '';
    for (let i = 0; i < 25; i++) {
      const cell = document.createElement('div');
      cell.className = 'matrix-cell' + (i === 12 ? ' center-cell' : '');
      cell.textContent = '—';
      els.pixelMatrixGrid.appendChild(cell);
      matrixCells.push(cell);
    }
  }

  function renderPixelMatrix(matrix, centerRgb) {
    if (!matrix || matrix.length !== 25) return;
    for (let i = 0; i < 25; i++) {
      const v = matrix[i];
      const cell = matrixCells[i];
      cell.textContent = String(v);
      cell.style.backgroundColor = `rgb(${v}, ${v}, ${v})`;
      cell.style.color = v > 132 ? '#080d1a' : '#f8fafc';
    }
    if (centerRgb) {
      els.centerRgbReadout.textContent = `Merkez RGB: (${centerRgb[0]}, ${centerRgb[1]}, ${centerRgb[2]})`;
    }
  }

  // Yapay Zeka Modellerini Başlat
  async function initModels() {
    try {
      await detector.load((msg, done) => {
        els.modelStatusText.textContent = msg;
        if (done) {
          els.modelStatusPill.classList.remove('status-loading', 'status-error');
          els.modelStatusPill.classList.add('status-ready');
        }
      });

      // Eğer kullanıcı model yüklenmeden fotoğraf yüklediyse şimdi yeniden analiz et
      if (state.sourceType === 'image') {
        analyzeStaticImage();
      }
    } catch (err) {
      console.error('Model yükleme hatası:', err);
      els.modelStatusPill.classList.remove('status-loading');
      els.modelStatusPill.classList.add('status-error');
      els.modelStatusText.textContent = 'Model yüklenemedi (İnternet bağlantısını kontrol edin)';
    }
  }

  // Kamera Yönetimi
  async function startCamera(facing = state.facingMode) {
    hideCameraError();
    stopStreamOnly();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCameraError(
        'Tarayıcınız kamera erişimini desteklemiyor veya sayfa güvenli HTTPS üzerinden açılmamış. GitHub Pages üzerinden (https://) açtığınızda tüm telefonlarda sorunsuz çalışacaktır.'
      );
      return;
    }

    try {
      const constraints = {
        audio: false,
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 960 },
          height: { ideal: 720 }
        }
      };

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (innerErr) {
        // Arka kamera yoksa herhangi bir kamerayla tekrar dene
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
      }

      state.stream = stream;
      state.facingMode = facing;
      state.sourceType = 'camera';

      els.staticImg.hidden = true;
      els.video.hidden = false;
      els.video.srcObject = stream;
      await els.video.play();

      els.startOverlay.hidden = true;
      els.toggleCameraBtn.hidden = false;
      els.toggleCameraBtn.textContent = '⏹ Durdur';
      els.flipCameraBtn.hidden = false;
      els.primaryBanner.hidden = false;

      els.liveBadge.textContent = 'CANLI';
      els.liveBadge.className = 'badge-live is-live';
      els.resChip.textContent = `${els.video.videoWidth} × ${els.video.videoHeight}`;

      startLoop();
    } catch (err) {
      console.error('Kamera hatası:', err);
      let msg = 'Kamera başlatılamadı. ';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        msg += 'Lütfen tarayıcıdan kamera iznine onay verin ve tekrar deneyin.';
      } else if (err.name === 'NotFoundError') {
        msg += 'Bu cihazda kullanılabilir bir kamera bulunamadı. "Fotoğraf Yükle" seçeneğiyle test edebilirsiniz.';
      } else {
        msg += err.message || 'Bilinmeyen kamera hatası.';
      }
      showCameraError(msg);
    }
  }

  function stopStreamOnly() {
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    els.video.srcObject = null;
  }

  function stopCamera() {
    stopStreamOnly();
    state.sourceType = 'none';
    state.lastDetectionResult = null;
    clearOverlay();

    els.startOverlay.hidden = false;
    els.toggleCameraBtn.hidden = true;
    els.flipCameraBtn.hidden = true;
    els.primaryBanner.hidden = true;
    els.liveBadge.textContent = 'HAZIR';
    els.liveBadge.className = 'badge-live';
    els.fpsChip.textContent = '0 FPS';
    els.resChip.textContent = '— × —';
    setProjectedStage(null);
  }

  function showCameraError(msg) {
    els.cameraErrorBox.textContent = msg;
    els.cameraErrorBox.hidden = false;
  }

  function hideCameraError() {
    els.cameraErrorBox.hidden = true;
    els.cameraErrorBox.textContent = '';
  }

  // Fotoğraf Yükleyerek Test Etme
  function handleImageUpload(file) {
    if (!file) return;
    stopStreamOnly();
    hideCameraError();

    const url = URL.createObjectURL(file);
    els.staticImg.onload = () => {
      URL.revokeObjectURL(url);
      state.sourceType = 'image';
      els.video.hidden = true;
      els.staticImg.hidden = false;
      els.startOverlay.hidden = true;
      els.toggleCameraBtn.hidden = false;
      els.toggleCameraBtn.textContent = '📷 Kameraya Geç';
      els.flipCameraBtn.hidden = true;
      els.primaryBanner.hidden = false;

      els.liveBadge.textContent = 'FOTOĞRAF';
      els.liveBadge.className = 'badge-live is-photo';
      els.resChip.textContent = `${els.staticImg.naturalWidth} × ${els.staticImg.naturalHeight}`;
      els.fpsChip.textContent = 'Statik';

      analyzeStaticImage();
    };
    els.staticImg.src = url;
  }

  async function analyzeStaticImage() {
    if (state.sourceType !== 'image') return;
    const sample = pipeline.process(els.staticImg, state.projectedStage, els.filterOverlayCanvas);
    if (sample) {
      renderPixelMatrix(sample.matrix, sample.centerRgb);
    }

    if (detector.isReady) {
      const result = await detector.detect(els.staticImg, state.mode, state.minScore);
      state.lastDetectionResult = result;
      drawOverlay(els.staticImg, result);
      renderPredictions(result);
    } else {
      drawOverlay(els.staticImg, null);
    }
  }

  // Gerçek Zamanlı İşleme & Tespit Döngüsü
  function startLoop() {
    if (state.rafId) cancelAnimationFrame(state.rafId);

    const tick = (now) => {
      if (state.sourceType !== 'camera') return;

      // FPS Sayacı
      state.frameCount++;
      if (now - state.fpsLastTime >= 750) {
        const fps = Math.round((state.frameCount * 1000) / (now - state.fpsLastTime));
        els.fpsChip.textContent = `${fps} FPS`;
        state.frameCount = 0;
        state.fpsLastTime = now;
      }

      if (els.video.readyState >= 2) {
        // 1. Görüntü İşleme Aşamaları (Anlık Canvas)
        if (state.pipelineEnabled || state.projectedStage) {
          const sample = pipeline.process(els.video, state.projectedStage, els.filterOverlayCanvas);
          if (sample && now - state.lastMatrixTime > 180) {
            renderPixelMatrix(sample.matrix, sample.centerRgb);
            state.lastMatrixTime = now;
          }
        }

        // 2. Yapay Zeka Tespiti (Cihazı yormamak için ~180ms aralıkla asenkron)
        if (detector.isReady && !state.isDetecting && now - state.lastDetectTime > 170) {
          state.isDetecting = true;
          state.lastDetectTime = now;
          detector
            .detect(els.video, state.mode, state.minScore)
            .then((result) => {
              if (state.sourceType !== 'camera') return;
              state.lastDetectionResult = result;
              renderPredictions(result);
            })
            .catch((err) => console.error('Tespit hatası:', err))
            .finally(() => {
              state.isDetecting = false;
            });
        }

        // 3. Kutu ve Odak Çerçevesini Çiz
        drawOverlay(els.video, state.lastDetectionResult);
      }

      state.rafId = requestAnimationFrame(tick);
    };

    state.rafId = requestAnimationFrame(tick);
  }

  // Overlay Çizimi (object-fit: contain koordinat eşlemesiyle piksel hassasiyeti)
  function clearOverlay() {
    overlayCtx.clearRect(0, 0, els.overlayCanvas.width, els.overlayCanvas.height);
  }

  function getDisplayedRect(sourceEl) {
    const viewW = els.viewportWrapper.clientWidth;
    const viewH = els.viewportWrapper.clientHeight;
    const srcW = sourceEl.videoWidth || sourceEl.naturalWidth || 1;
    const srcH = sourceEl.videoHeight || sourceEl.naturalHeight || 1;

    const scale = Math.min(viewW / srcW, viewH / srcH);
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const offsetX = (viewW - drawW) / 2;
    const offsetY = (viewH - drawH) / 2;

    return { viewW, viewH, srcW, srcH, scale, drawW, drawH, offsetX, offsetY };
  }

  function drawOverlay(sourceEl, result) {
    const rect = getDisplayedRect(sourceEl);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.viewW * dpr);
    const targetH = Math.round(rect.viewH * dpr);

    if (els.overlayCanvas.width !== targetW || els.overlayCanvas.height !== targetH) {
      els.overlayCanvas.width = targetW;
      els.overlayCanvas.height = targetH;
    }

    overlayCtx.save();
    overlayCtx.scale(dpr, dpr);
    overlayCtx.clearRect(0, 0, rect.viewW, rect.viewH);

    // Merkez Odak Çerçevesi (Hibrit ve Odak modlarında kalem/küçük nesne hizalama rehberi)
    if (state.mode === 'focus' || state.mode === 'hybrid') {
      const ratio = state.mode === 'focus' ? 0.56 : 0.62;
      const boxSize = Math.min(rect.drawW, rect.drawH) * ratio;
      const rx = rect.offsetX + (rect.drawW - boxSize) / 2;
      const ry = rect.offsetY + (rect.drawH - boxSize) / 2;
      const corner = 22;

      overlayCtx.strokeStyle =
        state.mode === 'focus' ? 'rgba(56, 189, 248, 0.9)' : 'rgba(56, 189, 248, 0.45)';
      overlayCtx.lineWidth = state.mode === 'focus' ? 2.5 : 1.75;

      // 4 Köşe Nişangahı
      const drawCorner = (x, y, dx, dy) => {
        overlayCtx.beginPath();
        overlayCtx.moveTo(x + dx * corner, y);
        overlayCtx.lineTo(x, y);
        overlayCtx.lineTo(x, y + dy * corner);
        overlayCtx.stroke();
      };

      drawCorner(rx, ry, 1, 1);
      drawCorner(rx + boxSize, ry, -1, 1);
      drawCorner(rx, ry + boxSize, 1, -1);
      drawCorner(rx + boxSize, ry + boxSize, -1, -1);

      // Merkez 5x5 matris noktası
      const cx = rect.offsetX + rect.drawW / 2;
      const cy = rect.offsetY + rect.drawH / 2;
      overlayCtx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
      overlayCtx.lineWidth = 1.5;
      overlayCtx.strokeRect(cx - 6, cy - 6, 12, 12);

      // Odak etiketi
      overlayCtx.font = '600 11px "JetBrains Mono", monospace';
      overlayCtx.fillStyle = 'rgba(224, 242, 254, 0.88)';
      overlayCtx.fillText(
        state.mode === 'focus' ? 'ODAK BÖLGESİ (Kalem / Küçük Nesne)' : 'ODAK',
        rx + 6,
        ry - 7
      );
    }

    // COCO-SSD Nesne Kutuları
    if (result && result.boxes && result.boxes.length > 0) {
      result.boxes.forEach((box, idx) => {
        const [bx, by, bw, bh] = box.bbox;
        const x = rect.offsetX + bx * rect.scale;
        const y = rect.offsetY + by * rect.scale;
        const w = bw * rect.scale;
        const h = bh * rect.scale;

        const isPrimary = idx === 0;
        const strokeColor = isPrimary ? '#34d399' : '#38bdf8';

        // Yarı saydam dolgu + net çerçeve
        overlayCtx.fillStyle = isPrimary
          ? 'rgba(52, 211, 153, 0.10)'
          : 'rgba(56, 189, 248, 0.08)';
        overlayCtx.fillRect(x, y, w, h);

        overlayCtx.strokeStyle = strokeColor;
        overlayCtx.lineWidth = 2.4;
        overlayCtx.strokeRect(x, y, w, h);

        // Etiket Bandı
        const pct = Math.round(box.score * 100);
        const text = `${box.emoji} ${box.label} · %${pct}`;
        overlayCtx.font = '700 13px "Inter", sans-serif';
        const textW = overlayCtx.measureText(text).width;
        const padX = 8;
        const pillH = 24;
        const pillY = Math.max(6, y - pillH - 4);

        overlayCtx.fillStyle = 'rgba(8, 13, 26, 0.88)';
        overlayCtx.beginPath();
        if (overlayCtx.roundRect) {
          overlayCtx.roundRect(x, pillY, textW + padX * 2, pillH, 6);
        } else {
          overlayCtx.rect(x, pillY, textW + padX * 2, pillH);
        }
        overlayCtx.fill();

        overlayCtx.strokeStyle = strokeColor;
        overlayCtx.lineWidth = 1.2;
        overlayCtx.stroke();

        overlayCtx.fillStyle = '#ffffff';
        overlayCtx.fillText(text, x + padX, pillY + 16);
      });
    }

    overlayCtx.restore();
  }

  // Sağ Panel Tahminleri & Büyük Banner Güncellemesi
  function renderPredictions(result) {
    if (!result) return;

    // 1. Büyük Banner
    if (result.primary) {
      els.primaryEmoji.textContent = result.primary.emoji;
      els.primaryLabel.textContent = result.primary.label;
      els.primarySub.textContent = result.primary.subtitle || 'Tespit edildi';
      els.primaryConf.textContent = `%${Math.round(result.primary.score * 100)}`;
    } else {
      els.primaryEmoji.textContent = '🔍';
      els.primaryLabel.textContent = 'Nesne aranıyor...';
      els.primarySub.textContent = 'Nesneyi kameraya yaklaştırın veya ışığı artırın';
      els.primaryConf.textContent = '%0';
    }

    // 2. Softmax Olasılık Çubukları
    if (!result.ranking || result.ranking.length === 0) {
      els.predictionsList.innerHTML =
        '<div class="empty-state">Eşik değerinin üzerinde nesne tespit edilmedi. Güven eşiğini düşürebilir veya nesneyi odak çerçevesine getirebilirsiniz.</div>';
      return;
    }

    const fragment = document.createDocumentFragment();
    result.ranking.forEach((item) => {
      const pct = Math.max(1, Math.min(100, Math.round(item.score * 100)));
      const row = document.createElement('div');
      row.className = 'pred-item';

      const srcLabel =
        item.source === 'custom' ? 'cos(θ)' : item.source === 'focus' ? 'Odak' : 'Kutu';
      const srcClass =
        item.source === 'custom' ? 'src-custom' : item.source === 'focus' ? 'src-focus' : '';

      row.innerHTML = `
        <div class="pred-top">
          <span class="pred-name">
            <span>${item.emoji}</span>
            <span>${escapeHtml(item.label)}</span>
            <span class="pred-source ${srcClass}">${srcLabel}</span>
          </span>
          <span class="pred-score">%${pct}</span>
        </div>
        <div class="pred-bar-track">
          <div class="pred-bar-fill" style="width: ${pct}%"></div>
        </div>
      `;
      fragment.appendChild(row);
    });

    els.predictionsList.innerHTML = '';
    els.predictionsList.appendChild(fragment);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Görüntü İşleme Aşaması Seçimi & Ana Ekrana Yansıtma
  function selectStage(stageKey) {
    const meta = STAGE_META[stageKey];
    if (!meta) return;

    state.selectedStage = stageKey;
    els.stageTiles.forEach((tile) => {
      tile.classList.toggle('active', tile.dataset.stage === stageKey);
    });

    els.detailStepBadge.textContent = meta.step;
    els.detailTitle.textContent = meta.title;
    els.detailDescription.textContent = meta.description;
    els.detailFormula.textContent = meta.formula;

    updateProjectButtonText();
  }

  function setProjectedStage(stageKey) {
    if (!stageKey || stageKey === 'raw') {
      state.projectedStage = null;
      els.filterOverlayCanvas.hidden = true;
      els.activeFilterBanner.hidden = true;
    } else {
      state.projectedStage = stageKey;
      els.filterOverlayCanvas.hidden = false;
      els.activeFilterBanner.hidden = false;
      els.activeFilterLabel.textContent = `Ana Ekran Filtresi: ${STAGE_META[stageKey].shortTitle}`;
      if (state.sourceType === 'image') {
        analyzeStaticImage();
      }
    }
    updateProjectButtonText();
  }

  function updateProjectButtonText() {
    if (state.selectedStage === 'raw') {
      els.projectStageBtn.textContent = '📺 Ana Ekranda Normal Görüntüyü Göster';
    } else if (state.projectedStage === state.selectedStage) {
      els.projectStageBtn.textContent = '✓ Ana Ekrana Yansıtılıyor (Kapatmak için tıkla)';
    } else {
      els.projectStageBtn.textContent = '📺 Bu Aşamayı Ana Ekrana Yansıt';
    }
  }

  // Kendi Nesneni Öğret (KNN / Kosinüs Benzerliği)
  function renderCustomClasses() {
    const list = detector.getCustomClassesSummary();
    els.customClassesList.innerHTML = '';

    list.forEach((item) => {
      const chip = document.createElement('span');
      chip.className = 'custom-chip';
      chip.innerHTML = `✨ ${escapeHtml(item.name)} (${item.count} örnek) <button type="button" title="Sil">✕</button>`;
      chip.querySelector('button').addEventListener('click', () => {
        detector.removeCustomClass(item.name);
        renderCustomClasses();
        if (state.sourceType === 'image') analyzeStaticImage();
      });
      els.customClassesList.appendChild(chip);
    });
  }

  function handleTeachClass() {
    const name = els.customClassName.value.trim();
    if (!name) {
      els.customClassName.focus();
      return;
    }
    if (!detector.isReady) {
      alert('Yapay zeka modeli henüz yükleniyor, lütfen birkaç saniye bekleyin.');
      return;
    }
    const sourceEl = state.sourceType === 'camera' ? els.video : state.sourceType === 'image' ? els.staticImg : null;
    if (!sourceEl) {
      alert('Önce kamerayı başlatın veya bir fotoğraf yükleyin.');
      return;
    }

    const count = detector.teachSample(name, sourceEl);
    if (count > 0) {
      renderCustomClasses();
      els.teachClassBtn.textContent = `✓ Eklendi (${count})`;
      setTimeout(() => {
        els.teachClassBtn.textContent = '+ Öğret';
      }, 900);
      if (state.sourceType === 'image') analyzeStaticImage();
    }
  }

  // QR Paylaşım Modalı
  function openQrModal() {
    const currentUrl = window.location.href;
    els.qrUrlInput.value = currentUrl;
    els.qrcodeContainer.innerHTML = '';

    const isLocal =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.protocol === 'file:';
    els.qrLocalWarning.hidden = !isLocal;

    if (typeof global.QRCode === 'function') {
      new global.QRCode(els.qrcodeContainer, {
        text: currentUrl,
        width: 210,
        height: 210,
        colorDark: '#080d1a',
        colorLight: '#ffffff',
        correctLevel: global.QRCode.CorrectLevel.M
      });
    } else {
      els.qrcodeContainer.textContent = currentUrl;
    }

    els.qrModal.hidden = false;
  }

  function closeQrModal() {
    els.qrModal.hidden = true;
  }

  // Olay Dinleyicileri
  function bindEvents() {
    els.startCameraBtn.addEventListener('click', () => startCamera(state.facingMode));

    els.toggleCameraBtn.addEventListener('click', () => {
      if (state.sourceType === 'camera') {
        stopCamera();
      } else {
        startCamera(state.facingMode);
      }
    });

    els.flipCameraBtn.addEventListener('click', () => {
      const next = state.facingMode === 'environment' ? 'user' : 'environment';
      startCamera(next);
    });

    els.imageUploadInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleImageUpload(file);
      e.target.value = '';
    });

    // Mod Sekmeleri
    els.modeTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        state.mode = tab.dataset.mode;
        els.modeTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', String(active));
        });
        if (state.sourceType === 'image') analyzeStaticImage();
      });
    });

    // Sürgüler
    els.confSlider.addEventListener('input', () => {
      const v = Number(els.confSlider.value);
      state.minScore = v / 100;
      els.confVal.textContent = `%${v}`;
      if (state.sourceType === 'image') analyzeStaticImage();
    });

    els.edgeSlider.addEventListener('input', () => {
      const v = Number(els.edgeSlider.value);
      pipeline.setEdgeThreshold(v);
      els.edgeVal.textContent = String(v);
      if (state.sourceType === 'image') analyzeStaticImage();
    });

    els.pipelineActiveToggle.addEventListener('change', () => {
      state.pipelineEnabled = els.pipelineActiveToggle.checked;
    });

    // Aşama Kartları
    els.stageTiles.forEach((tile) => {
      const handler = () => selectStage(tile.dataset.stage);
      tile.addEventListener('click', handler);
      tile.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handler();
        }
      });
    });

    els.projectStageBtn.addEventListener('click', () => {
      if (state.selectedStage === 'raw' || state.projectedStage === state.selectedStage) {
        setProjectedStage(null);
      } else {
        setProjectedStage(state.selectedStage);
      }
    });

    els.clearFilterBtn.addEventListener('click', () => setProjectedStage(null));

    // Özel Nesne Öğret
    els.teachClassBtn.addEventListener('click', handleTeachClass);
    els.customClassName.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleTeachClass();
      }
    });

    // QR Modal
    els.qrBtn.addEventListener('click', openQrModal);
    els.closeQrBtn.addEventListener('click', closeQrModal);
    els.qrModal.addEventListener('click', (e) => {
      if (e.target === els.qrModal) closeQrModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.qrModal.hidden) closeQrModal();
    });

    els.copyUrlBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(els.qrUrlInput.value);
        els.copyUrlBtn.textContent = 'Kopyalandı ✓';
        setTimeout(() => (els.copyUrlBtn.textContent = 'Kopyala'), 1500);
      } catch {
        els.qrUrlInput.select();
        document.execCommand('copy');
      }
    });
  }

  // Başlatma
  initPixelMatrix();
  selectStage('raw');
  bindEvents();
  initModels();
})(window);
