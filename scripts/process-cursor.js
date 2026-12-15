const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

// CRC32 table
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const toCrc = Buffer.concat([typeBuf, data]);
  const crc = crc32(toCrc);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc, 0);

  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function decodePng(filePath) {
  const buf = fs.readFileSync(filePath);
  let pos = 8;
  let width, height;
  const idats = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    if (type === 'IHDR') {
      width = buf.readUInt32BE(pos + 8);
      height = buf.readUInt32BE(pos + 12);
    } else if (type === 'IDAT') {
      idats.push(buf.slice(pos + 8, pos + 8 + len));
    }
    pos += 8 + len + 4;
  }
  const decomp = zlib.inflateSync(Buffer.concat(idats));
  const rowBytes = 1 + width * 4;
  const raw = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    const filter = decomp[y * rowBytes];
    const srcRow = y * rowBytes + 1;
    const dstRow = y * width * 4;
    for (let x = 0; x < width * 4; x++) {
      let val = decomp[srcRow + x];
      if (filter === 1) raw[dstRow + x] = (val + (x >= 4 ? raw[dstRow + x - 4] : 0)) & 0xff;
      else if (filter === 2) raw[dstRow + x] = (val + (y > 0 ? raw[(y - 1) * width * 4 + x] : 0)) & 0xff;
      else if (filter === 3) raw[dstRow + x] = (val + Math.floor(((x >= 4 ? raw[dstRow + x - 4] : 0) + (y > 0 ? raw[(y - 1) * width * 4 + x] : 0)) / 2)) & 0xff;
      else if (filter === 4) {
        const a = x >= 4 ? raw[dstRow + x - 4] : 0;
        const b = y > 0 ? raw[(y - 1) * width * 4 + x] : 0;
        const c = (x >= 4 && y > 0) ? raw[(y - 1) * width * 4 + x - 4] : 0;
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        let pr = a;
        if (pb < pa && pb < pc) pr = b;
        else if (pc < pa) pr = c;
        raw[dstRow + x] = (val + pr) & 0xff;
      } else raw[dstRow + x] = val;
    }
  }
  return { width, height, raw };
}

function encodePng(width, height, rawRgba) {
  const rowBytes = 1 + width * 4;
  const scanlines = Buffer.alloc(height * rowBytes);
  for (let y = 0; y < height; y++) {
    scanlines[y * rowBytes] = 0; // Filter None
    rawRgba.copy(scanlines, y * rowBytes + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(scanlines, { level: 9 });

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;  // bit depth
  ihdrData[9] = 6;  // RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  const ihdrChunk = makeChunk('IHDR', ihdrData);
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

module.exports = { decodePng, encodePng };
