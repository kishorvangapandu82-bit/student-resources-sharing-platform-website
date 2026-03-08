(function () {
  const TRANSLATIONS_PATH = 'translations.json';
  let translations = {};

  function t(key, lang) {
    return (translations[lang] && translations[lang][key]) || key;
  }

  function applyTranslations(lang) {
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const attr = el.getAttribute('data-i18n-attr');
      const value = t(key, lang);

      if (attr) {
        el.setAttribute(attr, value);
      } else {
        el.innerHTML = value;
      }
    });
  }

  fetch(TRANSLATIONS_PATH)
    .then(r => r.json())
    .then(data => {
      translations = data;

      const saved = localStorage.getItem('siteLang') || 'en';
      const select = document.getElementById('langSelect');

      if (select) {
        select.value = saved;

        select.addEventListener('change', function () {
          const lang = this.value;
          localStorage.setItem('siteLang', lang);
          applyTranslations(lang);
        });
      }

      applyTranslations(saved);
    })
    .catch(err => {
      console.error('Could not load translations:', err);
    });
})();