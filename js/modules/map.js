import { CONFIG } from '../config.js';

/*
 * Vector map: MapLibre GL renders OpenStreetMap data from a small PMTiles
 * extract of Shelekhov (assets/map/shelekhov.pmtiles) with a custom dark
 * black-and-white style (assets/map/layers.json, built by design/map-style.mjs).
 * Everything is served from this site: no API keys, no third-party tiles.
 */
const asset = (path) => new URL(path, document.baseURI).href;

const MAPLIBRE_JS = 'assets/vendor/maplibre/maplibre-gl.mjs';
const MAPLIBRE_WORKER = 'assets/vendor/maplibre/maplibre-gl-worker.mjs';
const MAPLIBRE_CSS = 'assets/vendor/maplibre/maplibre-gl.css';
const PMTILES_JS = 'assets/vendor/pmtiles/pmtiles.js';
const TILES = 'assets/map/shelekhov.pmtiles';
const LAYERS = 'assets/map/layers.json';

const ATTRIBUTION =
  '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> · ' +
  '<a href="https://protomaps.com" target="_blank" rel="noopener">Protomaps</a>';

/** Lazily loads the interactive map when the contacts section approaches. */
export function initMap() {
  const container = document.getElementById('map');
  if (!container) return;

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      loadMap(container).catch((error) => {
        console.warn('[nexus] map unavailable:', error);
        showFallback(container);
      });
    },
    { rootMargin: '600px 0px' },
  );
  observer.observe(container);
}

async function loadMap(container) {
  const [maplibregl, layers] = await Promise.all([
    import(asset(MAPLIBRE_JS)),
    fetch(asset(LAYERS)).then((r) => r.json()),
    loadStyle(asset(MAPLIBRE_CSS)),
    loadScript(asset(PMTILES_JS)),
  ]);

  maplibregl.setWorkerUrl(asset(MAPLIBRE_WORKER));
  const protocol = new window.pmtiles.Protocol();
  maplibregl.addProtocol('pmtiles', protocol.tile);

  const [lat, lon] = CONFIG.club.coords;
  container.querySelector('.map__placeholder')?.remove();

  const map = new maplibregl.Map({
    container,
    style: {
      version: 8,
      // Built as a string: new URL() would escape the {placeholders}.
      glyphs: `${asset('assets/map/fonts/')}{fontstack}/{range}.pbf`,
      sprite: asset('assets/map/sprites/black'),
      sources: {
        protomaps: { type: 'vector', url: `pmtiles://${asset(TILES)}`, attribution: ATTRIBUTION },
      },
      layers,
    },
    center: [lon, lat],
    zoom: 15.4,
    minZoom: 12,
    maxZoom: 18,
    maxBounds: [[103.99, 52.155], [104.2, 52.255]],
    scrollZoom: false, // don't hijack page scrolling
    dragRotate: false,
    pitchWithRotate: false,
    attributionControl: { compact: false },
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right');

  const pin = document.createElement('div');
  pin.className = 'pin-wrap';
  pin.innerHTML = '<div class="pin"><span></span></div><div class="pin__label">NEXUS</div>';
  new maplibregl.Marker({ element: pin }).setLngLat([lon, lat]).addTo(map);

  // On wide screens the contact card covers the left part of the map:
  // pad that side so the pin sits in the visible area.
  const recenter = () => {
    const left = window.innerWidth > 900 ? container.clientWidth * 0.4 : 0;
    map.jumpTo({ center: [lon, lat], padding: { left, top: 0, right: 0, bottom: 0 } });
  };
  recenter();

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(recenter, 200);
  });
}

function showFallback(container) {
  const placeholder = container.querySelector('.map__placeholder p');
  if (placeholder) {
    placeholder.textContent = 'Не удалось загрузить карту — воспользуйтесь кнопками маршрута';
  }
}

function loadScript(src) {
  if (window.pmtiles) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.append(script);
  });
}

function loadStyle(href) {
  if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = resolve;
    link.onerror = () => reject(new Error(`Failed to load ${href}`));
    document.head.append(link);
  });
}
