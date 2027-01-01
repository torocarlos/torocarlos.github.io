// Set the theme in the head, before the stylesheet paints the page.
const themeKey = 'carlos-toro:theme';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
let chosenTheme = null;
let themeSource = 'automatic';

function setSwitch(selector, checked, animate) {
  const button = document.querySelector(selector);
  if (!button) return;
  button.classList.toggle('animate', animate);
  button.setAttribute('aria-checked', String(checked));
}

function applyTheme(animate = false) {
  const theme = chosenTheme || (systemDark.matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = theme;
  setSwitch('.theme-toggle', theme === 'dark', animate);
}

function readTheme() {
  try {
    const saved = localStorage.getItem(themeKey);
    chosenTheme = saved === 'light' || saved === 'dark' ? saved : null;
    themeSource = chosenTheme ? 'saved' : 'automatic';
  } catch {
    // Keep the in-memory choice when the browser blocks local storage.
  }
  applyTheme();
}

readTheme();
systemDark.addEventListener('change', () => applyTheme());
window.addEventListener('storage', event => {
  if (event.key === themeKey || event.key === null) readTheme();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) readTheme();
  else applyTheme();
});

// Follow the first supported browser language until the visitor chooses one.
const languageKey = 'carlos-toro:language';
let chosenLanguage = null;
let languageSource = 'automatic';

function browserLanguage() {
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  return languages.map(tag => tag.toLowerCase().split('-')[0])
    .find(code => code === 'en' || code === 'es') || 'en';
}

function t(key, artwork) {
  const entry = translations[key];
  const text = entry[document.documentElement.lang] ?? entry.en;
  return artwork == null ? text : text.replace('{artwork}', artwork);
}

function localize(root) {
  root.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  for (const [suffix, attr] of Object.entries({ label: 'aria-label', title: 'title', alt: 'alt', content: 'content' })) {
    const key = 'data-i18n-' + suffix;
    root.querySelectorAll('[' + key + ']').forEach(el => {
      el.setAttribute(attr, t(el.getAttribute(key), el.dataset.artwork));
    });
  }
}

function applyLanguage(animate = false) {
  const language = chosenLanguage || browserLanguage();
  document.documentElement.lang = language;
  setSwitch('.language-toggle', language === 'es', animate);
  localize(document);
  document.dispatchEvent(new Event('portfolio:language'));
}

function readLanguage() {
  try {
    const saved = localStorage.getItem(languageKey);
    chosenLanguage = saved === 'es' || saved === 'en' ? saved : null;
    languageSource = chosenLanguage ? 'saved' : 'automatic';
  } catch {
    // Keep this page usable even when storage is restricted.
  }
  document.documentElement.lang = chosenLanguage || browserLanguage();
  if (typeof translations !== 'undefined') applyLanguage();
}

readLanguage();

// Queue a complete snapshot for the existing GTM container, even if it loads later.
function reportPreferences(event) {
  const root = document.documentElement;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    site_language: root.lang,
    site_theme: root.dataset.theme,
    language_source: languageSource,
    theme_source: themeSource
  });
}

function initLanguage() {
  applyLanguage();
  document.querySelector('.language-toggle')?.addEventListener('click', () => {
    chosenLanguage = document.documentElement.lang === 'es' ? 'en' : 'es';
    languageSource = 'manual';
    applyLanguage(true);
    try {
      localStorage.setItem(languageKey, chosenLanguage);
    } catch {
      // The manual choice still applies to this page.
    }
    reportPreferences('language_change');
  });
  window.addEventListener('languagechange', () => {
    if (!chosenLanguage) applyLanguage();
  });
  window.addEventListener('storage', event => {
    if (event.key === languageKey || event.key === null) readLanguage();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) readLanguage();
  });
}

const navigationType = performance.getEntriesByType('navigation')[0]?.type;
document.addEventListener('DOMContentLoaded', () => {
  if (typeof translations !== 'undefined') initLanguage();
  if (!document.querySelector('.preferences')) return;
  applyTheme();
  reportPreferences('preferences_loaded');
  document.querySelector('.theme-toggle').addEventListener('click', () => {
    chosenTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    themeSource = 'manual';
    applyTheme(true);
    try {
      localStorage.setItem(themeKey, chosenTheme);
    } catch {
      // Theme switching remains available on this page.
    }
    reportPreferences('theme_change');
  });

  // Keep Safari from targeting the main landmark before the gallery is ready.
  const back = document.querySelector('.project-bar a[href*="work.html#"]');
  if (back) {
    const destination = new URL(back.href);
    destination.searchParams.set('returnTo', destination.hash.slice(1));
    destination.hash = '';
    back.href = destination.href;
  }

  // Shared navigation on Home, Work, Art and About.
  const navToggle = document.querySelector('.nav-toggle');
  const mainNav = document.querySelector('.mainnav');

  if (navToggle && mainNav) {
    function setNavOpen(open) {
      mainNav.classList.toggle('is-open', open);
      navToggle.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.dataset.i18nLabel = open ? 'closeMenu' : 'openMenu';
      navToggle.setAttribute('aria-label', t(navToggle.dataset.i18nLabel));
    }

    navToggle.addEventListener('click', () => setNavOpen(!mainNav.classList.contains('is-open')));
    document.addEventListener('click', ({ target }) => {
      if (!mainNav.classList.contains('is-open') || navToggle.contains(target)) return;
      if (!mainNav.contains(target) || target.closest('a')) setNavOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && mainNav.classList.contains('is-open')) {
        setNavOpen(false);
        navToggle.focus();
      }
    });
    matchMedia('(max-width: 900px)').addEventListener('change', event => {
      if (!event.matches) setNavOpen(false);
    });
  }

  // Keep browser history restoration native. On reload, wait for fonts and images.
  const pageKey = 'page:' + location.pathname;
  window.addEventListener('pagehide', () => {
    try {
      const state = { y: window.scrollY, focus: document.activeElement?.id };
      sessionStorage.setItem(pageKey, JSON.stringify(state));
    } catch {
      // Browser restoration still works when storage is blocked.
    }
  });

  window.addEventListener('pageshow', async event => {
    if (event.persisted || navigationType !== 'reload') return;
    let saved;
    try {
      saved = JSON.parse(sessionStorage.getItem(pageKey));
    } catch {
      return;
    }
    if (!Number.isFinite(saved?.y)) return;
    await document.fonts?.ready;
    requestAnimationFrame(() => {
      window.scrollTo(0, saved.y);
      if (saved.focus) document.getElementById(saved.focus)?.focus({ preventScroll: true });
    });
  });
});
