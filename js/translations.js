/**
 * Türkçe Nesne Sözlüğü
 * - 80 COCO-SSD sınıfının tamamı
 * - MobileNet (ImageNet-1000) sınıflarından derslik, seminer ve günlük hayatta
 *   en sık karşılaşılan 180+ nesne (kalem, silgi, cetvel, gözlük, saat, defter vb.)
 */
(function (global) {
  const COCO_TR = {
    person: { label: 'İnsan', emoji: '🧑' },
    bicycle: { label: 'Bisiklet', emoji: '🚲' },
    car: { label: 'Araba', emoji: '🚗' },
    motorcycle: { label: 'Motosiklet', emoji: '🏍️' },
    airplane: { label: 'Uçak', emoji: '✈️' },
    bus: { label: 'Otobüs', emoji: '🚌' },
    train: { label: 'Tren', emoji: '🚆' },
    truck: { label: 'Kamyon', emoji: '🚚' },
    boat: { label: 'Tekne', emoji: '⛵' },
    'traffic light': { label: 'Trafik Lambası', emoji: '🚦' },
    'fire hydrant': { label: 'Yangın Musluğu', emoji: '🚒' },
    'stop sign': { label: 'Dur İşareti', emoji: '🛑' },
    'parking meter': { label: 'Parkmetre', emoji: '🅿️' },
    bench: { label: 'Bank', emoji: '🪑' },
    bird: { label: 'Kuş', emoji: '🐦' },
    cat: { label: 'Kedi', emoji: '🐱' },
    dog: { label: 'Köpek', emoji: '🐶' },
    horse: { label: 'At', emoji: '🐴' },
    sheep: { label: 'Koyun', emoji: '🐑' },
    cow: { label: 'İnek', emoji: '🐄' },
    elephant: { label: 'Fil', emoji: '🐘' },
    bear: { label: 'Ayı', emoji: '🐻' },
    zebra: { label: 'Zebra', emoji: '🦓' },
    giraffe: { label: 'Zürafa', emoji: '🦒' },
    backpack: { label: 'Sırt Çantası', emoji: '🎒' },
    umbrella: { label: 'Şemsiye', emoji: '☂️' },
    handbag: { label: 'El Çantası', emoji: '👜' },
    tie: { label: 'Kravat', emoji: '👔' },
    suitcase: { label: 'Bavul', emoji: '🧳' },
    frisbee: { label: 'Frizbi', emoji: '🥏' },
    skis: { label: 'Kayak', emoji: '🎿' },
    snowboard: { label: 'Snowboard', emoji: '🏂' },
    'sports ball': { label: 'Top', emoji: '⚽' },
    kite: { label: 'Uçurtma', emoji: '🪁' },
    'baseball bat': { label: 'Beyzbol Sopası', emoji: '🏏' },
    'baseball glove': { label: 'Eldiven', emoji: '🧤' },
    skateboard: { label: 'Kaykay', emoji: '🛹' },
    surfboard: { label: 'Sörf Tahtası', emoji: '🏄' },
    'tennis racket': { label: 'Tenis Raketi', emoji: '🎾' },
    bottle: { label: 'Şişe', emoji: '🧴' },
    'wine glass': { label: 'Kadeh', emoji: '🍷' },
    cup: { label: 'Bardak / Kupa', emoji: '☕' },
    fork: { label: 'Çatal', emoji: '🍴' },
    knife: { label: 'Bıçak', emoji: '🔪' },
    spoon: { label: 'Kaşık', emoji: '🥄' },
    bowl: { label: 'Kase', emoji: '🥣' },
    banana: { label: 'Muz', emoji: '🍌' },
    apple: { label: 'Elma', emoji: '🍎' },
    sandwich: { label: 'Sandviç', emoji: '🥪' },
    orange: { label: 'Portakal', emoji: '🍊' },
    broccoli: { label: 'Brokoli', emoji: '🥦' },
    carrot: { label: 'Havuç', emoji: '🥕' },
    'hot dog': { label: 'Sosisli', emoji: '🌭' },
    pizza: { label: 'Pizza', emoji: '🍕' },
    donut: { label: 'Donut', emoji: '🍩' },
    cake: { label: 'Pasta', emoji: '🍰' },
    chair: { label: 'Sandalye', emoji: '🪑' },
    couch: { label: 'Koltuk', emoji: '🛋️' },
    'potted plant': { label: 'Saksı Bitkisi', emoji: '🪴' },
    bed: { label: 'Yatak', emoji: '🛏️' },
    'dining table': { label: 'Masa', emoji: '🍽️' },
    toilet: { label: 'Tuvalet', emoji: '🚽' },
    tv: { label: 'Ekran / Monitör', emoji: '🖥️' },
    laptop: { label: 'Dizüstü Bilgisayar', emoji: '💻' },
    mouse: { label: 'Bilgisayar Faresi', emoji: '🖱️' },
    remote: { label: 'Kumanda', emoji: '📱' },
    keyboard: { label: 'Klavye', emoji: '⌨️' },
    'cell phone': { label: 'Cep Telefonu', emoji: '📱' },
    microwave: { label: 'Mikrodalga', emoji: '📡' },
    oven: { label: 'Fırın', emoji: '🔥' },
    toaster: { label: 'Tost Makinesi', emoji: '🍞' },
    sink: { label: 'Lavabo', emoji: '🚰' },
    refrigerator: { label: 'Buzdolabı', emoji: '🧊' },
    book: { label: 'Kitap', emoji: '📚' },
    clock: { label: 'Saat', emoji: '🕒' },
    vase: { label: 'Vazo', emoji: '🏺' },
    scissors: { label: 'Makas', emoji: '✂️' },
    'teddy bear': { label: 'Oyuncak Ayı', emoji: '🧸' },
    'hair drier': { label: 'Saç Kurutma Makinesi', emoji: '💨' },
    toothbrush: { label: 'Diş Fırçası / Kalem', emoji: '🖊️' }
  };

  /**
   * ImageNet (MobileNet v2) anahtar kelime tabanlı Türkçe eşlemeler.
   * Kalem, silgi, cetvel gibi kırtasiye ve küçük seminer nesneleri önceliklidir.
   */
  const IMAGENET_RULES = [
    // Kırtasiye & Seminer Nesneleri (Öncelikli)
    { match: ['ballpoint', 'ballpen', 'biro'], label: 'Tükenmez Kalem', emoji: '🖊️', priority: true },
    { match: ['fountain pen'], label: 'Dolma Kalem', emoji: '🖋️', priority: true },
    { match: ['quill'], label: 'Kalem', emoji: '🪶', priority: true },
    { match: ['pencil sharpener'], label: 'Kalemtıraş', emoji: '✏️', priority: true },
    { match: ['pencil box', 'pencil case'], label: 'Kalemlik', emoji: '✏️', priority: true },
    { match: ['rubber eraser', 'pencil eraser'], label: 'Silgi', emoji: '🧽', priority: true },
    { match: ['ruler', 'rule'], label: 'Cetvel', emoji: '📏', priority: true },
    { match: ['binder', 'ring-binder'], label: 'Klasör / Defter', emoji: '📒', priority: true },
    { match: ['book jacket', 'dust cover'], label: 'Kitap', emoji: '📘', priority: true },
    { match: ['comic book'], label: 'Kitap / Dergi', emoji: '📖', priority: true },
    { match: ['envelope'], label: 'Zarf / Kağıt', emoji: '✉️', priority: true },
    { match: ['paper towel', 'tissue'], label: 'Peçete / Kağıt', emoji: '🧻', priority: true },
    { match: ['handkerchief'], label: 'Mendil', emoji: '🧻', priority: false },
    { match: ['letter opener'], label: 'Kağıt Açacağı / Kalem', emoji: '🖊️', priority: true },
    { match: ['paintbrush'], label: 'Fırça / Kalem', emoji: '🖌️', priority: true },
    { match: ['syringe'], label: 'Şırınga / Kalem Benzeri', emoji: '🖊️', priority: false },
    { match: ['lipstick'], label: 'Ruj / Kapaklı Kalem', emoji: '💄', priority: true },
    { match: ['compass', 'magnetic compass'], label: 'Pusula', emoji: '🧭', priority: true },
    { match: ['abacus'], label: 'Abaküs', emoji: '🧮', priority: true },
    { match: ['slide rule'], label: 'Hesap Cetveli', emoji: '📏', priority: true },
    { match: ['hand-held computer', 'pocket calculator', 'calculator'], label: 'Hesap Makinesi', emoji: '🧮', priority: true },

    // Kişisel Eşyalar & Aksesuarlar
    { match: ['sunglasses', 'sunglass', 'dark glasses'], label: 'Gözlük', emoji: '🕶️', priority: true },
    { match: ['digital watch', 'analog clock', 'wall clock', 'stopwatch'], label: 'Saat', emoji: '⌚', priority: true },
    { match: ['wallet', 'billfold', 'notecase'], label: 'Cüzdan', emoji: '👛', priority: true },
    { match: ['backpack', 'knapsack', 'rucksack'], label: 'Sırt Çantası', emoji: '🎒', priority: false },
    { match: ['purse', 'mailbag'], label: 'Çanta', emoji: '👜', priority: false },
    { match: ['umbrella'], label: 'Şemsiye', emoji: '☂️', priority: false },
    { match: ['padlock', 'combination lock'], label: 'Kilit / Anahtarlık', emoji: '🔒', priority: true },
    { match: ['lighter'], label: 'Çakmak', emoji: '🔥', priority: true },
    { match: ['perfume'], label: 'Parfüm Şişesi', emoji: '🧴', priority: true },
    { match: ['lotion', 'sunscreen', 'pill bottle'], label: 'Şişe / Kutu', emoji: '🧴', priority: true },
    { match: ['mask', 'ski mask'], label: 'Maske', emoji: '😷', priority: false },
    { match: ['neck brace', 'windsor tie', 'bow tie'], label: 'Kravat', emoji: '👔', priority: false },

    // Elektronik & Sunum Ekipmanları
    { match: ['cellular telephone', 'cellphone', 'mobile phone', 'pay-phone'], label: 'Cep Telefonu', emoji: '📱', priority: true },
    { match: ['ipod'], label: 'Telefon / Medya Oynatıcı', emoji: '📱', priority: true },
    { match: ['laptop', 'notebook computer'], label: 'Dizüstü Bilgisayar', emoji: '💻', priority: false },
    { match: ['desktop computer', 'monitor', 'screen', 'crt screen'], label: 'Bilgisayar Ekranı', emoji: '🖥️', priority: false },
    { match: ['computer keyboard', 'typewriter keyboard', 'space bar'], label: 'Klavye', emoji: '⌨️', priority: false },
    { match: ['mouse, computer mouse', 'computer mouse'], label: 'Bilgisayar Faresi', emoji: '🖱️', priority: true },
    { match: ['remote control'], label: 'Kumanda', emoji: '🎛️', priority: true },
    { match: ['microphone', 'mike'], label: 'Mikrofon', emoji: '🎙️', priority: true },
    { match: ['loudspeaker', 'speaker'], label: 'Hoparlör', emoji: '🔊', priority: true },
    { match: ['projector'], label: 'Projeksiyon Cihazı', emoji: '📽️', priority: true },
    { match: ['printer'], label: 'Yazıcı', emoji: '🖨️', priority: false },
    { match: ['hard disc', 'modem', 'router'], label: 'Elektronik Cihaz', emoji: '💾', priority: true },
    { match: ['electric fan'], label: 'Vantilatör', emoji: '🌀', priority: false },
    { match: ['reflex camera', 'polaroid camera'], label: 'Fotoğraf Makinesi', emoji: '📷', priority: true },
    { match: ['power drill', 'screwdriver'], label: 'Tornavida / Alet', emoji: '🪛', priority: true },
    { match: ['power cord', 'plug', 'electric switch'], label: 'Priz / Kablo', emoji: '🔌', priority: false },
    { match: ['earphone', 'headphone', 'stethoscope'], label: 'Kulaklık', emoji: '🎧', priority: true },
    { match: ['joystick'], label: 'Oyun Kolu', emoji: '🕹️', priority: true },
    { match: ['cassette', 'cd player', 'tape player'], label: 'Elektronik Cihaz', emoji: '📻', priority: false },

    // İçecek & Yiyecek
    { match: ['water bottle', 'pop bottle', 'soda bottle', 'beer bottle', 'wine bottle'], label: 'Su / İçecek Şişesi', emoji: '🧴', priority: true },
    { match: ['coffee mug', 'cup', 'measuring cup', 'beaker'], label: 'Kupa / Bardak', emoji: '☕', priority: true },
    { match: ['water jug', 'pitcher', 'teapot', 'coffeepot'], label: 'Sürahi / Termos', emoji: '🫖', priority: false },
    { match: ['espresso', 'coffee'], label: 'Kahve', emoji: '☕', priority: false },
    { match: ['banana'], label: 'Muz', emoji: '🍌', priority: true },
    { match: ['granny smith', 'apple'], label: 'Elma', emoji: '🍎', priority: true },
    { match: ['orange'], label: 'Portakal', emoji: '🍊', priority: true },
    { match: ['lemon'], label: 'Limon', emoji: '🍋', priority: true },
    { match: ['strawberry'], label: 'Çilek', emoji: '🍓', priority: true },
    { match: ['pizza'], label: 'Pizza', emoji: '🍕', priority: false },
    { match: ['chocolate', 'ice cream'], label: 'Tatlı / Atıştırmalık', emoji: '🍫', priority: false },

    // Sınıf & Mobilya
    { match: ['desk'], label: 'Çalışma Masası', emoji: '🪑', priority: false },
    { match: ['folding chair', 'rocking chair', 'barber chair', 'throne'], label: 'Sandalye', emoji: '🪑', priority: false },
    { match: ['bookcase', 'library'], label: 'Kitaplık', emoji: '📚', priority: false },
    { match: ['table lamp', 'lampshade', 'spotlight'], label: 'Lamba / Işık', emoji: '💡', priority: false },
    { match: ['window shade', 'window screen'], label: 'Pencere / Perde', emoji: '🪟', priority: false },
    { match: ['studio couch', 'sofa'], label: 'Koltuk', emoji: '🛋️', priority: false },
    { match: ['trash can', 'ashcan'], label: 'Çöp Kutusu', emoji: '🗑️', priority: false },

    // Kıyafet & İnsan Yakın Çekim
    { match: ['jersey', 't-shirt', 'sweatshirt', 'cardigan', 'sweater'], label: 'Tişört / Kazak', emoji: '👕', priority: false },
    { match: ['suit', 'trench coat', 'lab coat', 'pajama'], label: 'Ceket / Kıyafet', emoji: '🧥', priority: false },
    { match: ['jean', 'denim'], label: 'Kot Pantolon', emoji: '👖', priority: false },
    { match: ['running shoe', 'loafer', 'sandal', 'clog', 'boot'], label: 'Ayakkabı', emoji: '👟', priority: false },
    { match: ['sock'], label: 'Çorap', emoji: '🧦', priority: false },
    { match: ['sombrero', 'cowboy hat', 'bonnet', 'cap'], label: 'Şapka', emoji: '🧢', priority: false },
    { match: ['band aid'], label: 'Yara Bandı / El', emoji: '🩹', priority: false },

    // Hayvan & Bitki
    { match: ['tabby', 'persian cat', 'siamese cat', 'egyptian cat', 'tiger cat'], label: 'Kedi', emoji: '🐱', priority: true },
    { match: ['golden retriever', 'labrador', 'beagle', 'pug', 'poodle', 'husky', 'terrier'], label: 'Köpek', emoji: '🐶', priority: true },
    { match: ['flowerpot', 'daisy', 'rose', 'sunflower'], label: 'Çiçek / Bitki', emoji: '🪴', priority: false },

    // Diğer Sık Nesneler
    { match: ['scissors'], label: 'Makas', emoji: '✂️', priority: true },
    { match: ['hammer', 'wrench'], label: 'El Aleti', emoji: '🔧', priority: true },
    { match: ['guitar', 'violin', 'piano', 'flute'], label: 'Müzik Aleti', emoji: '🎸', priority: true },
    { match: ['soccer ball', 'basketball', 'tennis ball', 'volleyball', 'ping-pong ball'], label: 'Top', emoji: '⚽', priority: true },
    { match: ['teddy', 'toy'], label: 'Oyuncak', emoji: '🧸', priority: false },
    { match: ['whistle'], label: 'Düdük', emoji: '📣', priority: true },
    { match: ['candle'], label: 'Mum', emoji: '🕯️', priority: true },
    { match: ['safety pin', 'nail', 'screw'], label: 'İğne / Vida', emoji: '📌', priority: true },
    { match: ['spoon', 'ladle'], label: 'Kaşık', emoji: '🥄', priority: true },
    { match: ['plate', 'tray'], label: 'Tabak / Tepsi', emoji: '🍽️', priority: false },
    { match: ['toothbrush'], label: 'Diş Fırçası / Kalem', emoji: '🪥', priority: true },
    { match: ['hair spray', 'deodorant'], label: 'Sprey Şişesi', emoji: '🧴', priority: true },
    { match: ['soap dispenser'], label: 'Sabunluk / Şişe', emoji: '🧼', priority: false },
    { match: ['matchstick'], label: 'Kibrit / İnce Çubuk', emoji: '🔥', priority: false }
  ];

  function capitalizeFirst(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /**
   * Ham model sınıf adını Türkçeye ve emojiye çevirir.
   * @param {string} rawName
   * @param {'coco'|'mobilenet'|'custom'} source
   * @returns {{ label: string, emoji: string, priority: boolean, raw: string }}
   */
  function translateLabel(rawName, source) {
    if (!rawName) {
      return { label: 'Bilinmeyen Nesne', emoji: '🔍', priority: false, raw: '' };
    }

    if (source === 'custom') {
      return { label: rawName, emoji: '✨', priority: true, raw: rawName };
    }

    const lower = rawName.toLowerCase().trim();

    if (source === 'coco' && COCO_TR[lower]) {
      return {
        label: COCO_TR[lower].label,
        emoji: COCO_TR[lower].emoji,
        priority: false,
        raw: rawName
      };
    }

    // ImageNet kuralları içinde ara
    for (let i = 0; i < IMAGENET_RULES.length; i++) {
      const rule = IMAGENET_RULES[i];
      for (let j = 0; j < rule.match.length; j++) {
        if (lower.includes(rule.match[j])) {
          return {
            label: rule.label,
            emoji: rule.emoji,
            priority: Boolean(rule.priority),
            raw: rawName
          };
        }
      }
    }

    // COCO sözlüğünde kısmi eşleşme dene
    const firstPart = lower.split(',')[0].trim();
    if (COCO_TR[firstPart]) {
      return {
        label: COCO_TR[firstPart].label,
        emoji: COCO_TR[firstPart].emoji,
        priority: false,
        raw: rawName
      };
    }

    // Çevirisi listede yoksa temizlenmiş ilk İngilizce terimi döndür
    return {
      label: capitalizeFirst(firstPart),
      emoji: '📦',
      priority: false,
      raw: rawName
    };
  }

  global.MatSeminerTranslations = {
    COCO_TR,
    translateLabel
  };
})(window);
