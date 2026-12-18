import { CONFIG } from '../config.js';
import { recolor } from './map-palette.js';

const LEAFLET_JS = 'assets/vendor/leaflet/leaflet.js';
const LEAFLET_CSS = 'assets/vendor/leaflet/leaflet.css';
// Standard OpenStreetMap tiles (no API key), recoloured into the site palette.
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">участники OpenStreetMap</a>';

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
  await Promise.all([loadStyle(LEAFLET_CSS), loadScript(LEAFLET_JS)]);
  const { L } = window;
  const coords = CONFIG.club.coords;

  container.querySelector('.map__placeholder')?.remove();

  const map = L.map(container, {
    center: coords,
    zoom: 16,
    scrollWheelZoom: false, // don't hijack page scrolling
    zoomControl: false,
    attributionControl: true,
  });
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'Приблизить', zoomOutTitle: 'Отдалить' }).addTo(map);
  map.attributionControl.setPrefix(false);

  createBrandTileLayer(L).addTo(map);

  L.marker(coords, {
    icon: L.divIcon({
      className: 'pin-wrap',
      html: '<div class="pin"><span></span></div><div class="pin__label">NEXUS</div>',
      iconSize: [56, 56],
      iconAnchor: [28, 28],
    }),
    title: 'VR-клуб NEXUS',
    keyboard: false,
  }).addTo(map);

  // On wide screens the contact card covers the left part of the map:
  // shift the view so the pin sits in the visible area on the right.
  const recenter = () => {
    map.setView(coords, map.getZoom(), { animate: false });
    if (window.innerWidth > 900) {
      map.panBy([-container.clientWidth * 0.2, 0], { animate: false });
    }
  };
  recenter();

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      map.invalidateSize();
      recenter();
    }, 200);
  });
}

/**
 * A grid layer that downloads each OSM tile, recolours it on a canvas and
 * draws the result. OSM serves tiles with CORS headers, so this is allowed.
 */
function createBrandTileLayer(L) {
  const BrandLayer = L.GridLayer.extend({
    createTile(coords, done) {
      const tile = document.createElement('canvas');
      const size = this.getTileSize();
      tile.width = size.x;
      tile.height = size.y;

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        const ctx = tile.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, size.x, size.y);
        try {
          ctx.putImageData(recolor(ctx.getImageData(0, 0, size.x, size.y)), 0, 0);
        } catch (error) {
          // Tainted canvas: keep the original tile, the CSS fallback filter darkens it.
          tile.classList.add('is-raw');
        }
        done(null, tile);
      };
      img.onerror = () => done(new Error('tile failed'), tile);
      img.src = L.Util.template(TILES, { ...coords, s: 'a' });
      return tile;
    },
  });

  return new BrandLayer({ maxZoom: 19, attribution: ATTRIBUTION });
}

function showFallback(container) {
  const placeholder = container.querySelector('.map__placeholder p');
  if (placeholder) {
    placeholder.textContent = 'Не удалось загрузить карту — воспользуйтесь кнопками маршрута';
  }
}

function loadScript(src) {
  if (window.L) return Promise.resolve();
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
