/** Formats [data-phone] inputs as +7 (XXX) XXX-XX-XX while typing. */
export function initPhoneMask() {
  document.querySelectorAll('input[data-phone]').forEach((input) => {
    input.addEventListener('input', (event) => {
      // Don't re-add brackets/dashes while the user is erasing them.
      if (event.inputType?.startsWith('delete')) return;
      input.value = formatPhone(input.value);
    });
    input.addEventListener('focus', () => {
      if (!input.value) input.value = '+7 (';
    });
    input.addEventListener('blur', () => {
      input.value = phoneDigits(input.value).length <= 1 ? '' : formatPhone(input.value);
    });
  });
}

/**
 * Returns the digits of a Russian number as "7XXXXXXXXXX" (up to 11 digits).
 * A leading 8 or 7 typed or pasted as the country code is dropped, so
 * "8 999 123-45-67", "+7 (8999…" and "79991234567" all normalise the same.
 */
export function phoneDigits(value) {
  const raw = value.trim();
  let national = raw.replace(/\D/g, '');
  if (!national) return '';

  if (raw.startsWith('+7')) national = national.slice(1);
  else if (/^[78]/.test(national) && (national.length === 1 || national.length >= 11)) national = national.slice(1);

  if (/^[78]/.test(national) && (national.length === 1 || national.length > 10)) national = national.slice(1);

  return `7${national.slice(0, 10)}`;
}

export function formatPhone(value) {
  const d = phoneDigits(value);
  if (!d) return '';
  const p = d.slice(1);
  let out = '+7';
  if (p.length) out += ` (${p.slice(0, 3)}`;
  if (p.length >= 3) out += ')';
  if (p.length > 3) out += ` ${p.slice(3, 6)}`;
  if (p.length > 6) out += `-${p.slice(6, 8)}`;
  if (p.length > 8) out += `-${p.slice(8, 10)}`;
  return out;
}

export function isValidPhone(value) {
  return phoneDigits(value).length === 11;
}
