/**
 * Native <dialog> handling: mobile menu, booking modal, photo lightbox.
 * Openers:  [data-menu-open], [data-booking="vr|ps5|rent"], [data-lightbox="src"]
 * Closers:  [data-close] inside a dialog, click on the backdrop, Esc (native).
 */
export function initDialogs() {
  const menu = document.getElementById('mobile-menu');
  const booking = document.getElementById('booking');
  const lightbox = document.getElementById('lightbox');

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const closer = target.closest('[data-close]');
    if (closer) {
      closer.closest('dialog')?.close();
    }

    if (target.closest('[data-menu-open]')) {
      menu?.showModal();
      return;
    }

    const bookingBtn = target.closest('[data-booking]');
    if (bookingBtn && booking) {
      // Let the menu close first so the booking modal ends up on top.
      queueMicrotask(() => openBooking(booking, bookingBtn.dataset.booking));
      return;
    }

    const photo = target.closest('[data-lightbox]');
    if (photo && lightbox) {
      const img = lightbox.querySelector('img');
      const source = photo.querySelector('img');
      img.src = photo.dataset.lightbox;
      img.alt = source?.alt ?? '';
      lightbox.showModal();
    }
  });

  // Close any dialog when its backdrop is clicked.
  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  });

  // Anchor links in the drawer: close first, then let the browser scroll.
  menu?.addEventListener('close', () => {
    document.querySelector('[data-menu-open]')?.focus({ preventScroll: true });
  });
}

function openBooking(dialog, service) {
  if (dialog.open) return;
  const form = dialog.querySelector('form');
  if (service) {
    const radio = form?.querySelector(`input[name="service"][value="${service}"]`);
    if (radio) radio.checked = true;
  }
  dialog.dispatchEvent(new CustomEvent('booking:open'));
  dialog.showModal();
}
