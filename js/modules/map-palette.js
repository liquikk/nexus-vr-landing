/**
 * Recolours OpenStreetMap tiles into the site palette, pixel by pixel.
 *
 * Neutral (grey/beige) pixels are mapped by brightness along a custom ramp:
 * dark text -> lavender labels, buildings -> deep violet, land -> near-black,
 * white streets -> neon violet. Coloured pixels (orange main roads, green
 * parks, blue water) are blended towards their own brand colours by chroma,
 * which keeps anti-aliased edges smooth.
 */

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// Brightness (0..1) -> colour, for neutral pixels.
const RAMP = [
  [0.0, hex('#efe8ff')],
  [0.45, hex('#b49cf5')],
  [0.7, hex('#2d2350')],
  [0.82, hex('#1d1733')],
  [0.875, hex('#151122')],
  [0.94, hex('#0c0a13')],
  [0.975, hex('#2a1a52')],
  [1.0, hex('#8c5cff')],
];

const MAIN_ROAD = hex('#ff4fa3'); // orange / yellow OSM roads
const PARK = hex('#0d1c22');
const WATER = hex('#11224a');

const cache = new Map();

function ramp(l) {
  for (let i = 1; i < RAMP.length; i += 1) {
    const [l1, c1] = RAMP[i];
    if (l <= l1) {
      const [l0, c0] = RAMP[i - 1];
      const t = (l - l0) / (l1 - l0 || 1);
      return [0, 1, 2].map((k) => c0[k] + (c1[k] - c0[k]) * t);
    }
  }
  return RAMP[RAMP.length - 1][1];
}

function mapColor(r, g, b) {
  const key = (r << 16) | (g << 8) | b;
  const hit = cache.get(key);
  if (hit) return hit;

  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const l = 0.2126 * rn + 0.7152 * gn + 0.0722 * bn;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const chroma = max - min;

  // Only truly neutral light pixels are streets; pale tinted fills
  // (schools, hospitals, retail areas) are treated as land.
  const neutral = 1 - Math.min(1, chroma / 0.05);
  let out = l > 0.94 ? ramp(0.94 + (l - 0.94) * neutral) : ramp(l);
  if (chroma > 0.06) {
    let hue;
    if (max === rn) hue = ((gn - bn) / chroma) % 6;
    else if (max === gn) hue = (bn - rn) / chroma + 2;
    else hue = (rn - gn) / chroma + 4;
    hue = (hue * 60 + 360) % 360;

    let target = null;
    let k = 0;
    if (hue < 65 || hue > 340) {
      // Orange/yellow main roads; pale yellow area fills stay land.
      k = Math.min(1, Math.max(0, (chroma - 0.18) / 0.12));
      const glow = Math.min(1, Math.max(0.45, (l - 0.6) / 0.3));
      target = MAIN_ROAD.map((c) => c * glow);
    } else if (hue < 170) {
      k = Math.min(1, Math.max(0, (chroma - 0.06) / 0.12));
      target = PARK;
    } else if (hue < 260) {
      k = Math.min(1, Math.max(0, (chroma - 0.06) / 0.12));
      target = WATER;
    }
    if (target && k > 0) out = out.map((c, i) => c + (target[i] - c) * k);
  }

  const result = out.map(Math.round);
  cache.set(key, result);
  return result;
}

/** Recolours ImageData in place. */
export function recolor(imageData) {
  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b] = mapColor(d[i], d[i + 1], d[i + 2]);
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }
  return imageData;
}
