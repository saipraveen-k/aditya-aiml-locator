const fs = require('fs');
const { decodePng, encodePng } = require('./process-cursor.js');

const { width, height, raw } = decodePng('public/aditya-cursor.png');
const cx = 113.5, cy = 115.0;

// Create output RGBA buffer
const out = Buffer.alloc(width * height * 4);

let blueCount = 0;
let rayCount = 0;

for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const idx = (y * width + x) * 4;
    const r = raw[idx], g = raw[idx+1], b = raw[idx+2];
    const dist = Math.hypot(x - cx, y - cy);

    let alpha = 0;
    let outR = 0, outG = 0, outB = 0;

    if (dist <= 30) {
      // --- Central Aditya "A" Symbol ---
      const L = 0.299 * r + 0.587 * g + 0.114 * b;
      // In blue A: b > r - 10 and L < 235
      if (b > r - 10 && L < 238) {
        // Matting against white:
        alpha = Math.min(1, Math.max(0, (238 - L) / (238 - 65)));
        
        // Metallic 3D Gold Shading for "A":
        // Vertical gradient: y from 95 (apex) to 135 (feet)
        const yNorm = Math.min(1, Math.max(0, (y - 95) / 40));
        
        // Specular apex highlight: #FFF3B0 (255, 243, 176)
        // Mid-body royal gold: #D4AF37 (212, 175, 55)
        // Base/feet deep gold: #9A6A15 (154, 106, 21)
        let goldR, goldG, goldB;
        if (yNorm < 0.35) {
          const t = yNorm / 0.35;
          goldR = Math.round(255 * (1 - t) + 225 * t);
          goldG = Math.round(240 * (1 - t) + 185 * t);
          goldB = Math.round(160 * (1 - t) + 60 * t);
        } else {
          const t = (yNorm - 0.35) / 0.65;
          goldR = Math.round(225 * (1 - t) + 175 * t);
          goldG = Math.round(185 * (1 - t) + 120 * t);
          goldB = Math.round(60 * (1 - t) + 20 * t);
        }

        // Inner edge highlight contrast
        const coreFactor = Math.min(1, Math.max(0, (180 - L) / 100));
        outR = goldR;
        outG = goldG;
        outB = goldB;

        if (alpha > 0.03) {
          blueCount++;
        }
      }
    } else if (dist <= 120) {
      // --- Outer Swirling Rays and Orbiting Solar Dots ---
      const S = r - (g + b) / 2;
      // True orange flame/dot has high S and r > g + 15
      if (S > 18 && r > g + 15) {
        alpha = Math.min(1, Math.max(0, (S - 18) / (62 - 18)));
        
        // Radiant Sunburst Gold Shading for Rays:
        // Radial progress from center (dist: 30 -> 120)
        const rNorm = (dist - 30) / 90;
        
        // Inner roots (warm amber gold): #D97706 (217, 119, 6)
        // Mid rays (Aditya imperial gold): #F59E0B (245, 158, 11) / #D4AF37 (212, 175, 55)
        // Outer tips and solar sparks (brilliant celestial gold): #FDE047 (253, 224, 71)
        let rayR, rayG, rayB;
        if (rNorm < 0.45) {
          const t = rNorm / 0.45;
          rayR = Math.round(220 * (1 - t) + 245 * t);
          rayG = Math.round(140 * (1 - t) + 180 * t);
          rayB = Math.round(25 * (1 - t) + 40 * t);
        } else {
          const t = (rNorm - 0.45) / 0.55;
          rayR = Math.round(245 * (1 - t) + 254 * t);
          rayG = Math.round(180 * (1 - t) + 225 * t);
          rayB = Math.round(40 * (1 - t) + 75 * t);
        }

        outR = rayR;
        outG = rayG;
        outB = rayB;

        if (alpha > 0.03) {
          rayCount++;
        }
      }
    }

    if (alpha > 0.03) {
      out[idx] = outR;
      out[idx+1] = outG;
      out[idx+2] = outB;
      out[idx+3] = Math.round(alpha * 255);
    } else {
      out[idx] = 0;
      out[idx+1] = 0;
      out[idx+2] = 0;
      out[idx+3] = 0;
    }
  }
}

console.log(`Processed Gold Emblem: ${blueCount} "A" pixels, ${rayCount} ray/dot pixels.`);

// Write full resolution gold cursor PNG
const goldPng = encodePng(width, height, out);
fs.writeFileSync('public/aditya-cursor-gold.png', goldPng);
// Also write to aditya-cursor-transparent.png so everything updates seamlessly
fs.writeFileSync('public/aditya-cursor-transparent.png', goldPng);
console.log('Saved public/aditya-cursor-gold.png and public/aditya-cursor-transparent.png');
