/**
 * Recolours OpenStreetMap tiles into a dark black-and-white map, pixel by pixel.
 *
 * Neutral (grey/beige) pixels are mapped by brightness along a custom ramp:
 * dark text -> lavender labels, buildings -> deep violet, land -> near-black,
 * white streets -> neon violet. Coloured pixels (orange main roads, green
 * parks, blue water) are blended towards their own brand colours by chroma,
 * which keeps anti-aliased edges smooth.
 *
 * Text labels in OSM have white halos, the same white as streets. Light
 * pixels close to dark text pixels are therefore treated as halo and turned
 * into a dark backing, so labels read as clean lavender text.
 */

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// Brightness (0..1) -> colour, for neutral pixels.
const RAMP = [
  [0.0, hex('#a3a3a8')], // label text: light grey
  [0.45, hex('#6b6b71')],
  [0.7, hex('#202024')],
  [0.82, hex('#18181c')], // buildings
  [0.875, hex('#121215')], // residential areas
  [0.94, hex('#0b0b0d')], // land
  [0.975, hex('#17171b')],
  [1.0, hex('#2c2c32')], // streets
];

const MAIN_ROAD = hex('#3c3c44'); // orange / yellow OSM main roads: a lighter grey
const FOOTPATH = hex('#0f0f12'); // salmon dashed footpaths fade into the land
const PARK = hex('#101012');
const WATER = hex('#16161a');
const HALO = hex('#0b0b0d');
const HALO_RADIUS = 2;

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
      // Orange/yellow main roads are light; salmon footpaths and tracks are
      // darker and get almost hidden. Pale yellow area fills stay land.
      k = Math.min(1, Math.max(0, (chroma - 0.18) / 0.12));
      target = l > 0.76 ? MAIN_ROAD : FOOTPATH;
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
  const { data: d, width: w, height: h } = imageData;

  // Mark dark (text) pixels, then dilate the mask to find the halo zone.
  const dark = new Uint8Array(w * h);
  for (let i = 0, p = 0; p < dark.length; i += 4, p += 1) {
    const l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    const chroma = (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2])) / 255;
    // Labels are neutral dark pixels; coloured dashes (footpaths) are not text.
    if (l < 0.62 && chroma < 0.15) dark[p] = 1;
  }
  const nearText = new Uint8Array(w * h);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (!dark[y * w + x]) continue;
      for (let dy = -HALO_RADIUS; dy <= HALO_RADIUS; dy += 1) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -HALO_RADIUS; dx <= HALO_RADIUS; dx += 1) {
          const xx = x + dx;
          if (xx >= 0 && xx < w) nearText[yy * w + xx] = 1;
        }
      }
    }
  }

  for (let i = 0, p = 0; i < d.length; i += 4, p += 1) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    let out;
    if (nearText[p] && !dark[p]) {
      // Halo or anti-aliased glyph edge: blend from text colour to the dark backing.
      const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const t = Math.min(1, Math.max(0, (l - 0.62) / 0.3));
      const text = ramp(Math.min(l, 0.45));
      out = text.map((c, k) => Math.round(c + (HALO[k] - c) * t));
    } else {
      out = mapColor(r, g, b);
    }
    d[i] = out[0];
    d[i + 1] = out[1];
    d[i + 2] = out[2];
  }
  return imageData;
}
