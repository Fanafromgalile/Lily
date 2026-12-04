import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    table[n] = c;
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = data.length;
  const chunk = Buffer.alloc(12 + len);
  chunk.writeUInt32BE(len, 0);
  chunk.write(type, 4, 4, 'ascii');
  data.copy(chunk, 8);
  const typeAndData = chunk.subarray(4, 8 + len);
  chunk.writeUInt32BE(crc32(typeAndData), 8 + len);
  return chunk;
}

function createPng(size, isMaskable = false) {
  const width = size;
  const height = size;

  // Raw image data with 1 filter byte per row (RGBA = 4 bytes per pixel)
  const rowStride = width * 4;
  const rawData = Buffer.alloc(height * (rowStride + 1));

  const cx = width / 2;
  const cy = height / 2;
  const rBg = isMaskable ? width / 2 : width * 0.46; // maskable has full bleed

  for (let y = 0; y < height; y++) {
    const rowOffset = y * (rowStride + 1);
    rawData[rowOffset] = 0; // Filter byte 0 (None)

    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;

      // Coordinate relative to center
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Colors:
      // Dark slate background: #0b0f19 (11, 15, 25) to #1e293b (30, 41, 59)
      const gradRatio = (x + y) / (width + height);
      let r = Math.round(11 + 25 * gradRatio);
      let g = Math.round(15 + 35 * gradRatio);
      let b = Math.round(25 + 50 * gradRatio);
      let a = 255;

      // Android Robot Dome Head
      // Head center ~ cy - size * 0.08, width ~ size * 0.44
      const headCy = cy - size * 0.05;
      const headRadius = size * 0.22;
      const inHeadDome = (dist <= headRadius && dy < headRadius * 0.3);

      // Body: rounded box
      const bodyTop = cy + size * 0.02;
      const bodyBottom = cy + size * 0.26;
      const bodyLeft = cx - size * 0.20;
      const bodyRight = cx + size * 0.20;
      const inBody = (x >= bodyLeft && x <= bodyRight && y >= bodyTop && y <= bodyBottom);

      // Eyes
      const eyeLeftDist = Math.hypot(x - (cx - size * 0.09), y - (cy - size * 0.09));
      const eyeRightDist = Math.hypot(x - (cx + size * 0.09), y - (cy - size * 0.09));
      const eyeRadius = size * 0.035;
      const pupilRadius = size * 0.016;

      // Antennae
      const antLeftDist = Math.hypot(x - (cx - size * 0.12), y - (cy - size * 0.26));
      const antRightDist = Math.hypot(x - (cx + size * 0.12), y - (cy - size * 0.26));

      // AI Core Center Star
      const coreDist = Math.hypot(dx, y - (cy + size * 0.14));

      if (eyeLeftDist <= pupilRadius) {
        // Pink pupil
        r = 251; g = 113; b = 133; a = 255;
      } else if (eyeRightDist <= pupilRadius) {
        // Cyan pupil
        r = 56; g = 189; b = 248; a = 255;
      } else if (eyeLeftDist <= eyeRadius || eyeRightDist <= eyeRadius) {
        // Eye socket
        r = 11; g = 15; b = 25; a = 255;
      } else if (coreDist <= size * 0.065) {
        // AI glowing core
        r = 255; g = 255; b = 255; a = 255;
      } else if (inHeadDome || inBody) {
        // Lily pink to purple gradient
        const vertRatio = (y - (cy - size * 0.25)) / (size * 0.55);
        r = Math.round(244 - 60 * vertRatio);
        g = Math.round(114 - 15 * vertRatio);
        b = Math.round(182 + 60 * vertRatio);
        a = 255;
      } else if (antLeftDist <= size * 0.022 || antRightDist <= size * 0.022) {
        r = 251; g = 113; b = 133; a = 255;
      } else if (dist <= rBg) {
        // Outer glow rim
        if (dist >= rBg - 4) {
          r = 244; g = 114; b = 182; a = 255;
        }
      } else if (!isMaskable) {
        // Transparent outside rounded icon
        a = 0;
      }

      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8 bits per channel
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // Deflate
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // Interlace

  const idatData = zlib.deflateSync(rawData);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idatData),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), createPng(192, false));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), createPng(512, false));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), createPng(512, true));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), createPng(180, false));

console.log('Successfully generated all PWA PNG icons in /public!');
