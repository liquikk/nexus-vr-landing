/**
 * Site configuration.
 *
 * LEAD_ENDPOINT — URL of a server-side handler that accepts form submissions
 * (JSON POST) and forwards them, e.g. to a Telegram bot. Keep bot tokens on the
 * server, never in this file. While it is null the forms run in demo mode:
 * they validate input and show a success message, but nothing is sent.
 */
export const CONFIG = {
  LEAD_ENDPOINT: null,

  club: {
    coords: [52.2064, 104.0898],
    opensAt: 12,
    closesAt: 21,
    timeZone: 'Asia/Irkutsk',
  },
};
