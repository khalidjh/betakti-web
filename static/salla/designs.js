/*
 * The design engine behind /salla/app. Everything a design needs is drawn here,
 * on a canvas, in the merchant's browser.
 *
 *   BT.detect(name)            product type from the product's name ("perfume", "flowers", …)
 *   BT.prepare(img)            cuts a product off its plain background, or keeps it as a photo
 *   BT.styles(cat, occ, kind)  the styles that suit it, best first
 *   BT.load(style, d)          fetches the scene and fonts a style needs
 *   BT.draw(ctx, style, d)     draws it: 1080×1920, or 1080×1080 when d.sq
 *
 * Two families of style:
 *   scene:<id>  the product standing on a photographed stage (static/salla/scenes,
 *               made by betakti-flutter marketing/outreach/salla/scenes)
 *   g:<id>      graphic layouts, coloured from a palette that suits the product
 *               type or from the merchant's own colour
 *
 * A product is never cropped, and never recoloured.
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------- product types ---
  // font: headline face. scenes: stages that suit it. pal: [main, accent] pairs.
  var CATS = {
    perfume: { label: 'عطور وبخور', font: 'display', motif: 'star', scenes: ['oud1', 'perfume2', 'jewel1', 'fashion2'],
      pal: [['#5a3418', '#e3b76c'], ['#1f4038', '#dcb870'], ['#6d1f2f', '#f2c9a2'], ['#a97f45', '#fff1d6']] },
    flowers: { label: 'ورد وهدايا', font: 'ruqaa', motif: 'flower', scenes: ['flowers1', 'flowers2', 'jewel2', 'perfume2'],
      pal: [['#c9506f', '#ffe1e8'], ['#587a55', '#f9d5dd'], ['#80508f', '#ffd9ec'], ['#d9825f', '#fff0dc']] },
    fashion: { label: 'أزياء وعبايات', font: 'display', motif: 'wave', scenes: ['fashion1', 'fashion2', 'jewel2', 'home1'],
      pal: [['#8b735b', '#fbeedd'], ['#2a2a2d', '#e6cfae'], ['#6a2438', '#f3cdbf'], ['#5d6b78', '#f2e4d4']] },
    sweets: { label: 'حلويات', font: 'round', motif: 'sprinkle', scenes: ['sweets1', 'beauty1', 'kids1', 'flowers1'],
      pal: [['#8a9a3f', '#fff0b3'], ['#d4567a', '#ffe9a8'], ['#7a4a2b', '#ffd9a0'], ['#e08a3c', '#fff3d6']] },
    food: { label: 'تمور وأغذية', font: 'messiri', motif: 'leaf', scenes: ['food1', 'coffee1', 'sweets1', 'home1'],
      pal: [['#a8541f', '#ffdf9e'], ['#5c6b2c', '#ffe6a3'], ['#7c2d1c', '#f9cf8f'], ['#c98a1b', '#fff4d8']] },
    coffee: { label: 'قهوة وشاي', font: 'messiri', motif: 'bean', scenes: ['coffee1', 'food1', 'home1', 'oud1'],
      pal: [['#5b3a26', '#f0cf9f'], ['#b5622b', '#ffe8c7'], ['#2f4a40', '#efd3a5'], ['#8c6a4b', '#fff0db']] },
    beauty: { label: 'عناية وتجميل', font: 'display', motif: 'drop', scenes: ['beauty1', 'beauty2', 'flowers1', 'flowers2'],
      pal: [['#d87f62', '#fff0e4'], ['#3b8796', '#dff7f3'], ['#b0567a', '#ffe3ec'], ['#7c8f63', '#f6f3d9']] },
    jewelry: { label: 'مجوهرات وساعات', font: 'display', motif: 'gem', scenes: ['jewel1', 'jewel2', 'fashion2', 'perfume2'],
      pal: [['#12463a', '#e6c57d'], ['#23284d', '#e8cf9a'], ['#8d7444', '#fff5dd'], ['#5b1f3a', '#f1cd9c']] },
    tech: { label: 'إلكترونيات', font: 'readex', motif: 'plus', scenes: ['tech1', 'tech2', 'bold1', 'sport1'],
      pal: [['#2438c9', '#8ff0ff'], ['#17181c', '#7dff9b'], ['#6a2bd9', '#ffd66b'], ['#0f6f8c', '#d4fbff']] },
    kids: { label: 'أطفال وألعاب', font: 'round', motif: 'shapes', scenes: ['kids1', 'sweets1', 'beauty2', 'tech2'],
      pal: [['#2f8fd0', '#ffe27a'], ['#ef7a5a', '#fff0b8'], ['#4aa57c', '#ffe08a'], ['#8a6fd1', '#ffd9ef']] },
    home: { label: 'منزل وديكور', font: 'messiri', motif: 'arch', scenes: ['home1', 'fashion1', 'flowers2', 'food1'],
      pal: [['#8f7a5c', '#fff3de'], ['#5f7564', '#f3e6cf'], ['#b56547', '#ffe6d3'], ['#43596b', '#f0dfc4']] },
    sport: { label: 'رياضة', font: 'lalezar', motif: 'chevron', scenes: ['sport1', 'bold1', 'tech1', 'sale1'],
      pal: [['#e2511a', '#ffe14a'], ['#16181d', '#ff7a2f'], ['#1557d6', '#d8ff3e'], ['#0d7d5a', '#e4ff7a']] },
    general: { label: 'منتجات عامة', font: 'black', motif: 'dot', scenes: ['bold1', 'home1', 'tech2', 'fashion1'],
      pal: [['#0f5c66', '#ffd27a'], ['#c2412d', '#ffe5b0'], ['#3a3f8f', '#ffd1dc'], ['#3f7d4e', '#fff0b0']] }
  };

  var WORDS = {
    perfume: 'عطر عطور عطري عطريه بخور بخورات عود دهن مسك عنبر معمول مبخره مباخر لبان مخلط مخلطات فواحه معطر معطرات تعطير perfume perfumes oud parfum cologne incense bakhoor musk fragrance',
    flowers: 'ورد ورود ورده زهور زهره زهر باقه باقات بوكيه توليب اوركيد جوري هديه هدايا flower flowers bouquet rose roses tulip orchid gift',
    fashion: 'عبايه عبايات عباءه فستان فساتين قميص قمصان ثوب ثياب شماغ غتره بلوزه تنوره بنطلون جاكيت طرحه طرح حجاب جلابيه حذاء احذيه جزمه صندل شنطه شنط حقيبه حقائب محفظه بيجامه ملابس تيشيرت كعب abaya dress shirt shoes bag bags jacket hoodie scarf wallet tshirt thobe',
    sweets: 'حلى حلا حلويات حلوى كيك كيكه كعك كوكيز شوكولاته شوكولا شكولاته بقلاوه كنافه بسبوسه دونات معجنات بسكويت حلاوه كب ماكرون براونيز cake cookies chocolate candy donut macaron brownie sweets',
    food: 'تمر تمور رطب سكري عجوه خلاص عسل زيتون مكسرات بهارات سمن مربى لوز فستق كاجو زعفران ارز dates honey nuts spices saffron olive snack',
    coffee: 'قهوه بن محمصه اسبريسو كابتشينو شاي ماتشا كرك كبسولات coffee espresso tea matcha v60 beans',
    beauty: 'كريم سيروم مرطب غسول بشره شعر شامبو صابون ماسك مكياج روج كحل عنايه لوشن زيت مقشر واقي بلسم cream serum skincare shampoo soap makeup lipstick lotion mask moisturizer cleanser',
    jewelry: 'خاتم خواتم سوار اساور اسواره سلسال سلسله عقد قلاده حلق اقراط ساعه ساعات ذهب فضه الماس مجوهرات اكسسوار اكسسوارات ring necklace bracelet watch watches gold silver diamond earrings jewelry',
    tech: 'سماعه سماعات شاحن جوال ايفون ايباد لابتوب كيبورد ماوس كاميرا باور بنك كيبل شاشه تابلت كفر الكتروني جهاز headphones earbuds charger phone iphone laptop keyboard mouse camera cable speaker airpods',
    kids: 'لعبه العاب دميه دبدوب دب اطفال طفل مواليد بيبي رضاعه عربيه مكعبات toy toys kids baby teddy doll lego',
    home: 'كوب اكواب مج صحن صحون طقم شمعه شموع مزهريه وساده مخده مفرش سجاده لمبه اضاءه اثاث طاوله كرسي ستاره مطبخ قدر ديكور منظم مناشف candle mug vase pillow lamp table chair decor kitchen rug',
    sport: 'رياضي رياضيه رياضه بروتين دمبل اوزان يوغا كوره كره دراجه نادي تمرين protein gym yoga dumbbell ball fitness bike'
  };
  // Words that only describe the item: they count when nothing better is there.
  var WEAK = { 'طقم': 1, 'هديه': 1, 'هدايا': 1, 'gift': 1, 'ذهب': 1, 'فضه': 1, 'gold': 1, 'silver': 1, 'زيت': 1, 'اطفال': 1, 'kids': 1, 'جهاز': 1, 'رياضي': 1, 'رياضيه': 1, 'ماسك': 1, 'دهن': 1, 'عربيه': 1, 'كب': 1 };
  var DICT = {};
  Object.keys(WORDS).forEach(function (c) { WORDS[c].split(' ').forEach(function (w) { if (!DICT[w]) DICT[w] = c; }); });

  function norm(s) {
    return String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
  }
  // The first telling word wins: «عطر الورد» is a perfume, not flowers.
  function detect(name, extra) {
    var weak = null;
    var texts = [name, extra];
    for (var t = 0; t < texts.length; t++) {
      var words = norm(texts[t]).split(/[^a-z0-9\u0621-\u064A]+/);
      for (var i = 0; i < words.length; i++) {
        var w = words[i], tries = [w, w.replace(/^(وال|بال|لل|ال)/, ''), w.replace(/^[وبل]/, '')];
        for (var k = 0; k < tries.length; k++) {
          var key = DICT[tries[k]] ? tries[k] : null;
          // «حلى» is normalised to «حلي»; the dictionary goes through norm too.
          if (key) { if (!WEAK[key]) return DICT[key]; weak = weak || DICT[key]; break; }
        }
      }
    }
    return weak || 'general';
  }
  Object.keys(DICT).forEach(function (w) { var n = norm(w); if (!DICT[n]) DICT[n] = DICT[w]; });

  // ----------------------------------------------------------------- scenes ---
  // floor: where the product stands (share of the picture's height).
  // ink/accent: text colours on it. dark: whether the picture is dark.
  var SCENES = {
    oud1:         { label: 'رخام داكن',   floor: 0.772, ink: '#f7ead6', accent: '#e3b76c', dark: 1 },
    perfume2:     { label: 'رخام عاجي',   floor: 0.79,  ink: '#4a3216', accent: '#8a5a14' },
    flowers1:     { label: 'ورد زهري',    floor: 0.808, ink: '#6b2438', accent: '#a62f54' },
    flowers2:     { label: 'حديقة',       floor: 0.795, ink: '#26402b', accent: '#2f5a37' },
    fashion1:     { label: 'كتان',        floor: 0.808, ink: '#43372a', accent: '#6b4c2c' },
    fashion2:     { label: 'ساتان',       floor: 0.797, ink: '#fbe6e2', accent: '#f0b9a8', dark: 1 },
    sweets1:      { label: 'فستق',        floor: 0.728, ink: '#46511d', accent: '#5d6b1c' },
    food1:        { label: 'خشب دافئ',    floor: 0.79,  ink: '#fff3df', accent: '#ffe3a1', dark: 1 },
    coffee1:      { label: 'حبوب القهوة', floor: 0.71,  ink: '#fbe9d2', accent: '#f0c58c', dark: 1 },
    beauty1:      { label: 'خوخي',        floor: 0.757, ink: '#7a3a22', accent: '#a8472a' },
    beauty2:      { label: 'ماء',         floor: 0.733, ink: '#134650', accent: '#0f5b6b' },
    jewel1:       { label: 'مخمل زمردي',  floor: 0.808, ink: '#f6ecd2', accent: '#e8c778', dark: 1 },
    jewel2:       { label: 'حرير',        floor: 0.742, ink: '#54402c', accent: '#82592a' },
    tech1:        { label: 'نيون',        floor: 0.733, ink: '#eef2ff', accent: '#9fb4ff', dark: 1 },
    tech2:        { label: 'أبيض تقني',   floor: 0.752, ink: '#16305c', accent: '#1d4fa8' },
    kids1:        { label: 'غيوم',        floor: 0.745, ink: '#123f63', accent: '#0f4d80' },
    home1:        { label: 'بيت مشمس',    floor: 0.772, ink: '#4c3b28', accent: '#7a5227' },
    sport1:       { label: 'برتقالي قوي', floor: 0.795, ink: '#fff4e6', accent: '#ffe04d', dark: 1 },
    bold1:        { label: 'أزرق جريء',   floor: 0.762, ink: '#ffffff', accent: '#ffe14a', dark: 1 },
    sale1:        { label: 'ستوديو أحمر', floor: 0.79,  ink: '#fff3e2', accent: '#ffe08a', dark: 1 },
    whitefriday1: { label: 'أبيض وأسود',  floor: 0.707, ink: '#ffffff', accent: '#ffffff', dark: 1 },
    ramadan1:     { label: 'فانوس رمضان', floor: 0.835, ink: '#f7ead0', accent: '#edc77a', dark: 1, x: 455, max: 740 },
    eid1:         { label: 'هلال العيد',  floor: 0.765, ink: '#fff8ea', accent: '#ffe7a6', dark: 1 },
    friday1:      { label: 'مشربية',      floor: 0.797, ink: '#f8f1dc', accent: '#f0dca0', dark: 1 }
  };

  // The occasion's own stages, and the graphic layouts that carry it best.
  var OCCS = {
    'new':       { scenes: [],                g: ['arch', 'magazine', 'pattern', 'poster', 'print', 'burst', 'ticket'] },
    best:        { scenes: [],                g: ['magazine', 'poster', 'arch', 'pattern', 'burst', 'print', 'ticket'] },
    sale:        { scenes: ['sale1'],         g: ['burst', 'poster', 'pattern', 'arch', 'ticket', 'print', 'magazine'] },
    clearance:   { scenes: ['sale1'],         g: ['poster', 'burst', 'print', 'pattern', 'arch', 'ticket', 'magazine'] },
    coupon:      { scenes: [],                g: ['ticket', 'burst', 'poster', 'pattern', 'arch', 'print', 'magazine'] },
    whitefriday: { scenes: ['whitefriday1'],  g: ['poster', 'burst', 'ticket', 'pattern', 'magazine', 'arch', 'print'], pal: ['#121214', '#ffffff'] },
    ramadan:     { scenes: ['ramadan1'],      g: ['arch', 'pattern', 'ticket', 'poster', 'magazine', 'print', 'burst'], pal: ['#1c2f5c', '#eec77c'], motif: 'moon' },
    eid:         { scenes: ['eid1'],          g: ['pattern', 'arch', 'poster', 'burst', 'ticket', 'magazine', 'print'], pal: ['#6a4591', '#ffe2a0'], motif: 'moon' },
    friday:      { scenes: ['friday1'],       g: ['arch', 'magazine', 'pattern', 'print', 'poster', 'ticket', 'burst'], pal: ['#3f5a3c', '#f1dfa8'], motif: 'star' },
    mother:      { scenes: ['flowers1', 'flowers2'], g: ['print', 'arch', 'pattern', 'magazine', 'poster', 'ticket', 'burst'], pal: ['#b04a68', '#ffe1e8'], motif: 'flower' },
    school:      { scenes: ['kids1', 'bold1'], g: ['print', 'pattern', 'poster', 'burst', 'arch', 'ticket', 'magazine'], motif: 'shapes' },
    shipping:    { scenes: [],                g: ['burst', 'pattern', 'poster', 'arch', 'print', 'ticket', 'magazine'] }
  };
  var GNAMES = { arch: 'قوس', magazine: 'غلاف مجلة', pattern: 'نقشة', poster: 'ملصق', print: 'صورة مثبتة', burst: 'عرض قوي', ticket: 'تذكرة', full: 'صورة كاملة' };

  function styles(cat, occ, kind) {
    var c = CATS[cat] || CATS.general, o = OCCS[occ] || OCCS['new'];
    var sc = o.scenes.slice();
    // A Ramadan or Eid design has to look like it: the type's own stages follow.
    c.scenes.slice(0, 3).forEach(function (s) { if (sc.indexOf(s) < 0) sc.push(s); });
    var S = sc.map(function (s) { return 'scene:' + s; });
    var G = o.g.map(function (g) { return 'g:' + g; });
    var out = [];
    if (kind === 'photo') G.unshift('g:full');
    var a = kind === 'photo' ? G : S, b = kind === 'photo' ? S : G;
    for (var i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
    var rest = Object.keys(SCENES).filter(function (s) { return sc.indexOf(s) < 0; }).map(function (s) { return 'scene:' + s; });
    return { best: out, rest: rest };
  }
  function label(style) { var p = style.split(':'); return p[0] === 'scene' ? SCENES[p[1]].label : GNAMES[p[1]]; }
  function palettes(cat, occ) {
    var o = OCCS[occ] || {}, l = (CATS[cat] || CATS.general).pal.slice();
    if (o.pal) l.unshift(o.pal);
    return l.slice(0, 5);
  }

  // ----------------------------------------------------------------- colour ---
  function rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function hex(a) { return '#' + a.map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v + (y[i] - v) * t; })); }
  function lum(h) {
    var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function rgba(h, a) { var c = rgb(h); return 'rgba(' + c.join(',') + ',' + a + ')'; }
  // `want`, pushed towards white or black until it can be read on `on`.
  function readable(want, on, min) {
    var end = contrast('#ffffff', on) >= 3.2 ? '#ffffff' : '#000000', c = want;
    for (var i = 0; i < 12 && contrast(c, on) < (min || 4); i++) c = mix(c, end, 0.15);
    return c;
  }
  function palette(pair) {
    var base = pair[0], accent = pair[1] || mix(base, '#ffffff', 0.85);
    // A mid-tone can carry neither white nor dark type well: deepen it a little.
    if (lum(base) < 0.5) for (var i = 0; i < 8 && contrast('#ffffff', base) < 3.9; i++) base = mix(base, '#000000', 0.07);
    var deep = mix(base, '#000000', lum(base) > 0.25 ? 0.62 : 0.45), soft = mix(base, '#fffaf2', 0.86);
    // A light colour (a pale yellow logo, say) takes its own dark shade as ink.
    if (lum(base) >= 0.5) { var dk = mix(base, '#000000', 0.74); return { base: base, deep: dk, soft: soft, mid: mix(base, '#fffaf2', 0.5), ink: dk, accent: dk, onSoft: dk, pop: readable(base, soft, 4), onDeep: '#ffffff', accentDeep: base }; }
    return {
      base: base, deep: deep, soft: soft, mid: mix(base, '#fffaf2', 0.62),
      ink: readable('#ffffff', base, 3.6), accent: readable(accent, base, 3),
      onSoft: readable(deep, soft, 7), pop: readable(base, soft, 4),
      onDeep: '#ffffff', accentDeep: readable(accent, deep, 5)
    };
  }

  // Main colour of a logo, or null when it's black, white or grey.
  function logoColor(img) {
    try {
      var c = document.createElement('canvas'); c.width = c.height = 48;
      var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, 48, 48);
      var d = x.getImageData(0, 0, 48, 48).data, bins = {}, best = null;
      for (var i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) continue;
        var mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        if (mx - mn < 45 || mx < 50) continue;
        var k = (d[i] >> 5) + ',' + (d[i + 1] >> 5) + ',' + (d[i + 2] >> 5);
        var b = bins[k] || (bins[k] = [0, 0, 0, 0]);
        b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++;
        if (!best || b[3] > best[3]) best = b;
      }
      return best && best[3] > 40 ? hex([best[0] / best[3], best[1] / best[3], best[2] / best[3]]) : null;
    } catch (e) { return null; }
  }

  // ---------------------------------------------------------------- cut-out ---
  // Salla photos mostly sit on white. The background is filled in from the
  // edges, so white inside a product stays. Soft grey shadows next to it become
  // transparent black. If the photo has a real background, or the fill eats
  // into the product, it's kept whole and shown as a photo.
  function prepare(img) {
    var none = { kind: 'photo', src: img, w: img.naturalWidth, h: img.naturalHeight };
    try {
      var s = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight));
      var w = Math.max(1, Math.round(img.naturalWidth * s)), h = Math.max(1, Math.round(img.naturalHeight * s));
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, w, h);
      var id = x.getImageData(0, 0, w, h), d = id.data, N = w * h, i, p;
      var edge = [];
      for (i = 0; i < w; i++) edge.push(i, (h - 1) * w + i);
      for (i = 0; i < h; i++) edge.push(i * w, i * w + w - 1);
      var clear = 0;
      edge.forEach(function (q) { if (d[q * 4 + 3] < 16) clear++; });
      if (clear < edge.length * 0.6) {
        // the background colour: the median of the border
        var ch = [0, 1, 2].map(function (k) { return edge.map(function (q) { return d[q * 4 + k]; }).sort(function (a, b) { return a - b; })[edge.length >> 1]; });
        if (Math.min(ch[0], ch[1], ch[2]) < 222) return none;
        var dist = function (q) { var o = q * 4; return Math.max(Math.abs(d[o] - ch[0]), Math.abs(d[o + 1] - ch[1]), Math.abs(d[o + 2] - ch[2])); };
        var plain = 0;
        edge.forEach(function (q) { if (dist(q) < 14) plain++; });
        if (plain < edge.length * 0.8) return none;

        var out = new Uint8Array(N), st = [];   // 1 background, 2 shadow
        edge.forEach(function (q) { if (!out[q] && dist(q) < 12) { out[q] = 1; st.push(q); } });
        var near = function (q, f) { var a = q % w; if (a) f(q - 1); if (a < w - 1) f(q + 1); if (q >= w) f(q - w); if (q < N - w) f(q + w); };
        while (st.length) { p = st.pop(); near(p, function (q) { if (!out[q] && dist(q) < 9) { out[q] = 1; st.push(q); } }); }
        // shadows: neutral, smooth, darkening slowly away from the background
        var base = (ch[0] + ch[1] + ch[2]) / 3;
        var L = function (q) { var o = q * 4; return (d[o] + d[o + 1] + d[o + 2]) / 3; };
        var sat = function (q) { var o = q * 4; return Math.max(d[o], d[o + 1], d[o + 2]) - Math.min(d[o], d[o + 1], d[o + 2]); };
        var bot = 0, top = h;
        for (p = 0; p < N; p++) if (!out[p]) { var yy = (p / w) | 0; if (yy > bot) bot = yy; if (yy < top) top = yy; }
        // Only at the foot of the product. If what was taken has product under it,
        // it was a pale product and not its shadow: undo, and go gently.
        var shade = function (part, sMax, lMin, step) {
          var from = bot - (bot - top) * part, got = [];
          for (p = 0; p < N; p++) if (out[p] === 1 && p / w > from) st.push(p);
          while (st.length) {
            p = st.pop(); var lp = L(p);
            near(p, function (q) { if (!out[q] && q / w > from && sat(q) < sMax && L(q) > lMin && Math.abs(L(q) - lp) < step) { out[q] = 2; got.push(q); st.push(q); } });
          }
          var over = 0, run = {}, cols = 0, tall = 0;
          got.forEach(function (q) { for (var z = q + w; z < N; z += w) if (!out[z]) { over++; break; } run[q % w] = (run[q % w] || 0) + 1; });
          for (var cx in run) { cols++; if (run[cx] > (bot - top) * 0.075) tall++; }
          if (over > got.length * 0.25 || tall > cols * 0.3) { got.forEach(function (q) { out[q] = 0; }); return false; }
          return true;
        };
        if (!shade(0.16, 16, 105, 8)) shade(0.1, 9, 165, 2.6);
        // The wall of a studio: off-white, unevenly lit, with the tall soft shadow
        // of whoever stands before it. It fades into the background, where a pale
        // product has an outline: taken only if nearly all of its rim is soft.
        var G = new Float32Array(N), gy, gx;    // lightness, smoothed 3x3
        for (gy = 0; gy < h; gy++) for (gx = 0; gx < w; gx++) {
          var gs = 0, gn = 0;
          for (var g1 = Math.max(0, gy - 1); g1 <= Math.min(h - 1, gy + 1); g1++) for (var g2 = Math.max(0, gx - 1); g2 <= Math.min(w - 1, gx + 1); g2++) { gs += L(g1 * w + g2); gn++; }
          G[gy * w + gx] = gs / gn;
        }
        var tint = [ch[0] - base, ch[1] - base, ch[2] - base];
        var wallish = function (q) {
          var o = q * 4, l = L(q);
          return l > base * 0.62 && Math.max(Math.abs(d[o] - l - tint[0]), Math.abs(d[o + 1] - l - tint[1]), Math.abs(d[o + 2] - l - tint[2])) < 7;
        };
        var steep = function (q) {
          var a = q % w, b = (q / w) | 0;
          return Math.max(Math.abs(G[b * w + Math.min(w - 1, a + 2)] - G[b * w + Math.max(0, a - 2)]), Math.abs(G[Math.min(h - 1, b + 2) * w + a] - G[Math.max(0, b - 2) * w + a]));
        };
        var tried = new Uint8Array(N);
        for (var s1 = 0; s1 < N; s1++) {
          if (out[s1] !== 1 && out[s1] !== 2) continue;
          near(s1, function (q0) {
            if (out[q0] || tried[q0] || !wallish(q0) || steep(q0) > 7) return;
            var g = [q0], rim = 0, soft = 0; tried[q0] = 1;
            for (var j = 0; j < g.length; j++) near(g[j], function (q) {
              if (out[q] === 1 || out[q] === 2) { rim++; if (steep(q) < 7) soft++; }
              else if (!out[q] && !tried[q] && wallish(q) && steep(q) < 7) { tried[q] = 1; g.push(q); }
            });
            if (g.length > N * 0.0004 && soft > rim * 0.9) g.forEach(function (q) { out[q] = 3; });
          });
        }
        for (p = 0; p < N; p++) if (out[p] === 3) out[p] = 1;
        // holes: the background seen through a handle or a headband. It must be
        // as plain as the background itself, and big, or it's a white label.
        var seen = new Uint8Array(N), box = 0;
        for (p = 0; p < N; p++) if (!out[p]) box++;
        for (var s0 = 0; s0 < N; s0++) {
          if (out[s0] || seen[s0] || dist(s0) > 5) continue;
          var reg = [s0], flat = 0; seen[s0] = 1;
          for (i = 0; i < reg.length; i++) { if (dist(reg[i]) < 4) flat++; near(reg[i], function (q) { if (!out[q] && !seen[q] && dist(q) < 9) { seen[q] = 1; reg.push(q); } }); }
          if (reg.length > box * 0.035 && flat > reg.length * 0.9) reg.forEach(function (q) { out[q] = 1; });
        }
        // Specks of wall left standing apart from the product. They'd be measured
        // as part of it and shrink it on the stage. A loose date or bead has colour.
        var part = new Uint8Array(N), parts = [], big = 0;
        for (var s2 = 0; s2 < N; s2++) {
          if (out[s2] || part[s2]) continue;
          var pc = [s2], far = 0; part[s2] = 1;
          for (i = 0; i < pc.length; i++) { far += dist(pc[i]); near(pc[i], function (q) { if (!out[q] && !part[q]) { part[q] = 1; pc.push(q); } }); }
          parts.push([pc, far / pc.length]); big = Math.max(big, pc.length);
        }
        parts.forEach(function (r) { if (r[0].length < big * 0.0008 || (r[0].length < big * 0.06 && r[1] < 45)) r[0].forEach(function (q) { out[q] = 1; }); });
        var kept = 0;
        for (p = 0; p < N; p++) if (!out[p]) kept++;
        if (kept < N * 0.03 || kept > N * 0.93) return none;

        var D = new Uint8Array(N);
        for (p = 0; p < N; p++) D[p] = dist(p);
        for (p = 0; p < N; p++) {
          var o = p * 4;
          if (out[p] === 1) d[o + 3] = 0;
          else if (out[p] === 2) { var a = Math.max(0, 1 - L(p) / base); d[o] = d[o + 1] = d[o + 2] = 0; d[o + 3] = Math.round(a * 200); }
          else {
            // Edge pixels are part background: how much is read off the product
            // just inside them, and that much white is taken back out.
            var X2 = p % w, Y2 = (p / w) | 0, by = 0, m = D[p];
            for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) {
              if (X2 + ax < 0 || X2 + ax >= w || Y2 + ay < 0 || Y2 + ay >= h) continue;
              var z2 = p + ay * w + ax; if (out[z2]) by = 1; else if (D[z2] > m) m = D[z2];
            }
            if (by && m) {
              var t = D[p] / m;
              if (t < 0.18) t = 0;
              if (t < 0.97) {
                for (var k = 0; k < 3; k++) d[o + k] = Math.max(0, Math.min(255, (d[o + k] - ch[k] * (1 - t)) / Math.max(t, 0.1)));
                d[o + 3] = Math.round(255 * t);
              }
            }
          }
        }
        x.putImageData(id, 0, 0);
      }
      // trim to the solid product, so it stands exactly on the stage
      var x0 = w, y0 = h, x1 = 0, y1 = 0, solid = 0;
      for (p = 0; p < N; p++) if (d[p * 4 + 3] > 200) { var X = p % w, Y = (p / w) | 0; solid++; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
      if (!solid || solid < (x1 - x0) * (y1 - y0) * 0.12) return none;
      return { kind: 'cut', src: c, sx: x0, sy: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    } catch (e) { return none; }
  }

  // ------------------------------------------------------------ fonts, text ---
  var FACES = {
    display: ['BT Display', '/fonts/thmanyah/serif-display/thmanyahserifdisplay-Bold.woff2', 700],
    sans5:   ['BT Sans', '/fonts/thmanyah/sans/thmanyahsans-Medium.woff2', 500],
    sans7:   ['BT Sans', '/fonts/thmanyah/sans/thmanyahsans-Bold.woff2', 700],
    black:   ['BT Sans', '/fonts/thmanyah/sans/thmanyahsans-Black.woff2', 900],
    ruqaa:   ['BT Ruqaa', '/fonts/ArefRuqaa-Bold.ttf', 700],
    round:   ['BT Round', '/fonts/Marhey-Bold.ttf', 700],
    messiri: ['BT Messiri', '/fonts/ElMessiri-Bold.ttf', 700],
    readex:  ['BT Readex', '/fonts/ReadexPro-Bold.ttf', 700],
    lalezar: ['BT Lalezar', '/fonts/Lalezar-Regular.ttf', 400]
  };
  var faceP = {};
  function face(k) {
    return faceP[k] || (faceP[k] = new FontFace(FACES[k][0], 'url(' + FACES[k][1] + ')', { weight: String(FACES[k][2]) }).load()
      .then(function (f) { document.fonts.add(f); }).catch(function () { delete faceP[k]; }));
  }
  function F(k, size) { return FACES[k][2] + ' ' + Math.round(size) + 'px "' + FACES[k][0] + '", "BT Sans", PingARLT, system-ui, sans-serif'; }

  // One line of Arabic. Shrinks to fit o.max. Returns the size used.
  function T(ctx, s, x, y, size, color, o) {
    o = o || {}; var k = o.f || 'sans7';
    ctx.save(); ctx.direction = 'rtl'; ctx.textAlign = o.align || 'right'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color;
    ctx.font = F(k, size);
    if (o.max) { var w = ctx.measureText(s).width; if (w > o.max) {
      // Plain text stops shrinking while it can still be read, and is cut there.
      size *= Math.max(k === 'sans7' ? 0.7 : 0.28, o.max / w); ctx.font = F(k, size);
      if (k === 'sans7' && ctx.measureText(s).width > o.max * 1.03) s = wrap(ctx, s, o.max, 1)[0];
    } }
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.fillText(s, x, y); ctx.restore();
    return size;
  }
  function wrap(ctx, s, max, n) {
    var words = String(s).split(/\s+/), out = [], cur = '';
    words.forEach(function (w) { var t = cur ? cur + ' ' + w : w; if (!cur || ctx.measureText(t).width <= max) cur = t; else { out.push(cur); cur = w; } });
    if (cur) out.push(cur);
    if (out.length > n) { out = out.slice(0, n); var l = out[n - 1]; while (l.length > 1 && ctx.measureText(l + '…').width > max) l = l.slice(0, -1); out[n - 1] = l + '…'; }
    return out;
  }
  // Up to n lines; y is the first baseline. Returns the last baseline.
  function P(ctx, s, x, y, size, color, max, n, o) {
    o = o || {}; ctx.save(); ctx.font = F(o.f || 'sans7', size); var L = wrap(ctx, s, max, n); ctx.restore();
    L.forEach(function (l, i) { T(ctx, l, x, y + i * size * 1.32, size, color, { f: o.f, align: o.align, alpha: o.alpha, max: max }); });
    return y + (L.length - 1) * size * 1.32;
  }
  function fmt(n) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); }

  var RIYAL = [
    new Path2D('M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37l-424.51,90.24Z'),
    new Path2D('M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z')
  ];
  function amount(ctx, n, cur, x, y, size, color, o) {
    o = o || {}; ctx.save(); ctx.direction = 'ltr'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = F('black', size);
    var sar = !cur || cur === 'SAR', gh = size * 0.72, gw = sar ? gh * 0.895 : 0, gap = sar ? size * 0.18 : 0, s = fmt(n) + (sar ? '' : ' ' + cur);
    var w = gw + gap + ctx.measureText(s).width, x0 = o.align === 'center' ? x - w / 2 : o.align === 'left' ? x : x - w;
    if (!o.dry) {
      ctx.fillStyle = ctx.strokeStyle = color; if (o.alpha != null) ctx.globalAlpha = o.alpha;
      if (sar) { ctx.save(); ctx.translate(x0, y - gh); ctx.scale(gh / 1256.39, gh / 1256.39); RIYAL.forEach(function (p) { ctx.fill(p); }); ctx.restore(); }
      ctx.fillText(s, x0 + gw + gap, y);
      if (o.strike) { ctx.lineWidth = Math.max(3, size * 0.075); ctx.beginPath(); ctx.moveTo(x0 - size * 0.1, y - size * 0.3); ctx.lineTo(x0 + w + size * 0.1, y - size * 0.38); ctx.stroke(); }
    }
    ctx.restore(); return w;
  }
  // The price with the old one beside it, never wider than max.
  function prices(ctx, d, x, y, size, color, old, o) {
    o = o || {}; var al = o.align || 'right', w1, w2, gap, tot;
    for (var i = 0; i < 2; i++) {
      w1 = amount(ctx, d.price, d.cur, 0, 0, size, color, { dry: 1 });
      w2 = d.was ? amount(ctx, d.was, d.cur, 0, 0, size * 0.52, color, { dry: 1 }) : 0;
      gap = w2 ? size * 0.38 : 0; tot = w1 + gap + w2;
      if (o.max && tot > o.max) size *= o.max / tot; else break;
    }
    var right = al === 'center' ? x + tot / 2 : al === 'left' ? x + tot : x;
    amount(ctx, d.price, d.cur, right, y, size, color);
    if (w2) amount(ctx, d.was, d.cur, right - w1 - gap, y, size * 0.52, old || color, { strike: 1, alpha: 0.75 });
    return size;
  }
  function rr(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  // «كود الخصم CODE» in a pill. y is its top.
  function code(ctx, d, x, y, size, fg, line, o) {
    if (!d.coupon) return 0;
    o = o || {}; ctx.save(); var lab = 'كود الخصم';
    var measure = function () {
      ctx.direction = 'rtl'; ctx.font = F('sans7', size); var lw = ctx.measureText(lab).width;
      ctx.direction = 'ltr'; ctx.font = F('black', size * 1.12); return [lw, ctx.measureText(d.coupon).width];
    };
    var m = measure(), w = m[0] + m[1] + size * 2.6;
    if (o.max && w > o.max) { size *= o.max / w; m = measure(); w = m[0] + m[1] + size * 2.6; }
    var h = size * 2.2, x0 = o.align === 'center' ? x - w / 2 : o.align === 'left' ? x : x - w;
    if (o.fill) { ctx.fillStyle = o.fill; rr(ctx, x0, y, w, h, h / 2); ctx.fill(); }
    else { ctx.setLineDash([size * 0.42, size * 0.28]); ctx.lineWidth = Math.max(2.5, size * 0.09); ctx.strokeStyle = line; rr(ctx, x0, y, w, h, h / 2); ctx.stroke(); ctx.setLineDash([]); }
    ctx.fillStyle = fg; ctx.textBaseline = 'middle';
    ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.font = F('sans7', size); ctx.fillText(lab, x0 + w - size * 0.95, y + h / 2 + size * 0.05);
    ctx.direction = 'ltr'; ctx.textAlign = 'left'; ctx.font = F('black', size * 1.12); ctx.fillText(d.coupon, x0 + size * 0.95, y + h / 2 + size * 0.05);
    ctx.restore(); return h;
  }

  // The store: its logo when there is one, and its name. y is the middle line.
  function brand(ctx, d, x, y, size, color, o) {
    o = o || {}; var al = o.align || 'center', lg = d.logo ? size * 2.1 : 0, gap = lg ? size * 0.5 : 0, max = o.max || 800;
    ctx.save(); ctx.direction = 'rtl'; ctx.font = F('sans7', size);
    var tw = Math.min(ctx.measureText(d.store).width, max - lg - gap), w = tw + lg + gap;
    ctx.restore();
    var right = al === 'center' ? x + w / 2 : al === 'left' ? x + w : x;
    if (lg) {
      var lx = right - lg, ly = y - lg / 2, im = d.logo, s = Math.min(lg / im.naturalWidth, lg / im.naturalHeight) * 0.86;
      ctx.save(); ctx.fillStyle = '#fff'; rr(ctx, lx, ly, lg, lg, lg * 0.26); ctx.fill(); ctx.clip();
      ctx.drawImage(im, lx + (lg - im.naturalWidth * s) / 2, ly + (lg - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s); ctx.restore();
    }
    T(ctx, d.store, right - lg - gap, y + size * 0.34, size, color, { max: tw + 1 });
  }

  // ---------------------------------------------------------------- product ---
  function shadow(ctx, cx, cy, rx, ry, a) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(0.55, 'rgba(0,0,0,' + a * 0.55 + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore();
  }
  // Whole product inside maxW × maxH, standing on `bottom` (or centred on it).
  function product(ctx, d, cx, bottom, maxW, maxH, o) {
    o = o || {}; var p = d.item;
    if (!p) {
      var q = Math.min(maxW, maxH) * 0.8, top = o.middle ? bottom - q / 2 : bottom - q;
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(ctx, cx - q / 2, top, q, q, q * 0.1); ctx.fill(); ctx.restore();
      T(ctx, (d.store || '؟')[0], cx, top + q * 0.62, q * 0.36, 'rgba(0,0,0,.35)', { align: 'center', f: 'display' });
      return { x: cx - q / 2, y: top, w: q, h: q };
    }
    var photo = p.kind === 'photo', b = photo ? 14 : 0;
    var s = Math.min((maxW - b * 2) / p.w, (maxH - b * 2) / p.h), w = p.w * s, h = p.h * s;
    var x = cx - w / 2, y = o.middle ? bottom - h / 2 : bottom - h - b;
    if (photo) {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 40 * (ctx.getTransform().a || 1); ctx.shadowOffsetY = 14 * (ctx.getTransform().a || 1);
      ctx.fillStyle = '#fff'; rr(ctx, x - b, y - b, w + b * 2, h + b * 2, 26); ctx.fill(); ctx.restore();
      ctx.save(); rr(ctx, x, y, w, h, 16); ctx.clip(); ctx.drawImage(p.src, x, y, w, h); ctx.restore();
      return { x: x - b, y: y - b, w: w + b * 2, h: h + b * 2 };
    }
    if (!o.noShadow) {
      var a = o.dark ? 0.6 : 0.34;
      shadow(ctx, cx, y + h - 4, w * 0.56, Math.max(16, w * 0.085), a * 0.7);
      shadow(ctx, cx, y + h - 3, w * 0.44, Math.max(8, w * 0.035), a);
    }
    // the canvas around the trimmed product may still hold its own soft shadow
    ctx.drawImage(p.src, x - p.sx * s, y - p.sy * s, p.src.width * s, p.src.height * s);
    return { x: x, y: y, w: w, h: h };
  }
  function cover(ctx, im, iw, ih, x, y, w, h, fy) {
    var s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
    ctx.drawImage(im, (iw - sw) / 2, Math.max(0, Math.min(ih - sh, (fy == null ? 0.5 : fy) * ih - sh / 2)), sw, sh, x, y, w, h);
  }

  // ----------------------------------------------------------------- motifs ---
  function motif(ctx, k, x, y, r, rot) {
    var i, a; ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.beginPath();
    if (k === 'flower') { for (i = 0; i < 5; i++) { a = i * 1.2566; ctx.moveTo(0, 0); ctx.ellipse(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.46, r * 0.29, a, 0, 7); } ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(0, 0, r * 0.15, 0, 7); }
    else if (k === 'star') { for (i = 0; i < 16; i++) { a = i * Math.PI / 8; var q = i % 2 ? r * 0.72 : r; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, 7); }
    else if (k === 'moon') { ctx.arc(0, 0, r * 0.85, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(r * 0.36, -r * 0.16, r * 0.7, 0, 7); }
    else if (k === 'bean') { ctx.ellipse(0, 0, r * 0.62, r * 0.9, 0, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.moveTo(0, -r); ctx.bezierCurveTo(r * 0.35, -r * 0.3, -r * 0.35, r * 0.3, 0, r); ctx.stroke(); ctx.beginPath(); }
    else if (k === 'drop') { ctx.moveTo(0, -r); ctx.bezierCurveTo(r * 0.3, -r * 0.4, r * 0.68, 0, r * 0.68, r * 0.35); ctx.arc(0, r * 0.35, r * 0.68, 0, Math.PI); ctx.bezierCurveTo(-r * 0.68, 0, -r * 0.3, -r * 0.4, 0, -r); }
    else if (k === 'gem') { ctx.moveTo(0, -r); ctx.lineTo(r * 0.72, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.72, 0); ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.moveTo(0, -r * 0.5); ctx.lineTo(r * 0.36, 0); ctx.lineTo(0, r * 0.5); ctx.lineTo(-r * 0.36, 0); }
    else if (k === 'plus') { ctx.rect(-r * 0.7, -r * 0.13, r * 1.4, r * 0.26); ctx.rect(-r * 0.13, -r * 0.7, r * 0.26, r * 1.4); }
    else if (k === 'leaf') { ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.75, 0, 0, r); ctx.quadraticCurveTo(-r * 0.75, 0, 0, -r); }
    else if (k === 'sprinkle') { rr(ctx, -r * 0.8, -r * 0.22, r * 1.6, r * 0.44, r * 0.22); }
    else if (k === 'shapes') { i = Math.abs(Math.round(x * 7 + y * 3)) % 3; if (i === 0) ctx.arc(0, 0, r * 0.6, 0, 7); else if (i === 1) rr(ctx, -r * 0.55, -r * 0.55, r * 1.1, r * 1.1, r * 0.2); else { ctx.moveTo(0, -r * 0.7); ctx.lineTo(r * 0.75, r * 0.55); ctx.lineTo(-r * 0.75, r * 0.55); ctx.closePath(); } }
    else if (k === 'arch') { ctx.moveTo(-r * 0.6, r * 0.8); ctx.lineTo(-r * 0.6, 0); ctx.arc(0, 0, r * 0.6, Math.PI, 0); ctx.lineTo(r * 0.6, r * 0.8); ctx.closePath(); }
    else if (k === 'chevron') { ctx.moveTo(-r * 0.7, -r * 0.7); ctx.lineTo(0, -r * 0.7); ctx.lineTo(r * 0.7, 0); ctx.lineTo(0, r * 0.7); ctx.lineTo(-r * 0.7, r * 0.7); ctx.lineTo(0, 0); ctx.closePath(); }
    else if (k === 'wave') { ctx.lineWidth = r * 0.16; ctx.strokeStyle = ctx.fillStyle; ctx.moveTo(-r, 0); ctx.bezierCurveTo(-r * 0.4, -r * 0.8, r * 0.4, r * 0.8, r, 0); ctx.stroke(); ctx.beginPath(); }
    else ctx.arc(0, 0, r * 0.34, 0, 7);
    ctx.fill(); ctx.restore();
  }
  // Tone-on-tone pattern on its own layer: motifs punch holes in themselves.
  function pattern(ctx, k, W, H, step, color, alpha) {
    var m = ctx.getTransform(), c = document.createElement('canvas'); c.width = Math.ceil(W * m.a); c.height = Math.ceil(H * m.a);
    var x = c.getContext('2d'); x.scale(m.a, m.a); x.fillStyle = color;
    var straight = { gem: 1, arch: 1, chevron: 1, star: 1, plus: 1, wave: 1, dot: 1, drop: 1 }[k];
    for (var j = -1, n = 0; j * step * 0.86 < H + step; j++) for (var i = -1; i * step < W + step; i++, n++)
      motif(x, k, i * step + (j & 1 ? step / 2 : 0), j * step * 0.86 + step * 0.4, step * 0.27, straight ? 0 : ((i * 37 + j * 71) % 12) * 0.52);
    ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(c, 0, 0, W, H); ctx.restore();
  }
  function scallop(ctx, cx, cy, r, n, amp) { ctx.beginPath(); for (var i = 0; i <= 360; i++) { var a = i * Math.PI / 180, q = r * (1 - amp + amp * Math.abs(Math.cos(a * n / 2))); ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } ctx.closePath(); }
  function spikes(ctx, cx, cy, r, n, inner) { ctx.beginPath(); for (var i = 0; i < n * 2; i++) { var a = i * Math.PI / n, q = i % 2 ? r * inner : r; ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } ctx.closePath(); }
  function fill(ctx, W, H, a, b) { if (b) { var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); a = g; } ctx.fillStyle = a; ctx.fillRect(0, 0, W, H); }

  // A square's text column: brand, headline, name, price, code, address.
  function column(ctx, d, right, w, H, c, f) {
    brand(ctx, d, right, 105, 32, c.ink, { align: 'right', max: w });
    ctx.save(); ctx.font = F(f, 92); var two = ctx.measureText(d.hl).width > w * 1.25 && d.hl.indexOf(' ') > 0; ctx.restore();
    var y = 285;
    if (two) y = P(ctx, d.hl, right, 265, 82, c.head, w, 2, { f: f }); else T(ctx, d.hl, right, y, 92, c.head, { f: f, max: w });
    y = P(ctx, d.name, right, y + 95, 42, c.ink, w, 3);
    prices(ctx, d, right, y + 130, 84, c.price, c.ink, { max: w });
    if (d.coupon) code(ctx, d, right, y + 175, 28, c.ink, c.head, { max: w });
    if (d.domain) T(ctx, d.domain, right, H - 75, 26, c.ink, { f: 'sans5', alpha: 0.75, max: w });
  }

  // ---------------------------------------------------------------- layouts ---
  function stage(ctx, W, H, d, id) {
    var s = SCENES[id], im = d.scene, f = CATS[d.cat].font, floor, col = s.ink, center = { align: 'center' };
    ctx.fillStyle = s.dark ? '#222' : '#ddd'; ctx.fillRect(0, 0, W, H);
    if (!d.sq) {
      if (im) cover(ctx, im, im.naturalWidth, im.naturalHeight, 0, 0, W, H);
      floor = H * s.floor;
      // x: the text steps aside where something hangs in the picture
      var tx = s.x || W / 2, tm = s.max || 900;
      brand(ctx, d, tx, 178, 38, col, { max: tm });
      T(ctx, d.hl, tx, 338, 132, s.accent, { align: 'center', f: f, max: tm });
      var y = P(ctx, d.name, tx, 430, 52, col, tm - 40, 2, center);
      product(ctx, d, W / 2, floor, 690, Math.min(floor - y - 85, 880), { dark: s.dark });
      // Low stages leave less room: the address gives way to the code there.
      var by = Math.min(H - (d.coupon ? 145 : 130), Math.max(floor + 205, H - (d.coupon ? 235 : 175))), tight = d.coupon && by > H - 215;
      foot(ctx, W, H, s, by - 190);
      prices(ctx, d, W / 2, by, 112, col, col, { align: 'center', max: 900 });
      if (d.coupon) code(ctx, d, W / 2, by + 32, tight ? 33 : 36, col, s.accent, { align: 'center', max: 800 });
      if (d.domain && !tight) T(ctx, d.domain, W / 2, H - 52, 30, col, { align: 'center', f: 'sans5', alpha: 0.85, max: 800 });
    } else {
      if (im) {
        var iw = im.naturalWidth, ih = im.naturalHeight, top = Math.max(0, Math.min(ih - iw, s.floor * ih - 0.7 * iw));
        ctx.drawImage(im, 0, top, iw, iw, 0, 0, W, H); floor = (s.floor * ih - top) / iw * H;
      } else floor = H * 0.7;
      brand(ctx, d, W / 2, 70, 30, col, { max: 700 });
      T(ctx, d.hl, W / 2, 190, 96, s.accent, { align: 'center', f: f, max: 900 });
      product(ctx, d, W / 2, floor, 620, floor - 235, { dark: s.dark });
      foot(ctx, W, H, s, floor + 60);
      var cp = !!d.coupon;
      T(ctx, d.name, W / 2, cp ? 888 : 912, 40, col, { align: 'center', max: 900 });
      prices(ctx, d, W / 2, cp ? 970 : 1008, 78, col, col, { align: 'center', max: 800 });
      if (cp) code(ctx, d, W / 2, 996, 26, col, s.accent, { align: 'center', max: 700 });
    }
  }
  // Quiet the foot of a stage so the price can be read on any texture.
  function foot(ctx, W, H, s, from) {
    var c = s.dark ? '0,0,0' : '255,255,255', g = ctx.createLinearGradient(0, from, 0, H);
    g.addColorStop(0, 'rgba(' + c + ',0)'); g.addColorStop(0.45, 'rgba(' + c + ',' + (s.dark ? 0.34 : 0.42) + ')'); g.addColorStop(1, 'rgba(' + c + ',' + (s.dark ? 0.5 : 0.55) + ')');
    ctx.fillStyle = g; ctx.fillRect(0, from, W, H - from);
  }

  var G = {
    arch: function (ctx, W, H, d, p, f) {
      fill(ctx, W, H, p.soft);
      var arch = function (x, y, w, b, col) { var r = w / 2; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, b); ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, Math.PI, 0); ctx.lineTo(x + w, b); ctx.closePath(); ctx.fill(); };
      if (!d.sq) {
        arch(140, 455, 800, 1370, p.mid); arch(195, 510, 690, 1370, p.base);
        ctx.save(); ctx.fillStyle = p.accent; ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(W / 2, 855, 230, 0, 7); ctx.fill(); ctx.restore();
        ctx.fillStyle = p.deep; rr(ctx, 90, 1370, 900, 26, 13); ctx.fill();
        brand(ctx, d, W / 2, 180, 38, p.onSoft);
        T(ctx, d.hl, W / 2, 370, 138, p.pop, { align: 'center', f: f, max: 900 });
        product(ctx, d, W / 2, 1372, 640, 740, { dark: 1 });
        var y = P(ctx, d.name, W / 2, 1490, 54, p.onSoft, 880, 2, { align: 'center' });
        prices(ctx, d, W / 2, y + 125, 104, p.pop, p.onSoft, { align: 'center', max: 880 });
        code(ctx, d, W / 2, y + 165, 34, p.onSoft, p.pop, { align: 'center', max: 800 });
        if (d.domain) T(ctx, d.domain, W / 2, H - 55, 30, p.onSoft, { align: 'center', f: 'sans5', alpha: 0.75 });
      } else {
        arch(560, 90, 440, 940, p.mid); arch(594, 124, 372, 940, p.base);
        ctx.fillStyle = p.deep; rr(ctx, 535, 940, 490, 20, 10); ctx.fill();
        product(ctx, d, 780, 942, 430, 680, { dark: 1 });
        column(ctx, d, 510, 445, H, { ink: p.onSoft, head: p.pop, price: p.pop }, f);
      }
    },

    magazine: function (ctx, W, H, d, p, f) {
      fill(ctx, W, H, '#fbf9f5');
      ctx.strokeStyle = p.pop; ctx.lineWidth = 3; ctx.strokeRect(44, 44, W - 88, H - 88);
      if (!d.sq) {
        T(ctx, d.store, W / 2, 285, 170, p.deep, { align: 'center', f: 'display', max: 900 });
        ctx.fillStyle = p.pop; ctx.fillRect(90, 340, W - 180, 3);
        T(ctx, d.hl, W - 90, 402, 44, p.pop); if (d.domain) { ctx.save(); ctx.font = F('sans5', 30); ctx.restore(); T(ctx, d.domain, 90, 400, 30, p.onSoft, { align: 'left', f: 'sans5', max: 420 }); }
        ctx.fillStyle = p.soft; ctx.fillRect(90, 450, W - 180, 930);
        ctx.fillStyle = p.mid; ctx.fillRect(90, 1190, W - 180, 190);
        product(ctx, d, W / 2, 1300, 700, 800);
        var y = P(ctx, d.name, W - 90, 1505, 78, p.deep, W - 180, 2, { f: f });
        ctx.fillStyle = p.pop; ctx.fillRect(W - 90 - 120, y + 40, 120, 6);
        prices(ctx, d, W - 90, Math.min(y + 160, 1770), 92, p.pop, p.onSoft, { max: 560 });
        code(ctx, d, 90, Math.min(y + 90, 1700), 28, p.onSoft, p.pop, { align: 'left', max: 330 });
      } else {
        ctx.fillStyle = p.soft; ctx.fillRect(84, 84, 440, H - 168); ctx.fillStyle = p.mid; ctx.fillRect(84, 800, 440, 196);
        product(ctx, d, 304, 890, 400, 740);
        column(ctx, d, W - 90, 425, H, { ink: p.onSoft, head: p.pop, price: p.deep }, f);
      }
    },

    pattern: function (ctx, W, H, d, p, f) {
      fill(ctx, W, H, p.base); pattern(ctx, d.motif, W, H, d.sq ? 118 : 132, p.ink, 0.13);
      if (!d.sq) {
        brand(ctx, d, W / 2, 178, 38, p.ink);
        T(ctx, d.hl, W / 2, 360, 144, p.accent, { align: 'center', f: f, max: 920 });
        ctx.fillStyle = p.accent; scallop(ctx, W / 2, 880, 462, 20, 0.07); ctx.fill();
        ctx.fillStyle = p.soft; ctx.beginPath(); ctx.arc(W / 2, 880, 392, 0, 7); ctx.fill();
        product(ctx, d, W / 2, 895, 560, 650, { middle: 1 });
        ctx.fillStyle = p.deep; rr(ctx, 80, 1395, W - 160, d.coupon ? 385 : 310, 48); ctx.fill();
        var y = P(ctx, d.name, W / 2, 1490, 50, p.onDeep, 820, 2, { align: 'center' }); if (y < 1500) y += 25;
        prices(ctx, d, W / 2, y + 120, 98, p.accentDeep, p.onDeep, { align: 'center', max: 820 });
        code(ctx, d, W / 2, y + 150, 32, p.onDeep, p.accentDeep, { align: 'center', max: 780 });
        if (d.domain) T(ctx, d.domain, W / 2, H - 62, 30, p.ink, { align: 'center', f: 'sans5' });
      } else {
        ctx.fillStyle = p.deep; rr(ctx, 555, 55, 470, H - 110, 44); ctx.fill();
        ctx.fillStyle = p.accent; scallop(ctx, 290, 540, 268, 18, 0.07); ctx.fill();
        ctx.fillStyle = p.soft; ctx.beginPath(); ctx.arc(290, 540, 226, 0, 7); ctx.fill();
        product(ctx, d, 290, 545, 350, 400, { middle: 1 });
        column(ctx, d, 985, 390, H, { ink: p.onDeep, head: p.accentDeep, price: p.accentDeep }, f);
      }
    },

    poster: function (ctx, W, H, d, p, f) {
      fill(ctx, W, H, p.base, mix(p.base, p.deep, 0.35));
      // the headline as wide as the page, one word to a line when it's two
      var words = d.hl.split(' '), L = words.length === 2 ? words : words.length > 2 ? [words.slice(0, words.length - 1).join(' '), words[words.length - 1]] : [d.hl];
      var full = d.sq ? 520 : 960, cap = d.sq ? 190 : 265, y = d.sq ? 120 : 235, cx = d.sq ? 1020 : W / 2, al = d.sq ? 'right' : 'center';
      L.forEach(function (l, i) {
        ctx.save(); ctx.font = F(f, 100); ctx.direction = 'rtl'; var s = Math.min(cap, 100 * full / ctx.measureText(l).width); ctx.restore();
        y += s * 0.86; T(ctx, l, cx, y, s, i % 2 ? p.ink : p.accent, { align: al, f: f }); y += s * 0.24;
      });
      if (!d.sq) {
        brand(ctx, d, W / 2, 165, 38, p.ink);
        ctx.fillStyle = p.accent; ctx.beginPath(); ctx.ellipse(W / 2, 1455, 640, 200, 0, 0, 7); ctx.fill();
        ctx.fillStyle = p.deep; ctx.fillRect(0, 1530, W, H - 1530);
        ctx.fillStyle = p.accent; ctx.fillRect(0, 1455, W, 80);
        product(ctx, d, W / 2, 1450, 700, 1450 - Math.min(y + 5, 900), {});
        T(ctx, d.name, W / 2, 1514, 48, readable(p.deep, p.accent, 5), { align: 'center', max: 940 });
        prices(ctx, d, W / 2, 1680, 120, p.accentDeep, p.onDeep, { align: 'center', max: 940 });
        code(ctx, d, W / 2, 1722, 34, p.onDeep, p.accentDeep, { align: 'center', max: 800 });
        if (d.domain) T(ctx, d.domain, W / 2, H - 45, 30, p.onDeep, { align: 'center', f: 'sans5', alpha: 0.8 });
      } else {
        ctx.fillStyle = p.accent; ctx.beginPath(); ctx.arc(250, 560, 300, 0, 7); ctx.fill();
        ctx.fillStyle = p.deep; ctx.fillRect(0, 850, W, 230);
        product(ctx, d, 265, 900, 440, 740, {});
        brand(ctx, d, 1020, 80, 30, p.ink, { align: 'right', max: 480 });
        P(ctx, d.name, 1020, Math.min(y + 75, 770), 42, p.ink, 480, 2);
        prices(ctx, d, 1020, 960, 88, p.accentDeep, p.onDeep, { max: 500 });
        if (d.coupon) code(ctx, d, 1020, 992, 26, p.onDeep, p.accentDeep, { max: 480 });
        else if (d.domain) T(ctx, d.domain, 1020, 1030, 26, p.onDeep, { f: 'sans5', max: 480, alpha: 0.8 });
      }
    },

    burst: function (ctx, W, H, d, p, f) {
      fill(ctx, W, H, p.base);
      var cx = d.sq ? 300 : W / 2, cy = d.sq ? 560 : 960;
      ctx.fillStyle = mix(p.base, p.ink, 0.12);
      for (var i = 0; i < 18; i++) { var a = i * Math.PI / 9; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * 2200, cy + Math.sin(a) * 2200); ctx.lineTo(cx + Math.cos(a + 0.175) * 2200, cy + Math.sin(a + 0.175) * 2200); ctx.closePath(); ctx.fill(); }
      var stick = function (x, y, r, big, small) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(-0.14); ctx.fillStyle = 'rgba(0,0,0,.18)'; spikes(ctx, 6, 12, r, 16, 0.84); ctx.fill();
        ctx.fillStyle = p.accent; spikes(ctx, 0, 0, r, 16, 0.84); ctx.fill(); var ink = readable(p.deep, p.accent, 5);
        if (small) T(ctx, small, 0, -r * 0.2, r * 0.3, ink, { align: 'center', max: r * 1.2 });
        T(ctx, big, 0, small ? r * 0.36 : r * 0.13, small ? r * 0.56 : r * 0.42, ink, { align: 'center', f: 'black', max: r * 1.35 }); ctx.restore();
      };
      var off = d.off ? '\u2066' + d.off + '%\u2069' : null;
      if (!d.sq) {
        brand(ctx, d, W / 2, 178, 38, p.ink);
        T(ctx, d.hl, W / 2, 390, 176, p.ink, { align: 'center', f: f, max: 940 });
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, 940, 420, 0, 7); ctx.fill();
        ctx.strokeStyle = p.accent; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(cx, 940, 452, 0, 7); ctx.stroke();
        product(ctx, d, cx, 950, 600, 680, { middle: 1 });
        if (off) stick(890, 640, 165, off, 'خصم');
        ctx.save(); ctx.translate(W / 2, 1560); ctx.rotate(-0.035); ctx.fillStyle = p.deep; ctx.fillRect(-700, -130, 1400, 270); ctx.fillStyle = p.accent; ctx.fillRect(-700, 140, 1400, 12); ctx.fillRect(-700, -142, 1400, 12);
        T(ctx, d.name, 0, -48, 48, p.onDeep, { align: 'center', max: 940 }); prices(ctx, d, 0, 88, 112, p.accentDeep, p.onDeep, { align: 'center', max: 940 }); ctx.restore();
        code(ctx, d, W / 2, 1735, 34, p.ink, p.ink, { align: 'center', max: 800 });
        if (d.domain) T(ctx, d.domain, W / 2, H - 42, 30, p.ink, { align: 'center', f: 'sans5' });
      } else {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 262, 0, 7); ctx.fill(); ctx.strokeStyle = p.accent; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(cx, cy, 284, 0, 7); ctx.stroke();
        product(ctx, d, cx, cy + 5, 380, 430, { middle: 1 });
        if (off) stick(128, 300, 105, off, 'خصم');
        column(ctx, d, 1015, 400, H, { ink: p.ink, head: p.accent, price: p.accent }, f);
      }
    },

    ticket: function (ctx, W, H, d, p, f) {
      fill(ctx, W, H, p.base); pattern(ctx, d.motif, W, H, 150, p.ink, 0.09);
      var x = d.sq ? 55 : 85, y = d.sq ? 55 : 265, w = W - x * 2, h = d.sq ? H - 110 : 1470, cut = d.sq ? 0 : 1000;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 40 * ctx.getTransform().a; ctx.fillStyle = '#fffdf8';
      ctx.beginPath(); var r = 40, n = 34;
      if (!d.sq) { rr(ctx, x, y, w, h, r); ctx.fill(); ctx.restore(); ctx.fillStyle = p.base; [x, x + w].forEach(function (q) { ctx.beginPath(); ctx.arc(q, y + cut, n, 0, 7); ctx.fill(); }); }
      else { rr(ctx, x, y, w, h, r); ctx.fill(); ctx.restore(); ctx.fillStyle = p.base; [y, y + h].forEach(function (q) { ctx.beginPath(); ctx.arc(545, q, n, 0, 7); ctx.fill(); }); }
      ctx.save(); ctx.strokeStyle = p.pop; ctx.globalAlpha = 0.55; ctx.lineWidth = 4; ctx.setLineDash([16, 14]); ctx.beginPath();
      if (!d.sq) { ctx.moveTo(x + 60, y + cut); ctx.lineTo(x + w - 60, y + cut); } else { ctx.moveTo(545, y + 60); ctx.lineTo(545, y + h - 60); } ctx.stroke(); ctx.restore();
      if (!d.sq) {
        brand(ctx, d, W / 2, 180, 38, p.ink);
        T(ctx, d.hl, W / 2, y + 170, 140, p.pop, { align: 'center', f: f, max: 800 });
        ctx.fillStyle = p.soft; rr(ctx, x + 50, y + 230, w - 100, 700, 36); ctx.fill();
        product(ctx, d, W / 2, y + 880, 660, 610);
        T(ctx, d.name, W / 2, y + cut + 95, 46, p.onSoft, { align: 'center', max: 800 });
        prices(ctx, d, W / 2, y + cut + 205, 92, p.pop, p.onSoft, { align: 'center', max: 800 });
        if (d.coupon) bigCode(ctx, d, W / 2, y + cut + 255, 700, 160, p); else if (d.domain) T(ctx, d.domain, W / 2, y + cut + 340, 40, p.onSoft, { align: 'center', max: 760 });
        if (d.domain && d.coupon) T(ctx, d.domain, W / 2, H - 80, 32, p.ink, { align: 'center', f: 'sans5' });
      } else {
        ctx.fillStyle = p.soft; rr(ctx, x + 32, y + 32, 420, h - 64, 26); ctx.fill();
        product(ctx, d, x + 242, y + h - 120, 370, 700);
        var R = 985, cw = 400;
        brand(ctx, d, R, 135, 30, p.onSoft, { align: 'right', max: cw });
        T(ctx, d.hl, R, 290, 90, p.pop, { f: f, max: cw });
        var yy = P(ctx, d.name, R, 385, 40, p.onSoft, cw, 3);
        prices(ctx, d, R, yy + 125, 80, p.pop, p.onSoft, { max: cw });
        if (d.coupon) bigCode(ctx, d, R - cw / 2, 770, cw, 140, p);
        if (d.domain) T(ctx, d.domain, R, 975, 26, p.onSoft, { f: 'sans5', alpha: 0.8, max: cw });
      }
    },

    print: function (ctx, W, H, d, p, f) {
      fill(ctx, W, H, p.mid, p.soft); pattern(ctx, d.motif, W, H, 210, p.base, 0.1);
      var sheet = function (cx, cy, w, h, rot) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 50 * ctx.getTransform().a; ctx.shadowOffsetY = 18 * ctx.getTransform().a; ctx.fillStyle = '#fffefb'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.restore();
        var iw = w - 60, ih = h - 60 - w * 0.17, ix = -iw / 2, iy = -h / 2 + 30;
        var g = ctx.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, mix(p.base, '#ffffff', 0.32)); g.addColorStop(1, p.base); ctx.fillStyle = g; ctx.fillRect(ix, iy, iw, ih);
        if (d.item && d.item.kind === 'photo') {
          var q = d.item, s = Math.min(iw / q.w, ih / q.h); ctx.drawImage(q.src, -q.w * s / 2, iy + (ih - q.h * s) / 2, q.w * s, q.h * s);
        } else {
          ctx.fillStyle = mix(p.base, p.deep, 0.45); ctx.fillRect(ix, iy + ih * 0.8, iw, ih * 0.2);
          product(ctx, d, 0, iy + ih * 0.91, iw * 0.84, ih * 0.82, { dark: 1 });
        }
        T(ctx, d.name, 0, h / 2 - w * 0.075, w * 0.058, '#2b2622', { align: 'center', max: iw * 0.96 });
        ctx.fillStyle = rgba(p.accent, 0.82); ctx.save(); ctx.translate(0, -h / 2); ctx.rotate(0.05); ctx.fillRect(-w * 0.15, -26, w * 0.3, 54); ctx.restore();
        ctx.restore();
      };
      var note = function (cx, cy, w, h, rot) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 30 * ctx.getTransform().a; ctx.shadowOffsetY = 10 * ctx.getTransform().a;
        ctx.fillStyle = p.deep; rr(ctx, -w / 2, -h / 2, w, h, 26); ctx.fill(); ctx.shadowColor = 'transparent';
        prices(ctx, d, 0, h * 0.12, h * 0.42, p.accentDeep, p.onDeep, { align: 'center', max: w * 0.86 }); ctx.restore();
      };
      if (!d.sq) {
        brand(ctx, d, W / 2, 178, 38, p.onSoft);
        T(ctx, d.hl, W / 2, 365, 140, readable(p.pop, p.mid, 4), { align: 'center', f: f, max: 920 });
        sheet(W / 2, 955, 800, 1000, -0.045);
        note(W / 2 + 60, 1530, 640, 190, 0.035);
        code(ctx, d, W / 2, 1672, 36, p.onSoft, p.onSoft, { align: 'center', max: 800 });
        if (d.domain) T(ctx, d.domain, W / 2, H - 70, 32, p.onSoft, { align: 'center', f: 'sans5' });
      } else {
        sheet(295, 540, 480, 720, -0.045);
        brand(ctx, d, 1010, 110, 32, p.onSoft, { align: 'right', max: 420 });
        ctx.save(); ctx.font = F(f, 92); ctx.restore();
        var y = P(ctx, d.hl, 1010, 330, 92, readable(p.pop, p.mid, 4), 430, 2, { f: f });
        note(790, y + 190, 420, 160, 0.035);
        code(ctx, d, 1010, y + 320, 30, p.onSoft, p.onSoft, { max: 420 });
        if (d.domain) T(ctx, d.domain, 1010, H - 75, 28, p.onSoft, { f: 'sans5', max: 420 });
      }
    },

    // The merchant's own photo, edge to edge. It's shown whole on top of a
    // blurred copy when its shape doesn't fit the page.
    full: function (ctx, W, H, d, p, f) {
      var q = d.item; fill(ctx, W, H, p.deep);
      if (q) {
        var t = document.createElement('canvas'); t.width = 24; t.height = Math.round(24 * H / W); var tx = t.getContext('2d');
        cover(tx, q.src, q.w, q.h, 0, 0, t.width, t.height); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(t, 0, 0, W, H);
        ctx.fillStyle = rgba(p.deep, 0.35); ctx.fillRect(0, 0, W, H);
        var s = Math.min(W / q.w, (d.sq ? H : H * 0.72) / q.h), w = q.w * s, h = q.h * s; ctx.drawImage(q.src, (W - w) / 2, d.sq ? (H - h) / 2 : Math.max(0, 330 + (930 - h) / 2), w, h);
      }
      var g = ctx.createLinearGradient(0, 0, 0, H), dk = rgba(p.deep, 0.94);
      g.addColorStop(0, rgba(p.deep, 0.8)); g.addColorStop(d.sq ? 0.24 : 0.24, rgba(p.deep, 0)); g.addColorStop(d.sq ? 0.5 : 0.55, rgba(p.deep, 0)); g.addColorStop(d.sq ? 0.78 : 0.76, dk); g.addColorStop(1, dk);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (!d.sq) {
        brand(ctx, d, W / 2, 178, 38, '#fff');
        T(ctx, d.hl, W - 80, 1450, 136, p.accentDeep, { f: f, max: 920 });
        var y = P(ctx, d.name, W - 80, 1540, 54, '#fff', 920, 2);
        prices(ctx, d, W - 80, y + 125, 104, '#fff', '#fff', { max: 900 });
        code(ctx, d, W - 80, y + 158, 32, '#fff', p.accentDeep, { max: 700 });
        if (d.domain) T(ctx, d.domain, 80, H - 62, 30, '#fff', { align: 'left', f: 'sans5', alpha: 0.85, max: 420 });
      } else {
        brand(ctx, d, W - 60, 85, 32, '#fff', { align: 'right' });
        T(ctx, d.hl, W - 60, 845, 96, p.accentDeep, { f: f, max: 620 });
        T(ctx, d.name, W - 60, 915, 42, '#fff', { max: 620 });
        prices(ctx, d, W - 60, 1015, 78, '#fff', '#fff', { max: 560 });
        code(ctx, d, 60, 955, 26, '#fff', p.accentDeep, { align: 'left', max: 340 });
      }
    }
  };
  function bigCode(ctx, d, cx, y, w, h, p) {
    ctx.fillStyle = p.deep; rr(ctx, cx - w / 2, y, w, h, 26); ctx.fill();
    T(ctx, 'كود الخصم', cx, y + h * 0.3, h * 0.19, p.onDeep, { align: 'center' });
    ctx.save(); ctx.direction = 'ltr'; ctx.textAlign = 'center'; ctx.fillStyle = p.accentDeep; var s = h * 0.46; ctx.font = F('black', s);
    var m = ctx.measureText(d.coupon).width; if (m > w * 0.86) ctx.font = F('black', s * w * 0.86 / m); ctx.fillText(d.coupon, cx, y + h * 0.78); ctx.restore();
  }

  // -------------------------------------------------------------- load, draw ---
  var sceneP = {};
  function scene(id, small) {
    var u = '/salla/scenes/' + id + (small ? '-s' : '') + '.webp';
    // A dropped request is tried again: without its stage the design is bare.
    return sceneP[u] || (sceneP[u] = new Promise(function (ok) {
      (function go(left) {
        var i = new Image();
        i.onload = function () { ok(i); };
        i.onerror = function () { if (left) setTimeout(go, 500, left - 1); else { delete sceneP[u]; ok(null); } };
        i.src = u;
      })(3);
    }));
  }
  function load(style, d, small) {
    var p = style.split(':'), need = [face('sans5'), face('sans7'), face('black'), face('display'), face(CATS[d.cat].font)];
    return Promise.all(need.concat(p[0] === 'scene' ? scene(p[1], small) : null)).then(function (r) { return r[r.length - 1]; });
  }
  function draw(ctx, style, d) {
    var p = style.split(':'), W = 1080, H = d.sq ? 1080 : 1920;
    d.motif = (OCCS[d.occ] && OCCS[d.occ].motif) || CATS[d.cat].motif;
    if (p[0] === 'scene') stage(ctx, W, H, d, p[1]); else G[p[1]](ctx, W, H, d, palette(d.pair), CATS[d.cat].font);
  }

  root.BT = { CATS: CATS, detect: detect, prepare: prepare, styles: styles, label: label, palettes: palettes, palette: palette, logoColor: logoColor, load: load, draw: draw };
})(window);
