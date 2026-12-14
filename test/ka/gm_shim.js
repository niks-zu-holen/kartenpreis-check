// Test-Ersatz für die Userscripts-App auf den Kleinanzeigen-Testseiten:
// GM-Speicher (localStorage) und GM.xmlHttpRequest; Anfragen an ebay.de werden simuliert (keine echten eBay-Aufrufe).
// ?login=nein → eBay antwortet mit der Anmeldeseite; ?ebay=403 → eBay weist ab; ?neu → Speicher leeren.
if (!window.KPC_TEST_HOLEN && !window.KPC_TEST_VINTED && !window.KPC_TEST_SHOP && !window.KPC_TEST_WN) window.KPC_TEST_KA = true; // (test/sch/verkauft.html nutzt den Speicher als „eBay“)
(function () {
  const qs = new URLSearchParams(location.search);
  if (qs.has('ohne-io')) delete window.IntersectionObserver; // verdeckter Browser-Bereich: sofort alles bewerten
  if (qs.has('neu')) Object.keys(localStorage).filter(k => k.startsWith('kpc:')).forEach(k => localStorage.removeItem(k));
  window.__ebayCalls = [];
  // ?verkauft=mew → Verkäufe wie am iPhone (14.12., Mew ex 30C 152 PSA 10); ?verkauft=mew7 → dazu 2 ältere Verkäufe
  const MEW = [['7. Dez. 2026', 'Mew ex 152/128 30C Pokémon EN Illustration Rare PSA 10', 349, true],
    ['3. Dez. 2026', 'Mew ex 152/128 30C Pokémon EN Illustration Rare PSA 10', 349, true],
    ['3. Dez. 2026', '2026 Pokémon Mew ex 152/128 Special Illustration Rare PSA 10', 299.99],
    ['3. Dez. 2026', 'Mew ex 152/128 30C Pokémon EN Illustration Rare PSA 10', 380],
    ['29. Nov. 2026', 'Pokemon PSA 10 Mew ex 30C 152/128 Special Illustration Rare', 380]];
  const MEW_ALT = [['20. Nov. 2026', 'Mew ex 152/128 30C Pokémon EN PSA 10', 410], ['25. Nov. 2026', 'Mew ex 152/128 30C Pokémon PSA 10', 400]]; // absichtlich unsortiert
  const soldRows = rows => `<html><body><ul class="srp-results">${rows.map(([d, t, p, offer], i) =>
    `<li class="s-card"><div class="s-card__title"><span>${t}</span></div><span class="s-card__price">${offer ? '<s>' : ''}EUR ${p.toFixed(2).replace('.', ',')}${offer ? '</s>' : ''}</span>` +
    `<span>Verkauft am ${d}</span><a href="/itm/${600 + i}">x</a></li>`).join('')}</ul></body></html>`;
  // ?verkauft=pika → Verkäufe wie am iPhone (14.12., Hiroshima's Pikachu 261/SV-P PSA 10 auf KaraCardz) + Sammel-Slab + Ausreißer
  const PIKA = [['10. Dez. 2026', "PSA 10 Hiroshima's Pikachu 261/SV-P Special Box Promo Pokemon Card Japanese", 179.90],
    ['8. Dez. 2026', "Hiroshima's Pikachu 261/Sv-p Promotional Cards Holo (Japanese) PSA 10", 218.39, true],
    ['7. Dez. 2026', "Hiroshima's Pikachu #261 Japanese Special Box Pokémon Center PSA 10", 220],
    ['6. Dez. 2026', "Pokémon TCG Hiroshima's Pikachu SV-P Promo 261/SV-P JP Holo PSA 10", 178.98],
    ['5. Dez. 2026', 'PSA 10 Tohoku Hiroshima Fukuoka Pikachu 260 261 289/SV-P Special Box Japanese', 471.23],
    ['5. Dez. 2026', "PSA 10 Hiroshima's Pikachu 261/SV-P Special Box Promo Pokemon Card Japanese", 195.73],
    ['3. Dez. 2026', "Hiroshima's Pikachu 261/SV-P Japanese PSA 10", 59],
    ['1. Dez. 2026', 'Hiroshima Pikachu 261/SV-P Japanese PSA 10', 189]];
  // ?verkauft=ersatz → keine PSA-10-Verkäufe; die Suche ohne Note („… PSA“) findet PSA 9 und PSA 8 (Ersatzwert, 14.12.)
  const ERSATZ = [['9. Dez. 2026', "PSA 9 Hiroshima's Pikachu 261/SV-P Japanese Promo", 120],
    ['6. Dez. 2026', "Hiroshima's Pikachu 261/SV-P Japanese PSA 9", 110],
    ['2. Dez. 2026', "Hiroshima's Pikachu 261/SV-P Japanese PSA 8", 80]];
  // ?verkauft=pristine → eBay mischt bei „… CGC 10 pristine“ auch normale CGC 10 und eine Perfect 10 unter (14.12., Sondernoten)
  const PRISTINE = [['11. Dez. 2026', 'Charizard ex 199/165 Pokemon 151 CGC Pristine 10', 520],
    ['9. Dez. 2026', 'Charizard ex 199/165 SIR 151 CGC 10 Pristine Gold Label', 560],
    ['8. Dez. 2026', 'Charizard ex 199/165 Pokemon 151 CGC 10 Gem Mint', 330],
    ['6. Dez. 2026', 'Charizard ex 199/165 Pokemon 151 CGC Perfect 10 Black Label', 1450],
    ['4. Dez. 2026', 'Charizard ex 199/165 SIR CGC 10 Pristine', 540],
    ['2. Dez. 2026', 'Charizard ex 199/165 Pokemon 151 CGC 10', 310]];
  const soldHtml = q => {
    if (qs.get('verkauft') === 'pristine') return soldRows(PRISTINE);
    if (qs.get('verkauft') === 'ersatz') return soldRows(/ PSA$/.test(q) ? ERSATZ : []);
    if (qs.get('verkauft') === 'pika') return soldRows(PIKA);
    if (qs.get('verkauft') === 'mew') return soldRows(MEW);
    if (qs.get('verkauft') === 'mew7') return soldRows(MEW.concat(MEW_ALT));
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
      if (o.url.includes('ecb.europa.eu')) return setTimeout(() => o.onload({ status: 200, finalUrl: o.url, responseText: // EZB-Kurse (Test, fest)
        "<Cube time='2026-12-11'><Cube currency='USD' rate='1.0500'/><Cube currency='JPY' rate='163.00'/><Cube currency='GBP' rate='0.8300'/><Cube currency='CHF' rate='0.9400'/></Cube>" }), 50);
      fetch(o.url).then(r => r.text().then(t => o.onload({ status: r.status, responseText: t }))).catch(() => o.onerror());
    },
    getValue: async k => { const v = localStorage.getItem(k); return v == null ? undefined : v; },
    setValue: async (k, v) => localStorage.setItem(k, v),
    deleteValue: async k => localStorage.removeItem(k),
    listValues: async () => Object.keys(localStorage),
  };
})();
