import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const publicDir = path.resolve(process.cwd(), 'public');
const logoPath = path.join(publicDir, 'logo.png');

if (!fs.existsSync(logoPath)) {
  throw new Error(`No se encontró el logotipo maestro en ${logoPath}`);
}

const logoBuffer = fs.readFileSync(logoPath);

async function generate() {
  // Favicon 32x32
  await sharp(logoBuffer)
    .resize(32, 32, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, 'favicon-32x32.png'));

  // Iconos PWA estándar 192x192 y 512x512
  await sharp(logoBuffer)
    .resize(192, 192, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, 'pwa-192x192.png'));

  await sharp(logoBuffer)
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, 'pwa-512x512.png'));

  // Apple Touch Icon (180x180) sobre pergamino cálido
  const appleInner = await sharp(logoBuffer)
    .resize(156, 156, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 180,
      height: 180,
      channels: 4,
      background: { r: 244, g: 239, b: 230, alpha: 1 },
    },
  })
    .composite([{ input: appleInner, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));

  // Icono maskable 512x512 con margen seguro sobre pergamino cálido #F4EFE6
  const innerIcon = await sharp(logoBuffer)
    .resize(400, 400, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 244, g: 239, b: 230, alpha: 1 },
    },
  })
    .composite([{ input: innerIcon, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, 'pwa-maskable-512x512.png'));

  console.log('Iconos PWA generados correctamente en public/ a partir de logo.png.');
}

generate().catch((err) => {
  console.error('Error generando iconos PWA:', err);
  process.exit(1);
});
