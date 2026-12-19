import { CONFIG } from '../config.js';

/**
 * Live "open / closed" badge next to the opening hours, computed in the
 * club's own time zone (Irkutsk), so it is right wherever the visitor is.
 */
export function initHours() {
  const badge = document.querySelector('[data-hours-status]');
  if (!badge) return;

  const { opensAt, closesAt, timeZone } = CONFIG.club;
  const pad = (h) => `${String(h).padStart(2, '0')}:00`;

  const update = () => {
    const parts = new Intl.DateTimeFormat('ru-RU', {
      timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date());
    const hour = Number(parts.find((p) => p.type === 'hour').value);
    const open = hour >= opensAt && hour < closesAt;

    badge.textContent = open ? `Открыто до ${pad(closesAt)}` : `Закрыто · откроемся в ${pad(opensAt)}`;
    badge.classList.toggle('is-closed', !open);
    badge.hidden = false;
  };

  update();
  setInterval(update, 60_000);
}
