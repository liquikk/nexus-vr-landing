import { CONFIG } from '../config.js';

const LOADER_URL = 'https://maps.api.2gis.ru/2.0/loader.js?pkg=full';
const TIMEOUT_MS = 10000;

/** Lazily loads the interactive 2GIS map when the contacts section approaches. */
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
  await withTimeout(loadScript(LOADER_URL), TIMEOUT_MS);
  await withTimeout(new Promise((resolve) => window.DG.then(resolve)), TIMEOUT_MS);

  const { DG } = window;
  const coords = CONFIG.club.coords;

  container.querySelector('.map__placeholder')?.remove();

  const map = DG.map(container, {
    center: coords,
    zoom: 16,
    scrollWheelZoom: false,
    fullscreenControl: false,
    poi: true,
  });

  DG.marker(coords, {
    icon: DG.divIcon({
      className: '',
      html: '<div class="pin"><span></span></div>',
      iconSize: [56, 56],
      iconAnchor: [28, 28],
    }),
    title: 'VR-клуб NEXUS',
  })
    .addTo(map)
    .bindPopup('<b>VR-клуб NEXUS</b><br>Култукский тракт, 14а');

  // On wide screens the contact card covers the left side: shift the pin right.
  const recenter = () => {
    map.setView(coords, map.getZoom(), { animate: false });
    if (window.innerWidth > 900) {
      map.panBy([-container.clientWidth * 0.22, 0], { animate: false });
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

function showFallback(container) {
  const placeholder = container.querySelector('.map__placeholder p');
  if (placeholder) {
    placeholder.textContent = 'Не удалось загрузить карту — воспользуйтесь кнопками маршрута';
  }
}

function loadScript(src) {
  if (window.DG) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.append(script);
  });
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}
