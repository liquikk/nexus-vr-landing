// Builds assets/map/layers.json: a dark MapLibre style for the Protomaps
// basemap in the site palette (violet-tinted black land, muted violet streets,
// pink main road with a soft neon glow, lavender labels; footpaths, house
// numbers and road shields hidden).
//
//   npm i @protomaps/basemaps && node design/map-style.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { layers, namedFlavor } from '@protomaps/basemaps';

const base = namedFlavor('black');

// Site palette: violet-tinted black, muted violet streets, pink main roads.
const flavor = {
  ...base,
  background: '#0a0910',
  earth: '#0a0910',
  park_a: '#0c0f14', park_b: '#0c0f14',
  wood_a: '#0c0f14', wood_b: '#0c0f14',
  scrub_a: '#0c0e13', scrub_b: '#0c0e13',
  hospital: '#0d0b15', school: '#0d0b15', industrial: '#0b0a11',
  pedestrian: '#0c0b13', aerodrome: '#0c0b13', zoo: '#0c0b13', military: '#0b0a11',
  sand: '#0c0b13', beach: '#0c0b13', glacier: '#0c0b13',
  water: '#0f1530',
  buildings: '#17132a',
  pier: '#0a0910',

  // Streets: no casings so lines stay clean.
  other: '#141024', minor_service: '#191430',
  minor_a: '#251d45', minor_b: '#1f183a',
  link: '#2d2252', major: '#4a2a73', highway: '#7a2d66',
  minor_service_casing: '#0a0910', minor_casing: '#0a0910', link_casing: '#0a0910',
  major_casing_early: '#0a0910', major_casing_late: '#0a0910',
  highway_casing_early: '#0a0910', highway_casing_late: '#0a0910',
  bridges_minor: '#251d45', bridges_link: '#2d2252', bridges_major: '#4a2a73', bridges_highway: '#7a2d66',
  railway: '#1d1830',

  // Labels: soft lavender with dark halos.
  roads_label_minor: '#7b729c', roads_label_minor_halo: '#0a0910',
  roads_label_major: '#a197c4', roads_label_major_halo: '#0a0910',
  subplace_label: '#857ca8', subplace_label_halo: '#0a0910',
  city_label: '#b3a9d6', city_label_halo: '#0a0910',
  address_label: '#4d4566', address_label_halo: '#0a0910',
};

const HIDDEN = [
  'roads_other', 'roads_tunnels_other', 'roads_tunnels_other_casing',
  'roads_bridges_other', 'roads_bridges_other_casing', 'roads_pier', 'landuse_pier',
  'roads_oneway', 'roads_shields', 'address_label', 'boundaries', 'boundaries_country',
];

let result = layers('protomaps', flavor, { lang: 'ru' }).filter((l) => !HIDDEN.includes(l.id));

// ['interpolate', curve, ['zoom'], z1, v1, z2, v2, ...] -> values multiplied by k.
const scaleStops = (expr, k) =>
  Array.isArray(expr) && expr[0] === 'interpolate'
    ? expr.map((v, i) => (i > 2 && i % 2 === 0 ? v * k : v))
    : typeof expr === 'number' ? expr * k : expr;

// Neon glow: a wide, blurred copy under major roads and highways.
const GLOW = { roads_major: '#9b3dff', roads_highway: '#ff3d9a' };
result = result.flatMap((layer) => {
  if (!GLOW[layer.id]) return [layer];
  const width = layer.paint['line-width'];
  const glow = {
    ...layer,
    id: `${layer.id}_glow`,
    paint: {
      'line-color': GLOW[layer.id],
      'line-opacity': 0.28,
      'line-blur': ['interpolate', ['linear'], ['zoom'], 12, 3, 17, 10],
      // Zoom expressions must stay top-level, so scale the stops themselves.
      'line-width': scaleStops(width, 3.2),
    },
  };
  return [glow, layer];
});

const out = fileURLToPath(new URL('../assets/map/layers.json', import.meta.url));
writeFileSync(out, JSON.stringify(result));
console.log(`layers.json: ${result.length} layers`);
