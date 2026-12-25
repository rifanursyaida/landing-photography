// Dipakai saat foto diakses di luar halaman (tab baru, wget, pengunduh): kirim 240p + watermark.
const path = require('path'), sharp = require('sharp');
const ROOT = path.join(process.cwd(), 'public', 'assets');

module.exports = async (req, res) => {
  const name = new URL(req.url, 'http://x').searchParams.get('f') || '';
  const file = path.resolve(ROOT, name);
  if (name.includes('\0') || !file.startsWith(ROOT + path.sep) || !/\.(webp|jpe?g|png)$/i.test(file)) {
    res.statusCode = 400; return res.end('Permintaan tidak valid');
  }
  try {
    const { data, info } = await sharp(file).rotate()
      .resize(240, 240, { fit: 'outside', withoutEnlargement: true }).toBuffer({ resolveWithObject: true });
    const wm = await sharp(path.join(process.cwd(), 'api', '_wm.png'))
      .resize(Math.min(info.width, 150), Math.min(info.height, 80), { fit: 'inside' }).toBuffer();
    const out = await sharp(data).composite([{ input: wm, tile: true }]).jpeg({ quality: 55 }).toBuffer();
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Content-Disposition', 'inline; filename="muafi-as-pratinjau.jpg"');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=86400');
    res.end(out);
  } catch {
    res.statusCode = 404; res.end('Foto tidak ditemukan');
  }
};
