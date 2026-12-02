# Matematik Bölümü Semineri — Canlı Görüntü İşleme ve Nesne Tespiti

Bu proje, matematik bölümünde yapılacak görüntü analizi ve görüntü işleme semineri için hazırlanmış **%100 tarayıcı içinde çalışan**, sunucu gerektirmeyen (statik) bir web uygulamasıdır.

İzleyiciler telefon veya bilgisayarlarından siteye girip kameralarını açarak çevrelerindeki nesneleri (kalem, telefon, bardak, kitap, gözlük, saat, sandalye vb.) gerçek zamanlı olarak tespit edebilir ve her karenin geçtiği **matematiksel görüntü işleme aşamalarını** anlık olarak izleyebilirler.

---

## Öne Çıkan Özellikler

1. **Hibrit Yapay Zeka Nesne Tespiti (TensorFlow.js)**
   - **COCO-SSD (`lite_mobilenet_v2`)**: Çoklu nesneleri konum kutularıyla (bounding box) anlık tespit eder.
   - **MobileNet v2 (1000 ImageNet Sınıfı)**: Odak çerçevesindeki **tükenmez kalem, dolma kalem, silgi, cetvel, gözlük, saat** gibi küçük ve kırtasiye nesnelerini yüksek doğrulukla tanır.
   - **Kendi Nesneni Öğret ($\mathbb{R}^{1280}$ Kosinüs Benzerliği)**: Kameraya özel bir nesne (ör. seminerdeki tahta kalemi) gösterilip 1 saniyede öğretilebilir. Sistem özellik vektörleri arasındaki $\cos(\theta) = \frac{\mathbf{u}\cdot\mathbf{v}}{\|\mathbf{u}\|\|\mathbf{v}\|}$ değerini hesaplayarak canlı sınıflandırma yapar.

2. **6 Aşamalı Canlı Görüntü İşleme Hattı**
   - **01 Ham RGB Tensörü** ($I \in \{0,\dots,255\}^{H\times W\times 3}$) + **Canlı 5×5 Piksel Matrisi**
   - **02 Gri Tonlama** ($Y = 0.299R + 0.587G + 0.114B$)
   - **03 Gaussian Bulanıklaştırma** ($3\times 3$ 2B Konvolüsyon)
   - **04 Sobel Kenar Tespiti** ($\|\nabla I\| = \sqrt{G_x^2 + G_y^2}$)
   - **05 İkili Eşikleme / Segmentasyon** ($B(x,y) = \mathbf{1}[\|\nabla I\| > \tau]$)
   - **06 Özellik Aktivasyon Isı Haritası & Softmax**
   - Herhangi bir aşamaya tıklayıp matematiksel formülünü inceleyebilir ve **"Ana Ekrana Yansıt"** butonuyla filtreyi canlı kamera üzerine bindirebilirsiniz.

3. **Seminer Sunucu Modu**
   - Sağ üstteki **QR Paylaş** butonuyla sayfanın canlı URL'si anında ekranda QR kod olarak gösterilir; salondaki herkes telefon kamerasıyla saniyeler içinde katılabilir.
   - Gizlilik: Kamera görüntüsü hiçbir sunucuya gönderilmez; tüm matris ve yapay zeka hesapları kullanıcının kendi cihazında çalışır.

---

## GitHub Pages ile Ücretsiz Yayınlama (GitHub Student)

GitHub Pages otomatik olarak **HTTPS** sağlar (telefon tarayıcılarında kamera izni için HTTPS zorunludur!).

### Adım 1: GitHub'da Yeni Repository Oluşturun
1. [github.com](https://github.com) hesabınıza giriş yapın.
2. Sağ üstten **+ → New repository** seçin.
3. Repository adı olarak örneğin `goruntu-isleme-seminer` yazın, **Public** seçin ve **Create repository** deyin.

### Adım 2: Dosyaları Yükleyin
İki yöntemden birini kullanabilirsiniz:

**Yöntem A (Tarayıcıdan — En Hızlı):**
- Oluşturduğunuz repo sayfasında **uploading an existing file** linkine tıklayın.
- Bu klasördeki `index.html`, `styles.css`, `README.md` dosyalarını ve `js` klasörünü (içindeki `translations.js`, `pipeline.js`, `detector.js`, `app.js` ile birlikte) sürükleyip bırakın ve **Commit changes** butonuna basın.

**Yöntem B (Terminal / Git ile):**
```bash
git init
git add .
git commit -m "Matematik semineri goruntu isleme uygulamasi"
git branch -M main
git remote add origin https://github.com/KULLANICI_ADINIZ/goruntu-isleme-seminer.git
git push -u origin main
```

### Adım 3: GitHub Pages'i Aktifleştirin
1. Repo sayfasında **Settings → Pages** sekmesine girin.
2. **Build and deployment → Source** altında **Deploy from a branch** seçin.
3. Branch olarak **main**, klasör olarak **/ (root)** seçip **Save** deyin.
4. 1–2 dakika içinde siteniz şu adreste yayına alınır:
   `https://KULLANICI_ADINIZ.github.io/goruntu-isleme-seminer/`

> **GitHub Student Pack İpucu:** İsterseniz GitHub Student Developer Pack ile ücretsiz `.me` (Namecheap) veya `.tech` alan adı alıp **Settings → Pages → Custom domain** kısmına bağlayabilirsiniz; ancak doğrudan `github.io` adresi de ücretsiz, hızlı ve HTTPS sertifikalıdır.

---

## Seminer Günü İçin Kısa Sunum İpuçları

1. **QR Kodu Yansıtın:** Siteyi projektörde açıp **QR Paylaş** butonuna basın. İzleyiciler telefonlarıyla katılsın.
2. **Önce Matematiksel Aşamaları Gösterin:** Kamerayı açın, **Sobel Kenar Tespiti** kartına tıklayıp **"Ana Ekrana Yansıt"** deyin ve **Kenar Eşiği (τ)** sürgüsünü oynatın. Aynı anda sağdaki **5×5 Piksel Matrisi**nin nasıl değiştiğini vurgulayın.
3. **Kalem Testi:** Üstten **Odak (Kalem+)** veya **Hibrit** modunda kalemi kameranın merkezindeki çerçeveye tutun.
4. **Canlı Transfer Öğrenme (Final Şovu):** Salondan bir tahta kalemi veya silgi alın, sağ alttaki **Kendi Nesneni Öğret (ℝ¹²⁸⁰)** kutusuna `"Tahta Kalemi"` yazıp **+ Öğret** butonuna 3–4 farklı açıdan basın. Ardından kalemi her gösterdiğinizde kosinüs benzerliğiyle anında tanıdığını izletin!
