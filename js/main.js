import { initHeader } from './modules/header.js';
import { initHero } from './modules/hero.js';
import { initHours } from './modules/hours.js';
import { initDialogs } from './modules/dialogs.js';
import { initPhoneMask } from './modules/phone-mask.js';
import { initForms } from './modules/forms.js';
import { initReveal } from './modules/reveal.js';
import { initTabs } from './modules/tabs.js';
import { initMap } from './modules/map.js';

const modules = [initHeader, initHero, initHours, initDialogs, initPhoneMask, initForms, initReveal, initTabs, initMap];

for (const init of modules) {
  try {
    init();
  } catch (error) {
    console.error(`[nexus] ${init.name} failed:`, error);
  }
}

document.querySelectorAll('[data-year]').forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});
