// Perlindungan foto: tampil bersih; versi 240p ber-watermark hanya muncul saat ada percobaan mengambil.
// Ini penghalang di browser, bukan jaminan: screenshot dan DevTools tidak bisa dicegah.
(() => {
  const SEL = 'img[src*="assets/"]', TEKS = '© MUAP · with SAMSUNG Galaxy S23 Ultra';
  const BURAM_SAAT_PINDAH_JENDELA = true; // ubah ke false bila mengganggu
  const root = document.documentElement;
  const style = document.createElement('style');
  style.textContent = `${SEL}{-webkit-user-drag:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#shield{position:fixed;z-index:2147483647;display:none;margin:0}
html.buram ${SEL}{filter:blur(30px)!important}
@media print{${SEL},#shield{visibility:hidden!important}}`;
  document.head.append(style);

  const shield = Object.assign(document.createElement('canvas'), { id: 'shield', title: 'Foto dilindungi hak cipta' });
  const hide = () => { shield.style.display = 'none'; };
  const photoAt = e => document.elementsFromPoint(e.clientX, e.clientY).find(el => el.matches(SEL));

  function show(img) {
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w) return;
    const s = Math.min(1, 240 / Math.min(w, h));
    const W = shield.width = Math.round(w * s), H = shield.height = Math.round(h * s);
    const c = shield.getContext('2d');
    c.drawImage(img, 0, 0, W, H);
    Object.assign(c, { font: 'bold 13px sans-serif', lineWidth: 2, strokeStyle: 'rgba(0,0,0,.45)', fillStyle: 'rgba(255,255,255,.7)' });
    c.rotate(-Math.PI / 7);
    const step = c.measureText(TEKS).width + 30;
    for (let y = 16; y < W + H; y += 44)
      for (let x = -H - (y % step); x < W; x += step) { c.strokeText(TEKS, x, y); c.fillText(TEKS, x, y); }
    const r = img.getBoundingClientRect(), css = getComputedStyle(img);
    Object.assign(shield.style, {
      display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px',
      objectFit: css.objectFit, objectPosition: css.objectPosition, borderRadius: css.borderRadius
    });
    document.body.append(shield);
  }

  const on = (type, fn) => document.addEventListener(type, fn, true);
  on('mousedown', e => {
    if (e.button !== 2) return hide();
    const img = photoAt(e);
    if (img) show(img);
  });
  on('contextmenu', e => {
    const img = photoAt(e);
    if (img) { e.preventDefault(); show(img); }
  });
  on('dragstart', e => { if (e.target.matches?.(SEL) || e.target.querySelector?.(SEL)) e.preventDefault(); });
  on('copy', e => {
    const sel = getSelection();
    if (![...document.querySelectorAll(SEL)].some(img => sel.containsNode(img, true))) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', String(sel)); // teks tetap tersalin, foto tidak
  });
  let timer;
  on('keydown', e => {
    hide();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') e.preventDefault();
  });
  on('keyup', e => {
    if (e.key !== 'PrintScreen') return;
    root.classList.add('buram');
    clearTimeout(timer);
    timer = setTimeout(() => root.classList.remove('buram'), 3000);
    navigator.clipboard?.writeText(TEKS).catch(() => {}); // timpa hasil PrtScn di clipboard
  });
  addEventListener('scroll', hide, true);
  if (BURAM_SAAT_PINDAH_JENDELA) {
    addEventListener('blur', () => root.classList.add('buram'));
    addEventListener('focus', () => root.classList.remove('buram'));
    document.addEventListener('visibilitychange', () => root.classList.toggle('buram', document.hidden));
  }
})();

// Watermark bergerak di atas gambar yang dibuka lewat klik (lightbox galeri dan preview Pasca Produksi).
(() => {
  const PREVIEW = '#lb-img, #preview-image';
  const wm = new Image();
  wm.src = 'assets/watermark.webp';
  wm.alt = '';
  wm.style.cssText = 'position:fixed;z-index:2147483646;pointer-events:none;opacity:.45;display:none;margin:0';
  document.body.append(wm);

  function gerak(waktu) {
    const img = [...document.querySelectorAll(PREVIEW)].find(i =>
      i.naturalWidth && i.getClientRects().length &&
      (!i.checkVisibility || i.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })));
    wm.style.display = img && wm.naturalWidth ? 'block' : 'none';
    if (img && wm.naturalWidth) {
      const r = img.getBoundingClientRect();
      let w = r.width, h = r.height;
      if (getComputedStyle(img).objectFit === 'contain') { // area gambar asli, tanpa ruang kosong
        const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
        w = img.naturalWidth * s; h = img.naturalHeight * s;
      }
      const rasio = wm.naturalWidth / wm.naturalHeight;
      const tinggi = Math.min(h * 0.75, w * 0.3 / rasio); // 10% tinggi gambar
      const lebar = tinggi * rasio;
      const geser = Math.sin(waktu / 900) * (w - lebar) / 2 * 0.8; // 0.8: tidak sampai mentok
      wm.style.width = lebar + 'px';
      wm.style.height = tinggi + 'px';
      wm.style.left = r.left + r.width / 2 - lebar / 2 + geser + 'px';
      wm.style.top = r.top + r.height / 2 - tinggi / 2 + 'px';
    }
    requestAnimationFrame(gerak);
  }
  requestAnimationFrame(gerak);
})();