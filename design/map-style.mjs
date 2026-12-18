// Builds assets/map/layers.json: a dark black-and-white MapLibre style for the
// Protomaps basemap, tuned to the site (near-black land, grey streets,
// soft grey labels; footpaths, house numbers and road shields hidden).
//
//   npm i @protomaps/basemaps && node design/map-style.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { layers, namedFlavor } from '@protomaps/basemaps';

const base = namedFlavor('black');

const flavor = {
  ...base,
  background: '#0b0b0d',
  earth: '#0b0b0d',
  park_a: '#0e0f10', park_b: '#0e0f10',
  wood_a: '#0e0f10', wood_b: '#0e0f10',
  scrub_a: '#0e0e10', scrub_b: '#0e0e10',
  hospital: '#0d0d10', school: '#0d0d10', industrial: '#0c0c0e',
  pedestrian: '#0d0d0f', aerodrome: '#0d0d0f', zoo: '#0d0d0f', military: '#0c0c0e',
  sand: '#0d0d0f', beach: '#0d0d0f', glacier: '#0d0d0f',
  water: '#121217',
  buildings: '#16161a',
  pier: '#0b0b0d',

  // Streets: quiet greys, no casings so lines stay clean.
  other: '#141417', minor_service: '#18181c',
  minor_a: '#222227', minor_b: '#1c1c20',
  link: '#26262c', major: '#2e2e35', highway: '#3a3a42',
  minor_service_casing: '#0b0b0d', minor_casing: '#0b0b0d', link_casing: '#0b0b0d',
  major_casing_early: '#0b0b0d', major_casing_late: '#0b0b0d',
  highway_casing_early: '#0b0b0d', highway_casing_late: '#0b0b0d',
  bridges_minor: '#222227', bridges_link: '#26262c', bridges_major: '#2e2e35', bridges_highway: '#3a3a42',
  railway: '#1d1d22',

  // Labels.
  roads_label_minor: '#6e6e78', roads_label_minor_halo: '#0b0b0d',
  roads_label_major: '#8a8a94', roads_label_major_halo: '#0b0b0d',
  subplace_label: '#77777f', subplace_label_halo: '#0b0b0d',
  city_label: '#a0a0aa', city_label_halo: '#0b0b0d',
  address_label: '#4a4a52', address_label_halo: '#0b0b0d',
};

const HIDDEN = [
  'roads_other', 'roads_tunnels_other', 'roads_tunnels_other_casing',
  'roads_bridges_other', 'roads_bridges_other_casing', 'roads_pier', 'landuse_pier',
  'roads_oneway', 'roads_shields', 'address_label', 'boundaries', 'boundaries_country',
];

const result = layers('protomaps', flavor, { lang: 'ru' }).filter((l) => !HIDDEN.includes(l.id));

const out = fileURLToPath(new URL('../assets/map/layers.json', import.meta.url));
writeFileSync(out, JSON.stringify(result));
console.log(`layers.json: ${result.length} layers`);
