// Raster exports use the same trace as the interface. The small mark is fitted to a 16px grid.
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const icons = new URL('../public/icons/', import.meta.url);
const master = await readFile(new URL('fold-leaf-v1.svg', icons), 'utf8');
const favicon = await readFile(new URL('fold-leaf-tab-v1.svg', icons), 'utf8');
const maskable = master.replace('<g id="book">', '<g id="book" transform="translate(627 627) scale(.78) translate(-627 -627)">');

async function exportIcon(source, size, name) {
  const png = await sharp(Buffer.from(source), { density: 144 })
    .resize(size, size).png({ palette: true, colours: 96, dither: 0 }).toBuffer();
  await writeFile(new URL(name, icons), png);
}

for (const size of [192, 512]) {
  await exportIcon(master, size, `fold-leaf-v1-${size}.png`);
  await exportIcon(maskable, size, `fold-leaf-maskable-v1-${size}.png`);
}
await exportIcon(master, 180, 'fold-leaf-apple-v1-180.png');
for (const size of [16, 32]) {
  await exportIcon(favicon, size, `fold-leaf-tab-v1-${size}.png`);
}

// Keep clients that still request the previous filenames on the same identity.
for (const [current, legacy] of [
  ['fold-leaf-v1-192.png', 'icon-192.png'],
  ['fold-leaf-v1-512.png', 'icon-512.png'],
  ['fold-leaf-maskable-v1-512.png', 'icon-maskable-512.png'],
  ['fold-leaf-tab-v1.svg', '../favicon.svg'],
]) {
  await copyFile(new URL(current, icons), new URL(legacy, icons));
}
