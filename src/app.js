/* Kartenpreis-Check – Laufzeit im Browser (Userscript für Safari/iPhone).
 * Hängt an jedes Angebot ein Preis-Etikett. Nutzt KPEngine aus src/engine.js.
 */
(function () {
  'use strict';
  const E = (typeof KPEngine !== 'undefined' ? KPEngine : globalThis.KPEngine);
  const VERSION = '__VERSION__';
  const REPO_RAW = 'https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main';
  const CM = 'https://downloads.s3.cardmarket.com/productCatalog';
  const H = 3600e3;
  const IS_EBAY = /(^|\.)ebay\.de$/.test(location.hostname);
  const IS_KA = /(^|\.)kleinanzeigen\.de$/.test(location.hostname) || typeof KPC_TEST_KA !== 'undefined'; // Testseite
  const IS_VINTED = /(^|\.)vinted\.de$/.test(location.hostname) || typeof KPC_TEST_VINTED !== 'undefined'; // Testseite
  // Online-Shops (Nutzer-Auswahl 14.12.): [Adresse, Name, Spiel, falls der Shop nur eines führt]
  const SHOPS = [[/(^|\.)karacardz\.com$/, 'KaraCardz', 'pokemon'], [/(^|\.)bayzing\.com$/, 'Bayzing', null],
    [/(^|\.)lotticards\.de$/, 'Lotticards', null], [/(^|\.)cardcat\.de$/, 'Cardcat', null], [/(^|\.)yugimon\.de$/, 'Yugimon', null],
    [/(^|\.)gate-to-the-games\.de$/, 'Gate to the Games', null], [/(^|\.)card-corner\.de$/, 'Card-Corner', null],
    [/(^|\.)cardcosmos\.de$/, 'Cardcosmos', null], [/(^|\.)trader-online\.de$/, 'TRADER', null]];
  const SHOP = SHOPS.find(([re]) => re.test(location.hostname)) || (typeof KPC_TEST_SHOP !== 'undefined' ? [null, 'Testshop', null] : null); // Testseite
  const IS_SHOP = !!SHOP;
  const IS_WN = /(^|\.)whatnot\.com$/.test(location.hostname) || typeof KPC_TEST_WN !== 'undefined'; // Testseite
  // SportsCardsPro: nur zum Übernehmen eines Preises, den der Nutzer dort selbst aufruft (keine Etiketten, keine Abfragen)
  const IS_SCP = /(^|\.)sportscardspro\.com$/.test(location.hostname) || typeof KPC_TEST_SCP !== 'undefined'; // Testseite
  // PriceCharting (Schwesterseite, gleicher Aufbau): Pokémon/One Piece-Slabs, ebenso nur auf Antippen (Nutzer 15.12.)
  const IS_PC = /(^|\.)pricecharting\.com$/.test(location.hostname) || typeof KPC_TEST_PC !== 'undefined';
  const PRICE_SITE = IS_PC ? 'PriceCharting' : 'SportsCardsPro';
  const IS_130 = /(^|\.)130point\.com$/.test(location.hostname) || typeof KPC_TEST_130 !== 'undefined'; // Testseite

  // ───────────── Speicher: IndexedDB der Seite (groß genug für die Kataloge) ─────────────
  const idb = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => {
      const r = indexedDB.open('kartenpreis-check', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
    const run = (mode, fn) => open().then(db => new Promise((res, rej) => {
      const t = db.transaction('kv', mode); const q = fn(t.objectStore('kv'));
      t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error);
    }));
    return {
      get: k => run('readonly', s => s.get(k)).catch(() => undefined),
      set: (k, v) => run('readwrite', s => s.put(v, k)).catch(() => undefined),
      del: k => run('readwrite', s => s.delete(k)).catch(() => undefined),
    };
  })();
  // Speicher der Userscripts-App: für alle Seiten gemeinsam (eBay-Werte und eBay-Drosselung gelten auf eBay und Kleinanzeigen)
  const shared = (() => {
    const g = typeof GM !== 'undefined' && GM && GM.getValue && GM.setValue ? GM : null;
    if (!g) return idb;
    return {
      get: k => Promise.resolve(g.getValue('kpc:' + k)).then(v => (v == null ? undefined : JSON.parse(v))).catch(() => undefined),
      set: (k, v) => Promise.resolve(g.setValue('kpc:' + k, JSON.stringify(v))).catch(() => undefined),
      async clean(prefix, maxAge) { // alte Einträge löschen (höchstens einmal am Tag)
        if (!g.listValues || !g.deleteValue) return;
        const last = await this.get('clean_at');
        if (last && Date.now() - last < 24 * H) return;
        await this.set('clean_at', Date.now());
        for (const k of await g.listValues()) {
          if (![].concat(prefix).some(x => k.startsWith('kpc:' + x))) continue;
          const rec = await this.get(k.slice(4));
          if (!rec || !(Date.now() - rec.t < maxAge)) await g.deleteValue(k);
        }
      },
    };
  })();
  const mem = new Map(), inflight = new Map();
  class NoCache extends Error {}
  function cached(key, maxAge, load, store = idb) {
    const m = mem.get(key);
    if (m && Date.now() - m.t < maxAge) return Promise.resolve(m.v);
    if (inflight.has(key)) return inflight.get(key);
    const p = (async () => {
      const hit = await store.get(key);
      if (hit && Date.now() - hit.t < maxAge) { mem.set(key, hit); return hit.v; }
      try {
        const v = await load();
        const rec = { t: Date.now(), v }; mem.set(key, rec); store.set(key, rec);
        return v;
      } catch (e) {
        if (hit && !(e instanceof NoCache)) return hit.v; // lieber alte Daten als gar keine
        throw e;
      }
    })().finally(() => inflight.delete(key));
    inflight.set(key, p);
    return p;
  }

  // ───────────── Netz: GM.xmlHttpRequest (ohne CORS-Grenzen), sonst fetch ─────────────
  const gmXhr = () => (typeof GM !== 'undefined' && GM && GM.xmlHttpRequest) ? GM.xmlHttpRequest.bind(GM)
    : (typeof GM_xmlhttpRequest !== 'undefined' ? GM_xmlhttpRequest : null);
  // Antwort mit Status und Endadresse (nach Weiterleitungen)
  function gmRaw(url) {
    const gm = gmXhr();
    if (!gm) return null;
    return new Promise((res, rej) => {
      const done = r => {
        if (!r) return;
        res({ status: r.status, url: r.finalUrl || r.responseURL || url, text: r.responseText != null ? r.responseText : (typeof r.response === 'string' ? r.response : '') , raw: r.response });
      };
      try {
        const ret = gm({ method: 'GET', url, timeout: 45000, anonymous: false, withCredentials: true, onload: done, onerror: () => rej(new Error('Netzwerkfehler')), ontimeout: () => rej(new Error('Zeitüberschreitung')) });
        if (ret && typeof ret.then === 'function') ret.then(done, rej);
      } catch (e) { rej(e); }
    });
  }
  function gmRequest(url) {
    const p = gmRaw(url);
    if (!p) return null;
    return p.then(r => {
      if (r.status >= 200 && r.status < 300) return r.text || r.raw;
      throw new Error('HTTP ' + r.status);
    });
  }
  async function get(url, type) {
    let txt;
    const viaGm = gmRequest(url);
    if (viaGm) txt = await viaGm;
    else { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status); txt = await r.text(); }
    return type === 'json' ? (typeof txt === 'string' ? JSON.parse(txt) : txt) : txt;
  }
  // höchstens 4 gleichzeitige Abrufe
  const limit = (() => { let active = 0; const q = []; const next = () => { if (active >= 4 || !q.length) return; active++; const [fn, res, rej] = q.shift(); fn().then(res, rej).finally(() => { active--; next(); }); }; return fn => new Promise((res, rej) => { q.push([fn, res, rej]); next(); }); })();

  // ───────────── Daten ─────────────
  let pdbP = null, opP = null;
  function pokemonDb() {
    return pdbP || (pdbP = cached('pokemon_index', 7 * 24 * H, () => get(`${REPO_RAW}/data/pokemon_index.json`, 'json')).then(E.preparePokemon).catch(e => { pdbP = null; throw e; }));
  }
  // One Piece (C11, Gesamttest 15.12.): kompakte Tagesdatei aus dem Repo (Zweig „daten“, GitHub-Action, ~0,3 MB gepackt)
  // statt der zwei Cardmarket-Dateien (5,3 MB ungepackt, je Seite einzeln). Fehlt sie oder ist sie älter als 3 Tage
  // (Action ausgefallen), wie früher direkt von Cardmarket.
  const OP_DATEN = REPO_RAW.replace(/\/main$/, '/daten') + '/onepiece.json';
  async function opRows() {
    const repo = await cached('op_daten', 20 * H, async () => {
      // Zeitstempel je 6 Stunden: kein altes „404“ oder alter Stand aus einem Zwischenspeicher (Browser-Test 15.12.)
      const j = await get(`${OP_DATEN}?h=${Math.floor(Date.now() / (6 * H))}`, 'json');
      if (!j || j.v !== 1 || !Array.isArray(j.p) || j.p.length < 5000) throw new NoCache('Datei unvollständig');
      if (!(Date.now() - j.t < 3 * 24 * H)) throw new NoCache('Datei veraltet');
      return { at: j.at, t: j.t, p: j.p };
    }).catch(() => null);
    // gespeicherte Datei (bei Netzfehler) nur, solange sie frisch genug ist; alte große Cardmarket-Einträge aufräumen
    if (repo && Date.now() - repo.t < 3 * 24 * H) { idb.del('op_products'); idb.del('op_prices'); return repo; }
    const products = await cached('op_products', 7 * 24 * H, async () =>
      (await get(`${CM}/productList/products_singles_18.json`, 'json')).products.map(p => [p.idProduct, p.name, p.idExpansion, p.dateAdded]));
    const prices = await cached('op_prices', 20 * H, async () => {
      const d = await get(`${CM}/priceGuide/price_guide_18.json`, 'json');
      return { at: d.createdAt, g: d.priceGuides.map(g => [g.idProduct, g.trend, g.avg30, g.avg7, g.low]) };
    });
    const pm = new Map(prices.g.map(g => [g[0], g]));
    return { at: prices.at, p: products.map(x => { const g = pm.get(x[0]) || []; return [x[0], x[1], x[2], x[3], g[1], g[2], g[3], g[4]]; }) };
  }
  function opDb() {
    return opP || (opP = (async () => {
      const d = await opRows();
      const db = E.prepareOnePiece(
        d.p.map(x => ({ idProduct: x[0], name: x[1], idExpansion: x[2], dateAdded: x[3] })),
        d.p.map(x => ({ idProduct: x[0], trend: x[4] ?? null, avg30: x[5] ?? null, avg7: x[6] ?? null, low: x[7] ?? null })));
      db.at = d.at;
      return db;
    })().catch(e => { opP = null; throw e; }));
  }
  // F-084. TCGdex verwendet %3F als Kennung, auf der Karte steht ein Fragezeichen.
  const printedId = m => m.set?.id==='exu' && m.card.localId==='%3F' ? '?' : m.card.localId;
  function tcgdexCard(id, lang) {
    return cached(`tcgdex:${lang}:${id}`, 12 * H, () => limit(() => get(`https://api.tcgdex.net/v2/${lang}/cards/${encodeURIComponent(id)}`, 'json'))
      .then(c => ({ cm: (c.pricing && c.pricing.cardmarket) || null, rarity: c.rarity || null, firstEd: !!(c.variants && c.variants.firstEdition) })));
  }

  // eBay „verkaufte Artikel“ (nur eingeloggt sichtbar → im eigenen Safari, gleiche Domain)
  // ───────────── eBay schonen ─────────────
  // eBay sperrt bei zu vielen Abfragen vorübergehend („Something went wrong on our end“). Deshalb:
  // nur eine Abfrage gleichzeitig, mindestens 8 s Abstand, höchstens 100 pro Stunde (über alle Tabs; bis v0.6.2 20, bis v0.8.3 50; Nutzer-Entscheide 14.12.),
  // und nach einer Abweisung eine gestaffelte Pause: 15 min, bei der zweiten binnen 24 h 1 h, danach 4 h.
  // Die Pause lässt sich im Etikett aufheben (dann genau eine Abfrage). Abweisungen von fremden Seiten (Kleinanzeigen)
  // pausieren eBay nicht, sie schalten nur die Abfragen von dort ab.
  const EBAY_GAP = 8000, EBAY_PER_HOUR = 100, EBAY_PAUSES = [15 * 60e3, H, 4 * H];
  const BLOCK_RE = /Something went wrong on our end|Please go back and try again|errors\.edgesuite\.net|Pardon Our Interruption/i;
  const clock = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  // Zustand im gemeinsamen Speicher (gilt für eBay und Kleinanzeigen); Stand älterer Versionen aus der eBay-IndexedDB übernehmen
  const EBAY_LIKE = IS_EBAY || (!IS_KA && !IS_VINTED && !IS_SHOP && !IS_WN && !IS_SCP && !IS_PC && !IS_130 && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)); // (Testseiten simulieren eBay)
  const SITE = EBAY_LIKE ? 'eBay' : IS_KA ? 'Kleinanzeigen' : IS_VINTED ? 'Vinted' : IS_SHOP ? SHOP[1] : IS_WN ? 'Whatnot' : location.hostname;
  // Fremde Seiten, auf denen das Skript eBay direkt fragt (über die Userscripts-App), wie auf eBay selbst. Nutzer-Entscheid
  // 14.12. für Vinted (klappt am iPhone), danach auch Kleinanzeigen (am iPhone bestätigt) und die Online-Shops. Weist eBay ab,
  // wird die Direktabfrage auf dieser Seite 30 Tage abgeschaltet (eBay selbst wird nicht pausiert); Ausweichweg „eBay-Wert holen“.
  const DIRECT_SITE = IS_VINTED || IS_KA || IS_SHOP || IS_WN;
  const OFFSITE_OFF = 30 * 24 * H;
  async function offsiteOff() {
    const off = DIRECT_SITE ? await shared.get('offsite_off:' + SITE) : null;
    return off && Date.now() - off.t < OFFSITE_OFF ? off : null;
  }
  const setOffsiteOff = reason => shared.set('offsite_off:' + SITE, { t: Date.now(), reason });
  async function ebayState() {
    const st = (await shared.get('ebay_state')) || (IS_EBAY && await idb.get('ebay_state')) || { times: [], pausedUntil: 0 };
    st.strikes = (st.strikes || []).filter(t => Date.now() - t < 24 * H); // Abweisungen der letzten 24 h
    // Pause aus v0.2.0, die von Kleinanzeigen kam (dort als Abweisung vermerkt): gilt nicht für eBay
    if (EBAY_LIKE && st.pausedUntil > Date.now() && !st.site) {
      const off = await shared.get('ebay_offsite_off');
      if (off && off.t === st.pausedAt) st.pausedUntil = 0;
    }
    return st;
  }
  async function ebayPause(reason) {
    const st = await ebayState();
    const now = Date.now();
    if (st.pausedUntil > now) return st.pausedUntil; // schon pausiert (z. B. weitere Sperrseite geöffnet): nicht verlängern
    st.strikes.push(now);
    st.pausedAt = now; st.pausedUntil = now + EBAY_PAUSES[Math.min(st.strikes.length, EBAY_PAUSES.length) - 1];
    st.reason = reason || 'unbekannt'; st.site = SITE;
    await shared.set('ebay_state', st);
    return st.pausedUntil;
  }
  async function ebayUnpause() {
    const st = await ebayState();
    st.pausedUntil = 0; // die gezählten Abweisungen bleiben: weist eBay wieder ab, wird die nächste Pause länger
    await shared.set('ebay_state', st);
  }
  // eBay-Abfrage nur auf ebay.de selbst (gleiche Seite, mit Anmeldung). Von fremden Seiten weist eBay ab (403, 13.12.):
  // dort holt „eBay-Wert holen“ den Wert über einen eBay-Tab.
  function ebayRequest(path) {
    if (typeof KPC_TEST_FETCH === 'function') return KPC_TEST_FETCH(path); // Testseite
    if (IS_EBAY) return fetch(path, { credentials: 'include' });
    const p = DIRECT_SITE && gmRaw('https://www.ebay.de' + path);
    if (!p) throw new NoCache('nur auf ebay.de');
    return p.then(x => ({ status: x.status, ok: x.status >= 200 && x.status < 300, url: x.url, text: async () => x.text }));
  }
  // eBay.com (USA) als Ersatzquelle für Topps (Nutzer 15.12.): fremde Adresse, deshalb über die Userscripts-App
  function usRequest(url) {
    if (typeof KPC_TEST_FETCH_US === 'function') return KPC_TEST_FETCH_US(url);
    const p = gmRaw(url);
    if (!p) throw new NoCache('us-nogm');
    return p.then(x => ({ status: x.status, ok: x.status >= 200 && x.status < 300, url: x.url, text: async () => x.text }));
  }
  let ebayChain = Promise.resolve();
  function ebayFetch(url, us) {
    // eine Abfrage, gedrosselt (Stundenlimit, Abstand EBAY_GAP); jede zählt zum Stundenlimit, auch die Wiederholung
    const once = async () => {
      const st = await ebayState();
      const now = Date.now();
      if (st.pausedUntil > now) throw new NoCache('pause:' + st.pausedUntil);
      st.times = st.times.filter(t => now - t < H);
      if (st.times.length >= EBAY_PER_HOUR) throw new NoCache('limit:' + (st.times[0] + H));
      const wait = st.times.length ? st.times[st.times.length - 1] + EBAY_GAP - now : 0;
      if (wait > 0) {
        await new Promise(res => setTimeout(res, wait));
        // F-026 (17.12.): Ein anderer Tab kann währenddessen pausiert oder das Limit erreicht haben.
        return once();
      }
      st.times.push(Date.now());
      await shared.set('ebay_state', st);
      let r;
      try { r = await (us ? usRequest(url) : ebayRequest(url)); } catch (e) { throw (e instanceof NoCache ? e : new NoCache('netz')); }
      if (/signin|\/login/.test(r.url || '')) throw new NoCache(us ? 'us-login' : 'login');
      const text = await r.text();
      // Sperre: Prüfseite (Captcha), Status 403/429/5xx oder Sperrtext ohne Suchergebnisse (der Text allein könnte in Vorlagen stecken)
      const reason = /splashui|captcha|challenge/i.test(r.url || '') ? 'Prüfseite (Captcha)'
        : (r.status === 403 || r.status === 429 || r.status >= 500) ? `Status ${r.status}`
        : (BLOCK_RE.test(text) && !/su-item-card|s-item__|srp-results/.test(text)) ? 'Sperrseite' : null;
      return { r, text, reason };
    };
    const job = ebayChain.then(async () => {
      let { r, text, reason } = await once();
      // Status 403 ist oft nur kurz (Nutzer 14.12.: nach dem Neuladen am iPhone ging es wieder): genau einmal nachfragen,
      // frühestens nach dem üblichen Abstand. Captcha, 429, 5xx und Sperrseite pausieren weiter sofort.
      if (reason === 'Status 403') {
        await new Promise(res => setTimeout(res, 5000));
        ({ r, text, reason } = await once());
        if (reason) reason += ' (auch beim 2. Versuch)';
      }
      if (reason && us) { await shared.set('us_off', { t: Date.now(), reason }); throw new NoCache('us-off'); } // eBay.com: nur USA abschalten
      if (reason && !EBAY_LIKE) { await setOffsiteOff(reason); throw new NoCache('offsite'); } // fremde Seite: nur hier abschalten, eBay nicht pausieren
      if (reason) throw new NoCache('pause:' + await ebayPause(reason));
      if (!r.ok) throw new NoCache(`eBay-Fehler ${r.status}`); // anderer Fehler: nicht pausieren, nicht speichern
      return text;
    });
    ebayChain = job.catch(() => {});
    return job;
  }

  // nur im Speicher nachsehen (keine Anfrage an eBay)
  async function peek(key, maxAge, store = idb) {
    const m = mem.get(key);
    if (m && Date.now() - m.t < maxAge) return m.v;
    const hit = await store.get(key);
    if (hit && Date.now() - hit.t < maxAge) { mem.set(key, hit); return hit.v; }
    return undefined;
  }
  // eBay-Verkaufswerte 5 Tage speichern (Nutzer-Entscheid 14.12., vorher 12 h): Slab-Preise ändern sich selten über Nacht,
  // und eine schon angesehene Karte kostet keine Abfrage. „Neu laden“ im Etikett holt frische Werte.
  const SOLD_TTL = 5 * 24 * H;
  async function ebaySoldCached(query) {
    const v = await peek(`sold:${query}`, SOLD_TTL, shared);
    if (v === undefined) throw new NoCache('nicht gespeichert');
    return v;
  }
  function ebaySold(query, fresh) {
    return cached(`sold:${query}`, fresh ? 0 : SOLD_TTL, async () => {
      if (!IS_EBAY && typeof KPC_TEST_FETCH !== 'function') { // Testseite oder fremde Seite
        if (typeof KPC_TEST_SOLD === 'function' && EBAY_LIKE) return KPC_TEST_SOLD(query);
        if (!DIRECT_SITE || !gmXhr()) throw new NoCache('nur auf ebay.de');
      }
      const url = `/sch/i.html?_nkw=${encodeURIComponent(query)}&LH_Sold=1&LH_Complete=1&_ipg=60&_sop=13`;
      const doc = new DOMParser().parseFromString(await ebayFetch(url), 'text/html');
      if (isSignin(doc)) throw new NoCache('login');
      return { items: soldItems(doc), at: Date.now() };
    }, shared); // gemeinsam für eBay und Kleinanzeigen
  }
  // eBay.com-Verkäufe: Dollar-Preise mit dem EZB-Kurs in Euro umgerechnet. Abgewiesen → 24 h keine USA-Abfragen,
  // nicht angemeldet → 6 h nicht erneut (eBay.de läuft normal weiter)
  const US_OFF = 24 * H, US_LOGIN = 6 * H;
  async function usBlocked() {
    const off = await shared.get('us_off'), lg = await shared.get('us_login');
    if (off && Date.now() - off.t < US_OFF) return 'off';
    if (lg && Date.now() - lg.t < US_LOGIN) return 'login';
    return null;
  }
  async function ebaySoldUSCached(query) {
    const v = await peek(`sold:us:${query}`, SOLD_TTL, shared);
    if (v === undefined) throw new NoCache('nicht gespeichert');
    return v;
  }
  function ebaySoldUS(query, fresh) {
    return cached(`sold:us:${query}`, fresh ? 0 : SOLD_TTL, async () => {
      const b = await usBlocked();
      if (b) throw new NoCache('us-' + b);
      const fx = await fxRates().catch(() => null);
      if (!fx || !fx.rates.USD) throw new NoCache('us-fx');
      const url = `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(query)}&LH_Sold=1&LH_Complete=1&_ipg=60&_sop=13`;
      let html;
      try { html = await ebayFetch(url, true); } catch (e) {
        if (e instanceof NoCache && e.message === 'us-login') await shared.set('us_login', { t: Date.now() });
        throw e;
      }
      const doc = new DOMParser().parseFromString(html, 'text/html');
      if (isSignin(doc)) { await shared.set('us_login', { t: Date.now() }); throw new NoCache('us-login'); }
      return { items: soldItems(doc, fx.rates), at: Date.now(), fx: fx.date, usd: fx.rates.USD };
    }, shared);
  }
  const usSoldUrl = q => `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(q)}&LH_Sold=1&LH_Complete=1&_ipg=60&_sop=13`;
  const EN_MON = { jan: 'Jan', feb: 'Feb', mar: 'Mär', apr: 'Apr', may: 'Mai', jun: 'Jun', jul: 'Jul', aug: 'Aug', sep: 'Sep', oct: 'Okt', nov: 'Nov', dec: 'Dez' };
  const isSignin = doc => !!doc.querySelector('form[action*="signin"], #signin-form, input#userid');
  // verkaufte Angebote aus einer eBay-Suchergebnisseite lesen (abgefragt oder die gerade offene Seite)
  function soldItems(doc, rates) { // rates: eBay.com (Preise in Dollar, englisches Datum)
    const items = [];
    for (const li of doc.querySelectorAll('li.su-item-card, li.s-item, li.s-card')) {
      const t = li.querySelector('.su-item-card__title [role=heading], .su-item-card__title, .s-item__title, .s-card__title');
      const pr = li.querySelector('.su-item-card__price, .s-item__price, .s-card__price');
      if (!t || !pr) continue;
      const title = t.textContent.replace(/^Neues Angebot\s*/i, '').trim();
      if (!title || /Shop on eBay/i.test(title)) continue;
      const all = li.textContent || '';
      let price = null, orig = null;
      if (rates) {
        if (/\bto\b|\bbis\b/i.test(pr.textContent)) continue; // Preisspanne (Varianten)
        const f = E.parseForeign(pr.textContent);
        if (f && rates[f.cur]) { price = { value: Math.round(f.amount / rates[f.cur] * 100) / 100 }; orig = `${f.amount.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${f.cur}`; }
        else if (/€|EUR/.test(pr.textContent)) price = E.parsePrice(pr.textContent);
      } else price = E.parsePrice(pr.textContent);
      if (!price || price.range) continue;
      let date = null;
      const d = /Verkauft\s+(?:am\s+)?(\d{1,2}\.?\s*[A-Za-zäöü]+\.?\s*\d{4})/.exec(all);
      if (d) date = d[1];
      else { const u = /Sold\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/.exec(all); if (u && EN_MON[u[1].toLowerCase()]) date = `${+u[2]}. ${EN_MON[u[1].toLowerCase()]} ${u[3]}`; }
      const a = li.querySelector('a[href*="/itm/"]');
      // Codex-Test B-039 (16.12.): Der tatsächliche Preis kann auch ohne Streichung verborgen sein.
      items.push({ title, price: price.value, orig, date, offer: !!li.querySelector('s, .STRIKETHROUGH, .strikethrough') || /best offer accepted|preisvorschlag\s+(?:wurde\s+)?(?:akzeptiert|angenommen)|mit\s+preisvorschlag\s+verkauft/i.test(all),
        url: a ? new URL(a.getAttribute('href'), rates ? 'https://www.ebay.com' : 'https://www.ebay.de').href.split('?')[0] : null }); // Links gelten auch auf Kleinanzeigen
    }
    return items;
  }

  // „7. Dez. 2026“ / „29. Nov 2026“ → Zeitstempel (Reihenfolge der Verkäufe, auch über zwei Suchen hinweg)
  const DE_MON = { jan: 0, feb: 1, mär: 2, mar: 2, mrz: 2, apr: 3, mai: 4, jun: 5, jul: 6, aug: 7, sep: 8, okt: 9, nov: 10, dez: 11 };
  function soldTime(d) {
    const m = /(\d{1,2})\.?\s*([A-Za-zäÄ]+)\.?\s*(\d{4})/.exec(d || '');
    const mon = m && DE_MON[m[2].slice(0, 3).toLowerCase()];
    return mon == null ? 0 : new Date(+m[3], mon, +m[1]).getTime();
  }
  // Marktwert = Durchschnitt der letzten (höchstens) 5 Verkäufe (Nutzer-Entscheid 14.12.: „die letzten 3–5 Verkäufe
  // zusammenrechnen“). Verkäufe per Preisvorschlag zählen nicht: eBay zeigt dort nur den alten Angebotspreis.
  const SOLD_RECENT = 5;
  // onPartial (C10, Gesamttest 15.12.: 3 Slabs nacheinander erst nach 1,5 / 25 / 33 s): Zwischenwert nach der 1. Suche zeigen,
  // solange die 2. noch in der Warteschlange steht. Gleiche eBay-Last, der Wert steht nur früher da.
  // Wert aus Verkäufen (eBay.de, eBay.com, 130point, PriceCharting): neueste zuerst, Ausreißer, Preisabfall, Durchschnitt
  function soldStats(r, arr, ebaySales = false) {
    arr = arr.map((h, i) => [h, i]).sort((a, b) => (soldTime(b[0].date) - soldTime(a[0].date)) || (a[1] - b[1])).map(x => ({ ...x[0] })); // neueste zuerst
    // F-049 (18.12.): Auch eine einzelne, teure Ausgabe kann die abgebildete sein.
    // Nur bereits passende Verkäufe, vor Mehrheits- und Preisfilter, ohne Preisvorschläge.
    let choiceRows = null, conflict = null;
    // F-062 (Chrome, 18.12.) Bei Rayquaza GX verdrängten drei 177a-Verkäufe
    // die andere Nummer. Ohne eigene Nummer entscheidet die Mehrheit nicht.
    if (r.p.game === 'pokemon') {
      conflict = E.mixedNumbers(r.p, r.pokemon, arr.filter(h => !h.offer).map(h => h.title));
    }
    if (ebaySales && EBAY_LIKE && r.p.game === 'topps') {
      let candidates = arr.filter(h => !h.offer);
      if (E.toppsParts(r.p).product === 'now') {
        const other = E.consensus(r.p, r.pokemon, candidates.map(h => h.title), true);
        candidates = candidates.filter((h, i) => !other[i]);
      }
      conflict = E.mixedNumbers(r.p, r.pokemon, candidates.map(h => h.title));
      if (conflict) choiceRows = candidates;
    }
    // Ausreißer (falsch zugeordnet, beschädigt, Sammelverkauf): mehr als 1,8-mal bzw. weniger als die Hälfte des Medians
    // der neuesten 10 Verkäufe zählen nicht (ab 4 Verkäufen; bei 3 nur grobe Ausreißer über 2,5-mal bzw. unter 0,4-mal,
    // iPhone 15.12.: Bisasam PSA 10 mit 19,50 €, 69,52 € und 969,54 €)
    const win = arr.filter(h => !h.offer && !h.other).slice(0, 10).map(h => h.price).sort((a, b) => a - b);
    const med = win.length >= 3 ? (win[Math.floor((win.length - 1) / 2)] + win[Math.ceil((win.length - 1) / 2)]) / 2 : null;
    const [hiF, loF] = win.length >= 4 ? [1.8, 0.5] : [2.5, 0.4];
    if (med) for (const h of arr) if (!h.offer && !h.other && (h.price > med * hiF || h.price < med * loF)) h.outlier = true;
    // Preis gefallen: Sind mind. 2 der 3 neuesten Verkäufe „Ausreißer nach unten“ und liegen nah beieinander, gelten nur sie
    // (Chrome-Test 14.12.: Meganium Neo Genesis PSA 9 heute 441/482 €, davor 800–1.692 € → max. Gebot 1.015 € war zu hoch)
    let drop = null;
    const fresh = arr.filter(h => !h.offer && !h.other).slice(0, 3), lowFresh = fresh.filter(h => h.outlier && h.price < med);
    if (lowFresh.length >= 2 && Math.max(...lowFresh.map(h => h.price)) <= Math.min(...lowFresh.map(h => h.price)) * 1.35) {
      const older = arr.filter(h => !h.offer && !h.other && !h.outlier);
      drop = { min: Math.min(...older.map(h => h.price)), max: Math.max(...older.map(h => h.price)), n: older.length };
      for (const h of older) h.older = true;
      for (const h of lowFresh) h.outlier = false;
    }
    const counted = arr.filter(h => !h.offer && !h.outlier && !h.other && !h.older);
    // Preise uneinheitlich (Chrome-Test 15.12., Ace OP13-119 Super Alt Art PSA 10: 288 €, 1.610 €, 6.750 €, 7.600 € → der Median
    // lag zwischen den Gruppen, gezählt blieb nur 6.750 €, vermutlich Red Manga ohne „Red“ im Titel → „✓ lohnt“, max. Gebot 5.393 €):
    // fällt die Mehrheit der neuesten Verkäufe als Ausreißer heraus, ist der Wert unsicher → kein Vergleich, kein max. Gebot
    const winItems = arr.filter(h => !h.offer && !h.other).slice(0, 10);
    const spread = !drop && winItems.length >= 3 && winItems.filter(h => !h.outlier).length * 2 < winItems.length
      ? { min: Math.min(...winItems.map(h => h.price)), max: Math.max(...winItems.map(h => h.price)), n: winItems.length } : null;
    const recent = counted.slice(0, SOLD_RECENT), prices = recent.map(h => h.price);
    const value = prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length * 100) / 100 : null;
    const lastUsed = recent.length ? arr.indexOf(recent[recent.length - 1]) : -1;
    // Liste: alle gezählten Verkäufe sichtbar (Chrome-Test 14.12.: 6 Preisvorschläge verdrängten gezählte Verkäufe), Rest bis 8 Zeilen
    let items = arr.slice(0, Math.max(lastUsed + 1, 3));
    if (items.length > 8) { const keep = new Set(recent); let room = Math.max(0, 8 - recent.length); items = items.filter(h => keep.has(h) || room-- > 0); }
    const mixed = conflict || E.mixedNumbers(r.p, r.pokemon, recent.map(h => h.title));
    return { n: prices.length, total: counted.length, value, min: prices.length ? Math.min(...prices) : null, max: prices.length ? Math.max(...prices) : null,
      newest: recent.length ? soldTime(recent[0].date) : 0, items, drop, spread, mixed,
      choiceRows };
  }
  // fehlt im Angebot Jahrgang/Nummer/Produkt: Verkäufe einer anderen Ausgabe zählen nicht (Mehrheit der Verkäufe entscheidet)
  const markOtherOf = (r, arr) => { const cons = E.consensus(r.p, r.pokemon, arr.map(h => h.title)); arr.forEach((h, i) => { if (cons[i]) h.other = cons[i]; }); };
  async function soldValue(r, cacheOnly, fresh, onPartial) {
    const filter = E.soldFilter(r.p, r.pokemon);
    const loose = E.soldFilter(r.p, r.pokemon, { anyLang: true }); // gleiche Karte + Note, aber andere Sprache
    const vari = E.soldFilter(r.p, r.pokemon, { anyVariant: true }); // gleiche Karte, Note und Sprache, andere Version (nur zur Info)
    const hits = [], alt = [], ver = [];
    const add = E.addSale; // F-042: Auch bei zwei Umrechnungskursen zählt der Verkauf einmal.
    const get = q => cacheOnly ? ebaySoldCached(q) : ebaySold(q, fresh);
    let used = null, at = null;
    const seen = res => { if (res.at) at = at ? Math.min(at, res.at) : res.at; };
    const stats = arr => soldStats(r, arr);
    const markOther = arr => markOtherOf(r, arr);
    const qs = (r.queries || []).slice(0, 2); // höchstens 2 eBay-Suchen je Karte
    for (const [qi, q] of qs.entries()) {
      let res;
      try { res = await get(q); } catch (e) {
        if (hits.length || alt.length) break; // Sperre/Limit bei der 2. Suche: vorhandene Treffer trotzdem zeigen
        if (cacheOnly) return null;
        throw e;
      }
      used = used || q; seen(res);
      for (const it of res.items) { if (filter(it.title)) add(hits, it); else if (loose(it.title)) add(alt, it); else if (vari(it.title)) add(ver, it); }
      if (hits.length >= 5) { used = q; break; }
      // Zwischenwert nur, wenn die 2. Suche wirklich bei eBay fragt (gespeichert = sofort da) und schon Verkäufe zählen
      if (qi === 0 && qs[1] && onPartial && !cacheOnly && (fresh || await peek(`sold:${qs[1]}`, SOLD_TTL, shared) === undefined)) {
        const ph = hits.map(x => ({ ...x }));
        markOther(ph);
        const st = soldStats(r, ph, true);
        if (st.n && !st.choiceRows) onPartial({ ...st, alt: stats([]), ver: null, us: null, p130: null, usTried: false, usNote: null, usOff: null, usMissing: false,
          ersatz: null, ersatzMissing: false, ersatzTried: false, at, query: q, partial: true });
      }
    }
    markOther(hits);
    // Topps ohne gezählten eBay.de-Verkauf (Nutzer 15.12.): eine Suche auf eBay.com (USA), Dollar mit EZB-Kurs umgerechnet
    let usHits = [], usInfo = null, usNote = null, usOff = null;
    if (r.p.game === 'topps' && !hits.some(h => !h.offer && !h.other) && (r.queries || []).length) {
      const q = r.queries[0];
      try {
        const res = await (cacheOnly ? ebaySoldUSCached(q) : ebaySoldUS(q, fresh));
        for (const it of res.items) if (filter(it.title)) add(usHits, it);
        markOther(usHits);
        usInfo = { query: q, fx: res.fx, usd: res.usd, at: res.at };
      } catch (e) {
        usNote = e instanceof NoCache && /^us-(login|off|nogm|fx)$/.test(e.message) ? e.message.slice(3) : cacheOnly ? 'missing' : 'error';
        if (usNote === 'off') usOff = await shared.get('us_off').catch(() => null); // Zeitpunkt und Grund anzeigen
      }
    }
    // Ersatzwert (Nutzer-Entscheid 14.12.): keine Verkäufe mit dieser Note → eine Suche ohne Note (nur Grader); zählen dann
    // Verkäufe derselben Karte mit der nächstliegenden Note. Nur in diesem Fall eine 3. Suche.
    const byGrade = new Map();
    let ersatzMissing = false, ersatzTried = false;
    if (!hits.length && !alt.length && r.ersatzQuery && !usHits.some(h => !h.offer && !h.other)) {
      let res = null;
      try { res = await get(r.ersatzQuery); } catch (e) { ersatzMissing = true; }
      if (res) {
        ersatzTried = true; seen(res);
        const near = E.soldFilter(r.p, r.pokemon, { anyGrade: true });
        for (const it of res.items) {
          if (filter(it.title)) { add(hits, it); continue; } // doch Verkäufe mit derselben Note (anders geschrieben)
          if (loose(it.title)) { add(alt, it); continue; }
          const g = near(it.title);
          if (typeof g === 'number') { if (!byGrade.has(g)) byGrade.set(g, []); add(byGrade.get(g), it); }
        }
        if (hits.length || alt.length) used = r.ersatzQuery;
      }
    }
    let ersatz = null;
    if (!hits.length && !alt.length && byGrade.size) {
      const want = E.gradeKey(r.p.grading);
      const all = [...byGrade].map(([grade, arr]) => ({ grade, ...stats(arr) })).filter(x => x.n)
        .sort((a, b) => (Math.abs(a.grade - want) - Math.abs(b.grade - want)) || (a.grade - b.grade)); // nächste Note, bei Gleichstand die schlechtere
      if (all.length) ersatz = { ...all[0], firm: r.p.grading.firm, query: r.ersatzQuery, others: all.slice().sort((a, b) => b.grade - a.grade) };
    }
    const us = usInfo ? { ...soldStats(r, usHits, true), ...usInfo } : null;
    // von 130point übernommene Verkäufe (Nutzer 15.12.): nur gespeichert, nie selbst abgefragt; auch neben eBay.de-Verkäufen
    // (Nutzer 15.12.: bei „wenig Daten“ 130point als Vergleich)
    let p130 = null;
    if ((r.queries || []).length) {
      const rec = await shared.get(p130Key(r.queries[0])).catch(() => null);
      if (rec && rec.v && Date.now() - rec.t < SOLD_TTL) {
        const ph = [];
        // F-059. Frühere manuelle Übernahmen bei One-Piece-Slabs erneut prüfen.
        const forced = rec.v.forced && !r.p.manualPrint && !r.p.centerPrint && !E.opSlab(r.p);
        for (const it of rec.v.items) if (forced || filter(it.title)) add(ph, { ...it });
        if (!forced) markOther(ph);
        p130 = { ...stats(ph), at: rec.t, fx: rec.v.fx, usd: rec.v.usd, words: rec.v.words, read: rec.v.read, forced, none: !!rec.v.none };
      }
    }
    // Verkäufe anderer Versionen derselben Karte (D, Nutzer 15.12.: „5 Verkäufe anderer Versionen nicht gezählt“): Anzahl je
    // Version und die neuesten 8 zum Aufklappen; kommt aus denselben eBay-Antworten, keine zusätzliche Abfrage
    let verInfo = null;
    if (ver.length) {
      const items = ver.map((x, i) => [x, i]).sort((a, b) => (soldTime(b[0].date) - soldTime(a[0].date)) || (a[1] - b[1]))
        .map(x => ({ ...x[0], ver: E.versionDiff(r.p, x[0].title) }));
      const groups = new Map();
      for (const it of items) groups.set(it.ver, (groups.get(it.ver) || 0) + 1);
      verInfo = { n: items.length, groups: [...groups].sort((a, b) => b[1] - a[1]), items: items.slice(0, 8) };
    }
    return { ...soldStats(r, hits, true), alt: stats(alt), ver: verInfo, us: us && (us.n || us.choiceRows) ? us : null, p130, usTried: !!usInfo, usNote, usOff, usMissing: usNote === 'missing', ersatz, ersatzMissing, ersatzTried, at, query: used || (r.queries || [])[0] };
  }

  // ───────────── Oberfläche ─────────────
  const CSS = `
.kpc{margin:5px 0 3px;font:500 12.5px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:#1d1d1f;text-align:left;position:relative;z-index:2;text-transform:none;letter-spacing:normal}
.kpc *{box-sizing:border-box}
.kpc-pill{display:inline-block;text-align:left;vertical-align:top;max-width:100%;border:0;border-left:4px solid #b8bcc4;border-radius:10px;padding:5px 10px 5px 9px;font:inherit;cursor:pointer;background:#f1f2f4;color:#3a3a3c;-webkit-appearance:none;appearance:none;text-transform:none;letter-spacing:normal;width:auto;min-width:0;min-height:0;height:auto;margin:0;box-shadow:0 1px 2px rgba(0,0,0,.06);text-decoration:none;line-height:inherit}
.kpc-pill b{font-weight:700}
.kpc-pill>b:first-of-type{font-size:1.12em;font-weight:800;letter-spacing:-.01em}
.kpc-act{display:block;margin-top:2px}
.kpc-act .kpc-ok{margin-left:6px}
.kpc-ok{display:inline-block;font-weight:800;font-size:.92em;color:#fff;background:#1f8f3a;border-radius:6px;padding:0 6px;line-height:1.5;vertical-align:1px}
.kpc[data-c=green] .kpc-pill{background:#e3f7e8;color:#0b5a1f;border-left-color:#1f8f3a}
.kpc[data-c=lightgreen] .kpc-pill{background:#f2fbef;color:#2c6e1e;border-left-color:#7cc96b}
.kpc[data-c=yellow] .kpc-pill{background:#fff5d6;color:#5e4500;border-left-color:#e0a800}
.kpc[data-c=red] .kpc-pill{background:#ffe6e3;color:#8a1a10;border-left-color:#d93025}
.kpc[data-c=wait] .kpc-pill{background:#f3f4f6;color:#6e6e73;border-left-color:#b8bcc4}
.kpc[data-c=ersatz] .kpc-pill{background:#fff4e0;color:#7a3d00;border:1.5px dashed #e08a00;border-left:4px solid #e08a00}
.kpc-sub{display:block;margin-top:2px;font-size:11px;font-weight:500;opacity:.8;text-align:left}
.kpc-warn{font-weight:700;color:#a33b00}
.kpc-item .kpc-sub{font-size:12px}
.kpc-item .kpc-pill{font-size:14px;padding:7px 12px 7px 10px}
.kpc-panel{margin-top:6px;padding:10px 12px;border-radius:12px;background:#fafafc;border:1px solid #e2e2e7;font-weight:400;font-size:12.5px;line-height:1.45;color:#1d1d1f}
.kpc-panel[hidden]{display:none}
.kpc-pick{display:grid;gap:6px;margin:8px 0}
.kpc-pick button,.kpc .kpc-change{appearance:none;display:block;width:100%;box-sizing:border-box;cursor:pointer;text-align:left;background:white;border:1px solid #cbd6e5;border-radius:9px;color:#064fa9;padding:9px 10px;font:600 13px/1.35 system-ui;white-space:normal}
.kpc-pick button{min-height:44px}
.kpc-pick button:hover,.kpc .kpc-change:hover{background:#edf5ff;border-color:#3778bb}
.kpc-pick small{display:block;color:#434f61;font:400 12px/1.35 system-ui;margin-top:2px}
.kpc .kpc-change{font-size:12px;padding:7px 9px;margin-top:4px}
.kpc[data-c=pick] .kpc-pill{background:#edf5ff;color:#074485;border-left-color:#3778bb}
.kpc-panel .kpc-h{font-weight:700;font-size:13.5px;margin-bottom:6px}
.kpc-panel .kpc-sec{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#8a8a8e;margin:10px 0 2px}
.kpc-panel div.kpc-warn{margin:6px 0;padding:6px 9px;border-radius:8px;background:#fff1e0;font-weight:600;font-size:12px;color:#8a3200}
.kpc-panel .kpc-calc{margin:6px 0 4px;padding:7px 10px;border-radius:10px;background:#fff;border:1px solid #e2e2e7}
.kpc-panel .kpc-calc table{width:100%;margin:0}
.kpc-panel .kpc-calc td{padding:2px 8px 2px 0;vertical-align:baseline}
.kpc-panel .kpc-calc td:first-child{color:#6e6e73;white-space:pre-line;font-weight:400;text-align:left;width:1%;min-width:6.4em;padding-right:12px}
.kpc-panel .kpc-calc td:last-child{text-align:right;white-space:normal;font-weight:600;padding-right:0}
.kpc-panel .kpc-calc td div{font-size:11px;font-weight:500;color:#6e6e73;margin-top:1px}
.kpc-panel .kpc-calc tr.kpc-total td{border-top:1px solid #ececf0;padding-top:5px}
.kpc-panel .kpc-calc tr.kpc-total td div{font-size:11.5px;color:#1d1d1f}
.kpc-over{color:#b3261e}
.kpc-panel .kpc-calc .kpc-note{margin-top:5px}
.kpc-panel table{border-collapse:collapse;margin:3px 0}
.kpc-panel td{padding:1px 10px 1px 0;vertical-align:top}
.kpc-panel td:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}
.kpc-panel .kpc-note{color:#6e6e73;font-size:11.5px;margin-top:4px}
.kpc-panel a{color:#0654ba;text-decoration:underline}
.kpc-panel .kpc-links{margin-top:9px;display:flex;flex-wrap:wrap;gap:6px}
.kpc-panel .kpc-links a{display:inline-block;padding:5px 10px;border-radius:8px;background:#fff;border:1px solid #d1d1d6;text-decoration:none;font-weight:600;font-size:12px;color:#0654ba}
.kpc-panel details{margin-top:6px;font-size:11.5px;color:#6e6e73}
.kpc-panel summary{cursor:pointer;color:#0654ba}
.kpc-panel details table{font-size:11.5px}
.kpc-panel table.kpc-sold{width:100%}
.kpc-panel table.kpc-sold td{padding:4px 8px 4px 0}
.kpc-panel table.kpc-sold td:last-child{padding-right:0}
.kpc-panel table.kpc-sold tr+tr td{border-top:1px solid #ececf0}
.kpc-panel td.kpc-d{white-space:nowrap;color:#6e6e73;padding-right:7px;font-variant-numeric:tabular-nums}
.kpc-tt{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.kpc-why{font-size:11px;color:#6e6e73}
.kpc-panel:has(.kpc-total) .kpc-mitv{display:none}
.kpc-btn{margin-top:7px;border:1px solid #c7c7cc;border-radius:9px;background:#fff;padding:6px 11px;font:inherit;font-weight:600;color:#0654ba;cursor:pointer;-webkit-appearance:none;appearance:none}
.kpc-item{margin:8px 0 4px;padding:2px 0}
.kpc-ocr{margin:10px 8px;padding:10px 12px;border:2px solid #3665f3;border-radius:12px;background:#f5f8ff;font:500 14px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:#1d1d1f;text-align:left}
.kpc-ocr-h{font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:#5a5a5f;margin-bottom:3px}
.kpc-ocr-t{font-weight:700;font-size:15px;margin-bottom:3px}
.kpc-ocr-p{color:#3a3a3c}
`;
  function injectCss() {
    if (document.getElementById('kpc-css')) return;
    const s = document.createElement('style'); s.id = 'kpc-css'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  }
  const fmt = x => x == null ? '–' : x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  // Verkäufer mit wenigen oder schlechten Bewertungen (Chrome-Test 14.12.: 2 grüne Treffer von Verkäufern ohne Bewertung)
  const sellerWarn = sel => {
    if (!sel || sel.n == null) return null;
    if (sel.n === 0) return '⚠ Verkäufer ohne Bewertungen';
    if (sel.n < 10) return `⚠ Verkäufer: nur ${sel.n} Bewertung${sel.n === 1 ? '' : 'en'}`;
    if (sel.pct != null && sel.pct < 97) return `⚠ Verkäufer: ${String(sel.pct).replace('.', ',')} % positiv`;
    return null;
  };
  const parseSeller = t => {
    const m = /(\d{1,3}(?:[.,]\d)?)\s?%\s*positiv\w*\s*\(([\d.]+)\)/.exec(t || '') || /\(([\d.]+)\)[^%]{0,80}?(\d{1,3}(?:[.,]\d)?)\s?%\s*positiv/.exec(t || '');
    if (!m) { const z = /^\s*\S+\s*\((\d[\d.]*)\)/.exec(t || ''); return z ? { pct: null, n: parseInt(z[1].replace(/\./g, ''), 10) } : null; } // „name (0)“
    const a = /%\s*positiv\w*\s*\(/.test(m[0]);
    const pct = parseFloat((a ? m[1] : m[2]).replace(',', '.')), n = parseInt((a ? m[2] : m[1]).replace(/\./g, ''), 10);
    return Number.isFinite(n) ? { pct: Number.isFinite(pct) ? pct : null, n } : null;
  };
  const pctTxt = v => (v.pct >= 0 ? '+' : '−') + Math.abs(v.pct).toFixed(0) + '\u00a0%';
  const eur = x => Math.round(x).toLocaleString('de-DE');
  // Etikett ab 100 € ohne Cent (E, 15.12.: Etikett war am iPhone bis 4 Zeilen lang); Details behalten die Cent
  const fmtP = x => x == null ? '–' : x >= 100 ? `${eur(x)}\u00a0€` : fmt(x);
  // Verkaufsdatum kurz („12. Dez. 2026“ → „12.12.26“) für die Verkaufsliste
  const MONAT = { jan: 1, feb: 2, mär: 3, mae: 3, mrz: 3, apr: 4, mai: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dez: 12, dec: 12 };
  const dShort = d => {
    const t = String(d || '').trim(), m = /^(\d{1,2})\.?\s*([a-zä]{3})[a-zä]*\.?\s*(\d{4})$/i.exec(t);
    return m && MONAT[m[2].toLowerCase()] ? `${m[1]}.${MONAT[m[2].toLowerCase()]}.${m[3].slice(2)}` : t;
  };
  // „heute“, „gestern“, „vor 3 Tagen“ … (Verkaufsdatum ohne Uhrzeit)
  const ago = t => {
    if (!t) return null;
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const d = Math.round((d0 - t) / 864e5);
    return d <= 0 ? 'heute' : d === 1 ? 'gestern' : d < 14 ? `vor ${d} Tagen` : d < 60 ? `vor ${Math.round(d / 7)} Wochen` : `vor ${Math.round(d / 30)} Monaten`;
  };
  // Ankauf-Grenze für Händler (Nutzer-Entscheid 14.12.: Yugimon kauft für höchstens 75–80 % des Marktwerts, „✓ lohnt“,
  // wenn Angebot + Versand darunter liegt)
  const ANKAUF = [0.75, 0.80];
  const stop = e => { e.preventDefault(); e.stopPropagation(); };

  function mount(anchor, mode) {
    const box = h('div', { class: 'kpc' + (mode === 'item' ? ' kpc-item' : ''), 'data-c': 'wait' });
    const pill = h('button', { class: 'kpc-pill', type: 'button' }, '… Marktwert wird gesucht');
    const panel = h('div', { class: 'kpc-panel', hidden: true });
    box.append(pill, panel);
    let onTap = null;
    pill.addEventListener('click', e => { stop(e); if (onTap) { const f = onTap; onTap = null; f(); return; } panel.hidden = !panel.hidden; });
    box.addEventListener('click', e => e.stopPropagation());
    anchor.after(box);
    return {
      box,
      set(color, pillKids, panelKids, tap) {
        box.dataset.c = color;
        const ok = x => x != null && x !== false && x !== '';
        pill.replaceChildren(...[].concat(pillKids).flat().filter(ok));
        panel.replaceChildren(...[].concat(panelKids || []).flat().filter(ok));
        // Rechnung (max. Gebot, Ankauf) in allen Ansichten gleich oben: direkt unter Überschrift und Warnungen
        const calc = panel.querySelector(':scope > .kpc-calc');
        let at = calc && panel.querySelector(':scope > .kpc-h');
        if (at) { while (at.nextElementSibling && at.nextElementSibling !== calc && at.nextElementSibling.classList.contains('kpc-warn')) at = at.nextElementSibling; if (at.nextElementSibling !== calc) at.after(calc); }
        onTap = tap || null;
      },
      open() { panel.hidden = false; },
      remove() { box.remove(); },
    };
  }

  // Überschrift der Details: „Wert aus 1 Verkauf“ statt „Durchschnitt der letzten 1 Verkäufe“
  const avgTxt = n => n === 1 ? 'Wert aus 1 Verkauf' : `Durchschnitt der letzten ${n} Verkäufe`;
  // Links als eine Reihe Knöpfe (statt mehrerer Zeilen)
  const linkRow = (...rows) => {
    const as = rows.flat().filter(Boolean).flatMap(d => d.tagName === 'A' ? [d] : [...d.querySelectorAll('a')]);
    return as.length ? h('div', { class: 'kpc-links' }, as) : null;
  };
  function footer(extra) {
    return h('div', { class: 'kpc-note' }, extra ? [extra, ' · '] : null, `Kartenpreis-Check ${VERSION}`);
  }
  function cmSearchUrl(game, q) {
    return `https://www.cardmarket.com/de/${game === 'onepiece' ? 'OnePiece' : 'Pokemon'}/Products/Search?searchString=${encodeURIComponent(q)}`;
  }
  function soldUrl(q) { return `https://www.ebay.de/sch/i.html?_nkw=${encodeURIComponent(q)}&LH_Sold=1&LH_Complete=1&_ipg=60&_sop=13`; }
  const slabLabel = p => { const g = p.grading; return g ? `${g.firm && g.grade != null ? E.gradeName(g.firm, E.gradeKey(g)) : `${g.firm || '?'} ${g.grade != null ? String(g.grade).replace('.', ',') : ''}`.trim()}${g.unsure ? ' (Note unsicher)' : ''}` : (p.game === 'topps' ? 'Topps' : p.firstEd ? '1st Ed. RAW' : /shadow\s?less/.test(p.n) ? 'Shadowless RAW' : p.rawSpecial ? `${p.rawSpecial} RAW` : 'Karte'); };

  // ───────────── „eBay-Wert holen“: von fremden Seiten über einen eBay-Tab ─────────────
  // Von Kleinanzeigen & Co. weist eBay Abfragen des Skripts ab (403). Stattdessen öffnest du die eBay-Verkaufsliste in einem
  // neuen Safari-Tab (Link lange drücken → „In neuem Tab öffnen“, sonst startet die eBay-App). Das Skript liest die offene
  // Seite dort aus (keine eigene Abfrage) und speichert den Wert im gemeinsamen Speicher; Zurückwischen schließt den Tab,
  // und auf der Ursprungsseite steht der Wert sofort am Etikett.
  const HOLEN_MARK = '#kpc-holen=';
  const normQ = q => String(q || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const holenJob = L => ({ t: L.title, g: (L.hint && L.hint.game) || null, s: SITE, p: L.priceText || null });
  const holenUrl = (L, q) => soldUrl(q) + HOLEN_MARK + encodeURIComponent(JSON.stringify(holenJob(L)));
  // Etiketten, die auf einen Wert aus dem eBay-Tab warten: beim Zurückkehren (Tab wieder sichtbar) neu nachsehen
  const waiting = new Set();
  let doneSeen = null;
  async function checkWaiting(force) {
    if (!waiting.size || document.visibilityState === 'hidden') return;
    const done = await shared.get('holen_done');
    if (!force && done === doneSeen) return;
    doneSeen = done;
    for (const f of [...waiting]) f();
  }
  document.addEventListener('visibilitychange', () => checkWaiting(true));
  window.addEventListener('pageshow', () => checkWaiting(true));
  window.addEventListener('focus', () => checkWaiting(true));
  setInterval(() => checkWaiting(false), 3000); // falls Safari beim Zurückkehren kein Ereignis meldet

  // ───────────── Preis von SportsCardsPro übernehmen (Nutzer 14.12.) ─────────────
  // Topps ohne eBay-Wert: Der Link öffnet SportsCardsPro im selben Tab. Dort wählt das Skript die passende Karte (eindeutig →
  // automatisch, sonst tippt der Nutzer sie an), liest auf der Kartenseite den Preis der passenden Note, speichert ihn 5 Tage
  // und springt im Verlauf zurück zum Angebot. Zurückspringen statt Adresse öffnen: am iPhone öffnet eine Weiterleitung zu
  // ebay.de sonst die eBay-App. Keine eigenen Abfragen bei SportsCardsPro, nur die Seite, die der Nutzer selbst öffnet.
  const EXT_JOB = 'ext_job', EXT_BACK = 'ext_back';
  const manKey = q => 'man:' + normQ(q);
  async function manGet(r) {
    if (!r || !r.queries || !r.queries.length) return null;
    const ok = rec => rec && rec.v && Date.now() - rec.t < SOLD_TTL;
    // gespeicherte Karte muss zum Angebot passen (sonst gälte „[Mirror Holo]“ auch für die normale Karte mit derselben Suche)
    const strict = E.opSlab(r.p) || !!r.p.centerPrint;
    const fits = v => (!strict && !r.p.manualPrint && (v.forced || !v.check)) || (!!v.check && E.soldFilter({ ...r.p, grading: null }, r.pokemon || null)(v.check));
    const rec = await shared.get(manKey(r.queries[0]));
    let m = ok(rec) && fits(rec.v) ? { ...rec.v, at: rec.t } : null;
    if (!m) { // Kartenseite schon für eine andere Note übernommen: alle Noten dieser Karte sind gespeichert
      const c = await shared.get(cardKeyOf(r.queries[0])).catch(() => null);
      const want = ok(c) && fits(c.v) ? scpColumn(r.p.grading, c.v.src) : null;
      if (want) {
        const v = c.v, usdV = v.prices[want.col], sales = (v.sales || {})[want.col] || [];
        const list = Object.entries(v.prices).filter(([, x]) => x != null).map(([k, x]) => `${k}: ${x.toLocaleString('de-DE')} $`).join(' · ');
        m = usdV == null && !sales.length
          ? { src: v.src, none: true, col: want.col, what: `kein Preis für ${want.col}`, product: v.product, url: v.url, list, at: c.t, fromCard: true }
          : { src: v.src, col: want.col, note: want.note, usd: usdV, eur: usdV != null && v.rate ? Math.round(usdV / v.rate * 100) / 100 : null, rate: v.rate, fx: v.fx,
            product: v.product, url: v.url, vol: (v.vol || {})[want.col] || null, sales, chart: (v.chart || {})[want.col] || null, forced: v.forced, at: c.t, fromCard: true };
      }
    }
    // Einzelverkäufe dort (Nutzer 15.12.: „die letzten 3 bis 5 Verkäufe mit Datum“): gleiche Prüfung wie eBay.de-Verkäufe,
    // Wert = Durchschnitt der neuesten passenden (ohne Ausreißer); passt keiner, gibt es keinen Vergleichswert
    if (m && strict) {
      if (!m.none && (!m.sales?.length || !m.rate)) return null;
      m.forced = false;
    }
    if (m && !m.none && m.sales && m.sales.length && m.rate) {
      const filter = m.forced ? () => true : E.soldFilter(r.p, r.pokemon);
      const items = m.sales.map(x => ({ title: x.t, price: Math.round(x.usd / m.rate * 100) / 100, date: isoDe(x.d), url: x.u || null, orig: usdT(x.usd) }));
      const hit = items.filter(it => filter(it.title));
      if (!m.forced) markOtherOf(r, hit);
      m.st = soldStats(r, hit);
      m.skip = items.filter(it => !hit.includes(it));
      m.eur = m.st.n ? m.st.value : null;
      m.noMatch = !m.st.n;
    }
    return m;
  }
  // wenig Handel auf SportsCardsPro: weniger als 3 Verkäufe im Monat
  // eBay.de-Wert unsicher (Nutzer 15.12.): unter 3 Verkäufe oder neuester älter als 6 Wochen → US-Vergleich anbieten
  const OLD_SALE = 42 * 24 * H;
  const shaky = s => s.n < 3 || (!!s.newest && Date.now() - s.newest > OLD_SALE);
  const manName = m => (m && m.src) || 'SportsCardsPro';
  const manShort = m => (manName(m) === 'PriceCharting' ? 'PC' : 'SCP');
  const scpThin = m => !(/per\s*(day|week)/i.test(m.vol || '') || /([3-9]|\d{2,})\s*sales?\s*per\s*month/i.test(m.vol || ''));
  // mit Einzelverkäufen (Nutzer 15.12.): wenig Daten, wenn unter 3 davon passen; ohne Verkaufsliste zählt das Handelsvolumen dort
  const manThin = m => (m.st ? m.st.n < 3 : scpThin(m));
  // ganze Kartenseite (alle Noten) unter der Suche ohne Note (Nutzer 15.12.: „dort gemerkt“): andere Noten derselben Karte
  // brauchen dann keinen neuen Abruf
  const cardKeyOf = q => 'pcc:' + normQ(String(q || '').replace(/\b(?:psa|bgs|cgc|sgc|tag|ace|ags|beckett)\s*\d+(?:[.,]\d)?\b|\b(?:pristine|black\s*label|perfect|gem\s*mint)\b/gi, ' '));
  const isoDe = d => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? `${+m[3]}. ${Object.values(EN_MON)[+m[2] - 1]} ${m[1]}` : ''; };
  // Preisverlauf aus den Monatswerten von PriceCharting/SportsCardsPro (Nutzer 15.12.: Pfeil nach oben oder unten):
  // letzter Monat gegen 3 Monate davor, Pfeil ab 10 % Änderung
  const trendOf = ch => {
    if (!ch || ch.length < 4) return null;
    const last = ch[ch.length - 1][1], prev = ch[ch.length - 4][1];
    if (!(last > 0 && prev > 0)) return null;
    const pct = Math.round((last / prev - 1) * 100);
    // Codex-Test B-044 (16.12.): 9,6 % ergeben gerundet 10 %, aber noch keinen Trendpfeil.
    return { pct, last, prev, arrow: last * 10 >= prev * 11 ? '↑' : last * 10 <= prev * 9 ? '↓' : '→' };
  };
  const usdT = x => `${x.toLocaleString('de-DE', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 })} $`;
  const arrowOf = m => { const t = m && trendOf(m.chart); return t && t.arrow !== '→' ? ` ${t.arrow}` : ''; };
  // Spalte der SportsCardsPro-Preisliste zur Note des Angebots („Grade 9“ = alle Grader zusammen)
  function scpColumn(g, site = PRICE_SITE) {
    if (!g) return { col: 'Ungraded' };
    if (!g.firm || g.grade == null) return null;
    if (g.grade !== 10) return { col: `Grade ${String(g.grade)}`, note: `„Grade ${String(g.grade).replace('.', ',')}“ fasst bei ${site} alle Grader zusammen (meist PSA), nicht nur ${g.firm}.` };
    const tier = (g.firm === 'CGC' && g.perfect) || (g.firm === 'TAG' && g.pristine) || (g.firm === 'SGC' && g.pristine);
    const col = g.firm === 'BGS' ? (g.blackLabel ? 'BGS 10 Black' : 'BGS 10') : g.firm === 'CGC' && (g.pristine || g.perfect) ? 'CGC 10 Pristine'
      : ['PSA', 'SGC', 'TAG', 'ACE', 'CGC'].includes(g.firm) ? `${g.firm} 10` : null;
    if (!col) return null;
    return { col, note: tier ? `${site} hat keine eigene Spalte für ${E.gradeName(g.firm, E.gradeKey(g))}: Wert von „${col}“, die echte Karte ist meist teurer.` : null };
  }
  // „$1,234.56“ → 1234.56
  const usd = t => { const m = /\$\s*([\d,]+(?:\.\d+)?)/.exec(t || ''); return m ? parseFloat(m[1].replace(/,/g, '')) : null; };

  function extBox(title) {
    injectCss();
    const body = h('div');
    const box = h('div', { class: 'kpc-ocr' }, h('div', { class: 'kpc-ocr-h' }, title), body);
    if (IS_130) { // React-Seite: eigene Ebene unten (oben liegt das Suchfeld), außerhalb des Seitenaufbaus (sonst baut die Seite sie wieder weg)
      box.style.cssText = 'position:fixed;bottom:8px;left:8px;right:8px;z-index:2147483647;box-shadow:0 4px 18px rgba(0,0,0,.25);max-width:640px;margin:0 auto';
      document.querySelectorAll('.kpc-ocr').forEach(x => x.remove());
      document.documentElement.appendChild(box);
    } else {
      (document.querySelector('#content, main') || document.body).prepend(box);
      window.scrollTo(0, 0);
    }
    return (...kids) => body.replaceChildren(...kids.flat().filter(x => x != null && x !== false).map(x => x.nodeType ? x : h('div', null, x)));
  }
  // Zurück zum Angebot: im Verlauf so viele Schritte, wie das Skript seit dem Angebot auf SportsCardsPro gezählt hat;
  // landet der Sprung noch auf SportsCardsPro (z. B. Sicherheitsprüfung dazwischen), geht die nächste Seite weiter zurück
  async function extBack(job) {
    await shared.set(EXT_BACK, Date.now());
    if (job.newTab || !job.base) return false;
    const d = job.base - history.length;
    if (d >= 0 || d < -20) return false;
    history.go(d);
    return true;
  }
  async function scpStart() {
    const back = await shared.get(EXT_BACK);
    if (back && Date.now() - back < 20e3) { history.back(); return; } // auf dem Rückweg hier gelandet
    let job = await shared.get(EXT_JOB);
    if (!job || job.src !== (IS_PC ? 'pc' : 'scp') || Date.now() - job.at > 30 * 60e3) return; // nicht über das Etikett gekommen: nichts tun
    if (/just a moment|nur einen moment/i.test(document.title)) return; // Sicherheitsprüfung: erledigt der Nutzer, danach lädt die Seite neu
    if (!job.base) { // erste Seite von SportsCardsPro: Ausgangspunkt für den Rücksprung merken
      job = { ...job, base: history.length - 1, newTab: history.length === 1 };
      await shared.set(EXT_JOB, job);
    }
    const say = extBox('Kartenpreis-Check · Preis übernehmen');
    const want = scpColumn(job.g);
    // „SSP“/„Case Hit“ schreibt SportsCardsPro nicht in den Namen (Chrome-Test 14.12.: Kane Black Refractor /10 SSP)
    // PriceCharting: Pokémon/One Piece mit Kartenkatalog wie am Etikett (Name, Nummer, Sprache, Variante)
    const game = IS_PC ? job.game : 'topps';
    const actx = { hint: { game }, override: job.o || undefined };
    if (game === 'pokemon') actx.pokemonDb = await pokemonDb().catch(() => null);
    if (game === 'onepiece') actx.opDb = await opDb().catch(() => null);
    const r = E.analyze(game === 'topps' ? job.t.replace(/\b(ssp|case\s*hit)\b/gi, ' ') : job.t, actx);
    const fits = E.soldFilter({ ...r.p, grading: null }, r.pokemon || null); // gleiche Karte und Variante wie im Angebot (Note zählt hier nicht)
    const pickTo = async (x, go) => { await shared.set(EXT_JOB, { ...job, pick: { path: x.a.pathname, text: x.text } }); if (go) location.href = x.a.href; };
    const gradeTxt = job.g ? `${job.g.firm} ${String(job.g.grade).replace('.', ',')}` : 'ungegradet';
    const backBtn = h('button', { class: 'kpc-btn', type: 'button', on: { click: async ev => { stop(ev); await shared.set(EXT_JOB, null); if (!(await extBack(job))) say('Abgebrochen. Zurück zum Angebot: Zurück-Taste bzw. vom linken Rand wischen.'); } } }, 'Abbrechen, zurück');
    const head = h('div', { class: 'kpc-ocr-t' }, `„${job.t}“ (${gradeTxt})`);
    if (!want) return say(head, `Für ${gradeTxt} hat ${PRICE_SITE} keine passende Spalte.`, backBtn);
    // kein Preis bzw. keine passende Karte: 5 Tage merken (wie bei 130point), damit das Etikett es sagt
    const noneBtn = (what, extra) => h('button', { class: 'kpc-btn', type: 'button', on: { click: async ev => {
      stop(ev);
      await shared.set(manKey(job.q), { t: Date.now(), v: { src: PRICE_SITE, none: true, col: want.col, what, ...extra } });
      await shared.set(EXT_JOB, null);
      await shared.set('holen_done', Date.now());
      say(head, h('b', null, `Gemerkt: ${what}.`), 'Zurück zum Angebot …');
      setTimeout(async () => { if (!(await extBack(job))) say(head, 'Zurück zum Angebot: Zurück-Taste bzw. vom linken Rand wischen (neuer Tab: Tab schließen).'); }, 1200);
    } } }, `${what[0].toUpperCase() + what.slice(1)}, zurück`);

    const table = document.querySelector('#full-prices');
    if (table) { // Kartenseite: Preise je Note
      const prices = {};
      for (const tr of table.querySelectorAll('tr')) { const c = [...tr.children]; if (c.length >= 2) prices[c[0].textContent.trim()] = usd(c[1].textContent); }
      const vol = {}; // Handelsvolumen steht nur für die Hauptspalten
      const heads = [...document.querySelectorAll('#price_data tr:first-child th')].map(x => x.textContent.trim());
      [...document.querySelectorAll('#price_data tr.sales_volume td')].forEach((td, i) => { if (heads[i]) vol[heads[i]] = td.textContent.replace(/^\s*volume:\s*/i, '').trim(); });
      const h1 = (document.querySelector('h1') || {}).textContent || document.title;
      const product = h1.replace(/\s+/g, ' ').trim();
      // Codex-Test B-048 (16.12.): Die gewählte Zeile darf eine fehlende Auflage ergänzen, nie das Ziel ersetzen.
      const serial = game === 'topps' ? E.toppsParts(r.p).serial : null;
      const check = job.pick && job.pick.path === location.pathname && fits(job.pick.text) &&
        serial && E.toppsParts(E.parse(job.pick.text, { game: 'topps' })).serial === serial &&
        !E.toppsParts(E.parse(product, { game: 'topps' })).serial ? product + ' /' + serial : product;
      const value = prices[want.col];
      const list = Object.entries(prices).filter(([, v]) => v != null).map(([k, v]) => `${k}: ${v.toLocaleString('de-DE')} $`).join(' · ');
      // Einzelverkäufe je Note und Monatsverlauf (Nutzer 15.12.) stehen schon in der Seite: keine weitere Abfrage
      const sales = {};
      for (const o of (document.querySelector('#completed-auctions-condition') || {}).options || []) {
        if (!/^[\w-]+$/.test(o.value || '')) continue;
        const lab = o.textContent.replace(/\s*\(\d+\)\s*$/, '').trim().replace(/\.$/, ''); // „CGC 10 Prist. (0)“
        const col = Object.keys(prices).find(l => l === lab) || Object.keys(prices).find(l => l.startsWith(lab)) || lab;
        const div = [...document.querySelectorAll(`div.${o.value}`)].find(d => d.querySelector('table'));
        const got = div ? [...div.querySelectorAll('tbody tr')].map(tr => {
          const a = tr.querySelector('td.title a'), d = ((tr.querySelector('td.date') || {}).textContent || '').trim(), p = usd((tr.querySelector('.js-price') || {}).textContent);
          return a && p && /^\d{4}-\d{2}-\d{2}$/.test(d) ? { d, t: a.textContent.replace(/\s+/g, ' ').trim().slice(0, 160), usd: p, u: a.hostname ? a.origin + a.pathname : null } : null;
        }).filter(Boolean).sort((x, y) => y.d.localeCompare(x.d)).slice(0, 12) : [];
        if (got.length) sales[col] = got;
      }
      const chart = {};
      try { // Monatswerte in Cent, Reihenfolge der Hauptspalten (Ungraded, Grade 7, 8, 9, 9.5, PSA 10)
        const js = [...document.scripts].map(x => x.textContent).find(t => /VGPC\.chart_data\s*=/.test(t)) || '';
        const cm = /VGPC\.chart_data\s*=\s*(\{[\s\S]*?\});/.exec(js), cj = cm ? JSON.parse(cm[1]) : {};
        ['used', 'cib', 'new', 'graded', 'boxonly', 'manualonly'].forEach((k, i) => {
          if (heads[i] && Array.isArray(cj[k])) chart[heads[i]] = cj[k].slice(-13).map(x => [new Date(x[0] + 12 * H).toISOString().slice(0, 7), Math.round(x[1]) / 100]);
        });
      } catch (e) { /* ohne Verlauf */ }
      const nSales = (sales[want.col] || []).length;
      if (E.opSlab(r.p)) {
        const saleFits = E.soldFilter(r.p, r.pokemon);
        if (!fits(check) || !(sales[want.col] || []).some(x => saleFits(x.t))) {
          return say(head, 'Kein belegter Einzelverkauf mit passender Karte, Note und Sprache. Bitte eine andere Ausgabe prüfen.', backBtn);
        }
      }
      // ganze Karte merken (alle Noten): andere Noten derselben Karte brauchen keinen neuen Abruf
      const fx0 = await fxRates().catch(() => null);
      const saveCard = forced => shared.set(cardKeyOf(job.q), { t: Date.now(), v: { src: PRICE_SITE, url: location.origin + location.pathname, product, check, forced: !!forced,
        prices, vol, sales, chart, rate: fx0 ? fx0.rates.USD : null, fx: fx0 ? fx0.date : null } });
      if (fits(check)) await saveCard(false);
      if (value == null && !nSales) return say(head, `Diese Karte: ${product}`, h('div', null, h('b', null, `Für „${want.col}“ hat ${PRICE_SITE} keinen Preis.`)),
        list ? h('div', { class: 'kpc-note' }, `Vorhanden: ${list}`) : null, 'Andere Karte wählen (zurück zur Liste) oder:',
        h('div', { class: 'kpc-links' }, noneBtn(`kein Preis für ${want.col}`, { product, url: location.origin + location.pathname, list, check }), backBtn));
      const save = async forced => {
        const fx = fx0 || await fxRates().catch(() => null);
        if (!fx) return say(head, 'Wechselkurs der EZB gerade nicht ladbar, bitte gleich noch einmal versuchen.', backBtn);
        if (forced) await saveCard(true);
        const eurV = value != null ? Math.round(value / fx.rates.USD * 100) / 100 : null;
        const v = { src: PRICE_SITE, col: want.col, note: want.note, usd: value, eur: eurV, rate: fx.rates.USD, fx: fx.date, product,
          url: location.origin + location.pathname, vol: vol[want.col] || null, prices, sales: sales[want.col] || [], chart: chart[want.col] || null, check, forced: !!forced };
        await shared.set(manKey(job.q), { t: Date.now(), v });
        await shared.set(EXT_JOB, null);
        await shared.set('holen_done', Date.now());
        const okTxt = `Gespeichert ✓ ${want.col}: ${value != null ? `${value.toLocaleString('de-DE')} $ ≈ ${fmt(eurV)}` : 'ohne Preis'}${nSales ? `, ${nSales} ${nSales === 1 ? 'Verkauf' : 'Verkäufe'} mit Datum` : ''}`;
        say(head, h('div', null, h('b', null, okTxt)), `Karte: ${product} (alle Noten gemerkt)`, 'Zurück zum Angebot …');
        setTimeout(async () => { if (!(await extBack(job))) say(head, h('div', null, h('b', null, okTxt)), 'Zurück zum Angebot: Zurück-Taste bzw. vom linken Rand wischen (neuer Tab: Tab schließen). Dort steht der Wert am Etikett.'); }, 1200);
      };
      if (!fits(check)) return say(head, `Diese Karte: ${product}`, h('div', { class: 'kpc-warn' }, 'Passt laut Titel nicht ganz zum Angebot (Jahr, Produkt, Nummer, Parallele oder Auflage weichen ab). Bitte prüfen.'),
        h('div', { class: 'kpc-links' }, h('button', { class: 'kpc-btn', type: 'button', on: { click: ev => { stop(ev); save(true); } } }, `Trotzdem übernehmen (${want.col}${value != null ? `: ${value.toLocaleString('de-DE')} $` : ''})`), backBtn));
      return save();
    }
    // Suchliste: passende Karte suchen; eindeutig → öffnen, sonst markieren und den Nutzer wählen lassen
    const rows = [...document.querySelectorAll('#games_table tbody tr')].map(tr => {
      const a = tr.querySelector('td.title a'), set = tr.querySelector('td.console'), td = tr.querySelector('td.title');
      // die Auflage („/10“) steht neben dem Link; „/10 #46“ statt „#46 /10“: sonst liest die Erkennung „46/10“ als Auflage
      const ser = (/\/\s?\d+/.exec(td ? td.textContent.replace(a ? a.textContent : '', ' ') : '') || [''])[0];
      return a ? { tr, a, text: `${set ? set.textContent.trim() : ''} ${ser} ${a.textContent.trim()}`.replace(/\s+/g, ' ') } : null;
    }).filter(Boolean);
    if (!rows.length) return say(head, 'Keine Karten in der Liste. Suche oben anpassen oder:', h('div', { class: 'kpc-links' }, noneBtn('Karte nicht gefunden', { url: location.href }), backBtn));
    const hits = rows.filter(x => fits(x.text));
    // mehrere Treffer: die Parallele ohne zusätzliche Wörter („Gold Refractor“ statt „Gold Lava Refractor“)
    const lc = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    // Varianten-Wörter der Seite gelten als genannt, wenn das Angebot die Variante anders schreibt („Alt Leader“ → „[Alternate Art]“)
    const ov = r.p.game === 'onepiece' ? (r.p.variant || {}) : {};
    const own = lc(job.t) + (r.p.reverse ? ' reverse mirror holo' : '') + (ov.alt ? ' alternate art parallel' : '') + (ov.manga ? ' manga super alternate art' : '')
      + (ov.wanted ? ' wanted poster' : '') + (ov.sp ? ' sp special' : '') + (ov.tr ? ' treasure rare' : '');
    const bw = x => lc((/\[([^\]]+)\]/.exec(x.text) || [])[1] || '').split(/\s+/).filter(Boolean);
    const extra = x => bw(x).filter(w => w !== 'refractor' && !own.includes(w)).length;
    // bei Gleichstand die Variante, deren Wörter im Angebot stehen (Live-Test 15.12.: „Crobat 14/95 League Promo Crosshatch Holo“
    // → „Crobat [Crosshatch League] #14“ statt zusätzlich „Crobat #14“; „Gold Refractor“ → „[Gold Refractor]“ statt „[Refractor]“)
    const named = x => bw(x).filter(w => own.includes(w)).length;
    const least = hits.length > 1 ? hits.filter(x => extra(x) === Math.min(...hits.map(extra))) : hits;
    const best = least.length > 1 ? least.filter(x => named(x) === Math.max(...least.map(named))) : least;
    if (best.length === 1 && extra(best[0]) === 0 && !job.pick) { // nur beim ersten Mal (zurück zur Liste: nicht wieder dieselbe öffnen)
      say(head, `Passende Karte gefunden: ${best[0].a.textContent.trim()} – wird geöffnet …`, backBtn);
      best[0].tr.style.outline = '3px solid #1e8e3e';
      setTimeout(() => pickTo(best[0], true), 300); // Nutzer 15.12.: direkt zur Karte
      return;
    }
    for (const x of rows) x.a.addEventListener('click', ev => { if (ev.button || ev.metaKey || ev.ctrlKey) return; ev.preventDefault(); pickTo(x, true); }); // gewählte Zeile merken, dann öffnen
    for (const x of hits) { x.tr.style.outline = '3px solid #1e8e3e'; x.tr.style.background = '#eaf7ee'; }
    say(head, hits.length ? `${hits.length} passende Karten (grün markiert): bitte die richtige antippen.` : 'Keine Karte passt eindeutig zum Angebot: bitte die richtige antippen oder die Suche oben anpassen.',
      `Danach liest das Skript den Preis für „${want.col}“ und springt zurück zum Angebot.`, h('div', { class: 'kpc-links' }, hits.length ? null : noneBtn('Karte nicht gefunden', { url: location.href }), backBtn));
  }

  // ───────────── 130point: Verkäufe übernehmen (Nutzer 15.12.) ─────────────
  // 130point zeigt verkaufte Angebote (meist eBay.com) mit dem echten Preis, auch bei angenommenen Preisvorschlägen. Die Suche
  // hat keine eigene Adresse: Das Skript trägt die Suchwörter in das Suchfeld der vom Nutzer geöffneten Seite ein (eine Suche,
  // wie von Hand), liest die Treffer, speichert sie 5 Tage und springt zurück. Gezählt wird beim Angebot mit denselben Regeln
  // wie bei eBay (gleiche Karte, Note, Ausreißer, letzte 5).
  const p130Key = q => 'p130:' + normQ(q);
  function p130Cards() { // Karten der Ergebnisliste: Titel, Preis (bei Preisvorschlag der angenommene), Art, Datum
    const out = [];
    for (const a of document.querySelectorAll('a')) {
      if (!/group\/card/.test(a.className)) continue;
      const leaves = [...a.querySelectorAll('*')].filter(e => !e.children.length && e.textContent.trim());
      const dateEl = leaves.find(e => /^\d{1,2} [A-Za-z]{3} \d{2} \d{2}:\d{2}/.test(e.textContent.trim()));
      if (!dateEl) continue; // „Similar Items for Sale“: laufende Angebote ohne Verkaufsdatum
      const dm = /^(\d{1,2}) ([A-Za-z]{3}) (\d{2})/.exec(dateEl.textContent.trim()), mon = EN_MON[dm[2].toLowerCase()]; // „25 Nov 26“
      const priceEl = leaves.find(e => /^[$€£]?\s?[\d.,]+\s?[A-Z]{3}$/.test(e.textContent.trim()) && getComputedStyle(e.parentElement).textDecorationLine !== 'line-through' && getComputedStyle(e).textDecorationLine !== 'line-through');
      const was = leaves.find(e => e !== priceEl && /^[$€£]?\s?[\d.,]+\s?[A-Z]{3}$/.test(e.textContent.trim()));
      const title = (a.querySelector('p') || {}).textContent;
      const pm = priceEl && /([\d.,]+)\s?([A-Z]{3})$/.exec(priceEl.textContent.trim());
      if (!title || !pm || mon == null) continue;
      const kind = /best offer/i.test(a.innerText) ? 'Preisvorschlag angenommen' : /auction/i.test(a.innerText) ? 'Auktion' : /fixed price/i.test(a.innerText) ? 'Sofortkauf' : '';
      // Codex-Test B-049 (16.12.): „65,00 EUR“ und „1,234.56 USD“ ohne Größenfehler.
      const dec = /[.,](\d{1,2})$/.exec(pm[1]);
      const whole = dec ? pm[1].slice(0, dec.index) : pm[1];
      if (!/^(?:\d+|\d{1,3}(?:[.,]\d{3})+)$/.test(whole)) continue;
      const amount = Number(whole.replace(/[.,]/g, '') + (dec ? '.' + dec[1] : ''));
      if (!(amount > 0) || !Number.isFinite(amount)) continue;
      out.push({ title: title.trim(), amount, cur: pm[2], kind, was: was ? was.textContent.trim() : null,
        date: `${+dm[1]}. ${mon} 20${dm[3]}`, url: a.hostname ? a.origin + a.pathname : null, host: a.hostname.replace(/^www\./, '') });
    }
    return out;
  }
  let p130Run = 0; // nach Zurück/Vor (bfcache) läuft nur der neueste Durchgang
  async function p130Start() {
    const my = ++p130Run;
    const back = await shared.get(EXT_BACK);
    if (back && Date.now() - back < 20e3) { history.back(); return; } // auf dem Rückweg hier gelandet
    let job = await shared.get(EXT_JOB);
    if (!job || job.src !== '130' || Date.now() - job.at > 30 * 60e3) return; // nicht über das Etikett gekommen: nichts tun
    if (/just a moment|nur einen moment/i.test(document.title)) return; // Sicherheitsprüfung: erledigt der Nutzer selbst
    if (!job.base) { job = { ...job, base: history.length - 1, newTab: history.length === 1 }; await shared.set(EXT_JOB, job); }
    // erst nach dem vollständigen Aufbau der Seite (React setzt Suchfeld und Inhalt beim Start zurück, Chrome-Test 15.12.)
    if (document.readyState !== 'complete') await new Promise(res => { addEventListener('load', res, { once: true }); setTimeout(res, 15000); });
    await new Promise(res => setTimeout(res, 1500));
    const say = extBox('Kartenpreis-Check · Verkäufe übernehmen');
    const head = h('div', { class: 'kpc-ocr-t' }, `„${job.t}“`);
    const backBtn = h('button', { class: 'kpc-btn', type: 'button', on: { click: async ev => { stop(ev); await shared.set(EXT_JOB, null); if (!(await extBack(job))) say('Abgebrochen. Zurück zum Angebot: Zurück-Taste bzw. vom linken Rand wischen.'); } } }, 'Abbrechen, zurück');
    const wait = async (fn, ms) => { for (let t = 0; t < ms && my === p130Run; t += 400) { const v = fn(); if (v) return v; await new Promise(res => setTimeout(res, 400)); } return null; };
    if (!job.searched) {
      say(head, `Suche „${job.words}“ wird eingetragen …`, backBtn);
      const inp = await wait(() => [...document.querySelectorAll('input[type=text], input[type=search]')].find(i => /search/i.test(i.placeholder || '') && i.offsetParent), 15000);
      if (!inp) return say(head, h('div', null, 'Suchfeld nicht gefunden. Bitte selbst suchen nach: ', h('b', null, job.words)), 'Danach liest das Skript die Verkäufe von selbst.', backBtn);
      job = { ...job, searched: Date.now() }; await shared.set(EXT_JOB, job);
      inp.focus();
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(inp, job.words);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise(res => setTimeout(res, 300));
      const btn = [...(inp.closest('form, div') || document).querySelectorAll('button')].find(b => /^search$/i.test(b.textContent.trim()))
        || [...document.querySelectorAll('button')].find(b => /^search$/i.test(b.textContent.trim()) && b.offsetParent);
      if (btn) btn.click(); else inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
    }
    say(head, `Verkäufe zu „${job.words}“ werden gelesen …`, backBtn);
    const fx = await fxRates().catch(() => null);
    if (!fx) return say(head, 'Wechselkurs der EZB gerade nicht ladbar, bitte gleich noch einmal versuchen.', backBtn);
    // gleiche Zuordnung wie am Etikett (D, Nutzer 15.12.): Pokémon/One Piece mit Kartenkatalog, Note/Sprache aus den eBay-Merkmalen
    const actx = { hint: { game: job.g || 'topps' }, override: job.o || undefined };
    if (job.g === 'pokemon') actx.pokemonDb = await pokemonDb().catch(() => null);
    if (job.g === 'onepiece') actx.opDb = await opDb().catch(() => null);
    const r = E.analyze(job.t, actx);
    const fits = E.soldFilter(r.p, r.pokemon);
    const toItems = cards => cards.map(c => {
      const rate = c.cur === 'EUR' ? 1 : fx.rates[c.cur];
      return rate ? { title: c.title, price: Math.round(c.amount / rate * 100) / 100, date: c.date, url: c.url,
        orig: `${c.amount.toLocaleString('de-DE')} ${c.cur}${c.kind ? ' · ' + c.kind : ''}${c.was && c.kind === 'Preisvorschlag angenommen' ? ` (Angebot war ${c.was})` : ''}${c.host && c.host !== 'ebay.com' ? ' · ' + c.host : ''}` } : null;
    }).filter(Boolean);
    const curWords = () => { const i = [...document.querySelectorAll('input[type=text], input[type=search]')].find(x => /search/i.test(x.placeholder || '') && x.offsetParent); return (i && i.value.trim()) || job.words; };
    const save = async (items, n, forced) => {
      await shared.set(p130Key(job.q), { t: Date.now(), v: { items, words: curWords(), fx: fx.date, usd: fx.rates.USD, read: items.length, forced: !!forced } });
      await shared.set(EXT_JOB, null);
      await shared.set('holen_done', Date.now());
      const done = h('div', null, h('b', null, `Gespeichert ✓ ${items.length} Verkäufe gelesen, ${forced ? 'alle übernommen (von dir bestätigt)' : `${n} passen zum Angebot (gleiche Karte und Note)`}.`));
      say(head, done, 'Zurück zum Angebot …');
      setTimeout(async () => { if (!(await extBack(job))) say(head, done, 'Zurück zum Angebot: Zurück-Taste bzw. vom linken Rand wischen (neuer Tab: Tab schließen). Dort steht der Wert am Etikett.'); }, 1500);
    };
    // keine passenden Verkäufe (Chrome-Test 15.12.: Mega Meganium 018/742 JP Reverse hat auf 130point keine Verkäufe, nur
    // laufende Angebote): auf Wunsch 5 Tage merken, damit das Etikett es sagt und nicht wieder zum Suchen schickt
    const noneBtn = read => h('button', { class: 'kpc-btn', type: 'button', on: { click: async ev => {
      stop(ev);
      await shared.set(p130Key(job.q), { t: Date.now(), v: { items: [], words: curWords(), fx: fx.date, usd: fx.rates.USD, read, forced: false, none: true } });
      await shared.set(EXT_JOB, null);
      await shared.set('holen_done', Date.now());
      say(head, h('b', null, 'Gemerkt: keine passenden Verkäufe auf 130point.'), 'Zurück zum Angebot …');
      setTimeout(async () => { if (!(await extBack(job))) say(head, 'Zurück zum Angebot: Zurück-Taste bzw. vom linken Rand wischen (neuer Tab: Tab schließen).'); }, 1200);
    } } }, 'Keine passenden Verkäufe, zurück');
    // Liste beobachten: fertig aufgebaut (3-mal gleich), passende Verkäufe → speichern und zurück. Passt keiner, bleibt die Seite
    // offen: Ändert der Nutzer die Suche oben, wird die neue Liste von selbst gelesen (höchstens 20 Minuten).
    let last = '', same = 0, lastSig = null, empty = 0;
    for (let i = 0; i < 1500; i++) {
      await new Promise(res => setTimeout(res, 800));
      if (my !== p130Run) return; // Seite neu gestartet (Zurück/Vor)
      if (i % 5 === 4) { const j = await shared.get(EXT_JOB); if (!j || j.at !== job.at) return; } // abgebrochen
      const c = /^\/search/.test(location.pathname) ? p130Cards() : [];
      const sig = c.map(x => x.title + x.amount).join('|');
      same = sig && sig === last ? same + 1 : 0; last = sig;
      if (!c.length) {
        if (++empty === 30) { // auch nach einer früheren Suche mit Treffern (Chrome-Test 15.12.: Meldung blieb sonst stehen)
          lastSig = null;
          say(head, h('div', { class: 'kpc-warn' }, `Keine verkauften Angebote zu „${curWords()}“. Suche oben anpassen (z. B. ohne Nummer): Das Skript liest die neue Liste von selbst.`), noneBtn(0), ' ', backBtn);
        }
        continue;
      }
      empty = 0;
      if (same < 3 || sig === lastSig) continue;
      lastSig = sig;
      const items = toItems(c), n = items.filter(it => fits(it.title)).length;
      if (n) return save(items, n, false);
      if (E.opSlab(r.p)) {
        say(head, 'Kein Verkauf mit passender Karte, Note und eindeutiger Sprache. Bitte die Suche anpassen.', noneBtn(items.length), ' ', backBtn);
        continue;
      }
      const force = h('button', { class: 'kpc-btn', type: 'button', on: { click: ev => { stop(ev); save(items, 0, true); } } }, `Trotzdem alle ${items.length} übernehmen`);
      say(head, h('div', { class: 'kpc-warn' }, `${items.length} Verkäufe gelesen, aber keiner passt genau zum Angebot (gleiche Karte und Note). Suche oben anpassen – das Skript liest die neue Liste von selbst – oder alle übernehmen, wenn die Liste sicher stimmt.`), force, ' ', noneBtn(items.length), ' ', backBtn);
    }
  }

  // ───────────── Bewertung eines Angebots ─────────────
  // Wechselkurse der EZB (täglich, kostenlos), 12 Stunden gespeichert: 1 € = rates[cur]
  const fxRates = () => cached('fx_ezb', 12 * H, async () => {
    const x = await get('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', 'text');
    const rates = {};
    for (const m of String(x).matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)) rates[m[1]] = parseFloat(m[2]);
    if (!rates.USD) throw new Error('Kurse nicht lesbar');
    return { date: (/time=['"](\d{4}-\d{2}-\d{2})['"]/.exec(x) || [])[1] || null, rates };
  });
  async function foreignOffer(text) {
    const f = E.parseForeign(text);
    if (!f) return null;
    const fx = await fxRates().catch(() => null), rate = fx && fx.rates[f.cur];
    if (!rate) return null;
    const eur = Math.round(f.amount / rate * 100) / 100;
    const day = fx.date ? fx.date.split('-').reverse().join('.') : '';
    return { value: eur, max: eur, range: false, note: `Preis ${f.amount.toLocaleString('de-DE')} ${f.cur} ≈ ${fmt(eur)} (EZB-Kurs${day ? ' vom ' + day : ''}, ohne Gebühren für die Umrechnung)` };
  }

  // F-043 (Chrome, 17.12.): Der Titel nennt kein Grading, der Artikelzustand aber BGS 9,5.
  // Nur beim selben Artikel mit unverändertem Titel übernehmen. Keine eBay-Abfrage für die Liste.
  function itemGrade(L, rec) {
    if (!rec || Date.now() - rec.t >= SOLD_TTL || rec.title !== E.norm(L.title)) return null;
    // F-047 (Chrome, 17.12.): Bei Mew stand PSA 10 im Titel und „Nicht bewertet“
    // im Zustand. Auch die explizite RAW-Angabe ist eine Information.
    const grade = rec.grade ? { grading: rec.grade } : rec.ungraded === true ? { ungraded: true, cond: rec.cond || null } : null;
    return rec.identity ? { ...grade, ...rec.identity } : grade;
  }
  // F-046 (Nutzer, 17.12.): Das Foto entscheidet. Nur die angezeigten Möglichkeiten
  // zulassen. Ein anderer Titel, eine andere Sprache oder andere Produkt-IDs heben die Wahl auf.
  function choosePrint(L, ui, title, note, options, commit, extra) {
    const buttons = options.map(o => h('button', { type: 'button', 'data-print': o.key, on: { click: e => {
      stop(e);
      for (const b of buttons) b.disabled = true;
      commit(o);
    } } }, o.text, o.hint ? h('small', null, o.hint) : null));
    ui.set('pick', [h('b', null, title + ' wählen ›'), h('span', { class: 'kpc-sub' }, 'Foto prüfen · noch kein Kaufwert')], [
      h('div', { class: 'kpc-h' }, note), h('div', null, 'Was siehst du auf der Karte oder dem Grading-Etikett?'),
      h('div', { class: 'kpc-pick', role: 'group', 'aria-label': title }, buttons),
      h('div', { class: 'kpc-note' }, 'Keine passende Angabe? Lass die Auswahl offen.'), extra, footer()]);
    if (L.openChoice) { ui.open(); L.openChoice = false; }
  }
  function changePrint(L, ui, text, reset, className = '') {
    const button = h('button', { class: 'kpc-change', type: 'button', on: { click: e => {
      stop(e); button.disabled = true; L.openChoice = true; reset();
    } } }, '✓ ' + text + ' · ändern');
    if (className) button.classList.add(className);
    ui.box.querySelector('.kpc-pill').after(button);
  }
  function rerun(L, ui) {
    if (!ui.box.isConnected) return;
    ui.box.remove();
    run(L);
  }
  async function pickOffer(L, ui, r, pokemonDb) {
    const m = r.onepiece, edition = r.kind === 'editionMissing', stamp = r.kind === 'stampMissing';
    const number = !edition && !stamp && r.p.game === 'pokemon';
    // F-072 (Chrome, 18.12.) Gleiches SVP-Motiv, nur auf dem Foto sichtbarer Stempel.
    const options = stamp ? [
      { key: 'center', text: 'Pokémon Center', tag: 'Pokemon Center Stamped', hint: 'Schriftzug auf der Karte oder „Pokémon Center“ auf dem Label' },
      ...(/\b(?:stamp(?:ed)?|stempel|gestempelt)\b/.test(r.p.n) ? [] :
        [{ key: 'plain', text: 'Ohne Stempel', tag: 'Unstamped', hint: 'Karte ohne zusätzlichen Aufdruck' }]),
    ] : edition ? [
      { key: 'first', text: '1st Edition', tag: '1st Edition', hint: 'Erstauflage ausdrücklich gekennzeichnet' },
      { key: 'unlimited', text: 'Unlimited', tag: 'Unlimited', hint: 'Nur bei bestätigter Folgeauflage' },
    ] : number ? E.pokemonChoices(r, pokemonDb) : E.opChoices(r);
    if (!options.length) return null;
    const id = L.itemId, key = /^\d{9,}$/.test(id) && 'pick:' + id;
    const scope = stamp ? ['stamp', r.pokemon.tcgdexId, ...options.map(o => o.key)] :
      edition ? 'edition' : number ? ['number', options[0].setId, ...options.map(o => o.key)] : m.versions.map(v => v.id);
    const signature = JSON.stringify([E.norm(L.baseTitle || L.title), r.p.lang || 'en', scope]);
    const rec = (key && await shared.get(key).catch(() => null)) || L.localPick;
    L.pickTime = rec?.t || 0;
    const selected = rec && rec.signature === signature && Date.now() - rec.t < SOLD_TTL && options.find(o => o.key === rec.key);
    const commit = async o => {
      const v = { signature, key: o?.key || null, t: Date.now() };
      L.localPick = v;
      if (key) {
        await shared.set(key, v).catch(() => {});
        await shared.set('grade_changed', { t: Date.now() }).catch(() => {});
      }
      rerun(L, ui);
    };
    if (selected) {
      changePrint(L, ui, selected.text, () => commit(null));
      return selected;
    }
    const label = r.p.grading ? slabLabel(r.p) + ' · ' : '';
    if (stamp) {
      choosePrint(L, ui, label + 'Stempel', r.pokemon.card.name + ' · SVP ' + r.pokemon.card.localId +
        ' · Bei einem anderen oder unleserlichen Aufdruck bitte offenlassen.', options, commit);
      return false;
    }
    if (number) {
      choosePrint(L, ui, label + 'Kartennummer', 'Pokémon · ' + r.pokemon.setHint.sets[0] + ' · Nummer am unteren Kartenrand prüfen',
        options, commit);
      return false;
    }
    choosePrint(L, ui, label + (edition ? 'Auflage' : 'Variante'),
      edition ? 'Japanische E-Serie' : m.name + ' ' + m.code + ' · ' + (m.lang === 'ja' ? 'JP' : 'EN') + (m.assumedLang ? ' (angenommen)' : ''),
      options, commit, edition ? null : [
        h('div', { class: 'kpc-note' }, 'Die Motivnamen sind geschätzt. Cardmarket liefert hier nur Produktnummern und Preise. Sonderdrucke können fehlen.'),
        h('div', { class: 'kpc-links' }, h('a', { href: cmSearchUrl('onepiece', m.code), target: '_blank', rel: 'noopener' }, 'Bilder auf Cardmarket vergleichen'))]);
    return false;
  }
  let lastGradeScan = 0;
  async function refreshGrades() {
    if (!EBAY_LIKE || document.visibilityState === 'hidden' || /\/itm\//.test(location.pathname)) return;
    const last = await shared.get('grade_changed').catch(() => null);
    if (!last || last.t <= lastGradeScan || Date.now() - last.t >= SOLD_TTL) return;
    lastGradeScan = last.t;
    for (const box of document.querySelectorAll('.kpc')) {
      const L = box.__kpcListing;
      if (!L || !L.anchor.isConnected || L.gradeChecked >= last.t) continue;
      L.gradeChecked = last.t;
      const rec = await shared.get('ship:' + L.itemId).catch(() => null);
      const pick = L.pickTime != null && await shared.get('pick:' + L.itemId).catch(() => null);
      if (!box.isConnected || !L.anchor.isConnected || (!(pick && pick.t > L.pickTime) && JSON.stringify(itemGrade(L, rec)) === JSON.stringify(L.itemGrade))) continue;
      box.remove();
      run(L);
    }
  }
  document.addEventListener('visibilitychange', refreshGrades);
  window.addEventListener('focus', refreshGrades);
  window.addEventListener('pageshow', refreshGrades);
  // F-045 (Chrome, 17.12.): Beim Öffnen im Hintergrund bleibt der Suchtab mitunter
  // sichtbar. Dann fehlt das Fokusereignis. Nur den lokalen Änderungszeitpunkt lesen.
  if (EBAY_LIKE && !/\/itm\//.test(location.pathname)) setInterval(refreshGrades, 3000);
  async function evaluate(L, ui) {
    // ohne Spiel-Hinweis (eBay-Suche „PSA 9“, iPhone 14.12.: „Iono's Wattrel 232/Sv-p … PSA 9“ ohne Etikett):
    // steht ein Pokémon-Name im Titel, als Pokémon versuchen (schwacher Hinweis wie bei Whatnot)
    if (!(L.hint && L.hint.game) && !E.parse(L.title).game) {
      const db = await pokemonDb().catch(() => null);
      // Slab mit Pokémon-Namen auch ohne Nummer (iPhone 16.12.: „Giratina 11th Movie Promo JP PSA 10“ ohne Etikett)
      const slab = (E.parse(L.title).grading || {}).firm;
      if (db && E.pokemonNamed(L.title, db) && (E.cardLike(L.title, db) || slab)) L.hint = { game: 'pokemon', weak: true };
    }
    let offer = E.parsePrice(L.priceText);
    if (!offer && L.foreignText) offer = await foreignOffer(L.foreignText);
    // Suchliste: Versand und Einfuhrgebühren von der Artikelseite nehmen, wenn sie schon einmal geöffnet war (Nutzer 14.12.:
    // Liste zeigte 15 € Versand, Artikelseite 40 €). Die Artikelseite speichert beides 5 Tage.
    let shipFrom = null;
    if (L.mode === 'list' && L.itemId) {
      const rec = await shared.get('ship:' + L.itemId).catch(() => null);
      L.itemGrade = itemGrade(L, rec);
      if (rec && Date.now() - rec.t < SOLD_TTL && (rec.ship || rec.imp)) { L.shipText = rec.ship || L.shipText; L.importText = rec.imp || null; shipFrom = 'item'; }
      else if (L.from) shipFrom = 'list-foreign';
    }
    const ship = E.parsePrice(L.shipText);
    const sellerTxt = sellerWarn(L.seller);
    // Auslandsangebote (Chrome-Test 14.12., UK): Einfuhrgebühren (Artikelseite, fest) und Einfuhrumsatzsteuer („+ EUR 5,69 MwSt.“ in der
    // Suchliste, 19 % vom Preis; auf der Artikelseite nicht angezeigt → 19 % geschätzt)
    const imp = E.parsePrice(L.importText), vatShown = E.parsePrice(L.vatText);
    const impVal = imp && !imp.range ? imp.value : 0;
    const pre = E.parse(L.title, L.hint);
    const ctx = { hint: L.hint, override: L.override };
    if (L.itemGrade) ctx.override = { ...L.override, ...L.itemGrade };
    if (pre.game === 'pokemon' || (!pre.game && L.hint && L.hint.game === 'pokemon')) ctx.pokemonDb = await pokemonDb();
    if (pre.game === 'onepiece') ctx.opDb = await opDb();
    let comparisonTitle = L.title;
    let r = E.analyze(L.title, ctx);
    if (EBAY_LIKE) {
      const choice = await pickOffer(L, ui, r, ctx.pokemonDb);
      if (choice === false || !ui.box.isConnected) return;
      if (choice) {
        if (choice.tag) comparisonTitle += ' ' + choice.tag;
        r = E.analyze(comparisonTitle, ctx);
        r.p.manualPrint = choice.key;
        if (r.onepiece?.unsure === 'version') r.onepiece.unsure = false;
      }
    }
    const p = r.p;
    const offerVal = offer && !offer.range ? offer.value : null;
    const vatRate = vatShown && !vatShown.range && offerVal ? vatShown.value / offerVal : L.importText ? 0.19 : 0;
    const vatVal = offerVal != null ? Math.round(offerVal * vatRate * 100) / 100 : 0;
    const importNote = impVal || vatVal ? h('div', { class: 'kpc-note' }, `Einfuhr: ${[vatVal ? `Einfuhrumsatzsteuer ${vatShown ? '' : 'ca. '}${fmt(vatVal)}${vatShown ? '' : ' (19 %, geschätzt)'}` : null, impVal ? `Einfuhrgebühren ${fmt(impVal)}` : null].filter(Boolean).join(' + ')}, im Gesamtpreis und im max. Gebot eingerechnet.${L.mode === 'list' && !impVal ? ' Dazu kommen oft feste Einfuhrgebühren (ca. 6 €, nur auf der Artikelseite).' : ''}`) : null;
    const tag = L.auction ? ' (Gebot)' : L.vb ? ' (VB)' : ''; // Auktion bzw. Kleinanzeigen-Verhandlungsbasis
    const fee = E.parsePrice(L.feeText);
    const freeShip = !ship && /kostenlos|gratis|free/i.test(L.shipText || '');
    const shipNote = [ship && offerVal ? h('div', { class: 'kpc-note kpc-mitv' }, `mit Versand${impVal || vatVal ? ' und Einfuhr' : ''} ${fmt(offerVal + vatVal + ship.value + impVal)}`) : null, importNote,
      fee && !fee.range && offerVal && fee.value > offerVal ? h('div', { class: 'kpc-note' }, `Verglichen wird der Artikelpreis. Mit Vinted-Gebühr (Käuferschutz) zahlst du ${fmt(fee.value)}, dazu kommt der Versand.`) : null,
      L.auction ? h('div', { class: 'kpc-note' }, 'Laufende Auktion: Verglichen wird das aktuelle Gebot, der Endpreis liegt meist höher.') : null,
      L.vb ? h('div', { class: 'kpc-note' }, 'VB (Verhandlungsbasis): Verglichen wird der angegebene Preis, oft geht noch etwas runter.') : null,
      L.vb && offerVal == null ? h('div', { class: 'kpc-note' }, 'Ohne Preisangabe (nur „VB“): kein Vergleich, nur der Marktwert.') : null,
      L.note ? h('div', { class: 'kpc-note' }, L.note) : null,
      offer && offer.note ? h('div', { class: 'kpc-note' }, offer.note) : null,
      shipFrom === 'item' ? h('div', { class: 'kpc-note' }, 'Versand und Einfuhrgebühren laut Artikelseite (gespeichert, als du sie geöffnet hast).') : null,
      shipFrom === 'list-foreign' ? h('div', { class: 'kpc-note' }, `Versand laut Suchliste (Verkäufer ${L.from}). Bei Auslandsversand nennt die Artikelseite manchmal einen anderen Betrag: Artikelseite einmal öffnen, danach rechnet auch die Liste mit dem Versand von dort.`) : null,
      sellerTxt ? h('div', { class: 'kpc-note kpc-warn' }, `⚠ ${sellerTxt.replace(/^⚠\s*/, '')}${L.seller && L.seller.name ? ` (${L.seller.name})` : ''}: Bewertungen des Verkäufers vor dem Kauf ansehen.`) : null,
      // Codex-Test B-055 (16.12.): Bei der Sprache die Grundlage des Vergleichs nennen.
      p.langFromSet ? h('div', { class: 'kpc-note' }, 'Japanisch aufgrund der Set- oder Editionsangabe angenommen. Bitte die Kartensprache prüfen.')
        : p.lang && !p.langConflict ? h('div', { class: 'kpc-note' }, 'Kartensprache ' + p.lang.toUpperCase() +
          (ctx.override?.lang ? ' laut Artikelmerkmalen.' : ' laut Titel.'))
        : !p.lang && ((p.game === 'onepiece' && !p.grading) || (p.game === 'pokemon' && p.grading))
          ? h('div', { class: 'kpc-note' }, 'Keine Sprachangabe. Für den Vergleich wird Englisch angenommen.') : null];
    const buy = value => {
      if (!value) return null;
      const lo = value * ANKAUF[0], hi = value * ANKAUF[1];
      const withFee = fee && !fee.range && offerVal != null && fee.value > offerVal; // Vinted: Preis mit Käuferschutz
      const shipVal = ship && !ship.range ? ship.value + impVal : freeShip ? impVal : null; // Versand + Einfuhrgebühren
      // Codex-Test B-040 (16.12.): Der bekannte Teil bleibt auch bei offenem Versand fällig.
      const fixedCosts = shipVal == null ? impVal : shipVal;
      const total = offerVal == null ? null : (withFee ? fee.value : offerVal) * (1 + vatRate) + fixedCosts;
      const what = (withFee ? 'Preis mit Käuferschutz' : L.auction ? 'Aktuelles Gebot' : 'Angebot') + (shipVal != null ? ' + Versand' : ' (Versand nicht bekannt)') + (impVal || vatRate ? ' + Einfuhr' : '');
      // Höchstgebot bzw. Höchstpreis (Nutzer 14.12.): so viel darf man höchstens bieten/zahlen, damit Preis + Versand
      // (Vinted: + Käuferschutz 5 % + 0,70 €) noch innerhalb der Ankauf-Grenze bleibt
      const vinted = withFee && Math.abs(offerVal * 1.05 + 0.7 - fee.value) < 0.1;
      const net = limit => { const v = limit - fixedCosts; return Math.max(0, withFee ? (vinted ? (v - 0.7) / 1.05 : v * offerVal / fee.value) : v / (1 + vatRate)); };
      const maxHi = net(hi), maxLo = net(lo);
      // Codex-Test B-041 (16.12.): Unter der Mindestgrenze kein widersprüchliches „lohnt“.
      const ok = maxHi >= 1 && total != null && total <= hi;
      const word = L.auction ? 'Gebot' : 'Preis';
      const showMax = true; // Nutzer 14.12.: max. Gebot bzw. Preis generell zeigen
      // unter 1 €: kein sinnvolles Gebot (Chrome-Test 14.12.: „max. Preis 0 €“ bei 0,26-€-Karten)
      const maxTxt = maxHi < 1 ? (shipVal && hi > 0 && hi <= shipVal ? 'lohnt nicht (Versand zu hoch)' : 'lohnt nicht')
        : `max.\u00a0${word}\u00a0${Math.floor(maxHi + 0.005).toLocaleString('de-DE')}\u00a0€${shipVal == null ? ' abzgl.\u00a0Versand' : ''}`;
      const extra = [shipVal ? `${fmt(shipVal)} Versand${impVal ? ' inkl. Einfuhrgebühren' : ''}` : shipVal === 0 ? 'kostenlosem Versand' : impVal ? fmt(impVal) + ' Einfuhrgebühren' : null, withFee ? 'Käuferschutz' : null, vatRate ? `${Math.round(vatRate * 100)} % Einfuhrumsatzsteuer` : null].filter(Boolean);
      const over = L.auction && offerVal != null && offerVal > maxHi;
      return {
        total, ok, value,
        // Etikett 1.1 (Nutzer 15.12.: „sieht immer noch sehr gleich aus“): max. Gebot in eigener Zeile, „✓ lohnt“ als Abzeichen
        max: h('span', { class: 'kpc-act' }, h('b', null, maxTxt), ok ? h('span', { class: 'kpc-ok' }, '✓\u00a0lohnt') : null),
        // unter 20 € mit Cent (Chrome-Test 15.12., Gate to the Games: 6,20–6,62 € stand als „Ankauf bis 6–6 €“), sonst ganze Euro (abgerundet)
        sub: (() => {
          const c = hi < 20, f = x => c ? (Math.floor(x * 100 + 0.5) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : Math.floor(x + 0.005).toLocaleString('de-DE');
          return f(lo) === f(hi) ? `Ankauf bis ${f(hi)}\u00a0€` : `Ankauf bis ${f(lo)}–\u2060${f(hi)}\u00a0€`; // kein Umbruch in der Spanne
        })(),
        mark: null,
        // Rechnung als Kasten oben in den Details: max. Gebot, Ankauf-Grenze, Angebot im Vergleich
        panel: [h('div', { class: 'kpc-calc' }, h('table', null,
          showMax ? h('tr', null, h('td', null, `Max. ${word}`), h('td', null, h('b', null, fmt(maxHi)), h('div', { class: 'kpc-why' }, `bei ${ANKAUF[0] * 100} %: ${fmt(maxLo)}`))) : null,
          h('tr', null, h('td', null, 'Ankauf bis'), h('td', null, `${fmt(lo)} – ${fmt(hi)}`, h('div', null, `${ANKAUF[0] * 100}–${ANKAUF[1] * 100} % vom Marktwert`))),
          total != null ? h('tr', { class: 'kpc-total' }, h('td', null, what.replace(' + ', '\n+ ')), h('td', null, fmt(total), h('div', null, `${Math.round(total / value * 100)} % vom Marktwert `,
            ok ? h('span', { class: 'kpc-ok' }, '✓\u00a0lohnt') : h('b', { class: 'kpc-over' }, 'zu teuer')))) : null),
          showMax ? h('div', { class: 'kpc-note' }, shipVal == null
            ? `${word}${withFee ? ' + Käuferschutz' : ''} höchstens ${fmt(hi)}, davon geht noch der Versand ab (nicht bekannt).`
            : `${word}${extra.length ? ' mit ' + extra.join(' und ') : ''} ergibt höchstens ${fmt(hi)} (${ANKAUF[1] * 100} % vom Marktwert).${over ? ' Das aktuelle Gebot liegt schon darüber.' : ''}`) : null)],
      };
    };
    const sub = parts => { parts = parts.filter(Boolean); return parts.length ? h('span', { class: 'kpc-sub' }, parts.join(' · ')) : null; };
    // Farbe (Chrome-Test 14.12.: grün trotz „über der Ankauf-Grenze“ wegen Versand): ist der Versand bekannt, gilt grün nur mit „✓ lohnt“
    const paint = (v, b) => (!v ? null : v.color === 'green' && b && b.total != null && !b.ok ? 'yellow' : v.color);
    // eBay-Werte: weniger als 3 Verkäufe, aber lohnt → hellgrün (Nutzer 14.12.); „Nr. unklar“ → höchstens gelb
    const colorFor = (v, b, few, mixed) => {
      if (!v) return 'wait';
      if (few) return b && b.ok && !mixed ? 'lightgreen' : 'wait';
      const c = paint(v, b);
      return mixed && c === 'green' ? 'yellow' : c;
    };
    const pctSub = v => (v ? `${pctTxt(v)}${tag}` : null);

    // Codex-Test B-052 (16.12.): Bei widersprüchlicher Sprache keinen Preis empfehlen.
    // Codex-Test B-056 (16.12., Nutzerentscheidung): Bei mehrdeutigem Namen keinen Kaufwert anzeigen.
    // F-067 (Chrome, 18.12.) Nummer und Set können bei zwei Ballmustern stimmen.
    if (r.pokemon?.ballConflict) return ui.set('wait', 'Ballmuster unklar · kein Kaufwert', [
      h('div', null, 'Der Titel nennt Pokéball und Meisterball. Prüfe auf dem Foto, ob die Bälle ein M tragen, und welche Karte angeboten wird.'), footer()]);
    // Codex-Test B-014 (16.12.): Set oder Nenner widerspricht der vorgeschlagenen Karte.
    if (r.pokemon && r.pokemon.conflict) return ui.set('wait', 'Set oder Kartennummer widersprüchlich', [
      h('div', null, 'Bitte Setkürzel und Nummer auf der Karte prüfen. Kein sicherer Kaufwert.'), footer()]);
    // F-039 (Chrome, 17.12.): Evoli mit Crimp. Der Umfang des Fehlers ist individuell.
    if (r.kind === 'physicalDefect') return ui.set('wait', 'Crimp oder Fehlschnitt · kein Kaufwert', [
      h('div', null, 'Der Titel nennt einen individuellen Produktionsfehler. Bitte die Stelle auf den Fotos prüfen. Der Preis der normalen Karte ist dafür kein verlässlicher Vergleich.'), footer()]);
    if (r.kind === 'identityConflict') return ui.set('wait', 'Artikelmerkmale widersprüchlich · kein Kaufwert', [
      h('div', null, 'Kartenname, Nummer oder Edition in den Artikelmerkmalen passen nicht zum Angebotstitel. Bitte prüfe Name, Nummer, Set und Sprache auf dem Foto.'), footer()]);
    if (r.kind === 'signature') return ui.set('wait', 'Signatur im Titel · kein Kaufwert', [
      h('div', null, 'Bitte prüfe auf den Fotos, ob die Unterschrift gedruckt oder handschriftlich ist und von wem sie stammt. Der Preis der normalen Karte ist dafür kein sicherer Vergleich.'), footer()]);
    if (r.kind === 'editionConflict') return ui.set('wait', 'Auflage widersprüchlich · kein Kaufwert', [
      h('div', null, 'Bitte Auflage in Titel, Artikelmerkmalen und auf dem Kartenfoto vergleichen.'), footer()]);
    if (r.kind === 'stampMissing' || r.kind === 'stampConflict') return ui.set('wait', 'Stempel unklar · kein Kaufwert', [
      h('div', null, 'Bitte prüfe auf dem Foto, ob die Karte einen Pokémon-Center-Aufdruck oder einen anderen Stempel trägt.'), footer()]);
    if (r.kind === 'editionMissing') return ui.set('wait', 'Auflage offen · kein Kaufwert', [
      h('div', null, 'Bitte auf der Artikelseite die Auflage und das Grading-Etikett prüfen.'), footer()]);
    if (r.kind === 'ambiguousPlayer') return ui.set('wait', 'Spielername unklar · kein Kaufwert', [
      h('div', { class: 'kpc-note' }, 'Der mögliche Nachname kann auch eine Farbe oder ein Vereinsname sein. Bitte den vollständigen Namen und die Variante prüfen.'), footer()]);
    if (r.kind === 'languageMissing') return ui.set('wait', 'Kartensprache fehlt · kein Kaufwert', [
      h('div', null, 'Bei One-Piece-Slabs müssen Angebot und Verkauf dieselbe Sprache eindeutig nennen. ' +
        (L.mode === 'list' ? 'Öffne den Artikel, um die Sprachangabe in den Merkmalen zu prüfen.' : 'In Titel und Artikelmerkmalen fehlt die Sprachangabe.')), footer()]);
    if (r.kind === 'languageConflict') return ui.set('wait', 'Kartensprache widersprüchlich · kein sicherer Vergleich', footer());
    if (r.kind === 'fake') // Proxy, Replik, Metallkarte: kein Original (Chrome-Test 14.12.: „Enel … PROXY“ bekam Grün)
      return ui.set('wait', 'Mögliche Nachbildung · kein Originalwert', [h('div', null, 'Der Titel enthält einen Hinweis auf eine Nachbildung oder Fan-Karte. Ohne sicheren Nachweis eines Originals entfällt der Vergleich.'), footer()]);
    if (r.kind === 'sealed' || r.kind === 'multi') {
      if (L.mode === 'item' && !L.quiet) {
        if (r.kind === 'sealed') return ui.set('wait', 'Sealed-Produkt – kein Einzelkarten-Wert', footer());
        const why = p.multiWhy ? `„${p.multiWhy}“` : '';
        return ui.set('wait', `Sammelangebot ${why} – kein Einzelkarten-Wert`.replace('  ', ' '), [
          h('div', null, `Erkannt an ${why || 'mehreren Karten'} im Titel.`),
          h('div', { class: 'kpc-note' }, 'Ist es doch eine einzelne Karte, schick den Titel an Claude, dann wird die Erkennung angepasst.'),
          footer()]);
      }
      return ui.remove();
    }
    if (!p.game || p.game === 'panini') { // Panini mit „Topps“ nur als Suchwort (Chrome-Test 14.12.): nicht als Topps bewerten
      if (L.mode === 'item' && !L.quiet) return ui.set('wait', p.game === 'panini' ? 'Panini-Karte · nicht unterstützt' : 'Karte nicht erkannt',
        p.game === 'panini' ? [h('div', null, 'Laut Titel eine Panini-Karte („Topps“ steht nur als Suchwort darin). Bewertet werden Pokémon, One Piece und Topps.'), footer()] : footer());
      return ui.remove();
    }
    const condKey = p.cond || 'NM';
    const factor = E.COND_FACTOR[condKey];
    const condLine = p.cond ? `${E.COND_LABEL[condKey]}${factor < 1 ? ` (−${Math.round((1 - factor) * 100)} %, geschätzt)` : ''}` : 'nicht angegeben → Near Mint angenommen';

    // RAW Pokémon → Cardmarket über TCGdex
    if (r.kind === 'raw' && p.game === 'pokemon' && r.pokemon && r.pokemon.ok && !r.pokemon.noCatalog && !r.rawSpecial) {
      const m = r.pokemon;
      const card = await tcgdexCard(m.tcgdexId, m.tcgdexLang);
      // WOTC-Ära (Gesamttest 15.12.): Sets mit 1. Edition führt Cardmarket als ein Produkt → vorsichtiger Wert (siehe pokemonPrice)
      const old = !!(m.set.released && m.set.released < '2004');
      const mixed = old && !p.firstEd && card.firstEd !== false;
      const pr = E.pokemonPrice(card.cm, p, mixed);
      const cardTxt = `${m.card.name}${m.tcgdexLang === 'ja' ? ' (JP)' : ''} · ${m.set.name} #${printedId(m)}`;
      if (!pr) return ui.set('wait', ['Cardmarket: kein Preis', m.unsure ? ' ?' : ''], [h('div', { class: 'kpc-h' }, cardTxt), h('div', null, 'Für diese Karte liefert Cardmarket aktuell keinen Preis.'), footer()]);
      // Vintage ohne Zustandsangabe: alte Karten sind selten Near Mint → Excellent angenommen (Gesamttest 15.12.: Digdri 19/102 DE
      // „max. Gebot 10 €“, verkauft werden Unlimited-Karten für 5–8 €)
      const vintage = old && !p.cond;
      const value = pr.ref * (vintage ? E.COND_FACTOR.EX : factor);
      const v = E.verdict(offerVal, value);
      const b = buy(value);
      const pill = [h('b', null, `CM ${fmtP(value)}`), p.cond && p.cond !== 'NM' ? ` ${p.cond}` : '', vintage ? ' EX?' : '', m.unsure ? ' ?' : '', b && b.max, b && b.mark, sub([sellerTxt, pctSub(v), b && b.sub])];
      return ui.set(paint(v, b) || 'wait', pill, [
        h('div', { class: 'kpc-h' }, cardTxt),
        h('table', null,
          h('tr', null, h('td', null, `Trend${pr.variant ? ' (' + pr.variant + ')' : ''}${mixed && pr.refFrom === 'trend' ? ' ← gerechnet' : ''}`), h('td', null, fmt(pr.trend))),
          h('tr', null, h('td', null, `Ø 30 Tage${pr.refFrom === 'avg30' ? ' ← gerechnet' : ''}`), h('td', null, fmt(pr.avg30))),
          h('tr', null, h('td', null, 'Ø 7 Tage'), h('td', null, fmt(pr.avg7))),
          h('tr', null, h('td', null, 'ab-Preis'), h('td', null, fmt(pr.low))),
          h('tr', null, h('td', null, vintage ? 'Wert für Excellent' : 'Wert für Zustand'), h('td', null, fmt(value))),
          offerVal != null ? h('tr', null, h('td', null, L.auction ? 'aktuelles Gebot' : 'Angebot'), h('td', null, `${fmt(offerVal)}${v ? ' (' + pctTxt(v) + ')' : ''}`)) : null),
        h('div', null, `Zustand: ${vintage ? 'nicht angegeben → Excellent angenommen (−15 %, Vintage)' : condLine}`),
        ...shipNote, b && b.panel,
        vintage ? h('div', { class: 'kpc-note' }, `Vintage-Karte ohne Zustandsangabe: Alte Karten sind selten Near Mint, darum rechnet das Skript mit Excellent. In Near Mint wären es ${fmt(pr.ref)}. Bitte die Bilder prüfen.`) : null,
        mixed ? h('div', { class: 'kpc-note' }, `Cardmarket führt 1. Edition und Unlimited dieser Karte als ein Produkt, die Werte enthalten also auch teure 1.-Edition-Verkäufe. ${pr.refFrom === 'avg30' ? 'Gerechnet wird darum mit dem niedrigeren Ø 30 Tage.' : 'Der Wert kann darum etwas zu hoch sein.'}`) : null,
        p.firstEd ? h('div', { class: 'kpc-note' }, '1st Edition: Der Cardmarket-Wert gilt meist für die normale Auflage, echte 1st Editions liegen oft deutlich höher.') : null,
        m.unsure ? h('div', { class: 'kpc-note' }, `Zuordnung unsicher. Weitere Kandidaten: ${m.alternatives.join(' · ') || '–'}`) : null,
        h('div', { class: 'kpc-links' },
          // Cardmarket hat keine Adresse je Karte (kein Link per Produkt-ID); die Suche mit Name + Nummer grenzt auf die Karte ein
          // (D, Nutzer 15.12.), „nur Name“ als Rückfall, falls Cardmarket die Nummer in der Suche nicht findet
          m.tcgdexLang !== 'ja' ? h('a', { href: cmSearchUrl('pokemon', `${m.card.en || m.card.name} ${printedId(m)}`), target: '_blank', rel: 'noopener' }, 'Cardmarket (diese Karte)') : null,
          h('a', { href: cmSearchUrl('pokemon', m.card.en || m.card.name), target: '_blank', rel: 'noopener' }, m.tcgdexLang !== 'ja' ? 'Cardmarket (nur Name)' : 'Cardmarket'),
          h('a', { href: soldUrl(`${m.card.en || m.card.name} ${printedId(m)}`), target: '_blank', rel: 'noopener' }, 'eBay verkauft')),
        footer(`Preise: Cardmarket via TCGdex, Stand ${pr.updated ? new Date(pr.updated).toLocaleDateString('de-DE') : '?'}`),
      ]);
    }

    // RAW One Piece → Cardmarket-Preisliste
    if (r.kind === 'raw' && p.game === 'onepiece' && r.onepiece && r.onepiece.ok && !r.rawSpecial) {
      const m = r.onepiece;
      const head = h('div', { class: 'kpc-h' }, `${m.name} ${m.code} · ${m.lang === 'ja' ? 'Japanisch' : 'Englisch'}${m.assumedLang ? ' (angenommen)' : ''}`);
      const versions = h('table', null, m.versions.map(x => h('tr', null, h('td', null, x.label), h('td', null, fmt(x.trend)))));
      const extra = [
        m.otherPrints ? h('div', { class: 'kpc-note' }, `${m.otherPrints} weitere Drucke (Promo, SP, Reprints)${m.otherRange ? ': ' + fmt(m.otherRange[0]) + ' – ' + fmt(m.otherRange[1]) : ''}`) : null,
        h('div', null, `Zustand: ${condLine}`),
        ...shipNote,
        h('div', { class: 'kpc-links' },
          h('a', { href: cmSearchUrl('onepiece', m.code), target: '_blank', rel: 'noopener' }, 'Cardmarket'),
          h('a', { href: soldUrl(m.code), target: '_blank', rel: 'noopener' }, 'eBay verkauft')),
        footer('Preise: Cardmarket-Trend'),
      ];
      if (m.chosen) {
        const value = m.chosen.trend != null ? m.chosen.trend * factor : null;
        const v = E.verdict(offerVal, value);
        const b = buy(value);
        return ui.set(paint(v, b) || 'wait',
          [h('b', null, `CM ${fmtP(value)}`), ` ${m.chosen.label.split(' ')[0]}`, m.unsure ? ' ?' : '', b && b.max, b && b.mark, sub([sellerTxt, pctSub(v), b && b.sub])],
          [head, versions, p.manualPrint ? h('div', { class: 'kpc-note' }, 'Motiv von dir gewählt. Die Zuordnung zum Cardmarket-Preis folgt der Preisreihenfolge im Set. Bitte den Druck abgleichen.') :
            m.unsure === 'version' ? h('div', { class: 'kpc-note' }, 'Als normale Version berechnet. Bitte mit dem Kartenfoto abgleichen.') : null, ...extra.slice(0, -2), b && b.panel, ...extra.slice(-2)]);
      }
      return ui.set('wait', [`${m.rangeLabel}: `, h('b', null, `${fmtP(m.rangeOnly[0])} – ${fmtP(m.rangeOnly[1])}`)],
        [head, h('div', null, 'Mehrere gleichnamige Drucke, die Version lässt sich aus dem Titel nicht sicher bestimmen.'), versions, ...extra]);
    }

    // Slabs, Topps und nicht zugeordnete Karten → eBay-Verkäufe
    if (r.queries && r.queries.length) {
      // Shops: nicht zugeordnete RAW-Karten sind oft Sealed/Sonstiges → in Listen still, auf der Artikelseite nur auf Antippen
      // unsicher: RAW ohne Cardmarket-Treffer; oder Pokémon nur vermutet (Whatnot ohne „Pokémon“ im Titel) und keine Karte gefunden
      const unsure = L.quiet && ((!p.grading && p.game !== 'topps') || (L.hint && L.hint.weak && p.game === 'pokemon' && !(r.pokemon && r.pokemon.ok)
        && !(ctx.pokemonDb && E.pokemonNamed(L.title, ctx.pokemonDb))));
      if (unsure && L.mode !== 'item') return ui.remove();
      const label = slabLabel(p);
      // Richtwert ohne Note (D, Nutzer 15.12.): Slab ohne passende eBay-Verkäufe → Cardmarket-Wert der ungegradeten Karte, grau,
      // ohne Vergleich und max. Gebot. Nicht bei 1. Edition, Shadowless, Stempel & Co. (Cardmarket hat dafür keinen eigenen Preis)
      let guideP = null;
      const rawGuide = () => guideP || (guideP = (async () => {
        if (!p.grading || p.firstEd || /\b(shadowless|stamp\w*|stempel\w*|prerelease|staff)\b/.test(p.n)) return null;
        if (p.game === 'pokemon' && r.pokemon && r.pokemon.ok && !r.pokemon.noCatalog) {
          const m = r.pokemon, card = await tcgdexCard(m.tcgdexId, m.tcgdexLang);
          const old = !!(m.set.released && m.set.released < '2004');
          const pr = E.pokemonPrice(card.cm, p, old && card.firstEd !== false);
          return pr && pr.ref ? { value: pr.ref, what: `${m.card.name}${m.tcgdexLang === 'ja' ? ' (JP)' : ''} · ${m.set.name} #${printedId(m)}${pr.variant ? ' · ' + pr.variant : ''}`, unsure: m.unsure } : null;
        }
        if (p.game === 'onepiece' && r.onepiece && r.onepiece.ok) {
          const m = r.onepiece, what = `${m.name} ${m.code} · ${m.lang === 'ja' ? 'Japanisch' : 'Englisch'}`;
          if (m.chosen && m.chosen.trend != null) return { value: m.chosen.trend, what: `${what} · ${m.chosen.label}`, unsure: m.unsure };
          if (m.rangeOnly) return { range: m.rangeOnly, what: `${what} · ${m.rangeLabel}`, unsure: true };
        }
        return null;
      })().catch(() => null));
      // Zertifikat (D, Nutzer 15.12.): Nummer aus Titel, eBay-Merkmalen oder Beschreibung → Prüfseite des Graders (nur ein Link)
      const cert = L.cert || E.certNo(L.title);
      const CERT_URL = { PSA: n => `https://www.psacard.com/cert/${n}`, CGC: n => `https://www.cgccards.com/certlookup/${n}/`,
        BGS: n => `https://www.beckett.com/grading/card-lookup?item_type=BGS&item_id=${n}` };
      const certEl = () => (cert && p.grading && CERT_URL[p.grading.firm] ? h('div', { class: 'kpc-links' },
        h('a', { href: CERT_URL[p.grading.firm](cert), target: '_blank', rel: 'noopener' }, `${p.grading.firm}-Zertifikat ${cert} prüfen`)) : null);
      const soldLink = h('div', { class: 'kpc-links' }, h('a', { href: soldUrl(r.queries[0]), target: '_blank', rel: 'noopener' }, 'Verkäufe auf eBay ansehen'));
      // Ausweichweg: eBay-Verkaufsliste in einem neuen Safari-Tab öffnen, dort auslesen, zurückwischen
      const showHolen = (off, open) => {
        const recheck = async () => {
          const s = await soldValue(r, true).catch(() => null);
          if (s) { waiting.delete(recheck); show(await withMan(s), true); }
        };
        waiting.add(recheck);
        const mark = () => shared.set('holen', { at: Date.now(), q: r.queries[0], ...holenJob(L) }); // falls eBay die Markierung im Link entfernt
        const why = off && off.t ? `Die direkte eBay-Abfrage von ${SITE} aus hat eBay am ${new Date(off.t).toLocaleDateString('de-DE')} um ${clock(off.t)} abgewiesen (${off.reason}). Damit eBay nicht sperrt, fragt das Skript von hier 30 Tage nicht mehr direkt.`
          : off && off.note ? off.note : null;
        ui.set('wait', [`${label} · `, h('b', null, 'eBay-Wert holen ▸')], [
          why ? h('div', { class: 'kpc-note' }, why) : null,
          h('div', null, 'Link ', h('b', null, 'lange drücken → „In neuem Tab öffnen“'), ' (normales Antippen startet die eBay-App). Das Skript liest auf eBay die Verkäufe aus. Danach vom linken Rand nach rechts wischen: zurück im Angebot steht der Wert hier.'),
          h('div', { class: 'kpc-links' }, h('a', { href: holenUrl(L, r.queries[0]), target: '_blank', rel: 'noopener', on: { contextmenu: mark, touchstart: mark } }, `eBay-Verkäufe öffnen: „${r.queries[0]}“`)),
          h('div', { class: 'kpc-note' }, 'Klappt, wenn du in Safari bei eBay angemeldet bist. Geholte Werte bleiben 5 Tage gespeichert und gelten auch auf eBay.'),
          footer()], () => { mark(); ui.open(); });
        if (open) { mark(); ui.open(); }
      };
      let queued = false;
      // von SportsCardsPro übernommener Preis (nur Topps, nur wenn eBay nichts zählt)
      // Codex-Test B-050 (16.12.): Den vorhandenen lokalen Vergleich auch bei aktuellen Verkäufen einblenden.
      const withMan = async s => { if (s && (p.game === 'topps' || (p.grading && (p.game === 'pokemon' || p.game === 'onepiece')))) s.man = await manGet(r).catch(() => null); return s; };
      const recheckMan = async () => {
        const m = await manGet(r).catch(() => null);
        const pr = !m && await shared.get(p130Key(r.queries[0])).catch(() => null);
        if (!m && !(pr && pr.v && Date.now() - pr.t < 60e3)) return;
        waiting.delete(recheckMan);
        const s = await soldValue(r, true).catch(() => null);
        if (s) show(await withMan(s), false);
      };
      const load = async (open = true, fresh = false) => {
        if (!ui.box.isConnected) return;
        ui.box.querySelector('.kpc-topps-change')?.remove();
        ui.set('wait', `${label} · eBay-Verkäufe werden geladen …`);
        let s, done = false;
        const partial = async pv => { const m = await withMan(pv); if (!done) show(m, open); };
        try { s = await soldValue(r, false, fresh, partial); } catch (e) {
          done = true;
          if (!EBAY_LIKE && !(e instanceof NoCache && /^(pause|limit):/.test(e.message))) { // fremde Seite: Ausweichweg über einen eBay-Tab
            if (e instanceof NoCache && e.message === 'login') await setOffsiteOff('eBay-Anmeldung kommt von hier aus nicht mit');
            return showHolen(await offsiteOff() || { note: `Die direkte eBay-Abfrage ging gerade nicht (${e.message || e}).` }, open);
          }
          if (e instanceof NoCache && /login/.test(e.message)) return ui.set('wait', `${label} · bei eBay einloggen`,
            [h('div', null, 'eBay zeigt verkaufte Artikel nur eingeloggt an. Bitte in diesem Browser bei eBay anmelden und die Seite neu laden.'), soldLink, footer()], load);
          if (e instanceof NoCache && /nur auf ebay/.test(e.message)) { ui.set('wait', `${label} · eBay-Werte nur auf eBay`, [soldLink, footer()]); return ui.open(); }
          const until = e instanceof NoCache && /^(pause|limit):(\d+)/.exec(e.message);
          if (until) {
            const st = await ebayState();
            const why = st.pausedAt ? `Ausgelöst um ${clock(st.pausedAt)}${st.site ? ' auf ' + st.site : ''}, Grund: ${st.reason}.` : 'Grund nicht gespeichert (ältere Version).';
            const n = st.strikes.length;
            const next = EBAY_PAUSES[Math.min(n + 1, EBAY_PAUSES.length) - 1] / 60e3;
            const lift = h('button', { class: 'kpc-btn', type: 'button', on: { click: async ev => { stop(ev); await ebayUnpause(); load(); } } }, 'Pause aufheben und jetzt fragen');
            ui.set('wait', `${label} · eBay-Abfragen pausiert bis ${clock(+until[2])}`, until[1] === 'pause' ? [
              h('div', null, `eBay hat eine Abfrage abgewiesen. Damit daraus keine längere Sperre wird, fragt das Skript eBay bis ${clock(+until[2])} nicht mehr ab${n > 1 ? ` (${n}. Abweisung in 24 h)` : ''}. Cardmarket-Werte für RAW-Karten laufen normal weiter.`),
              h('div', { class: 'kpc-note' }, why), lift,
              h('div', { class: 'kpc-note' }, `Nur aufheben, wenn eBay in diesem Browser normal funktioniert. Weist eBay wieder ab, pausiert das Skript ${next >= 60 ? next / 60 + ' Stunde' + (next > 60 ? 'n' : '') : next + ' Minuten'}.`),
              footer()] : [
              h('div', null, `Stundenlimit für eBay-Abfragen erreicht (${EBAY_PER_HOUR} pro Stunde), damit eBay nicht sperrt. Bereits geladene Werte bleiben 5 Tage gespeichert.`),
              h('div', { class: 'kpc-note' }, `Vorgemerkt: Diese Karte lädt automatisch um ${clock(+until[2] + 3000)}, sobald wieder eine Abfrage frei ist (die Seite muss dafür offen bleiben).`),
              footer()]); // Antippen klappt die Erklärung auf (erneutes Fragen bringt während der Pause nichts)
            if (until[1] === 'limit' && !queued) { // Nutzer 14.12. („100er Sperre … breit gedacht“): nicht neu antippen müssen
              queued = true;
              setTimeout(() => { queued = false; load(false); }, Math.max(5000, +until[2] - Date.now() + 3000));
            }
            if (open) ui.open();
            return;
          }
          return ui.set('wait', `${label} · Fehler, antippen zum Wiederholen`, footer(String(e.message || e)), load);
        }
        done = true;
        show(await withMan(s), open);
      };
      const show = (s, open, picks = []) => {
        if (!ui.box.isConnected) return;
        ui.box.querySelector('.kpc-topps-change')?.remove();
        if (picks.length) changePrint(L, ui, picks.map(x => x.value).join(' · '),
          () => show(picks[0].source, true), 'kpc-topps-change');
        // Titel am Wortende kürzen („… PSA 1“ statt „PSA 10“ vermeiden, iPhone 14.12.)
        const cut = t => t.length <= 70 ? t : t.slice(0, 70).replace(/\s+\S*$/, '') + ' …';
        const why = it => it.ver ? `${it.ver}${it.offer ? ', Preisvorschlag' : ''}, nicht gezählt` : it.offer ? 'Preisvorschlag, nicht gezählt' : it.other ? `${it.other}, nicht gezählt` : it.outlier ? 'Ausreißer, nicht gezählt' : it.older ? 'älter und teurer, nicht gezählt' : null;
        // Codex-Test B-037 (16.12.): Merkmale im vorhandenen Verkaufstitel auch auf kleinen Bildschirmen lesbar halten.
        const saleTitle = title => {
          const markers = /(\b(?:OP|ST|EB|PRB)\d{2}[- ]#?\d{3}\b|#(?:[a-z]{0,4})\d{1,4}\b|\b[a-z]{0,3}\d{1,3}\/[a-z]{0,3}\d{2,3}\b|\b(?:PSA|SGC|CGC|BGS|Beckett|TAG|AOG)\s*(?:10|[1-9](?:[.,]5)?)\b|\b(?:Pristine|Black[- ]Label|(?:Super[- ])?Alt(?:ernate)?[- ]Art|Manga|Wanted|Reverse(?: Holo)?|1st[- ]Edition|Refractor|Autograph|Patch)\b)/gi;
          return cut(title).split(markers).map((text, i) => i % 2 ? h('b', null, text) : text);
        };
        const rows = items => items.map(it => h('tr', null, h('td', { class: 'kpc-d' }, dShort(it.date)),
          h('td', null, h('div', { class: 'kpc-tt', title: it.title }, it.url ? h('a', { href: it.url, target: '_blank', rel: 'noopener' }, saleTitle(it.title)) : saleTitle(it.title)), why(it) ? h('div', { class: 'kpc-why' }, why(it)) : null,
            it.orig ? h('div', { class: 'kpc-why' }, it.orig) : null), // Dollar-Preis und Art unter dem Titel (neben dem Preis zu schmal, iPhone-Breite)
          h('td', null, fmt(it.price))));
        // PriceCharting/SportsCardsPro im Einzelnen (Nutzer 15.12.): passende Verkäufe mit Datum, nicht gezählte zum Aufklappen,
        // Preisverlauf mit Pfeil und Monatswerten zum Aufklappen
        const skipBox = m => (m.skip && m.skip.length ? h('details', { class: 'kpc-ver' }, h('summary', null, `${m.skip.length} ${m.skip.length === 1 ? 'Verkauf' : 'Verkäufe'} dort nicht gezählt (passen laut Titel nicht zum Angebot)`),
          h('table', { class: 'kpc-sold' }, rows(m.skip.slice(0, 8)))) : null);
        const trendBox = m => {
          const t = trendOf(m.chart);
          if (!t) return null;
          const mon = x => { const [y, mo] = x.split('-'); return `${Object.values(EN_MON)[+mo - 1]} ${y}`; };
          return h('details', { class: 'kpc-ver' }, h('summary', null, `Preisverlauf ${m.col}: ${t.arrow} ${t.pct > 0 ? '+' : t.pct < 0 ? '−' : '±'}${Math.abs(t.pct)} % in 3 Monaten (${usdT(t.prev)} → ${usdT(t.last)})`),
            h('table', { class: 'kpc-sold' }, m.chart.slice(-12).reverse().map(([mo, x]) => h('tr', null, h('td', { class: 'kpc-d' }, mon(mo)), h('td', null, x > 0 ? usdT(x) : '–')))),
            h('div', { class: 'kpc-note' }, `Monatswerte von ${manName(m)} (aus US-Verkäufen). Der Pfeil im Etikett erscheint ab 10 % Änderung.`));
        };
        const manDetail = m => {
          const st = m.st, mn = manName(m);
          const range = st && st.n > 1 && eur(st.min) !== eur(st.max) ? ` (${fmt(st.min)} – ${fmt(st.max)})` : '';
          return [
            st && st.n ? h('div', { class: 'kpc-note' }, `${avgTxt(st.n)} (${m.col}) bei ${mn}: ${fmt(st.value)}${range}${st.total > st.n ? `, ${st.total} passende, gezählt die ${st.n} neuesten` : ''}.`) : null,
            st && st.n ? h('table', { class: 'kpc-sold' }, rows(st.items)) : null,
            skipBox(m),
            m.usd != null ? h('div', { class: 'kpc-note' }, `Preis von ${mn} für „${m.col}“: ${usdT(m.usd)}${m.rate ? ` ≈ ${fmt(Math.round(m.usd / m.rate * 100) / 100)}` : ''}${m.vol ? ` · Handel dort: ${m.vol}` : ''}${!st && scpThin(m) ? ' (wenig)' : ''}.`) : null,
            trendBox(m),
            m.note ? h('div', { class: 'kpc-note' }, m.note) : null,
            h('div', { class: 'kpc-note' }, `Übernommen am ${new Date(m.at).toLocaleDateString('de-DE')} um ${clock(m.at)}${m.fromCard ? ' (aus der gespeicherten Kartenseite, gilt für alle Noten dieser Karte)' : ''}, 5 Tage gespeichert. Dollar mit EZB-Kurs, ohne Versand nach Europa, Zoll und Einfuhrumsatzsteuer.`),
            h('div', { class: 'kpc-links' }, h('a', { href: m.url, target: '_blank', rel: 'noopener' }, `Karte auf ${mn}`)),
          ];
        };
        // Topps ohne eBay.de-Wert: weitere Preisquellen zum Antippen (Nutzer 15.12.; automatisch abfragen geht dort nicht,
        // die Seiten sperren Skripte per Cloudflare). 130point hat keine Such-Adresse: Suchwörter werden kopiert
        // Pokémon/One Piece-Slab ohne eBay.de-Wert (D, Nutzer 15.12.): 130point wie bei Topps, nur auf Antippen. Suche mit dem
        // englischen Namen (130point zeigt vor allem eBay.com), Sprache dazu bei japanischen und deutschen Karten
        const manNone = () => (s.man && s.man.none ? h('div', { class: 'kpc-note' }, `${manName(s.man)} am ${new Date(s.man.at).toLocaleDateString('de-DE')} geprüft: ${s.man.what}${s.man.product ? ` („${s.man.product}“)` : ''}${s.man.list ? `, vorhanden: ${s.man.list}` : ''}.`)
          : s.man && s.man.noMatch ? h('div', null, h('div', { class: 'kpc-note' }, `${manName(s.man)} am ${new Date(s.man.at).toLocaleDateString('de-DE')} geprüft („${s.man.product}“): keiner der ${s.man.sales.length} Verkäufe für ${s.man.col} zählt (passen laut Titel nicht zum Angebot), deshalb kein Vergleichswert${s.man.usd != null ? `. Preis dort: ${usdT(s.man.usd)}` : ''}.`),
            skipBox(s.man), trendBox(s.man)) : null);
        // PriceCharting (Pokémon/One Piece-Slabs, englische und japanische Karten): Such-Adresse mit Name und Nummer bzw. Code;
        // dort wählt das Skript Karte und Variante selbst und öffnet sie (eine Suche, kein Kopieren). War die Karte schon einmal
        // gefunden, geht der Link direkt auf ihre Seite.
        const pcLink = () => {
          if (!(p.game === 'pokemon' || p.game === 'onepiece') || !p.grading || !(r.queries || []).length) return null;
          if (p.lang && !['en', 'ja'].includes(p.lang)) return null; // PriceCharting führt deutsche, französische … Karten nicht
          const pk = r.pokemon && r.pokemon.ok ? r.pokemon : null;
          const words = p.game === 'pokemon' && pk ? `${E.norm(pk.card.en || pk.card.name)} ${printedId(pk)}`
            : p.game === 'onepiece' && p.opCode ? p.opCode : r.queries[0].replace(/\b(psa|bgs|cgc|sgc|tag|ace|ags)\s*\d+(\.\d)?\b/gi, ' ').replace(/\s+/g, ' ').trim();
          const known = s.man && manName(s.man) === 'PriceCharting' && s.man.url && /\/game\//.test(s.man.url) ? s.man.url : null;
          const url = known || `https://www.pricecharting.com/search-products?q=${encodeURIComponent(words + (p.lang === 'ja' ? ' japanese' : ''))}&type=prices`;
          return h('a', { href: url, on: { click: async ev => {
            stop(ev);
            const g = { firm: p.grading.firm, grade: p.grading.grade, pristine: !!p.grading.pristine, blackLabel: !!p.grading.blackLabel, perfect: !!p.grading.perfect };
            await shared.set(EXT_JOB, { src: 'pc', q: r.queries[0], t: comparisonTitle, g, game: p.game, o: ctx.override || null, at: Date.now() });
            waiting.add(recheckMan);
            location.href = url;
          } } }, 'PriceCharting: Preis übernehmen ▸');
        };
        const p130None = () => (s.p130 && s.p130.none ? h('div', { class: 'kpc-note' }, `130point am ${new Date(s.p130.at).toLocaleDateString('de-DE')} geprüft (Suche „${s.p130.words}“): keine passenden Verkäufe${s.p130.read ? `, ${s.p130.read} andere gelesen` : ''}. Nur noch einmal antippen, wenn du anders suchen willst.`) : null);
        const p130Link = () => {
          if (!(p.game === 'pokemon' || p.game === 'onepiece') || !p.grading || !(r.queries || []).length) return null;
          const en = r.pokemon && r.pokemon.ok && r.pokemon.card.en ? E.norm(r.pokemon.card.en).split(' ')[0] : null;
          const base = (en && r.queries.find(q => q.toLowerCase().startsWith(en + ' '))) || r.queries[0];
          const langWord = { ja: 'japanese', de: 'german' }[p.lang]; // gezählt werden nur Verkäufe in der Sprache des Angebots
          const words = langWord && !new RegExp(langWord.slice(0, 5), 'i').test(base) ? `${base} ${langWord}` : base;
          const pc = pcLink();
          return [manNone(), p130None(), h('div', { class: 'kpc-note' }, `Weitere US-Preise (meist eBay.com, in Dollar):${pc ? ` „PriceCharting: Preis übernehmen“ öffnet die Karte dort (passende Karte und Variante wählt das Skript), liest den Preis für ${slabLabel(p)} und springt zurück.` : ''} „130point: Verkäufe übernehmen“ sucht dort „${words}“ und liest einzelne Verkäufe (echte Preise auch bei Preisvorschlägen). Die Werte stehen dann 5 Tage am Etikett.`),
            h('div', { class: 'kpc-links' }, pc, h('a', { href: 'https://130point.com/', on: { click: async ev => {
              stop(ev);
              try { if (navigator.clipboard) navigator.clipboard.writeText(words).catch(() => {}); } catch (e) { /* egal */ }
              await shared.set(EXT_JOB, { src: '130', q: r.queries[0], t: comparisonTitle, g: p.game, o: ctx.override || null, words, at: Date.now() });
              waiting.add(recheckMan);
              location.href = 'https://130point.com/';
            } } }, '130point: Verkäufe übernehmen ▸'))];
        };
        const extLinks = () => {
          if (p.game !== 'topps') return p130Link();
          // Jahr, Produkt, ganzer Spielername, Parallele (iPhone 15.12.: ohne Jahr/Set/Namen zu viele Treffer bei SportsCardsPro)
          const t = E.toppsParts(p);
          const cap = x => x.replace(/\b[a-z]/g, c => c.toUpperCase());
          const words = [t.year ? t.year.slice(0, 4) : null, 'Topps', t.product ? cap(t.product) : null, t.league ? null : E.toppsTeam(p.n), t.player,
            t.number ? '#' + t.number.toUpperCase() : null, ...t.colors, t.refractor ? 'refractor' : null, ...t.textures, t.serial ? '/' + t.serial : null,
            t.auto ? 'auto' : null].filter(Boolean).join(' ');
          const enc = encodeURIComponent(words);
          const scpUrl = `https://www.sportscardspro.com/search-products?q=${enc}&type=prices`;
          const words130 = p.grading && p.grading.firm && p.grading.grade != null ? `${words} ${p.grading.firm} ${String(p.grading.grade)}` : words; // 130point: Verkäufe mit Note
          const copy = () => { try { if (navigator.clipboard) navigator.clipboard.writeText(words).catch(() => {}); } catch (e) { /* egal */ } };
          return [manNone(), p130None(), h('div', { class: 'kpc-note' }, `Weitere Preisquellen zum Nachsehen (meist US-Verkäufe in Dollar), Suche „${words}“. „SportsCardsPro: Preis übernehmen“ öffnet die Seite hier, wählt die passende Karte (sonst antippen), liest den Preis für ${slabLabel(p) === 'Topps' ? 'ungegradet' : slabLabel(p)} und springt zurück. „130point: Verkäufe übernehmen“ sucht dort, liest die Verkäufe (echte Preise auch bei Preisvorschlägen) und springt zurück. Die Werte stehen dann 5 Tage am Etikett.`),
            h('div', { class: 'kpc-links' },
              s.us ? null : h('a', { href: usSoldUrl(r.queries[0]), target: '_blank', rel: 'noopener' }, 'Verkäufe auf eBay.com (USA)'),
              h('a', { href: scpUrl, on: { click: async ev => { // im selben Tab: Preis dort auslesen, dann zurück (Nutzer 14.12.)
                stop(ev);
                const g = p.grading ? { firm: p.grading.firm, grade: p.grading.grade, pristine: !!p.grading.pristine, blackLabel: !!p.grading.blackLabel, perfect: !!p.grading.perfect } : null;
                await shared.set(EXT_JOB, { src: 'scp', q: r.queries[0], t: L.title, g, at: Date.now() });
                waiting.add(recheckMan);
                location.href = scpUrl;
              } } }, 'SportsCardsPro: Preis übernehmen ▸'),
              h('a', { href: 'https://130point.com/', on: { click: async ev => { // im selben Tab: Suche dort eintragen, Verkäufe lesen, zurück (Nutzer 15.12.)
                stop(ev); copy();
                await shared.set(EXT_JOB, { src: '130', q: r.queries[0], t: L.title, g: p.game, o: L.override || null, words: words130, at: Date.now() });
                waiting.add(recheckMan);
                location.href = 'https://130point.com/';
              } } }, '130point: Verkäufe übernehmen ▸'),
              p.grading && p.grading.firm === 'PSA' ? h('a', { href: `https://www.psacard.com/auctionprices/search?q=${enc}`, target: '_blank', rel: 'noopener' }, 'PSA-Auktionspreise (mit PSA-Konto)') : null)];
        };
        const US_TXT = {
          login: 'USA-Verkäufe als Ersatz: Dafür in Safari auch bei ebay.com anmelden (gleiches eBay-Konto). Das Skript fragt dort in 6 Stunden wieder.',
          off: `eBay.com hat eine Abfrage${s.usOff && s.usOff.t ? ` am ${new Date(s.usOff.t).toLocaleDateString('de-DE')} um ${clock(s.usOff.t)}` : ''} abgewiesen${s.usOff && s.usOff.reason ? ` (${s.usOff.reason})` : ''}. USA-Abfragen ruhen deshalb 24 Stunden (eBay.de läuft normal weiter). Die USA-Verkäufe kannst du über den Link unten selbst ansehen.`,
          nogm: 'USA-Verkäufe gehen hier nicht (die Userscripts-App erlaubt den Abruf nicht).',
          fx: 'Wechselkurs der EZB nicht ladbar, USA-Verkäufe übersprungen.',
          error: 'USA-Verkäufe (eBay.com) ließen sich gerade nicht laden. Später „Neu laden“ antippen.',
          missing: 'USA-Verkäufe (eBay.com) noch nicht geladen. „Neu laden“ antippen.' };
        const usNote = s.usNote && US_TXT[s.usNote] ? h('div', { class: 'kpc-note' }, US_TXT[s.usNote])
          : s.usTried && !s.us ? h('div', { class: 'kpc-note' }, 'Auch auf eBay.com (USA) keine passenden Verkäufe.') : null;
        const list = rows(s.items);
        // Verkäufe anderer Versionen derselben Karte (D, Nutzer 15.12.): nicht gezählt, zum Aufklappen
        const verBox = () => (s.ver && s.ver.n ? h('details', { class: 'kpc-ver' },
          h('summary', null, `${s.ver.n} ${s.ver.n === 1 ? 'Verkauf einer anderen Version' : 'Verkäufe anderer Versionen'} nicht gezählt (${s.ver.groups.slice(0, 4).map(([k, n]) => `${k} ${n}×`).join(', ')}${s.ver.groups.length > 4 ? ', …' : ''})`),
          h('table', { class: 'kpc-sold' }, rows(s.ver.items))) : null);
        // Angebot ohne Kartennummer, gezählt wurden verschiedene Nummern (Chrome-Test 14.12.: Haaland Topps Now #144 und #173)
        const mixedNote = m => m ? h('div', { class: 'kpc-note' }, `Im Angebot steht keine Kartennummer, die gezählten Verkäufe sind verschiedene Karten (${m.join(', ')}). Der Wert ist deshalb nur grob: die Nummer auf den Bildern prüfen.`) : null;
        // Cardmarket auch bei Slabs (Nutzer 15.12.: „Hab keinen Cardmarket Link“): Preis der ungegradeten Karte zum Vergleich
        const pm = r.pokemon && r.pokemon.ok && r.pokemon.card ? r.pokemon : null;
        const cmSlab = !p.grading ? null : p.game === 'pokemon' && pm
          ? h('a', { href: cmSearchUrl('pokemon', pm.tcgdexLang !== 'ja' ? `${pm.card.en || pm.card.name} ${printedId(pm)}` : (pm.card.en || pm.card.name)), target: '_blank', rel: 'noopener' }, 'Cardmarket (ohne Note)')
          : p.game === 'onepiece' && p.opCode ? h('a', { href: cmSearchUrl('onepiece', p.opCode), target: '_blank', rel: 'noopener' }, 'Cardmarket (ohne Note)') : null;
        const links = h('div', { class: 'kpc-links' }, h('a', { href: soldUrl(s.query), target: '_blank', rel: 'noopener' }, 'alle Verkäufe auf eBay'), cmSlab);
        const LANG = { de: 'Deutsch', ja: 'Japanisch', en: 'Englisch', fr: 'Französisch', it: 'Italienisch', es: 'Spanisch', id: 'Indonesisch', zh: 'Chinesisch', ko: 'Koreanisch' };
        const openSet = (...a) => { ui.set(...a); if (open) ui.open(); };
        // Stand der gespeicherten Werte + frisch laden (Werte bleiben 5 Tage gespeichert)
        const budget = h('span', null);
        ebayState().then(st => { const n = st.times.filter(t => Date.now() - t < H).length; budget.textContent = ` · eBay-Abfragen letzte Stunde: ${n}/${EBAY_PER_HOUR}`; }).catch(() => {});
        const stand = h('div', { class: 'kpc-note' }, s.at ? `Stand ${new Date(s.at).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' })} ${clock(s.at)} (5 Tage gespeichert)` : 'Gespeicherter Wert', budget, ' ',
          h('button', { class: 'kpc-btn', type: 'button', on: { click: ev => { stop(ev); load(true, true); } } }, 'Neu laden'));
        // Codex-Test B-051 (16.12.): Bei unvereinbaren Reihen keinen Kaufwert aus unterschiedlichen Karten bilden.
        const group = s.n || s.choiceRows ? s : s.p130 && s.p130.n ? s.p130 : s.man && s.man.eur ? s.man.st : s.us;
        if (p.game === 'pokemon' && group?.mixed) {
          return openSet('wait', label + ' · Nr. fehlt · kein Kaufwert', [
            h('div', null, 'Die Verkäufe nennen verschiedene Kartennummern (' + group.mixed.join(', ') +
              '). Bitte prüfe die Nummer auf dem Foto und in den Artikelmerkmalen.'),
            h('table', { class: 'kpc-sold' }, rows(group.items)), links, stand, footer()]);
        }
        if (group && group.mixed && (['Produktlinie', 'Jahrgang', 'Parallele', 'Auflage'].includes(group.mixed[0]) ||
            (EBAY_LIKE && p.game === 'topps' && group.mixed[0].startsWith('#')))) {
          const [field, ...values] = group.mixed[0].startsWith('#') ? ['Kartennummer', ...group.mixed] : group.mixed;
          // F-046: Nur tatsächlich belegte Alternativen aus der betroffenen Verkaufsliste.
          // Erneut rechnen, ohne einen gemischten US- oder Fremdwert hinzuzunehmen.
          if (EBAY_LIKE && p.game === 'topps' && group.choiceRows && (group === s || group === s.us)) {
            const options = values.map(x => ({ key: String(x), text: String(x).replace(/\b[a-z]/g, c => c.toUpperCase()) }));
            choosePrint(L, ui, field, 'Topps · ' + field + ' fehlt im Angebot', options, o => {
              const rows = group.choiceRows.filter(it => {
                const t = E.toppsParts(E.parse(it.title, { game: 'topps' }));
                return E.toppsField(t, field) === o.key;
              }).map(({ outlier, older, other, ...it }) => it);
              markOtherOf(r, rows);
              const filtered = soldStats(r, rows, true);
              if (!filtered.n && !filtered.choiceRows) return show(s, true, picks);
              const clean = { ...s, man: null, p130: null, us: null };
              show(group === s ? { ...clean, ...filtered } : { ...clean, us: { ...group, ...filtered } },
                true, [...picks, { value: o.text, source: s }]);
            }, h('table', { class: 'kpc-sold' }, rows(group.items || [])));
            if (open || picks.length) ui.open();
            return;
          }
          return openSet('wait', [label + ' · ⚠ ' + field + ' unklar'], [
            h('div', { class: 'kpc-warn' }, 'Die Verkäufe passen nicht eindeutig zusammen (' + values.join(', ') + '). Bitte die Ausgabe prüfen.'),
            h('table', { class: 'kpc-sold' }, rows(group.items || [])), links, stand, footer()]);
        }
        if (!s.n && s.p130 && s.p130.n) { // Verkäufe von 130point, vom Nutzer übernommen (Nutzer 15.12.): echte Preise, auch bei Preisvorschlägen
          // Ist auch ein SportsCardsPro-Wert übernommen (Nutzer-Entscheid 15.12.): 130point bleibt der Hauptwert (einzelne Verkäufe,
          // eigene Regeln), SportsCardsPro steht als Vergleich daneben. Kein gemeinsamer Durchschnitt: Beide rechnen meist mit
          // denselben eBay.com-Verkäufen. Bis 25 % Abstand stimmen sie überein (bestätigt wenige 130point-Verkäufe, wenn
          // SportsCardsPro selbst genug Handel hat), darüber Warnung und max. Gebot/Farbe mit dem niedrigeren Wert.
          const u = s.p130, m = s.man && s.man.eur ? s.man : null, mn = manName(m), ms = manShort(m);
          const dPct = m ? Math.round((m.eur / u.value - 1) * 100) : 0;
          const agree = !!m && Math.abs(dPct) <= 25, apart = !!m && !agree, dTxt = `${dPct > 0 ? '+' : dPct < 0 ? '−' : '±'}${Math.abs(dPct)} %`;
          const confirmed = agree && u.n < 3 && !manThin(m), few = u.n < 3 && !confirmed;
          const base = apart ? Math.min(u.value, m.eur) : u.value;
          const v = E.verdict(offerVal, base), b = buy(few ? Math.min(base, u.min) : base);
          const day = u.fx ? u.fx.split('-').reverse().join('.') : '';
          const range = u.n > 1 && eur(u.min) !== eur(u.max) ? `${eur(u.min)}–\u2060${eur(u.max)}\u00a0€` : null;
          const del = h('button', { class: 'kpc-btn', type: 'button', on: { click: async ev => { stop(ev); await shared.set(p130Key(r.queries[0]), null); s.p130 = null; show(s, true); } } }, 'Übernommene Verkäufe löschen');
          const scpBox = m ? h('div', null,
            h('div', { class: 'kpc-h' }, `Vergleich ${mn}: ${fmt(m.eur)} (${dTxt} zu 130point)`),
            agree ? h('div', null, `✓ Stimmt mit 130point überein (Abstand bis 25 %).${confirmed ? ' Bestätigt die wenigen Verkäufe, daher nicht „wenig Daten“.' : u.n < 3 ? ` ${mn} hat selbst wenig Handel (vermutlich dieselben Verkäufe), daher bleibt „wenig Daten“.` : ''}`)
              : h('div', { class: 'kpc-warn' }, `⚠ Die Werte liegen mehr als 25 % auseinander. Max. Gebot und Farbe sind vorsichtig mit dem niedrigeren Wert gerechnet (${base < u.value ? mn : '130point'}, ${fmt(base)}). Mögliche Gründe: wenige Verkäufe, verschiedene Zeiträume, eigene Formel bei ${mn}, bei Noten unter 10 fasst ${mn} alle Grader zusammen.`),
            ...manDetail(m),
            h('div', { class: 'kpc-note' }, h('button', { class: 'kpc-btn', type: 'button', on: { click: async ev => { stop(ev); await shared.set(manKey(r.queries[0]), null); await shared.set(cardKeyOf(r.queries[0]), null); delete s.man; show(s, true); } } }, `${mn}-Wert löschen`))) : null;
          return openSet(colorFor(v, b, few, u.mixed),
            [`${label} · `, h('b', null, `130point ${fmtP(u.value)}`), ` (${u.n})`, agree ? ` · ${ms} ${fmtP(m.eur)}${arrowOf(m)} ✓` : apart ? ` · ⚠ ${ms} ${fmtP(m.eur)}${arrowOf(m)} (${dTxt})` : '', u.forced ? ' · von Hand' : '', u.drop ? ' · ⚠ zuletzt gefallen' : '', b && b.max, b && b.mark,
              sub([sellerTxt, few ? 'wenig Daten' : null, range, base < u.value ? `gerechnet mit ${fmtP(base)}` : null, u.mixed ? 'Nr. unklar' : null, u.newest ? `neuester ${ago(u.newest)}` : null, pctSub(v), b && b.sub])],
            [h('div', { class: 'kpc-h' }, `Keine passenden Verkäufe auf eBay.de · ${avgTxt(u.n)} laut 130point${few ? ' (wenig Daten)' : ''}, übernommen am ${new Date(u.at).toLocaleDateString('de-DE')} um ${clock(u.at)}`),
              h('div', { class: 'kpc-note' }, `Echte Verkaufspreise, auch bei angenommenen Preisvorschlägen, meist von eBay.com (USA). Dollar umgerechnet mit dem EZB-Kurs${day ? ' vom ' + day : ''}${u.usd ? ` (1 € = ${String(u.usd).replace('.', ',')} $)` : ''}, ohne Versand nach Europa, Zoll und Einfuhrumsatzsteuer.`),
              h('div', { class: 'kpc-note' }, `Suche dort: „${u.words}“, ${u.read} Verkäufe gelesen${u.forced ? ', alle von dir übernommen (nicht vom Skript geprüft)' : ''}${u.total > u.n ? `, ${u.total} ${u.forced ? 'gezählt' : 'passende'}, gezählt die ${u.n} neuesten` : ''}.`),
              mixedNote(u.mixed), u.drop ? h('div', { class: 'kpc-warn' }, `Preis zuletzt deutlich gefallen: ${u.drop.n} ältere Verkäufe lagen bei ${fmt(u.drop.min)} – ${fmt(u.drop.max)}. Gerechnet wird vorsichtig nur mit den neuesten.`) : null, h('table', { class: 'kpc-sold' }, rows(u.items)),
              scpBox, verBox(), certEl(), ...shipNote, b && b.panel,
              h('div', { class: 'kpc-links' }, h('a', { href: soldUrl(s.query), target: '_blank', rel: 'noopener' }, 'Suche auf eBay.de')),
              usNote, extLinks(), h('div', { class: 'kpc-note' }, del), stand, footer(`Suche „${s.query}“`)]);
        }
        if (!s.n && s.man && s.man.eur) { // Preis von SportsCardsPro/PriceCharting, vom Nutzer übernommen (Nutzer 14.12./15.12.): wie ein eBay-Wert, deutlich als US-Quelle markiert
          const m = s.man, v = E.verdict(offerVal, m.eur), few = manThin(m), mn = manName(m);
          const b = buy(few && m.st ? Math.min(m.eur, m.st.min) : m.eur);
          const del = h('button', { class: 'kpc-btn', type: 'button', on: { click: async ev => { stop(ev); await shared.set(manKey(r.queries[0]), null); await shared.set(cardKeyOf(r.queries[0]), null); delete s.man; show(s, true); } } }, 'Übernommenen Wert löschen');
          return openSet(colorFor(v, b, few, false),
            [`${label} · `, h('b', null, `${mn} ${fmtP(m.eur)}`), m.st ? ` (${m.st.n})` : '', arrowOf(m), b && b.max, b && b.mark,
              sub([sellerTxt, few ? 'wenig Daten' : null, m.st && m.st.n > 1 && eur(m.st.min) !== eur(m.st.max) ? `${eur(m.st.min)}–\u2060${eur(m.st.max)}\u00a0€` : null,
                m.st && m.st.newest ? `neuester ${ago(m.st.newest)}` : `${m.col}, übernommen ${ago(m.at)}`, pctSub(v), b && b.sub])],
            [h('div', { class: 'kpc-h' }, `Keine passenden Verkäufe auf eBay · ${m.st ? `${avgTxt(m.st.n)} bei ${mn}` : `Preis von ${mn}`}${few ? ' (wenig Daten)' : ''}`),
              h('div', null, `Karte dort: ${m.product}`),
              ...manDetail(m),
              h('div', { class: 'kpc-note' }, `US-Verkäufe (meist eBay.com): Der europäische Markt kann deutlich abweichen.${few ? ' Wenig Verkäufe: Wert nur grob.' : ''}`),
              ...shipNote, b && b.panel,
              h('div', { class: 'kpc-links' }, h('a', { href: soldUrl(s.query), target: '_blank', rel: 'noopener' }, 'Suche auf eBay.de')),
              usNote, extLinks(), h('div', { class: 'kpc-note' }, del), stand, footer(`Suche „${s.query}“`)]);
        }
        if (!s.n && s.us) { // Topps: keine eBay.de-Verkäufe → Verkäufe auf eBay.com (USA), umgerechnet, deutlich als USA markiert
          const u = s.us, v = E.verdict(offerVal, u.value), few = u.n < 3, b = buy(few ? Math.min(u.value, u.min) : u.value);
          const day = u.fx ? u.fx.split('-').reverse().join('.') : '';
          const range = u.n > 1 && eur(u.min) !== eur(u.max) ? `${eur(u.min)}–\u2060${eur(u.max)}\u00a0€` : null;
          return openSet(colorFor(v, b, few, u.mixed),
            [`${label} · `, h('b', null, `eBay USA ${fmtP(u.value)}`), ` (${u.n})`, u.drop ? ' · ⚠ zuletzt gefallen' : '', b && b.max, b && b.mark,
              sub([sellerTxt, few ? 'wenig Daten' : null, range, u.mixed ? 'Nr. unklar' : null, u.newest ? `neuester ${ago(u.newest)}` : null, pctSub(v), b && b.sub])],
            [h('div', { class: 'kpc-h' }, `Keine passenden Verkäufe auf eBay.de · ${avgTxt(u.n)} auf eBay.com (USA)${few ? ' (wenig Daten)' : ''}`),
              h('div', { class: 'kpc-note' }, `Dollar-Preise umgerechnet mit dem EZB-Kurs${day ? ' vom ' + day : ''} (1 € = ${String(u.usd).replace('.', ',')} $). US-Preise ohne Versand nach Europa, Zoll und Einfuhrumsatzsteuer. Der europäische Markt kann deutlich abweichen.`),
              u.total > u.n ? h('div', { class: 'kpc-note' }, `${u.total} passende Verkäufe gefunden, gezählt die ${u.n} neuesten.`) : null,
              mixedNote(u.mixed), u.drop ? h('div', { class: 'kpc-warn' }, `Preis zuletzt deutlich gefallen: ${u.drop.n} ältere Verkäufe lagen bei ${fmt(u.drop.min)} – ${fmt(u.drop.max)}. Gerechnet wird vorsichtig nur mit den neuesten.`) : null, h('table', { class: 'kpc-sold' }, rows(u.items)),
              ...shipNote, b && b.panel,
              h('div', { class: 'kpc-links' }, h('a', { href: usSoldUrl(u.query), target: '_blank', rel: 'noopener' }, 'alle Verkäufe auf eBay.com'),
                h('a', { href: soldUrl(s.query), target: '_blank', rel: 'noopener' }, 'Suche auf eBay.de')),
              extLinks(), stand, footer(`Suche „${u.query}“`)]);
        }
        if (!s.n && !s.alt.n && s.ersatz) { // Ersatzwert mit anderer Note: deutlich markiert, ohne Vergleich und Ankauf
          const e = s.ersatz, gl = E.gradeName(e.firm, e.grade), want = E.gradeKey(p.grading);
          return openSet('ersatz',
            [`${label} · keine Verkäufe · `, h('b', null, `⚠ Ersatz ${gl}: ${fmtP(e.value)}`), ` (${e.n})`, sub([`nur Anhaltspunkt, ${e.grade < want ? 'echte ' + label + ' meist teurer' : 'echte ' + label + ' meist günstiger'}`])],
            [h('div', { class: 'kpc-h' }, `⚠ Ersatzwert: keine Verkäufe als ${label} gefunden`),
              h('div', null, `Durchschnitt der letzten ${e.n} Verkäufe derselben Karte als ${gl} (Spanne ${fmt(e.min)} – ${fmt(e.max)}). Nur ein grober Anhaltspunkt: ${e.grade < want ? 'eine bessere Note ist meist deutlich mehr wert' : 'eine schlechtere Note ist meist deutlich weniger wert'}. Deshalb kein Vergleich mit dem Angebot und keine Ankauf-Grenze.`),
              e.others.length > 1 ? h('table', null, e.others.map(x => h('tr', null, h('td', null, `${E.gradeName(e.firm, x.grade)} (${x.n} ${x.n === 1 ? 'Verkauf' : 'Verkäufe'})`), h('td', null, fmt(x.value))))) : null,
              h('table', { class: 'kpc-sold' }, rows(e.items)), verBox(), certEl(), ...shipNote,
              h('div', { class: 'kpc-links' }, h('a', { href: soldUrl(e.query), target: '_blank', rel: 'noopener' }, 'alle Verkäufe auf eBay')),
              usNote, extLinks(), stand, footer(`Suche „${e.query}“`)]);
        }
        if (!s.n && s.alt.n) return openSet('wait',
          [`${label} · `, h('b', null, `eBay ${fmtP(s.alt.value)}`), ` (${s.alt.n}) · andere Sprache`],
          [h('div', { class: 'kpc-h' }, `Keine Verkäufe auf ${LANG[p.lang] || 'Englisch'} gefunden`),
            h('div', null, `Zum Vergleich: Durchschnitt der letzten ${s.alt.n} Verkäufe derselben Karte und Note in anderen Sprachen, Spanne ${fmt(s.alt.min)} – ${fmt(s.alt.max)}.${p.lang === 'de' ? ' Englische Slabs sind meist teurer als deutsche.' : ''}`),
            h('table', { class: 'kpc-sold' }, rows(s.alt.items)), verBox(), L.note ? h('div', { class: 'kpc-note' }, L.note) : null, certEl(), links,
            usNote, extLinks(), footer(`Suche „${s.query}“`)]); // US-Quellen auch hier (Chrome 15.12.: Dragon Alt Art EN nur mit JP-Verkauf, kein PriceCharting-Knopf)
        if (!s.n) {
          const gPill = h('span', null), gPanel = h('div', { class: 'kpc-note' });
          rawGuide().then(g => {
            if (!g) return;
            const val = g.range ? `${eur(g.range[0])}–\u2060${eur(g.range[1])}\u00a0€` : fmt(g.value);
            gPill.textContent = ` · ohne Note: CM ${g.range ? val : fmtP(g.value)}${g.unsure ? ' ?' : ''}`;
            gPanel.replaceChildren(h('b', null, `Richtwert ohne Note: Cardmarket ${val}`),
              ` (${g.what}${g.unsure ? ', Zuordnung unsicher' : ''}). Das ist der Preis der ungegradeten Karte in Near Mint, nur zur Orientierung: Ein ${label}-Slab kostet meist deutlich mehr. Deshalb kein Vergleich mit dem Angebot und kein max. Gebot.`);
          });
          return openSet('wait', [`${label} · keine passenden Verkäufe`, s.ver && s.ver.n ? ` · ${s.ver.n} andere Version${s.ver.n > 1 ? 'en' : ''}` : '', gPill],
          [h('div', null, `Suche: „${s.query}“. Keine vergleichbaren verkauften Angebote gefunden.`), gPanel,
          s.ersatzTried ? h('div', { class: 'kpc-note' }, `Auch mit anderer ${p.grading ? p.grading.firm + '-' : ''}Note keine Verkäufe dieser Karte gefunden.`) : null,
          s.ersatzMissing ? h('div', { class: 'kpc-note' }, 'Der Ersatzwert mit anderer Note ließ sich gerade nicht laden (eBay-Pause oder Stundenlimit). Später „Neu laden“ antippen.') : null,
          usNote, list.length ? h('table', { class: 'kpc-sold' }, list) : null, verBox(), certEl(), links, extLinks(), stand, footer()]);
        }
        const sp = s.spread; // Preise uneinheitlich: nur Hinweis, kein Vergleich und kein max. Gebot
        // Pokémon ohne Kartennummer (Chrome-Test 15.12., v1.0.1: „151 Glurak SIR PSA 10“ – im Set gibt es Glurak ex #6, #183 und
        // #199, gezählt wurden nur #183-Verkäufe → rot mit max. Gebot für die falsche Karte; v1.0.0: „Nr. unklar“ mit ✓ lohnt):
        // gibt es mehrere passende Karten oder zählen verschiedene Nummern, ist die Karte offen → kein Vergleich, kein max. Gebot
        const hintSet = p.game === 'pokemon' && r.pokemon && !r.pokemon.ok && r.pokemon.setHint;
        const amb = !sp && p.game === 'pokemon' && ((hintSet && hintSet.nums.length > 1) || s.mixed) ? {
          cand: hintSet && hintSet.nums.length > 1 ? hintSet.nums.map(x => '#' + x) : null, sets: hintSet ? hintSet.sets : [],
          counted: [...new Set(s.items.filter(h => !h.offer && !h.outlier && !h.other && !h.older).flatMap(h => E.cardNumbers(h.title)))].map(x => '#' + x),
        } : null;
        const nc = sp || amb;
        // Codex-Test B-038 (16.12.): Auch drei alte Verkäufe sind wenig Daten.
        const few = shaky(s);
        // Vergleich mit US-Verkäufen (Nutzer 15.12.: „maximale Effizienz … wirklich den richtigen Durchschnittspreis“; Ziel: Slabs
        // günstig kaufen, halten oder weiterverkaufen, Wert weder zu hoch noch zu niedrig). Ist der eBay.de-Wert unsicher (unter
        // 3 Verkäufe oder neuester älter als 6 Wochen), holt der Nutzer per Antippen Verkäufe von 130point (Topps: auch den
        // SportsCardsPro-Preis) dazu. eBay.de bleibt der Hauptwert (europäischer Markt; kein gemeinsamer Durchschnitt, US-Preise
        // sind ohne Versand, Zoll und Einfuhrumsatzsteuer nach Europa). Liegt eine Quelle bis 25 % daneben und gibt es zusammen
        // mind. 3 Verkäufe (SportsCardsPro: genug Handel), gilt der Wert als bestätigt: nicht mehr „wenig Daten“, gerechnet mit
        // dem Durchschnitt statt vorsichtig mit dem billigsten Verkauf. Liegt keine Quelle in der Nähe, wird vorsichtig mit dem
        // niedrigsten Wert gerechnet (wie SportsCardsPro/130point, Nutzer-Entscheid 15.12.). Bei sicherem eBay.de-Wert stehen
        // US-Werte nur zum Vergleich daneben, ohne Einfluss.
        const isShaky = !nc && shaky(s);
        const refs = nc ? [] : [
          s.p130 && s.p130.n ? { name: '130point', short: '130p', value: s.p130.value, enough: s.n + s.p130.n >= 3, thinTxt: `130point hat selbst nur ${s.p130.n} ${s.p130.n === 1 ? 'Verkauf' : 'Verkäufe'}` } : null,
          s.man && s.man.eur ? { name: manName(s.man), short: manShort(s.man), value: s.man.eur, arrow: arrowOf(s.man), enough: s.man.st ? s.n + s.man.st.n >= 3 : !scpThin(s.man),
            thinTxt: s.man.st ? `${manName(s.man)} hat selbst nur ${s.man.st.n === 1 ? '1 passenden Verkauf' : `${s.man.st.n} passende Verkäufe`}` : `${manName(s.man)} hat selbst wenig Handel` } : null,
        ].filter(Boolean).map(x => {
          const d = Math.round((x.value / s.value - 1) * 100);
          // Abstand wie angezeigt (Prozent vom eBay.de-Wert); Live-Test 15.12.: „−22 %“ galt als „mehr als 25 % daneben“, weil vom
          // niedrigeren Wert aus gerechnet wurde (+29 %)
          return { ...x, agree: Math.abs(d) <= 25, dTxt: `${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)} %` };
        });
        const confirmed = isShaky && refs.some(x => x.agree && x.enough);
        const apart = isShaky && !confirmed ? refs.filter(x => !x.agree) : [];
        const base = apart.length ? Math.min(s.value, ...apart.map(x => x.value)) : s.value;
        const lowBy = base < s.value ? apart.find(x => x.value === base) : null;
        const fewEff = few && !confirmed;
        const v = nc ? null : E.verdict(offerVal, base);
        // wenig Daten: Ankauf-Grenze vom billigsten Verkauf (Chrome-Test 14.12.: Josh King Red /5 mit 358 € und 910 € ergab
        // max. Gebot 500 €, mehr als der billigere Verkauf)
        const b = nc ? null : buy(fewEff ? Math.min(base, s.min) : base);
        // Sicherheit des Werts im Etikett (Nutzer-Entscheid 14.12.): Spanne der gezählten Verkäufe und Alter des neuesten
        const range = s.n > 1 && eur(s.min) !== eur(s.max) ? `${eur(s.min)}–\u2060${eur(s.max)}\u00a0€` : null;
        const refTxt = x => `${x.name} ${fmt(x.value)} (${x.dTxt})`;
        const cmpNote = !refs.length ? null : !isShaky
          ? h('div', { class: 'kpc-note' }, `Zum Vergleich: ${refs.map(refTxt).join(', ')}. eBay.de hat genug aktuelle Verkäufe, deshalb zählt der europäische Wert.`)
          : confirmed ? h('div', { class: 'kpc-note' }, `✓ ${refs.filter(x => x.agree && x.enough).map(refTxt).join(' und ')} bestätigt den eBay.de-Wert (Abstand bis 25 %).${few ? ' Deshalb nicht mehr „wenig Daten“: gerechnet mit dem Durchschnitt statt mit dem billigsten Verkauf.' : ''}`)
          : apart.length ? h('div', { class: 'kpc-warn' }, `⚠ ${apart.map(refTxt).join(', ')}: mehr als 25 % neben dem eBay.de-Wert. Max. ${L.auction ? 'Gebot' : 'Preis'} und Farbe sind vorsichtig mit dem niedrigeren Wert gerechnet (${lowBy ? lowBy.name : 'eBay.de'}, ${fmt(base)}). Mögliche Gründe: wenige Verkäufe, US-Markt anders als Europa, verschiedene Zeiträume.`)
          : h('div', { class: 'kpc-note' }, `✓ ${refs.map(refTxt).join(', ')}: nah am eBay.de-Wert, aber ${refs.map(x => x.thinTxt).join(', ')}. Deshalb weiter „wenig Daten“.`);
        // US-Verkäufe dazuholen (nur auf Antippen)
        const askMore = isShaky && !s.partial && !confirmed ? extLinks() : null;
        const askNote = askMore && askMore.length && !refs.length && !(s.p130 && s.p130.none) && !(s.man && (s.man.none || s.man.noMatch)) ? h('div', { class: 'kpc-note' }, `${few ? `Nur ${s.n} ${s.n === 1 ? 'Verkauf' : 'Verkäufe'} auf eBay.de` : `Neuester passender Verkauf auf eBay.de ${ago(s.newest)}`}: Zum Absichern US-Verkäufe dazuholen. Liegen sie bis 25 % daneben, gilt der Wert als bestätigt, sonst rechnet das Skript vorsichtig mit dem niedrigeren Wert.`) : null;
        // übernommene US-Werte im Einzelnen
        const u130 = s.p130 && s.p130.n ? s.p130 : null, mScp = s.man && s.man.eur ? s.man : null;
        const box130 = u130 ? [h('div', { class: 'kpc-sec' }, '130point (meist eBay.com/USA)'),
          h('div', { class: 'kpc-note' }, `${avgTxt(u130.n)}: ${fmt(u130.value)}${u130.n > 1 && eur(u130.min) !== eur(u130.max) ? ` (${fmt(u130.min)} – ${fmt(u130.max)})` : ''}, übernommen am ${new Date(u130.at).toLocaleDateString('de-DE')} um ${clock(u130.at)}. Echte Preise auch bei angenommenen Preisvorschlägen, Dollar umgerechnet mit dem EZB-Kurs${u130.fx ? ' vom ' + u130.fx.split('-').reverse().join('.') : ''}${u130.usd ? ` (1 € = ${String(u130.usd).replace('.', ',')} $)` : ''}, ohne Versand nach Europa, Zoll und Einfuhrumsatzsteuer. Suche dort: „${u130.words}“, ${u130.read} Verkäufe gelesen${u130.forced ? ', alle von dir übernommen' : ''}.`),
          h('table', { class: 'kpc-sold' }, rows(u130.items)),
          h('div', { class: 'kpc-note' }, h('button', { class: 'kpc-btn', type: 'button', on: { click: async ev => { stop(ev); await shared.set(p130Key(r.queries[0]), null); s.p130 = null; show(s, true); } } }, '130point-Verkäufe löschen'))] : [];
        const boxScp = mScp ? [h('div', { class: 'kpc-sec' }, `${manName(mScp)} (USA)`), ...manDetail(mScp),
          h('div', { class: 'kpc-note' }, h('button', { class: 'kpc-btn', type: 'button', on: { click: async ev => { stop(ev); await shared.set(manKey(r.queries[0]), null); await shared.set(cardKeyOf(r.queries[0]), null); delete s.man; show(s, true); } } }, `${manName(mScp)}-Wert löschen`))] : [];
        ui.set(nc ? 'wait' : colorFor(v, b, fewEff, s.mixed),
          [`${label} · `, h('b', null, sp ? `eBay ${eur(sp.min)}–\u2060${eur(sp.max)}\u00a0€` : `eBay ${fmtP(s.value)}`), sp ? '' : ` (${s.n})`, sp ? ' · ⚠ Preise uneinheitlich' : amb ? ' · ⚠ Nr. fehlt' : '',
            refs.map(x => x.agree ? ` · ${x.short} ${fmtP(x.value)}${x.arrow || ''} ✓` : ` · ${isShaky ? '⚠ ' : ''}${x.short} ${fmtP(x.value)}${x.arrow || ''} (${x.dTxt})`).join(''), s.drop ? ' · ⚠ zuletzt gefallen' : '', b && b.max, b && b.mark,
            sub([s.partial ? 'lädt weiter …' : null, sellerTxt, fewEff && !nc && !s.partial ? 'wenig Daten' : null, sp && range ? `gezählt ${range}` : range, lowBy ? `gerechnet mit ${fmtP(base)}` : null, s.mixed && !amb ? 'Nr. unklar' : amb && amb.counted.length ? `gezählt ${amb.counted.join(', ')}` : null, s.newest ? `neuester ${ago(s.newest)}` : null, pctSub(v), b && b.sub])],
          [h('div', { class: 'kpc-h' }, `eBay.de: ${avgTxt(s.n)}${fewEff ? ' (wenig Daten)' : confirmed ? ' (bestätigt)' : ''}`),
            sp ? h('div', { class: 'kpc-warn' }, `⚠ Preise uneinheitlich: Die letzten ${sp.n} Verkäufe liegen zwischen ${fmt(sp.min)} und ${fmt(sp.max)}, die meisten fallen als Ausreißer heraus. Vermutlich sind verschiedene Versionen dabei, die der Titel nicht nennt (z. B. Red Manga ohne „Red“). Deshalb kein Vergleich und kein max. Gebot: bitte die Verkäufe unten prüfen.`) : null,
            amb ? h('div', { class: 'kpc-warn' }, `⚠ Im Titel steht keine Kartennummer${amb.cand ? `, und in ${amb.sets.join('/')} gibt es mehrere passende Karten (${amb.cand.join(', ')})` : ''}. Gezählt wurden Verkäufe von ${amb.counted.join(', ') || 'Karten ohne Nummer'}. Welche Karte angeboten wird, ist offen: deshalb kein Vergleich und kein max. Gebot. Nummer auf den Bildern prüfen.`) : null,
            apart.length ? cmpNote : null,
            s.drop ? h('div', { class: 'kpc-warn' }, `Preis zuletzt deutlich gefallen: ${s.drop.n} ältere Verkäufe lagen bei ${fmt(s.drop.min)} – ${fmt(s.drop.max)}. Gerechnet wird vorsichtig nur mit den neuesten.`) : null,
            b && b.panel,
            apart.length ? null : cmpNote,
            fewEff && !nc && s.n > 1 && s.min < base ? h('div', { class: 'kpc-note' }, `Wenig Daten: max. Gebot und Ankauf-Grenze sind vorsichtig vom billigsten Verkauf (${fmt(s.min)}) gerechnet.`) : null,
            h('div', { class: 'kpc-sec' }, 'Verkäufe'),
            h('table', { class: 'kpc-sold' }, list), verBox(),
            askNote, askMore,
            s.total > s.n ? h('div', { class: 'kpc-note' }, `${s.total} passende Verkäufe gefunden, gezählt die ${s.n} neuesten.`) : null,
            amb ? null : mixedNote(s.mixed),
            s.partial ? h('div', { class: 'kpc-note' }, 'Vorläufig: Wert aus der 1. eBay-Suche. Die 2. Suche wartet noch in der Schlange (mind. 8 s Abstand je Abfrage) und kann den Wert noch ändern.') : null,
            r.rawSpecial ? h('div', { class: 'kpc-note' }, `${r.rawSpecial}: Cardmarket hat dafür keinen eigenen Preis, deshalb zählen ungegradete Verkäufe derselben ${p.game === 'onepiece' ? 'Turnier-/Preiskarte' : 'Auflage'} auf eBay. Der Zustand der verkauften Karten ist unterschiedlich: Wert nur grob, Bilder genau prüfen.`) : null,
            ...shipNote,
            r.pokemon && r.pokemon.ok ? h('div', { class: 'kpc-note' }, `Karte: ${r.pokemon.card.name} · ${r.pokemon.set.name} #${printedId(r.pokemon)}`
              + (r.pokemon.noCatalog ? ' (Set ohne Kartenliste: erkannt über Set, Nummer und Namen im Titel)' : '')) : null,
            ...box130, ...boxScp,
            linkRow(certEl(), links), stand, footer(`Suche „${s.query}“`)]);
        if (open) ui.open();
      };
      // schon geladene Werte (5 Tage gespeichert) sofort zeigen, ohne eBay zu fragen; fehlt nur der Ersatzwert, wird er nachgeladen
      const saved = await withMan(await soldValue(r, true).catch(() => null));
      const off = !EBAY_LIKE && DIRECT_SITE ? await offsiteOff() : null;
      const canAsk = EBAY_LIKE || (DIRECT_SITE && !off);
      if (saved && (saved.man || (saved.p130 && saved.p130.n) || (!saved.ersatzMissing && !saved.usMissing) || !canAsk)) return show(saved, false);
      // fremde Seite ohne Direktabfrage (Kleinanzeigen) bzw. Direktabfrage abgewiesen: Wert über einen eBay-Tab holen
      if (!canAsk) return showHolen(off, false);
      // Artikelseite (eBay, Vinted): automatisch laden (gedrosselt); Suchlisten: nur per Antippen
      if (L.mode === 'item' && !unsure && (IS_EBAY || DIRECT_SITE || typeof KPC_TEST_EBAY_SEITE !== 'undefined')) { // (Test: eBay-Artikelseite nachgebaut)
        // erst 2,5 s nach dem vollständigen Laden fragen (Nutzer 14.12.): direkt nach dem Seitenaufbau weist eBay eher ab
        ui.set('wait', `${label} · eBay-Verkäufe werden geladen …`);
        if (document.readyState !== 'complete')
          await new Promise(res => { addEventListener('load', res, { once: true }); setTimeout(res, 15000); });
        await new Promise(res => setTimeout(res, 2500));
        if (ui.box.isConnected) return load(false);
        return;
      }
      return ui.set('wait', [`${label} · `, h('b', null, 'Verkaufswert laden ▸')], null, load);
    }

    // Slab ohne bekannten Grader bzw. mit Note nur eines Fremd-Graders („GG 10 - NO PSA/BGS“, Chrome-Test 14.12.)
    if (r.kind === 'graded' && !(p.grading.firm && p.grading.grade)) {
      if (L.quiet && L.mode !== 'item') return ui.remove();
      return ui.set('wait', `${p.grading.note === 'anderer Grader' ? 'anderer Grader' : 'Grader/Note unklar'} · kein Vergleich`, [
        h('div', null, p.grading.note === 'anderer Grader'
          ? 'Im Titel steht „kein PSA/BGS“ o. ä.: ein Slab einer anderen Firma. Dafür gibt es keine vergleichbaren Verkäufe, deshalb kein Wert.'
          : 'Grader oder Note lassen sich aus dem Titel nicht sicher lesen, deshalb kein Vergleich.'), footer()]);
    }
    // Zugeordnet, aber nicht bewertbar
    const why = (r.pokemon && r.pokemon.reason) || (r.onepiece && r.onepiece.reason) || 'nicht erkannt';
    // Einzelkarte ohne Nummer bzw. Code (Gesamttest 15.12.: „Glurak VMAX 330 KP Holo Deutsch“ bekam in Listen still nichts):
    // kleiner grauer Hinweis, wenn der Titel nach einer Karte aussieht (Pokémon-Name bzw. One Piece + Kartenwort)
    // (Mehrzahl „Karten“/„Cards“ = meist mehrere Karten: dann nichts, Vinted „2 Glurak V und Vmax karten“)
    const cardWord = /\b(karte|card|holo|reverse|ex|gx|v|vmax|vstar|rare|promo|full\s*art|alt\s*art|sar|ar|sr|ur|hr|chr|sec|leader|kp|hp)\b/.test(p.n) && !/\b(karten|cards)\b/.test(p.n);
    // nur auf der Artikelseite (D, Nutzer 15.12.: in Listen zu viele graue Etiketten, Vinted 28 von 156)
    if (L.mode === 'item' && !L.quiet && r.kind === 'raw' && cardWord && ((/keine Kartennummer/.test(why) && p.species && p.species.length) || /kein Kartencode/.test(why))) {
      const op = /kein Kartencode/.test(why);
      return ui.set('wait', op ? '? Code fehlt · kein Wert' : '? Nr. fehlt · kein Wert', [
        h('div', null, op ? 'Im Titel steht kein Kartencode (z. B. „OP05-119“). Ohne Code lässt sich die Karte nicht sicher bestimmen, darum gibt es keinen Wert.'
          : 'Im Titel steht keine Kartennummer (z. B. „4/102“ oder „SV107“). Ohne Nummer lässt sich die Karte nicht sicher bestimmen, darum gibt es keinen Wert.'),
        h('div', { class: 'kpc-note' }, 'Die Nummer steht unten auf der Karte: auf den Bildern ablesen und auf Cardmarket oder in den eBay-Verkäufen nachsehen.'),
        footer()]);
    }
    if ((L.mode !== 'item' || L.quiet) && /nicht erkannt|keine Kartennummer|kein Kartencode/.test(why)) return ui.remove();
    return ui.set('wait', `? ${why}`, [h('div', null, why), footer()]);
  }

  function run(L) {
    injectCss();
    if (L.el) L.el.__kpcShown = true; // (Vinted zeichnet Karten manchmal neu: dann Etikett wieder anhängen)
    const ui = mount(L.anchor, L.mode);
    if (itemState?.listing === L) itemState.box = ui.box;
    if (EBAY_LIKE && L.mode === 'list' && L.itemId) {
      L.gradeChecked = Date.now();
      ui.box.__kpcListing = L;
    }
    const rm = ui.remove;
    ui.remove = () => {
      if (L.el) L.el.__kpcGone = true;
      if (itemState?.box === ui.box) itemState.box = null;
      rm();
    };
    evaluate(L, ui).catch(e => ui.set('wait', 'Kartenpreis: Fehler (antippen)', [h('div', null, String(e && e.message || e)), footer()]));
  }

  // ───────────── eBay: Suchergebnisse ─────────────
  function searchHint() {
    const q = (new URLSearchParams(location.search).get('_nkw') || '').toLowerCase();
    if (/pok[eé]mon/.test(q)) return { game: 'pokemon' };
    if (/one\s*piece/.test(q)) return { game: 'onepiece' };
    if (/topps/.test(q)) return { game: 'topps' };
    return null;
  }
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const en of entries) if (en.isIntersecting) { io.unobserve(en.target); const L = en.target.__kpc; if (L) run(L); }
  }, { rootMargin: '600px 0px' }) : null;

  // Mein eBay (Beobachtungsliste, zuletzt angesehen …): eBay ändert dort die Bausteine oft, deshalb ohne feste Klassen
  // über die Artikel-Links (/itm/123…): Rahmen = größter Block, der nur dieses eine Angebot enthält (Nutzer 14.12.:
  // „Karten in meiner Beobachtungsliste bekommen kein Label“)
  const itmId = a => { const m = /\/itm\/(?:[^?#]*\/)?(\d{9,})/.exec(a.getAttribute('href') || ''); return m ? m[1] : null; };
  function ebayCards() {
    if (!/^\/(mye|myb|myebay)\b/i.test(location.pathname) && typeof KPC_TEST_MYE === 'undefined') return;
    const hint = searchHint();
    const seen = new Set();
    // eBay baut die Beobachtungsliste kurz nach dem Laden neu auf (Gesamttest 15.12.: die ersten 4–5 Angebote verloren ihr Etikett
    // und bekamen keins mehr): Block mit gezeigtem, aber verschwundenem Etikett noch einmal bearbeiten
    for (const b of document.querySelectorAll('[data-kpc]')) {
      // Codex-Test B-045 (16.12.): Wird direkt hinter einem Link montiert, ist das Etikett dessen Nachbar.
      if (b.__kpcMye && b.__kpcShown && !b.__kpcGone && !b.querySelector('.kpc') &&
          !(b.nextElementSibling && b.nextElementSibling.classList.contains('kpc'))) { b.removeAttribute('data-kpc'); b.__kpcShown = false; b.__kpc = null; }
    }
    for (const a of document.querySelectorAll('a[href*="/itm/"]')) {
      const id = itmId(a);
      if (!id || seen.has(id) || a.closest('.kpc, [data-kpc]')) continue;
      const links = [...document.querySelectorAll(`a[href*="${id}"]`)].filter(x => !x.closest('.kpc'));
      const tLink = links.sort((x, y) => y.textContent.trim().length - x.textContent.trim().length)[0];
      let box = tLink;
      while (box.parentElement && box.parentElement !== document.body) {
        // (Links in eigenen Etiketten – verkaufte Angebote in den Details – zählen nicht)
        const ids = new Set([...box.parentElement.querySelectorAll('a[href*="/itm/"]')].filter(x => !x.closest('.kpc')).map(itmId).filter(Boolean));
        if (ids.size > 1) break;
        box = box.parentElement;
      }
      if (box.hasAttribute('data-kpc') || box.querySelector('[data-kpc]')) continue;
      // Titel: längster Text ohne Preis aus Link, Überschrift oder „…title…“-Block (umfasst der Link die ganze Karte,
      // stehen Preis und Versand mit darin)
      const txt = e => e.textContent.replace(/\s+/g, ' ').trim();
      const best = els => els.map(txt).filter(t => t.length >= 12 && !PRICE_RE.test(t)).sort((x, y) => y.length - x.length)[0];
      const title = best([tLink, ...box.querySelectorAll('[role=heading], h2, h3, h4, [class*="title" i]')])
        || best([...tLink.querySelectorAll('span, div, p')].filter(e => !e.children.length)); // Link um die ganze Karte
      if (!title) continue; // Titel noch nicht geladen
      seen.add(id);
      const cleanTitle = title.replace(/^(Neues Angebot|Neu eingestellt)\s*/i, '');
      const pEl = priceEls(box).find(e => !tLink.contains(e) || e.textContent.trim().length < 30);
      if (!pEl) continue;
      box.setAttribute('data-kpc', '1');
      const leafs = [...box.querySelectorAll('span, div, p')].filter(e => !e.children.length).map(e => e.textContent.trim());
      const ship = leafs.find(x => /(Lieferung|Versand)/i.test(x) && (/(EUR|€)\s?\d|\d\s?€/.test(x) || /kostenlos/i.test(x)) && x.length < 60);
      const vat = leafs.find(x => /^\s*\+\s?(EUR|€)\s?\d.*MwSt/.test(x) && x.length < 40); // „+ EUR 5,69 MwSt.“ (Einfuhrumsatzsteuer)
      const auction = /\b\d+\s*Gebote?\b|\bGebote?:\s*\d/.test(box.textContent);
      const inLink = pEl.closest('a');
      const anchor = inLink && box.contains(inLink) ? inLink : priceBlock(pEl, box);
      const L = { title: cleanTitle, priceText: pEl.textContent, shipText: ship || null, vatText: vat || null, anchor, mode: 'list', hint, auction, itemId: id, el: box };
      box.__kpcMye = true; box.__kpcGone = false;
      if (io) { box.__kpc = L; io.observe(box); } else run(L);
    }
  }
  function scanResults() {
    ebayCards();
    const hint = searchHint();
    for (const li of document.querySelectorAll('li.su-item-card:not([data-kpc]), li.s-item:not([data-kpc]), li.s-card:not([data-kpc])')) {
      li.setAttribute('data-kpc', '1');
      if (li.closest('.kpc') || (li.parentElement && li.parentElement.closest('[data-kpc]')) || li.querySelector('[data-kpc]')) continue; // schon über ebayCards
      const t = li.querySelector('.su-item-card__title [role=heading], .su-item-card__title, .s-item__title, .s-card__title');
      const pr = li.querySelector('.su-item-card__price, .s-item__price, .s-card__price');
      if (!t || !pr) continue;
      const title = t.textContent.replace(/^Neues Angebot\s*/i, '').trim();
      if (!title || /Shop on eBay/i.test(title)) continue;
      const ship = [...li.querySelectorAll('span')].map(s => s.textContent).find(x => /(Lieferung|Versand)/.test(x) && (/(EUR|€)\s?\d/.test(x) || /kostenlos/i.test(x)));
      const vat = [...li.querySelectorAll('span')].map(s => s.textContent).find(x => /^\s*\+\s?EUR\s?\d.*MwSt/.test(x) && x.length < 40);
      // „+EUR 6,19 · 2-3 Tage Lieferung“ / „Gratis 2-3 Tage Lieferung“ steht in getrennten Teilen (Chrome-Test 14.12.: „Versand nicht bekannt“)
      const shipRow = !ship && /\+\s?EUR\s?(\d[\d.]*,\d{2})\s?(?:·[^\n]*?)?(?:Lieferung|Versand)|(Gratis|Kostenlos)[^\n]*?(?:Lieferung|Versand)/i.exec(li.innerText || '');
      const anchor = pr.closest('.su-item-card__price-container, .s-item__details, .s-card__attribute-row') || pr;
      const auction = /\b\d+\s*Gebote?\b/.test(li.textContent);
      const shipText = ship || (shipRow ? (shipRow[1] ? `${shipRow[1]} € Versand` : 'Versand kostenlos') : null);
      const itemId = li.dataset.listingid || itmId(li.querySelector('a[href*="/itm/"]') || document.createElement('a'));
      const fromM = /^aus\s+([A-ZÄÖÜ].{2,40})$/.exec([...li.querySelectorAll('span')].map(x => x.textContent.trim()).find(x => /^aus\s+[A-ZÄÖÜ]/.test(x) && x.length < 45) || '');
      const L = { title, priceText: pr.textContent, shipText, vatText: vat || null, anchor, mode: 'list', hint, auction, itemId,
        from: fromM ? fromM[1].trim() : null, seller: parseSeller(li.innerText) };
      if (io) { li.__kpc = L; io.observe(li); } else run(L);
    }
  }

  // ───────────── eBay: Artikelseite ─────────────
  const GRADER_NAMES = [[/psa|professional sports/i, 'PSA'], [/cgc|certified guaranty/i, 'CGC'], [/bgs|beckett/i, 'BGS'], [/aog|absolute objective/i, 'AOG'], [/sgc/i, 'SGC'], [/pgs/i, 'PGS'], [/tag\b/i, 'TAG']];
  function readSpecifics() {
    const out = {};
    for (const row of document.querySelectorAll('.ux-labels-values, .x-item-condition .ux-labels-values')) {
      const l = row.querySelector('.ux-labels-values__labels'), v = row.querySelector('.ux-labels-values__values');
      if (l && v) out[l.textContent.trim().replace(/:$/, '')] = v.textContent.trim();
    }
    for (const dt of document.querySelectorAll('dl dt')) {
      const dd = dt.nextElementSibling;
      if (dd && dd.tagName === 'DD') { const k = dt.textContent.trim().replace(/:$/, ''); if (!(k in out)) out[k] = dd.textContent.trim(); }
    }
    return out;
  }
  function specificsHints(sp) {
    const find = re => { for (const [k, v] of Object.entries(sp)) if (re.test(k)) return v; return null; };
    const extra = [], override = {}, hint = {};
    const game = find(/^(spiel|game|spel|jeu|gioco|juego)$/i);
    if (game) { if (/pok/i.test(game)) hint.game = 'pokemon'; else if (/one piece/i.test(game)) hint.game = 'onepiece'; }
    const lang = find(/^(sprache|language|taal|langue|lingua|idioma)$/i);
    if (lang) {
      const n = E.norm(lang).replace(/\bengels\b/g, 'english').replace(/\bjapans\b/g, 'japanese').replace(/\bduits\b/g, 'german');
      override.langConflict = E.languageConflict(lang, n);
      override.lang = E.detectLang(n) || ({de:'de', es:'es', it:'it', ko:'ko', ja:'ja', zh:'zh'})[n];
      if (!override.lang) delete override.lang;
    }
    // F-006: Auflage nur als eigenen Eintrag lesen. „Keine 1st Edition“ ist kein Beleg.
    const features = find(/^(besonderheiten|features)$/i);
    if (features) {
      const flags = features.split(/[,;|•\n]+/).map(x => E.norm(x).trim());
      const first = flags.some(x => /^(?:1st|first|1\.?|erste)[- ]*(?:edition|ed\.?|auflage)$|^erstauflage$/.test(x));
      const unlimited = flags.some(x => /^(?:unlimited(?: edition)?|unlimitiert)$/.test(x));
      if (first || unlimited) override.firstEd = first && unlimited ? 'conflict' : first;
    }
    // F-061. Auch auf eBay.de erscheinen landessprachliche Merkmale.
    const num = find(/^(kartennummer|card number|kaartnummer|numéro de carte|numero (?:della )?carta|número de carta)$/i);
    if (num) {
      if (E.fieldNumber(num)) override.cardNumber = num;
      else extra.push(num);
    }
    const set = find(/^(set|serie)$/i); if (set) extra.push(set);
    // F-054: Kartenname und Edition als Gegenprobe, nicht als weitere Wörter im Suchtext.
    const cardName = find(/^(kartenname|card name|kaartnaam|nom de la carte|nome della carta|nombre de la carta)$/i);
    const edition = find(/^edition$/i) || set;
    if (cardName) override.cardName = cardName.slice(0, 100);
    if (edition) override.edition = edition.slice(0, 100);
    // eBay.de benennt die Merkmale inzwischen „Bewertungsexperte“, „Bewertung“ und „Zertifikationsnummer“ (iPhone 15.12.:
    // Mega Meganium ex PSA 10, Zertifikat stand nur dort → kein Link)
    const grader = find(/(professioneller grader|professional grader|bewertungsexperte|bewertungsunternehmen|grading company|^grader$)/i);
    const grade = find(/^(note|grad|grade|bewertung)$/i);
    if (grader && grade && /\d/.test(grade)) {
      const firm = (GRADER_NAMES.find(([re]) => re.test(grader)) || [])[1] || (/\(([A-Z]{2,5})\)/.exec(grader) || [])[1] || null;
      const g = parseFloat(String(grade).replace(',', '.').match(/\d+(\.\d)?/)[0]);
      if (firm && g >= 1 && g <= 10) override.grading = { firm, grade: g, unsure: false, pristine: /pristine/i.test(grade), blackLabel: /black\s*label/i.test(grade), perfect: /perfect/i.test(grade) };
    }
    // Zertifikatsnummer (D, Nutzer 15.12.): nur für den Link zur Prüfseite des Graders
    const certV = find(/^(zertifi\w*|zertifikat-?nr\.?|certification\s*(number|no\.?)|cert(ificate|ification)?\s*(no\.?|nr\.?|number|#))$/i);
    const cert = certV ? ((/\b(\d{7,10})\b/.exec(certV.replace(/[\s-]/g, ' ')) || [])[1] || null) : null;
    const cond = find(/(kartenzustand|card condition|zustand der karte)/i);
    if (cond) { const c = E.conditionFromEbay(cond); if (c) override.cond = c; }
    const zustand = find(/^(artikel)?zustand$/i);
    if (zustand && /ungrad|nicht bewertet/i.test(zustand)) {
      override.ungraded = true;
      const c = E.conditionFromEbay(zustand.split(':')[0]); // Chrome-Test 14.12.: Zustand stand nur hier, das Skript nahm Near Mint an
      if (c && !override.cond) override.cond = c;
    }
    else if (zustand && /bewertet|graded|gecategoriseerd|grad[ée]/i.test(zustand) && !override.grading) {
      const g = E.parseGrading(E.words(zustand), E.norm(zustand));
      if (g && g.firm && g.grade) override.grading = { firm: g.firm, grade: g.grade, unsure: false };
    }
    return { extra, override, hint, cert };
  }
  // Titel des Artikels: nur gezielte Selektoren (auf der Seite gibt es weitere <h1>, z. B. „Willkommen bei der Bildersuche“)
  function itemTitle() {
    for (const sel of ['h1.x-item-title__mainTitle', '.x-item-title__mainTitle', '[data-testid="x-item-title"] h1', '[data-testid="x-item-title"]', '.x-item-title h1', 'h1#itemTitle']) {
      const el = document.querySelector(sel);
      const t = el && el.textContent.replace(/\s+/g, ' ').trim();
      if (t && t.length > 8) return t;
    }
    const og = document.querySelector('meta[property="og:title"]');
    const t = (og && og.content) || '';
    return t.replace(/\s*\|\s*eBay.*$/i, '').trim() || null;
  }
  // F-074 (Chrome, 18.12.) Beim Neuaufbau des Preisbereichs kann das Etikett
  // verschwinden. Dasselbe Element mit der laufenden Abfrage wieder einsetzen.
  let itemState = null;
  function itemPage() {
    const key = location.pathname;
    const previous = itemState?.key === key ? itemState : null;
    if (previous && (!previous.box || previous.box.isConnected || previous.repairs >= 3)) return;
    const title = itemTitle();
    const priceEl = document.querySelector('.x-price-primary, [data-testid="x-price-primary"]');
    if (!title || !priceEl) return; // Seite noch nicht fertig → nächster Durchlauf
    document.querySelectorAll('.kpc-item').forEach(x => x.remove()); // Etikett einer vorher angezeigten Seite
    const anchor = priceEl.closest('.x-price-section, [data-testid="x-price-section"], .x-bin-price') || priceEl;
    const auction = [...document.querySelectorAll('a, button')].some(b => /^\s*Bieten\s*$/.test(b.textContent)) || /\b\d+\s*Gebote?\b/.test((anchor.parentElement || anchor).textContent);
    // Versandzeile: auch „ux-labels-values-with-hints“ und „Versand: Gratis“ (Chrome-Test 14.12.: Gratis-Versand galt als „nicht bekannt“)
    const shipEl = [...document.querySelectorAll('[class*="ux-labels-values"], [data-testid="ux-labels-values"]')].find(x => { const t = x.textContent;
      return !/importCharges/.test(x.className) && !/Einfuhr/.test(t) && /Versand|Lieferung/.test(t) && (/(EUR|€)\s?\d/.test(t) || (/^\s*Versand/.test(t) && /gratis|kostenlos|free/i.test(t))); });
    // Auslandsangebot (Chrome-Test 14.12.: „£102,00“ galt als 102 €): eBays Euro-Betrag „Ca. EUR 122,21“ nehmen, sonst EZB-Kurs
    const eurIn = t => { const m = /EUR\s?(\d[\d.]*,\d{2})/.exec(t || ''); return m ? `${m[1]} €` : null; };
    const foreignCur = t => /£|\$|CHF|¥|GBP|USD/.test(t || '') && !/^\s*(EUR|€)/.test((t || '').trim());
    let priceText = priceEl.textContent, foreignText = null, note = null;
    if (foreignCur(priceText)) {
      const ap = document.querySelector('.x-price-approx__price, .x-price-approx');
      const e = ap && eurIn(ap.textContent);
      if (e) note = `Preis ${priceText.replace(/\s+/g, ' ').trim()} ≈ ${e} (Umrechnung von eBay)`;
      else foreignText = priceText;
      priceText = e || '';
    }
    let shipText = shipEl ? shipEl.textContent : null;
    if (shipText && foreignCur(shipText.split(/Weitere|Standort/)[0])) shipText = eurIn(shipText) ? `${eurIn(shipText)} Versand` : null;
    const impEl = document.querySelector('.ux-labels-values--importCharges');
    const importText = impEl ? eurIn(impEl.textContent) : null;
    // für die Suchliste merken (dort steht bei Auslandsangeboten teils ein anderer Versand, Nutzer 14.12.)
    const idM = /\/itm\/(?:[^/]*\/)?(\d{9,})/.exec(location.pathname);
    const freeShip = shipText && !/\d/.test(shipText) && /gratis|kostenlos|free/i.test(shipText);
    const sv = E.parsePrice(shipText);
    const shipStore = freeShip ? 'Versand kostenlos' : sv && !sv.range ? `${sv.value.toFixed(2).replace('.', ',')} € Versand` : null;
    const sc = document.querySelector('.x-sellercard-atf__info, [data-testid="x-sellercard-atf"], .x-sellercard-atf');
    const seller = sc ? parseSeller(sc.textContent.replace(/\s+/g, ' ')) : null;
    if (seller && sc) { const nm = sc.querySelector('.x-sellercard-atf__info__about-seller a, a span, a'); seller.name = nm ? nm.textContent.trim().slice(0, 40) : null; }
    const sp = specificsHints(readSpecifics());
    const { cardName, edition, cardNumber } = sp.override;
    const printed = E.parse(title, sp.hint);
    if (cardNumber && printed.game !== 'pokemon') sp.extra.push(cardNumber);
    const opSlab = printed.game === 'onepiece' && !sp.override.ungraded && (sp.override.grading || printed.grading);
    const identity = opSlab && (sp.override.lang || sp.override.langConflict)
      ? { lang: sp.override.lang, langConflict: sp.override.langConflict }
      : (cardName || edition || cardNumber) && printed.game === 'pokemon' ? { cardName, edition, cardNumber, lang: sp.override.lang } : null;
    if (idM && (shipStore || importText || sp.override.grading || sp.override.ungraded || identity)) {
      const grade = sp.override.grading || null;
      const ungraded = !grade && sp.override.ungraded === true;
      const rec = { t: Date.now(), ship: shipStore, imp: importText, grade, ungraded,
        cond: ungraded ? sp.override.cond || null : null, identity, title: grade || ungraded || identity ? E.norm(title) : null };
      shared.set('ship:' + idM[1], rec).then(() => {
        if (grade || ungraded || identity) return shared.set('grade_changed', { t: Date.now() });
      }).catch(() => {});
    }
    const fullTitle = [title, ...sp.extra.filter(x => !E.norm(title).includes(E.norm(x)))].join(' ');
    const listing = { title: fullTitle, baseTitle: title, itemId: idM?.[1], priceText, foreignText, shipText, importText, note, mode: 'item', auction, seller, hint: sp.hint.game ? sp.hint : searchHint(), override: sp.override, cert: sp.cert };
    const signature = JSON.stringify(listing);
    if (previous && previous.signature === signature) {
      previous.repairs++;
      previous.listing.anchor = anchor;
      anchor.after(previous.box);
      return;
    }
    listing.anchor = anchor;
    itemState = { key, listing, signature, repairs: previous ? previous.repairs + 1 : 0 };
    run(listing);
  }

  // ───────────── Angebot aus der eBay-App (Kurzbefehl: Bildschirmfoto → Texterkennung → Safari) ─────────────
  // Startadresse: ebay.de/itm/#kpc=<Bildschirmtext>. Der Text steht nur hinter „#“ (wird nicht an den Server gesendet)
  // und wird sofort aus der Adresse entfernt. Danach geht es zu einer eBay-Suche nach der Karte, oben mit dem Angebot.
  function ocrQuery(r, title) {
    const p = r.p || {};
    const game = p.game === 'pokemon' ? 'pokemon ' : p.game === 'onepiece' ? 'one piece ' : '';
    if (r.queries && r.queries.length) return game + r.queries[0];
    if (r.pokemon && r.pokemon.ok) return `${game}${r.pokemon.card.name} ${printedId(r.pokemon)}`;
    if (p.opCode) return `${game}${p.opCode}`;
    return title.split(' ').slice(0, 8).join(' ');
  }
  function ocrMessage(text) {
    injectCss();
    const box = h('div', { class: 'kpc-ocr' }, h('div', { class: 'kpc-ocr-h' }, 'Kartenpreis-Check'), h('div', null, text), footer());
    document.body.prepend(box); window.scrollTo(0, 0);
  }
  async function ocrStart() {
    let raw = location.hash.slice(5);
    try { raw = decodeURIComponent(raw); } catch (e) { /* schon lesbar */ }
    history.replaceState(null, '', location.pathname + location.search);
    const o = E.parseOcr(raw);
    if (!o.title) return ocrMessage('Kein Angebotstitel erkannt. Bitte im Angebot ganz nach oben scrollen, sodass der Titel zu sehen ist, und noch einmal hinten tippen.');
    let q = null;
    try {
      const pre = E.parse(o.title), ctx = {};
      if (pre.game === 'pokemon' || !pre.game) ctx.pokemonDb = await pokemonDb();
      if (pre.game === 'onepiece') ctx.opDb = await opDb();
      q = ocrQuery(E.analyze(o.title, ctx), o.title);
    } catch (e) { q = o.title.split(' ').slice(0, 8).join(' '); }
    const target = `/sch/i.html?_nkw=${encodeURIComponent(q)}#kpcr=${encodeURIComponent(JSON.stringify(o))}`;
    if (typeof KPC_TEST_REDIRECT === 'function') return KPC_TEST_REDIRECT(target, o, q); // Testseite
    location.replace(target);
  }
  function ocrBanner() {
    if (document.querySelector('.kpc-ocr')) return;
    let o;
    try { o = JSON.parse(decodeURIComponent(location.hash.slice(6))); } catch (e) { return; }
    if (!o || !o.title) return;
    injectCss();
    const info = [o.price ? `${o.price} €${o.auction ? ' (aktuelles Gebot)' : ''}` : 'Preis nicht erkannt', o.bin ? `Sofort-Kaufen ${o.bin} €` : null,
      o.ship ? (o.ship === '0,00' ? 'kostenloser Versand' : `Versand ${o.ship} €`) : null].filter(Boolean).join(' · ');
    const box = h('div', { class: 'kpc-ocr' }, h('div', { class: 'kpc-ocr-h' }, 'Angebot aus der eBay-App'),
      h('div', { class: 'kpc-ocr-t' }, o.title), h('div', { class: 'kpc-ocr-p' }, info));
    (document.querySelector('main, #mainContent') || document.body).prepend(box);
    window.scrollTo(0, 0);
    run({ title: o.title, priceText: o.price ? `${o.price} €` : '', shipText: o.ship ? `${o.ship} € Versand` : null, anchor: box.lastChild, mode: 'item', auction: !!o.auction, hint: searchHint() });
  }

  // ───────────── Kleinanzeigen ─────────────
  // Suchliste: Handy (li.adlist--item) und Computer (article[data-adid]); Anzeige: #vip-ad-… (Handy) bzw. #viewad-… (Computer)
  function kaHint() {
    let q = ''; try { q = decodeURIComponent(location.pathname).toLowerCase(); } catch (e) { q = location.pathname.toLowerCase(); }
    if (/pok[eé]mon/.test(q)) return { game: 'pokemon' };
    if (/one[-\s]?piece/.test(q)) return { game: 'onepiece' };
    if (/topps/.test(q)) return { game: 'topps' };
    return null;
  }
  const KA_PRICE_ONLY = /^\s*((\d{1,3}(\.\d{3})*|\d+)(,\d{2})?\s*€(\s*VB)?|VB|Zu verschenken)\s*$/i;
  // „1.800 € VB“ → „1.800,00 €“ (Kleinanzeigen nennt meist ganze Euro) + Kennzeichen VB
  function kaPrice(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    if (E.priceRange(t)) return { priceText: '', vb: /\bVB\b/.test(t) };
    const m = /(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{2}))?\s*€/.exec(t);
    return { priceText: m ? `${m[1]},${m[2] || '00'} €` : '', vb: /\bVB\b/.test(t) };
  }
  function kaResults() {
    const hint = kaHint();
    for (const el of document.querySelectorAll('li.adlist--item[data-adid]:not([data-kpc]), article[data-adid]:not([data-kpc]), article.aditem:not([data-kpc])')) {
      el.setAttribute('data-kpc', '1');
      if (el.closest('.kpc') || el.parentElement.closest('[data-kpc]')) continue;
      const t = el.querySelector('.adlist--item--boldtitle a, h3 a, h2 a, .text-module-begin a, a.ellipsis');
      const pr = el.querySelector('.adlist--item--price, .aditem-main--middle--price-shipping--price')
        || [...el.querySelectorAll('p, div, span')].find(x => !x.children.length && KA_PRICE_ONLY.test(x.textContent));
      if (!t || !pr) continue;
      const title = t.textContent.replace(/\s+/g, ' ').trim();
      if (!title) continue;
      const pp = kaPrice(pr.textContent);
      const anchor = pr.closest('.aditem-main--middle--price-shipping') || (pr.parentElement.matches('div.flex') ? pr.parentElement : pr);
      const L = { title, priceText: pp.priceText, shipText: null, anchor, mode: 'list', hint, vb: pp.vb };
      const desc = el.querySelector('.aditem-main--middle--description, .adlist--item--description, p.mb-xsmall');
      if (desc && desc !== pr) kaDescGrade(L, desc.textContent);
      if (io) { el.__kpc = L; io.observe(el); } else run(L);
    }
  }
  // Slab nur in der Beschreibung genannt (Gesamttest 15.12.): Grader und Note von dort übernehmen, wenn der Titel keine nennt
  function kaDescGrade(L, text) {
    if (E.parse(L.title).grading) return;
    const g = E.gradingFromText(text, L.title);
    if (!g) return;
    L.override = { grading: g };
    L.note = `${E.gradeName(g.firm, E.gradeKey(g))} steht nur in der Beschreibung, nicht im Titel. Bitte auf den Bildern prüfen, ob es wirklich ein Slab ist.`;
  }
  let kaKey = null;
  function kaItem() {
    const key = location.pathname;
    if (kaKey === key) return;
    const tEl = document.querySelector('#vip-ad-title, #viewad-title');
    if (!tEl) return; // Seite noch nicht fertig
    kaKey = key;
    document.querySelectorAll('.kpc-item').forEach(x => x.remove());
    const pEl = document.querySelector('#vip-ad-price, #viewad-price');
    const shipEl = document.querySelector('.ad-keydetails--shipping-header, .boxedarticle--details--shipping');
    const anchor = (pEl && pEl.closest('.ad-keydetails--price-and-shipping, .boxedarticle--flex--container')) || pEl || tEl;
    const pp = kaPrice(pEl ? pEl.textContent : '');
    const L = { title: tEl.textContent.replace(/\s+/g, ' ').trim(), priceText: pp.priceText, shipText: shipEl ? shipEl.textContent : null, anchor, mode: 'item', vb: pp.vb, hint: kaHint() };
    const desc = document.querySelector('#viewad-description-text, #vip-ad-description, [itemprop="description"]');
    if (desc) { kaDescGrade(L, desc.textContent); L.cert = E.certNo(desc.textContent); }
    run(L);
  }

  // ───────────── Vinted ─────────────
  // Karten (Katalog, „Artikel des Mitglieds“ …): data-testid="<präfix>-<id>" mit --overlay-link, --price-text,
  // --description-title (Marke) und --breakdown (Preis inkl. Vinted-Gebühr). Der Titel steht im title-Attribut im Link:
  // „Titel, marke: Pokémon, zustand: Neu, 184.95 €, 194.90 €“. Artikelseite: item-page-summary-plugin (h1), item-price.
  const gameOf = s => /pok[eé]mon/i.test(s) ? 'pokemon' : /one\s*piece/i.test(s) ? 'onepiece' : /topps/i.test(s) ? 'topps' : null;
  function vtHint(brand) {
    const g = gameOf(brand || '') || gameOf(new URLSearchParams(location.search).get('search_text') || '');
    return g ? { game: g } : null;
  }
  const vtTitle = raw => String(raw || '').replace(/,\s*(?:marke|zustand|größe):[\s\S]*$/i, '').replace(/\s+/g, ' ').trim();
  function vtResults() {
    for (const a of document.querySelectorAll('a[data-testid$="--overlay-link"]')) {
      const pre = a.dataset.testid.slice(0, -'--overlay-link'.length);
      const box = a.closest(`[data-testid="${pre}"]`);
      if (!box || box.closest('.kpc')) continue;
      if (box.__kpc && (box.__kpcGone || !(box.__kpcShown && !box.querySelector('.kpc')))) continue; // schon dran (oder wartet aufs Sichtbarwerden)
      const title = vtTitle((a.querySelector('[title]') || {}).title || (box.querySelector('img[alt]') || {}).alt);
      const pr = box.querySelector(`[data-testid="${pre}--price-text"]`);
      if (!title || !pr) continue;
      const brand = box.querySelector(`[data-testid="${pre}--description-title"]`);
      const total = box.querySelector('[data-testid="total-combined-price"]');
      const anchor = box.querySelector(`[data-testid="${pre}--breakdown"]`) || pr;
      const L = { title, priceText: pr.textContent, shipText: null, feeText: total ? total.textContent : null, anchor, mode: 'list', hint: vtHint(brand && brand.textContent), el: box };
      box.__kpc = L; box.__kpcShown = false;
      if (io) io.observe(box); else run(L);
    }
  }
  let vtKey = null;
  function vtItem() {
    const sum = document.querySelector('[data-testid="item-page-summary-plugin"]');
    const tEl = sum && sum.querySelector('h1');
    if (!tEl) return;
    const title = tEl.textContent.replace(/\s+/g, ' ').trim();
    const key = location.pathname + '|' + title; // beim Wechsel zwischen Artikeln steht der neue Titel evtl. erst etwas später da
    if (vtKey === key && document.querySelector('.kpc-item')) return;
    vtKey = key;
    document.querySelectorAll('.kpc-item').forEach(x => x.remove());
    const pEl = document.querySelector('[data-testid="item-price"]');
    const cont = document.querySelector('[data-testid="item-sidebar-price-container"]');
    const total = cont && cont.querySelector('[data-testid="total-combined-price"]');
    const brand = sum.querySelector('a[href*="/brand/"]');
    const crumbs = [...document.querySelectorAll('a[href*="item-crumbs"]')].map(x => x.textContent).join(' ');
    run({ title, priceText: pEl ? pEl.textContent : '', shipText: null, feeText: total ? total.textContent : null, anchor: cont || pEl || tEl, mode: 'item', hint: vtHint(`${brand ? brand.textContent : ''} ${crumbs}`) });
  }

  // ───────────── Online-Shops (Shopify, JTL, WooCommerce) ─────────────
  // Artikelseite: eingebettete Produktdaten (JSON-LD: Name, Preis, Marke), Preis wie angezeigt (gewählte Variante).
  // Listen: Produktkacheln (product-card, .productbox, li.product …), Preis = erster sichtbarer Preis ohne
  // durchgestrichenen Altpreis und ohne „Spare …“. Shops führen viel anderes (Sealed, Zubehör, andere Spiele): Was
  // keine erkannte Einzelkarte ist, bekommt kein Etikett (quiet).
  // .product-small: WooCommerce-Theme Flatsome, Kacheln in Karussells ohne „.product“ (Gesamttest 15.12.: Cardcat-Startseite ohne Etiketten)
  const SHOP_CARDS = 'product-card, .product-card, .productbox, .product, .product-small, .product-box, .card-wrapper, .product-item, .product-miniature, [itemtype*="schema.org/Product"]';
  const PRICE_RE = /(\d[\d.,]*\d|\d)\s*(?:€|EUR)|(?:€|EUR)\s*(\d[\d.,]*\d|\d)/i;
  const NOT_PRICE = 'del, s, strike, button, select, option, compare-at-price, on-sale-badge, [class*="compare"], [class*="line-through"], [class*="badge"], [class*="old-price"], [class*="price--old"], [class*="was-price"], [class*="uvp"], [class*="saving"], .kpc';
  const NOT_PRICE_TXT = /spare|sparen|statt|uvp|versand|grundpreis|lieferung/i;
  // „195 €“, „1.195 €“, „Angebot65,00 €“, „€74.99“ → „195,00 €“ usw. (Format für E.parsePrice)
  function shopPrice(text) {
    // Codex-Test B-043 (16.12.): Den Bereich vor dem Herausschneiden des Betrags erkennen.
    if (E.priceRange(text)) return '';
    const m = PRICE_RE.exec(String(text || '').replace(/(\d)[ \u00a0\u202f](?=\d{3}(?:[.,]\d{2})?\s*(?:€|EUR|$))/g, '$1'));
    if (!m) return '';
    const n = m[1] || m[2], d = /[.,](\d{2})$/.exec(n);
    const int = (d ? n.slice(0, -3) : n).replace(/[.,]/g, '');
    return int ? `${int},${d ? d[1] : '00'} €` : '';
  }
  // Ausschluss nur am Preis selbst und den 3 Ebenen darüber (Lotticards hat „…compare…“ als Klasse am <body>)
  const notPrice = e => { for (let x = e, i = 0; x && i < 4; x = x.parentElement, i++) if (x.matches(NOT_PRICE)) return true; return false; };
  const priceEls = root => [...root.querySelectorAll('*')].filter(e => PRICE_RE.test(e.textContent)
    && ![...e.children].some(k => PRICE_RE.test(k.textContent)) && !notPrice(e) && !NOT_PRICE_TXT.test(e.textContent) && e.getClientRects().length);
  // Etikett hinter den Preisblock (nicht mitten in eine Preiszeile)
  function priceBlock(e, stopAt) {
    let x = e;
    while (x.parentElement && x.parentElement !== stopAt && !x.parentElement.matches('a, ' + SHOP_CARDS)
      && x.parentElement.textContent.replace(/\s+/g, ' ').trim().length < 60) x = x.parentElement;
    return x;
  }
  // Letzter Teil der Produktadresse als Zusatz, wenn der Titel nur den Namen nennt („Alvida“ → …OP01-064-Romance-Dawn…)
  function slugText(u) {
    let s = '';
    try { s = decodeURIComponent(new URL(u, location.href).pathname.split('/').filter(Boolean).pop() || ''); } catch (e) { return ''; }
    return s.replace(/\.html?$/i, '').replace(/[-_+]+/g, ' ').replace(/\b((?:op|st|eb|prb)\d{2}) (\d{3})\b/gi, '$1-$2').trim();
  }
  const withSlug = (title, u) => /\d/.test(title) || !u ? title : `${title} ${slugText(u)}`.trim();
  const JUNK_TITLE = /^(zum artikel|details?|in den warenkorb|schnellansicht|quick ?view|ansehen|mehr|jetzt kaufen|ausverkauft|neu|sale|angebot)$/i;
  function cardTitle(c) {
    const ip = c.querySelector('[itemprop="name"]');
    const t = ip && (ip.getAttribute('content') || ip.textContent).replace(/\s+/g, ' ').trim();
    if (t && t.length > 2) return t;
    const cands = [...c.querySelectorAll('[class*="title"], [class*="name"], h2, h3, h4, a[href]')].map(e => e.textContent.replace(/\s+/g, ' ').trim())
      .filter(x => x.length > 2 && x.length < 200 && !PRICE_RE.test(x) && !JUNK_TITLE.test(x));
    if (cands.length) return cands.sort((a, b) => b.length - a.length)[0];
    const img = c.querySelector('img[alt]');
    return (img && img.alt.trim()) || null;
  }
  function shopHint(extra) {
    const head = (document.title || '').split(/\s[|–-]\s/)[0];
    let path = location.pathname; try { path = decodeURIComponent(path); } catch (e) { /* so lassen */ }
    const crumbs = [...document.querySelectorAll('[class*="breadcrumb"] a, nav[aria-label*="read" i] a')].map(a => a.textContent).join(' ');
    // ohne Hinweis Pokémon versuchen: Etikett gibt es dann nur, wenn eine Pokémon-Karte gefunden wird (Yugimon: „Abra – 054“)
    return { game: gameOf(`${extra || ''} ${crumbs} ${head} ${path}`.replace(/[-_/]+/g, ' ')) || SHOP[2] || 'pokemon' };
  }
  function shopResults() {
    const h1 = document.querySelector('h1');
    const hint = shopHint(h1 ? h1.textContent : '');
    for (const c of document.querySelectorAll(SHOP_CARDS)) {
      // nur die innerste Kachel; Hauptprodukt der Artikelseite (mit <h1>, z. B. itemtype=Product oder div.product) auslassen
      if (c.closest('.kpc') || c.querySelector('h1') || c.querySelector(SHOP_CARDS)) continue;
      if (c.__kpc && (c.__kpcGone || !(c.__kpcShown && !c.querySelector('.kpc')))) continue; // schon dran (oder wartet aufs Sichtbarwerden)
      const pr = priceEls(c)[0], title = cardTitle(c);
      if (!pr || !title) continue; // evtl. noch nicht fertig geladen → nächster Durchlauf
      const link = [...c.querySelectorAll('a[href]')].map(a => a.href).find(u => /^https?:/.test(u) && !/#/.test(u));
      const L = { title: withSlug(title, link), priceText: shopPrice(pr.textContent), shipText: null, anchor: priceBlock(pr, c), mode: 'list', hint, el: c, quiet: true };
      c.__kpc = L; c.__kpcShown = false;
      if (io) io.observe(c); else run(L);
    }
  }
  function ldProduct() {
    for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
      let j; try { j = JSON.parse(s.textContent); } catch (e) { continue; }
      for (const x of [].concat(j).flatMap(y => [].concat((y && y['@graph']) || y))) if (x && /Product/.test([].concat(x['@type']).join())) return x;
    }
    return null;
  }
  function ldPrice(p) {
    for (const o of [].concat(p.offers || []).flatMap(o => (o && o.offers ? [].concat(o.offers) : [o]))) {
      const v = o && (o.price != null ? o.price : o.lowPrice);
      if (v != null && v !== '' && !isNaN(+v)) return +v;
    }
    return null;
  }
  let shopKey = null;
  // Produktdaten als Mikrodaten (itemprop, z. B. JTL bei Gate to the Games) statt JSON-LD
  function mdPrice(md) {
    const e = md.querySelector('[itemprop="price"]');
    const v = e && (e.getAttribute('content') || e.textContent);
    if (v == null) return null;
    if (/^\s*\d+(\.\d+)?\s*$/.test(v)) return +v;
    const pp = E.parsePrice(shopPrice(v + ' €'));
    return pp ? pp.value : null;
  }
  function shopItem() {
    const prod = ldProduct(), og = document.querySelector('meta[property="og:type"]');
    const h1 = document.querySelector('h1');
    const md = !prod && h1 ? h1.closest('[itemtype*="schema.org/Product"]') : null;
    if (!prod && !md && !(og && /product/i.test(og.content))) return;
    const ogt = document.querySelector('meta[property="og:title"]');
    const title = ((prod && prod.name) || (h1 && h1.textContent) || (ogt && ogt.content) || '').replace(/\s+/g, ' ').trim();
    if (!title) return;
    const key = location.pathname + '|' + title;
    if (shopKey === key && document.querySelector('.kpc-item')) return;
    const want = prod ? ldPrice(prod) : md ? mdPrice(md) : null;
    const val = e => (E.parsePrice(shopPrice(e.textContent)) || {}).value;
    const all = priceEls(document.body).filter(e => { const c = e.closest('header, footer, nav, aside, [class*="announcement"], ' + SHOP_CARDS); return !c || (h1 && c.contains(h1)); });
    const after = h1 ? all.filter(e => h1.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) : all;
    const pEl = (want != null && (after.find(e => val(e) === want) || all.find(e => val(e) === want))) || after[0] || null;
    if (!pEl && want == null) return; // Preis noch nicht da → nächster Durchlauf
    shopKey = key;
    document.querySelectorAll('.kpc-item').forEach(x => x.remove());
    const brand = prod && prod.brand ? [].concat(prod.brand).map(b => (b && b.name) || b).join(' ') : '';
    // Titel nur „Abra – 054“: Set und Sprache aus der Beschreibung, wenn sie mit dem Titel beginnt
    // („Abra – 054 aus Mega-Entwicklung. Sprache: Deutsch.“, Yugimon)
    const ogd = document.querySelector('meta[property="og:description"]');
    const desc = String((prod && prod.description) || (ogd && ogd.content) || '').replace(/\s+/g, ' ').trim();
    let full = withSlug(title, location.href);
    if (!/\/\s*\d/.test(title) && desc.startsWith(title)) {
      const set = /^\s*aus\s+([^.]{3,60})\./i.exec(desc.slice(title.length)), lang = /Sprache:\s*([A-Za-zÄÖÜäöü]+)/i.exec(desc);
      full = [title, set && set[1], lang && lang[1]].filter(Boolean).join(' ');
    }
    run({ title: full, priceText: pEl ? shopPrice(pEl.textContent) : `${want.toFixed(2).replace('.', ',')} €`, shipText: null,
      anchor: pEl ? priceBlock(pEl) : (h1 || document.body.firstElementChild), mode: 'item', hint: shopHint(`${brand} ${(prod && prod.category) || ''}`), quiet: true });
  }

  // ───────────── Whatnot (nur Sofortkauf-Produkte; Live-Shows gibt es am iPhone nur in der App) ─────────────
  // Kacheln: [data-testid=listing-card] (Suche → „Produkte“, Verkäuferprofil, „Mehr von diesem Verkäufer“), Titel im
  // strong[title] des Angebotslinks, Preis im zweiten. Artikelseite: strong[data-testid=listing-title], Preis
  // „1,00 € + Versand + Steuern“, Produktdetails als Tabelle (Sprache, Set, Grading-Service, Grade, Kartennummer, Zustand).
  // Startpreise von Live-Auktionen („Vorabgebot in der App“, in Listen 1 €) werden nicht verglichen; Yen-Preise auch nicht.
  const WN_START = 'Startpreis einer Live-Auktion (Vorabgebot in der App): kein Vergleich, nur der Marktwert.';
  // Whatnot führt alles (Sport, Magic …): ohne Hinweis Pokémon nur vermuten (weak) → Etikett nur, wenn eine Karte gefunden wird
  const wnHint = text => { const g = gameOf(text); return g ? { game: g } : { game: 'pokemon', weak: true }; };
  function wnResults() {
    const q = new URLSearchParams(location.search).get('query') || '';
    for (const c of document.querySelectorAll('[data-testid="listing-card"]')) {
      if (c.closest('.kpc')) continue;
      if (c.__kpc && (c.__kpcGone || !(c.__kpcShown && !c.querySelector('.kpc')))) continue; // schon dran (oder wartet aufs Sichtbarwerden)
      const a = [...c.querySelectorAll('a[href*="/listing/"]')].find(x => x.querySelector('strong[title]'));
      const [tEl, pEl] = a ? a.querySelectorAll('strong[title]') : [];
      const title = tEl && tEl.getAttribute('title').replace(/\s+/g, ' ').trim();
      if (!title || !pEl) continue;
      const price = shopPrice(pEl.textContent), pv = E.parsePrice(price);
      const start = !!(pv && pv.value <= 1); // 1 € = Startpreis einer Live-Auktion
      const L = { title, priceText: start ? '' : price, foreignText: price ? null : pEl.textContent, shipText: null, anchor: a.parentElement, mode: 'list', hint: wnHint(`${title} ${q}`), el: c, quiet: true, note: start ? WN_START : null };
      c.__kpc = L; c.__kpcShown = false;
      if (io) io.observe(c); else run(L);
    }
  }
  const WN_KEYS = { zustand: 'cond', condition: 'cond', set: 'set', sprache: 'lang', language: 'lang', gegraded: 'graded', graded: 'graded',
    'grading-service': 'firm', 'grading service': 'firm', grade: 'grade', kartennummer: 'num', 'card number': 'num' };
  let wnKey = null;
  function wnItem() {
    const tEl = document.querySelector('[data-testid="listing-title"]');
    if (!tEl) return;
    const title = tEl.textContent.replace(/\s+/g, ' ').trim();
    const key = location.pathname + '|' + title; // beim Wechsel zwischen Angeboten steht der neue Titel evtl. erst später da
    if (!title || (wnKey === key && document.querySelector('.kpc-item'))) return;
    const d = {};
    for (const tr of document.querySelectorAll('main table tr')) {
      const td = tr.querySelectorAll('td'), k = td.length === 2 && WN_KEYS[td[0].textContent.trim().toLowerCase()];
      if (k) d[k] = td[1].textContent.replace(/\s+/g, ' ').trim();
    }
    const mine = e => !e.closest('[data-testid="listing-card"]') && (tEl.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING);
    const pEl = priceEls(tEl.parentElement).find(mine);
    // Preiszeile auch ohne Euro-Preis („29.000 ¥ + Versand + Steuern“) als Platz fürs Etikett
    const pRow = pEl || [...tEl.parentElement.querySelectorAll('strong, span, div')].find(e => mine(e) && /\+\s*Versand/.test(e.textContent) && e.textContent.trim().length < 60);
    wnKey = key;
    document.querySelectorAll('.kpc-item').forEach(x => x.remove());
    // Titel um die Produktdetails ergänzen, soweit sie fehlen („PSA10 - Pikachu (S-P 227)“ + „Japanese“)
    const low = title.toLowerCase(), esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const extra = [];
    if (d.set && !low.includes(d.set.toLowerCase())) extra.push(d.set);
    if (d.num && !new RegExp(`(^|[^0-9])0*${esc(d.num.replace(/^0+(?=\d)/, ''))}([^0-9]|$)`, 'i').test(title)) extra.push(d.num);
    if (d.lang && !low.includes(d.lang.toLowerCase())) extra.push(d.lang);
    const graded = d.firm && d.grade && !/^(false|nein|no)$/i.test(d.graded || '');
    if (graded && !new RegExp(`${esc(d.firm)}\\s*[-:]?\\s*${esc(d.grade)}\\b`, 'i').test(title)) extra.push(`${d.firm} ${d.grade}`);
    if (!graded && d.cond && !/graded|^neu|^new/i.test(d.cond)) extra.push(d.cond);
    const ld = ldProduct(), desc = String((ld && ld.description) || '');
    const btns = [...document.querySelectorAll('main a, main button')].filter(b => !b.closest('[data-testid="listing-card"]')).map(b => b.textContent.trim());
    const start = !btns.some(t => /^(sofortkauf|jetzt kaufen|buy now)/i.test(t)) && btns.some(t => /vorabgebot|^bieten|gebot abgeben|pre-?bid|place bid/i.test(t));
    run({ title: [title, ...extra].join(' '), priceText: start || !pEl ? '' : shopPrice(pEl.textContent), foreignText: !start && !pEl && pRow ? pRow.textContent : null, shipText: null,
      anchor: pRow ? priceBlock(pRow) : tEl, mode: 'item', hint: wnHint(`${title} ${desc} ${d.set || ''}`), quiet: true, note: start ? WN_START : null });
  }

  // ───────────── eBay: Verkaufsliste für „eBay-Wert holen“ auslesen ─────────────
  function holenBox() {
    injectCss();
    const body = h('div');
    const box = h('div', { class: 'kpc-ocr' }, h('div', { class: 'kpc-ocr-h' }, 'Kartenpreis-Check · eBay-Wert holen'), body, footer());
    (document.querySelector('main, #mainContent') || document.body).prepend(box);
    window.scrollTo(0, 0);
    return (...kids) => body.replaceChildren(...kids.flat().filter(x => x != null && x !== false).map(x => x.nodeType ? x : h('div', null, x)));
  }
  async function holenFind() {
    const q = new URLSearchParams(location.search).get('_nkw');
    let job = null;
    if (location.hash.startsWith(HOLEN_MARK)) { try { job = JSON.parse(decodeURIComponent(location.hash.slice(HOLEN_MARK.length))); } catch (e) { /* unlesbar */ } }
    if (!job) { // Markierung von eBay entfernt (z. B. nach der Anmeldung): vorgemerktes Angebot nehmen
      const m = await shared.get('holen');
      if (m && Date.now() - m.at < 30 * 60e3 && normQ(m.q) === normQ(q)) job = m;
    }
    return job && job.t && q ? { ...job, q } : null;
  }
  async function holenStart(html) {
    const job = await holenFind();
    if (!job) return;
    const back = job.s || 'Kleinanzeigen';
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const say = holenBox();
    if (isSignin(doc)) return say('eBay zeigt verkaufte Artikel nur eingeloggt an. Bitte hier bei eBay anmelden; danach liest das Skript die Liste aus.');
    history.replaceState(null, '', location.pathname + location.search); // Markierung weg: Neuladen schließt nicht noch einmal
    await shared.set('holen', null);
    say(`Angebot: „${job.t}“ – Verkäufe werden ausgelesen …`);
    const hint = job.g ? { game: job.g } : null;
    const pre = E.parse(job.t, hint), ctx = { hint };
    if (pre.game === 'pokemon' || (!pre.game && job.g === 'pokemon')) ctx.pokemonDb = await pokemonDb();
    if (pre.game === 'onepiece') ctx.opDb = await opDb();
    const r = E.analyze(job.t, ctx);
    const q = (r.queries || []).find(x => normQ(x) === normQ(job.q));
    if (!q) return say(`Die Suche passt nicht mehr zum Angebot „${job.t}“ (geändert?). Wert nicht übernommen.`);
    const rec = { t: Date.now(), v: { items: soldItems(doc), at: Date.now() } }; // die offene Seite: keine eigene Abfrage
    mem.set(`sold:${q}`, rec); await shared.set(`sold:${q}`, rec);
    let s = null;
    try { s = await soldValue(r); } catch (e) { s = await soldValue(r, true).catch(() => null); } // ggf. 2. Suche (gedrosselt); gesperrt → mit dem Gelesenen
    await shared.set('holen_done', Date.now());
    const label = slabLabel(r.p);
    const offer = E.parsePrice(job.p || '');
    const v = s && s.n && offer && !offer.range ? E.verdict(offer.value, s.value) : null;
    const txt = !s ? `${label} · keine Verkäufe gelesen`
      : s.n ? `${label} · eBay ${fmt(s.value)} (${s.n})${v ? ` · ${pctTxt(v)} zum Angebot (${fmt(offer.value)})` : ''}`
      : s.us ? `${label} · eBay USA ${fmt(s.us.value)} (${s.us.n}), umgerechnet`
      : s.alt.n ? `${label} · eBay ${fmt(s.alt.value)} (${s.alt.n}) · andere Sprache`
      : s.ersatz ? `${label} · keine Verkäufe · ⚠ Ersatz ${E.gradeName(s.ersatz.firm, s.ersatz.grade)}: ${fmt(s.ersatz.value)} (${s.ersatz.n})` : `${label} · keine passenden Verkäufe`;
    // Safari lässt den Tab nicht per Skript schließen (am iPhone 14.12.); Zurückwischen schließt ihn und springt zum Angebot
    say(h('div', { class: 'kpc-ocr-t' }, txt), h('div', null, h('b', null, `Gespeichert ✓ Zurück zu ${back}: vom linken Rand nach rechts wischen.`)),
      'Dort steht der Wert dann schon am Etikett. Die Verkäufe kannst du dir vorher hier ansehen.');
  }

  // ───────────── Start ─────────────
  function scan() {
    if (IS_KA) { if (/^\/s-anzeige\//.test(location.pathname) || document.querySelector('#vip-ad-title, #viewad-title')) kaItem(); else kaResults(); return; }
    if (IS_VINTED) { vtItem(); vtResults(); return; }
    if (IS_SHOP) { shopItem(); shopResults(); return; }
    if (IS_WN) { wnItem(); wnResults(); return; }
    if (/\/itm\//.test(location.pathname)) itemPage();
    else { if (/^#kpcr=/.test(location.hash)) ocrBanner(); scanResults(); }
  }
  let pending = false;
  const mo = new MutationObserver(() => {
    if (itemState?.box && !itemState.box.isConnected && itemState.key === location.pathname) itemPage();
    if (pending) return;
    pending = true; setTimeout(() => { pending = false; scan(); }, 400);
  });
  function start() {
    if (IS_SCP || IS_PC) { scpStart().catch(e => extBox('Kartenpreis-Check · Preis übernehmen')('Fehler: ' + (e && e.message || e))); return; }
    if (IS_130) { p130Start().catch(e => extBox('Kartenpreis-Check · Verkäufe übernehmen')('Fehler: ' + (e && e.message || e))); return; }
    shared.get(EXT_BACK).then(b => { if (b) shared.set(EXT_BACK, null); }).catch(() => {}); // Rücksprung angekommen
    if (IS_EBAY && BLOCK_RE.test(document.body.innerText || '')) { // eBay-Sperrseite: nichts weiter abfragen
      ebayPause('Sperrseite beim Öffnen: ' + location.pathname.slice(0, 40));
      if (location.hash.startsWith(HOLEN_MARK)) holenBox()('eBay zeigt gerade eine Sperrseite, der Wert konnte nicht gelesen werden. Bitte später noch einmal versuchen.');
      return;
    }
    if ((IS_EBAY || typeof KPC_TEST_HOLEN !== 'undefined') && /\/sch\//.test(location.pathname)) { // Verkaufsliste, evtl. für „eBay-Wert holen“
      const html = document.documentElement.outerHTML; // vor den eigenen Etiketten
      holenStart(html).catch(e => holenBox()('Fehler: ' + (e && e.message || e)));
    }
    if (IS_EBAY && /^#kpc=/.test(location.hash)) { ocrStart().catch(e => ocrMessage('Fehler: ' + (e && e.message || e))); return; }
    if (shared.clean) setTimeout(() => shared.clean(['sold:', 'ship:', 'pick:', 'man:', 'p130:'], SOLD_TTL).catch(() => {}), 5000); // alte eBay-Werte und Versand aufräumen
    scan(); mo.observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  // Seite aus dem Zwischenspeicher des Browsers (Zurück): auf SportsCardsPro ggf. weiter zurück, sonst Rücksprung angekommen
  window.addEventListener('pageshow', ev => {
    if (!ev.persisted) return;
    if (IS_130) { document.querySelectorAll('.kpc-ocr').forEach(x => x.remove()); p130Start().catch(() => {}); return; }
    if (IS_SCP || IS_PC) { // zurück zur Liste: Hinweis neu aufbauen (Chrome-Test 14.12.: stand noch „wird geöffnet …“)
      document.querySelectorAll('.kpc-ocr').forEach(x => x.remove());
      scpStart().catch(() => {});
    }
    else shared.get(EXT_BACK).then(b => { if (b) shared.set(EXT_BACK, null); }).catch(() => {});
  });
})();
