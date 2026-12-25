// Dijalankan Vercel saat deploy: salin situs ke public/, foto dibatasi sisi pendek 720 px.
// File asli di repo tidak diubah. Foto dengan sisi pendek <= 720 px disalin apa adanya.
const fs = require('fs'), path = require('path'), sharp = require('sharp');
const SKIP = new Set(['public', 'node_modules', 'api', 'build.js', 'package.json', 'package-lock.json', 'vercel.json', 'PANDUAN.md']);

async function walk(dir) {
  for (const e of fs.readdirSync(dir || '.', { withFileTypes: true })) {
    if (e.name.startsWith('.') || (!dir && SKIP.has(e.name))) continue;
    const src = path.join(dir, e.name), out = path.join('public', src);
    if (e.isDirectory()) { await walk(src); continue; }
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const photo = src.startsWith('assets' + path.sep) && /\.(webp|jpe?g|png)$/i.test(src);
    const m = photo ? await sharp(src).metadata() : null;
    if (!photo || Math.min(m.width, m.height) <= 720) { fs.copyFileSync(src, out); continue; }
    await sharp(src).rotate().resize(720, 720, { fit: 'outside' })
      .keepMetadata().withExifMerge({ IFD0: { Copyright: 'Copyright MUAFI AS', Artist: 'MUAFI AS' } })
      .toFormat(m.format, m.format === 'png' ? {} : { quality: 82 }).toFile(out);
  }
}
fs.rmSync('public', { recursive: true, force: true });
walk('').catch(e => { console.error(e); process.exit(1); });
