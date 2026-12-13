// Test-Ersatz für die Userscripts-App auf den Kleinanzeigen-Testseiten:
// GM-Speicher (localStorage) und GM.xmlHttpRequest; Anfragen an ebay.de werden simuliert (keine echten eBay-Aufrufe).
// ?login=nein → eBay antwortet mit der Anmeldeseite; ?ebay=403 → eBay weist ab; ?neu → Speicher leeren.
if (!window.KPC_TEST_HOLEN && !window.KPC_TEST_VINTED) window.KPC_TEST_KA = true; // (test/sch/verkauft.html nutzt den Speicher als „eBay“)
(function () {
  const qs = new URLSearchParams(location.search);
  if (qs.has('ohne-io')) delete window.IntersectionObserver; // verdeckter Browser-Bereich: sofort alles bewerten
  if (qs.has('neu')) Object.keys(localStorage).filter(k => k.startsWith('kpc:')).forEach(k => localStorage.removeItem(k));
  window.__ebayCalls = [];
  const soldHtml = q => {
    const rows = [['Deutsch', 300], ['Deutsch', 320], ['Deutsch', 340], ['Englisch', 410], ['Japanisch', 150]].map(([lang, p], i) =>
      `<li class="s-card"><div class="s-card__title"><span>Pokemon ${q} ${lang} Nr${i}</span></div><span class="s-card__price">EUR ${p},00</span>` +
      `<span>Verkauft am 10. Dez. 2026</span><a href="/itm/${900 + i}">x</a></li>`).join('');
    return `<html><body><ul class="srp-results">${rows}</ul></body></html>`;
  };
  window.GM = {
    xmlHttpRequest(o) {
      if (o.url.startsWith('https://www.ebay.de/')) {
        const q = new URL(o.url).searchParams.get('_nkw');
        window.__ebayCalls.push(q);
        if (qs.get('ebay') === '403') return setTimeout(() => o.onload({ status: 403, finalUrl: o.url, responseText: '<h1>Access Denied</h1>' }), 150); // ?ebay=403: eBay weist ab
        setTimeout(() => qs.get('login') === 'nein'
          ? o.onload({ status: 200, finalUrl: 'https://signin.ebay.de/ws/eBayISAPI.dll?SignIn', responseText: '<form action="https://signin.ebay.de/signin/s"><input id="userid"></form>' })
          : o.onload({ status: 200, finalUrl: o.url, responseText: soldHtml(q) }), 150);
        return;
      }
      fetch(o.url).then(r => r.text().then(t => o.onload({ status: r.status, responseText: t }))).catch(() => o.onerror());
    },
    getValue: async k => { const v = localStorage.getItem(k); return v == null ? undefined : v; },
    setValue: async (k, v) => localStorage.setItem(k, v),
    deleteValue: async k => localStorage.removeItem(k),
    listValues: async () => Object.keys(localStorage),
  };
})();
