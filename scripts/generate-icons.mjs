import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const publicDir = path.resolve(process.cwd(), 'public');
const svgPath = path.join(publicDir, 'icon.svg');

if (!fs.existsSync(svgPath)) {
  throw new Error(`No se encontró el icono maestro en ${svgPath}`);
}

const svgBuffer = fs.readFileSync(svgPath);

async function generate() {
  // Iconos estándar 192x192 y 512x512
  await sharp(svgBuffer, { density: 300 })
    .resize(192, 192)
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, 'pwa-192x192.png'));

  await sharp(svgBuffer, { density: 300 })
    .resize(512, 512)
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, 'pwa-512x512.png'));

  // Apple Touch Icon (180x180)
  await sharp(svgBuffer, { density: 300 })
    .resize(180, 180)
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));

  // Icono maskable 512x512 con margen seguro del ~14%
  const innerIcon = await sharp(svgBuffer, { density: 300 })
    .resize(392, 392)
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: 512,
      height: 512,
      channels: 4,
      background: { r: 49, g: 46, b: 129, alpha: 1 },
    },
  })
    .composite([{ input: innerIcon, gravity: 'center' }])
    .png({ compressionLevel: 9 })
    .toFile(path.join(publicDir, 'pwa-maskable-512x512.png'));

  console.log('Iconos PWA generados correctamente en public/.');
}

generate().catch((err) => {
  console.error('Error generando iconos PWA:', err);
  process.exit(1);
});
