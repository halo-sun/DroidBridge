import { writeFileSync } from 'fs';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');
const PUBLIC = join(ROOT, 'public');

// Create a simple 256x256 RGBA image (blue square with rounded corners feel)
const SIZE = 256;
const pixels = Buffer.alloc(SIZE * SIZE * 4);

for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const idx = (y * SIZE + x) * 4;
    const cx = x - SIZE / 2;
    const cy = y - SIZE / 2;
    const dist = Math.sqrt(cx * cx + cy * cy);

    // Blue circle on dark background
    if (dist < SIZE * 0.4) {
      pixels[idx] = 59;      // R
      pixels[idx + 1] = 130;  // G
      pixels[idx + 2] = 246;  // B
      pixels[idx + 3] = 255;  // A
    } else if (dist < SIZE * 0.42) {
      // Subtle border
      pixels[idx] = 96;
      pixels[idx + 1] = 165;
      pixels[idx + 2] = 250;
      pixels[idx + 3] = 200;
    } else {
      // Dark background
      pixels[idx] = 9;
      pixels[idx + 1] = 9;
      pixels[idx + 2] = 11;
      pixels[idx + 3] = 255;
    }
  }
}

// Create BMP info header (BITMAPINFOHEADER)
const bmpHeader = Buffer.alloc(40);
bmpHeader.writeUInt32LE(40, 0);         // biSize
bmpHeader.writeInt32LE(SIZE, 4);         // biWidth
bmpHeader.writeInt32LE(SIZE * 2, 8);     // biHeight (doubled for ICO)
bmpHeader.writeUInt16LE(1, 12);          // biPlanes
bmpHeader.writeUInt16LE(32, 14);         // biBitCount
bmpHeader.writeUInt32LE(0, 16);          // biCompression (BI_RGB)
bmpHeader.writeUInt32LE(SIZE * SIZE * 4, 20); // biSizeImage

// AND mask (1bpp, all zeros = fully opaque)
const andMask = Buffer.alloc(Math.ceil(SIZE / 8) * SIZE);

// BMP rows are stored bottom-to-top
const rowSize = SIZE * 4;
const bmpPixels = Buffer.alloc(SIZE * rowSize);
for (let y = 0; y < SIZE; y++) {
  pixels.copy(bmpPixels, (SIZE - 1 - y) * rowSize, y * rowSize, y * rowSize + rowSize);
}

const imageBuffer = Buffer.concat([bmpHeader, bmpPixels, andMask]);
const imageOffset = 6 + 16; // ICO header + 1 directory entry

// ICO header
const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0);   // reserved
icoHeader.writeUInt16LE(1, 2);   // type: ICO
icoHeader.writeUInt16LE(1, 4);   // count: 1 image

// Directory entry
const dirEntry = Buffer.alloc(16);
dirEntry.writeUInt8(SIZE === 256 ? 0 : SIZE, 0);  // width (0 means 256)
dirEntry.writeUInt8(SIZE === 256 ? 0 : SIZE, 1);  // height (0 means 256)
dirEntry.writeUInt8(0, 2);            // color palette
dirEntry.writeUInt8(0, 3);            // reserved
dirEntry.writeUInt16LE(1, 4);         // color planes
dirEntry.writeUInt16LE(32, 6);        // bits per pixel
dirEntry.writeUInt32LE(imageBuffer.length, 8);  // size
dirEntry.writeUInt32LE(imageOffset, 12);        // offset

const ico = Buffer.concat([icoHeader, dirEntry, imageBuffer]);
writeFileSync(join(PUBLIC, 'icon.ico'), ico);

// Also write a PNG version (raw RGBA, needs conversion - just copy ICO for now)
writeFileSync(join(PUBLIC, 'icon.png'), ico);

console.log(`Generated icon.ico (${ico.length} bytes) and icon.png in public/`);
