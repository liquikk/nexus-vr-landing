import { CONFIG } from '../config.js';
import { isValidPhone } from './phone-mask.js';

const SERVICES = { vr: 'VR-станция', ps5: 'PlayStation 5', rent: 'Аренда клуба' };
const MESSAGES = {
  required: 'Заполните это поле',
  phone: 'Введите номер полностью',
  date: 'Выберите дату не раньше сегодняшней',
  consent: 'Нужно согласие на обработку данных',
};

export function initForms() {
  initCallbackForm();
  initBookingForm();
}

/* ---------------- Callback ("Перезвоните мне") ---------------- */

function initCallbackForm() {
  const form = document.querySelector('[data-lead-form="callback"]');
  if (!form) return;

  attachLiveValidation(form);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validate(form)) return;

    const button = form.querySelector('[type="submit"]');
    const data = Object.fromEntries(new FormData(form));

    await withLoading(button, async () => {
      const result = await submitLead('callback', data);
      if (result.ok) {
        form.reset();
        toast(
          result.demo
            ? `Спасибо, ${data.name}! Это демо-версия сайта — заявка не отправлена.`
            : `Спасибо, ${data.name}! Перезвоним в ближайшее время.`,
        );
      } else {
        toast('Не получилось отправить заявку. Позвоните нам: +7 (983) 241-28-16');
      }
    });
  });
}

/* ---------------- Booking modal ---------------- */

function initBookingForm() {
  const dialog = document.getElementById('booking');
  const form = dialog?.querySelector('[data-lead-form="booking"]');
  if (!form) return;

  const success = dialog.querySelector('.success');
  const dateInput = form.elements.date;
  const timeSelect = form.elements.time;
  const guests = form.elements.guests;

  const today = toISODate(new Date());
  dateInput.min = today;
  dateInput.value = today;
  fillTimeSlots(timeSelect, dateInput.value);
  dateInput.addEventListener('change', () => fillTimeSlots(timeSelect, dateInput.value));

  form.addEventListener('click', (event) => {
    const step = event.target.closest('[data-step]');
    if (!step) return;
    const next = Number(guests.value || 0) + Number(step.dataset.step);
    guests.value = String(Math.min(Number(guests.max), Math.max(Number(guests.min), next)));
  });

  attachLiveValidation(form);

  dialog.addEventListener('booking:open', () => {
    // Fresh form every time the modal opens after a successful submission.
    if (!success.hidden) {
      success.hidden = true;
      form.hidden = false;
    }
    if (!dateInput.value || dateInput.value < today) dateInput.value = today;
    fillTimeSlots(timeSelect, dateInput.value);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validate(form)) return;

    const button = form.querySelector('[type="submit"]');
    const data = Object.fromEntries(new FormData(form));

    await withLoading(button, async () => {
      const result = await submitLead('booking', data);
      if (!result.ok) {
        toast('Не получилось отправить заявку. Позвоните нам: +7 (983) 241-28-16');
        return;
      }

      const dateLabel = new Date(`${data.date}T00:00`).toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        weekday: 'long',
      });
      success.querySelector('.success__text').textContent =
        `${SERVICES[data.service]}, ${dateLabel}, ${data.time}, гостей: ${data.guests}. ` +
        (result.demo
          ? 'Это демо-версия сайта: заявка никуда не отправлена.'
          : 'Администратор перезвонит вам для подтверждения.');

      form.reset();
      dateInput.value = today;
      fillTimeSlots(timeSelect, today);
      form.hidden = true;
      success.hidden = false;
      success.querySelector('.modal__title').focus();
    });
  });
}

/** Half-hour slots during opening hours; past slots are hidden for today. */
function fillTimeSlots(select, isoDate) {
  const { opensAt, closesAt } = CONFIG.club;
  const now = new Date();
  const isToday = isoDate === toISODate(now);
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const previous = select.value;

  const slots = [];
  for (let m = opensAt * 60; m <= (closesAt - 1) * 60; m += 30) {
    if (isToday && m <= minutesNow + 30) continue;
    slots.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }

  select.replaceChildren(
    ...(slots.length
      ? slots.map((s) => new Option(s, s))
      : [new Option('На сегодня мест нет — выберите другую дату', '')]),
  );
  if (slots.includes(previous)) select.value = previous;
}

/* ---------------- Validation ---------------- */

function fieldError(field) {
  const name = field.name;
  const value = field.value.trim();

  if (name === 'consent') return field.checked ? '' : MESSAGES.consent;
  if (field.required && !value) return MESSAGES.required;
  if (name === 'phone' && !isValidPhone(value)) return MESSAGES.phone;
  if (name === 'date' && value < field.min) return MESSAGES.date;
  return '';
}

function showError(field, message) {
  const holder =
    field.name === 'consent'
      ? field.form.querySelector('[data-consent-error]')
      : field.closest('.field')?.querySelector('.field__error');
  if (holder) holder.textContent = message;
  if (field.name !== 'consent') field.setAttribute('aria-invalid', String(Boolean(message)));
}

function validate(form) {
  let firstInvalid = null;
  for (const field of form.querySelectorAll('[required]')) {
    const message = fieldError(field);
    showError(field, message);
    if (message && !firstInvalid) firstInvalid = field;
  }
  firstInvalid?.focus();
  return !firstInvalid;
}

function attachLiveValidation(form) {
  form.addEventListener('input', (event) => {
    const field = event.target;
    if (field.getAttribute('aria-invalid') === 'true' || field.name === 'consent') {
      showError(field, fieldError(field));
    }
  });
  form.addEventListener('change', (event) => {
    if (event.target.required) showError(event.target, fieldError(event.target));
  });
}

/* ---------------- Transport ---------------- */

/**
 * Sends a lead to CONFIG.LEAD_ENDPOINT. Without an endpoint the site is in
 * demo mode: the request is simulated and reported back with demo: true.
 */
async function submitLead(type, data) {
  if (!CONFIG.LEAD_ENDPOINT) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    console.info('[nexus] demo mode, lead not sent:', { type, ...data });
    return { ok: true, demo: true };
  }

  try {
    const response = await fetch(CONFIG.LEAD_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, ...data }),
    });
    return { ok: response.ok, demo: false };
  } catch (error) {
    console.error('[nexus] lead submit failed:', error);
    return { ok: false, demo: false };
  }
}

/* ---------------- Helpers ---------------- */

async function withLoading(button, task) {
  button.classList.add('is-loading');
  button.disabled = true;
  try {
    await task();
  } finally {
    button.classList.remove('is-loading');
    button.disabled = false;
  }
}

let toastTimer;
function toast(message) {
  const el = document.querySelector('.toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 5000);
}

function toISODate(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}
