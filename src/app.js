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
    };
  })();
  const mem = new Map(), inflight = new Map();
  class NoCache extends Error {}
  function cached(key, maxAge, load) {
    const m = mem.get(key);
    if (m && Date.now() - m.t < maxAge) return Promise.resolve(m.v);
    if (inflight.has(key)) return inflight.get(key);
    const p = (async () => {
      const hit = await idb.get(key);
      if (hit && Date.now() - hit.t < maxAge) { mem.set(key, hit); return hit.v; }
      try {
        const v = await load();
        const rec = { t: Date.now(), v }; mem.set(key, rec); idb.set(key, rec);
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
  function gmRequest(url) {
    const gm = (typeof GM !== 'undefined' && GM && GM.xmlHttpRequest) ? GM.xmlHttpRequest
      : (typeof GM_xmlhttpRequest !== 'undefined' ? GM_xmlhttpRequest : null);
    if (!gm) return null;
    return new Promise((res, rej) => {
      const done = r => {
        if (!r) return;
        if (r.status >= 200 && r.status < 300) res(r.responseText != null ? r.responseText : r.response);
        else rej(new Error('HTTP ' + r.status));
      };
      try {
        const ret = gm({ method: 'GET', url, timeout: 45000, onload: done, onerror: () => rej(new Error('Netzwerkfehler')), ontimeout: () => rej(new Error('Zeitüberschreitung')) });
        if (ret && typeof ret.then === 'function') ret.then(done, rej);
      } catch (e) { rej(e); }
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
  function opDb() {
    return opP || (opP = (async () => {
      const products = await cached('op_products', 7 * 24 * H, async () =>
        (await get(`${CM}/productList/products_singles_18.json`, 'json')).products.map(p => [p.idProduct, p.name, p.idExpansion, p.dateAdded]));
      const prices = await cached('op_prices', 20 * H, async () => {
        const d = await get(`${CM}/priceGuide/price_guide_18.json`, 'json');
        return { at: d.createdAt, g: d.priceGuides.map(g => [g.idProduct, g.trend, g.avg30, g.avg7, g.low]) };
      });
      const db = E.prepareOnePiece(
        products.map(p => ({ idProduct: p[0], name: p[1], idExpansion: p[2], dateAdded: p[3] })),
        prices.g.map(g => ({ idProduct: g[0], trend: g[1], avg30: g[2], avg7: g[3], low: g[4] })));
      db.at = prices.at;
      return db;
    })().catch(e => { opP = null; throw e; }));
  }
  function tcgdexCard(id, lang) {
    return cached(`tcgdex:${lang}:${id}`, 12 * H, () => limit(() => get(`https://api.tcgdex.net/v2/${lang}/cards/${encodeURIComponent(id)}`, 'json'))
      .then(c => ({ cm: (c.pricing && c.pricing.cardmarket) || null, rarity: c.rarity || null })));
  }

  // eBay „verkaufte Artikel“ (nur eingeloggt sichtbar → im eigenen Safari, gleiche Domain)
  // ───────────── eBay schonen ─────────────
  // eBay sperrt bei zu vielen Abfragen vorübergehend („Something went wrong on our end“). Deshalb:
  // nur eine Abfrage gleichzeitig, mindestens 8 s Abstand, höchstens 20 pro Stunde (über alle Tabs),
  // und bei einer Sperre 2 Stunden gar keine Abfragen mehr.
  const EBAY_GAP = 8000, EBAY_PER_HOUR = 20, EBAY_PAUSE = 2 * H;
  const BLOCK_RE = /Something went wrong on our end|Please go back and try again|errors\.edgesuite\.net|Pardon Our Interruption/i;
  const clock = t => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const ebayState = async () => (await idb.get('ebay_state')) || { times: [], pausedUntil: 0 };
  async function ebayPause(reason) {
    const st = await ebayState();
    st.pausedAt = Date.now(); st.pausedUntil = st.pausedAt + EBAY_PAUSE; st.reason = reason || 'unbekannt';
    await idb.set('ebay_state', st);
    return st.pausedUntil;
  }
  let ebayChain = Promise.resolve();
  function ebayFetch(url) {
    const job = ebayChain.then(async () => {
      const st = await ebayState();
      let now = Date.now();
      if (st.pausedUntil > now) throw new NoCache('pause:' + st.pausedUntil);
      st.times = st.times.filter(t => now - t < H);
      if (st.times.length >= EBAY_PER_HOUR) throw new NoCache('limit:' + (st.times[0] + H));
      const wait = st.times.length ? st.times[st.times.length - 1] + EBAY_GAP - now : 0;
      if (wait > 0) await new Promise(res => setTimeout(res, wait));
      st.times.push(Date.now());
      await idb.set('ebay_state', st);
      const doFetch = typeof KPC_TEST_FETCH === 'function' ? KPC_TEST_FETCH : u => fetch(u, { credentials: 'include' }); // Testseite
      let r;
      try { r = await doFetch(url); } catch (e) { throw new NoCache('netz'); }
      if (/signin/.test(r.url || '')) throw new NoCache('login');
      const text = await r.text();
      // Sperre: Prüfseite (Captcha), Status 403/429/5xx oder Sperrtext ohne Suchergebnisse (der Text allein könnte in Vorlagen stecken)
      const reason = /splashui|captcha|challenge/i.test(r.url || '') ? 'Prüfseite (Captcha)'
        : (r.status === 403 || r.status === 429 || r.status >= 500) ? `Status ${r.status}`
        : (BLOCK_RE.test(text) && !/su-item-card|s-item__|srp-results/.test(text)) ? 'Sperrseite' : null;
      if (reason) throw new NoCache('pause:' + await ebayPause(reason));
      if (!r.ok) throw new NoCache(`eBay-Fehler ${r.status}`); // anderer Fehler: nicht pausieren, nicht speichern
      return text;
    });
    ebayChain = job.catch(() => {});
    return job;
  }

  // nur im Speicher nachsehen (keine Anfrage an eBay)
  async function peek(key, maxAge) {
    const m = mem.get(key);
    if (m && Date.now() - m.t < maxAge) return m.v;
    const hit = await idb.get(key);
    if (hit && Date.now() - hit.t < maxAge) { mem.set(key, hit); return hit.v; }
    return undefined;
  }
  async function ebaySoldCached(query) {
    const v = await peek(`sold:${query}`, 12 * H);
    if (v === undefined) throw new NoCache('nicht gespeichert');
    return v;
  }
  function ebaySold(query) {
    return cached(`sold:${query}`, 12 * H, async () => {
      if (!IS_EBAY && typeof KPC_TEST_FETCH !== 'function') { if (typeof KPC_TEST_SOLD === 'function') return KPC_TEST_SOLD(query); throw new NoCache('nur auf ebay.de'); } // Testseite
      const url = `/sch/i.html?_nkw=${encodeURIComponent(query)}&LH_Sold=1&LH_Complete=1&_ipg=60&_sop=13`;
      const doc = new DOMParser().parseFromString(await ebayFetch(url), 'text/html');
      if (doc.querySelector('form[action*="signin"], #signin-form')) throw new NoCache('login');
      const items = [];
      for (const li of doc.querySelectorAll('li.su-item-card, li.s-item, li.s-card')) {
        const t = li.querySelector('.su-item-card__title [role=heading], .su-item-card__title, .s-item__title, .s-card__title');
        const pr = li.querySelector('.su-item-card__price, .s-item__price, .s-card__price');
        if (!t || !pr) continue;
        const title = t.textContent.replace(/^Neues Angebot\s*/i, '').trim();
        if (!title || /Shop on eBay/i.test(title)) continue;
        const price = E.parsePrice(pr.textContent);
        if (!price || price.range) continue;
        const all = li.textContent || '';
        const d = /Verkauft\s+(?:am\s+)?(\d{1,2}\.?\s*[A-Za-zäöü]+\.?\s*\d{4})/.exec(all);
        const a = li.querySelector('a[href*="/itm/"]');
        items.push({ title, price: price.value, date: d ? d[1] : null, offer: !!li.querySelector('s, .STRIKETHROUGH, .strikethrough'), url: a ? a.href.split('?')[0] : null });
      }
      return { items };
    });
  }

  async function soldValue(r, cacheOnly) {
    const filter = E.soldFilter(r.p, r.pokemon);
    const loose = E.soldFilter(r.p, r.pokemon, { anyLang: true }); // gleiche Karte + Note, aber andere Sprache
    const hits = [], alt = [];
    const add = (arr, it) => { if (!arr.some(h => h.url === it.url && h.price === it.price)) arr.push(it); };
    let used = null;
    for (const q of (r.queries || []).slice(0, 2)) { // höchstens 2 eBay-Suchen je Karte
      let res;
      try { res = await (cacheOnly ? ebaySoldCached(q) : ebaySold(q)); } catch (e) {
        if (hits.length || alt.length) break; // Sperre/Limit bei der 2. Suche: vorhandene Treffer trotzdem zeigen
        if (cacheOnly) return null;
        throw e;
      }
      used = used || q;
      for (const it of res.items) { if (filter(it.title)) add(hits, it); else if (loose(it.title)) add(alt, it); }
      if (hits.length >= 5) { used = q; break; }
    }
    const stats = arr => {
      const prices = arr.filter(h => !h.offer).map(h => h.price);
      return { n: prices.length, median: E.median(prices), min: prices.length ? Math.min(...prices) : null, max: prices.length ? Math.max(...prices) : null, items: arr.slice(0, 6) };
    };
    return { ...stats(hits), alt: stats(alt), query: used || (r.queries || [])[0] };
  }

  // ───────────── Oberfläche ─────────────
  const CSS = `
.kpc{margin:4px 0 2px;font:500 12.5px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:#1d1d1f;text-align:left;position:relative;z-index:2}
.kpc *{box-sizing:border-box}
.kpc-pill{display:inline-flex;flex-wrap:wrap;align-items:center;gap:4px;max-width:100%;border:0;border-radius:11px;padding:3px 9px;font:inherit;cursor:pointer;background:#eceef1;color:#3a3a3c;-webkit-appearance:none;appearance:none}
.kpc-pill b{font-weight:700}
.kpc[data-c=green] .kpc-pill{background:#d6f5de;color:#0b5a1f}
.kpc[data-c=yellow] .kpc-pill{background:#fff0bf;color:#5e4500}
.kpc[data-c=red] .kpc-pill{background:#ffdcd8;color:#8a1a10}
.kpc[data-c=wait] .kpc-pill{background:#f1f2f4;color:#8a8a8e}
.kpc-panel{margin-top:5px;padding:9px 11px;border-radius:12px;background:#f8f8fa;border:1px solid #e2e2e7;font-weight:400;font-size:12.5px;line-height:1.45}
.kpc-panel[hidden]{display:none}
.kpc-panel .kpc-h{font-weight:700;margin-bottom:3px}
.kpc-panel table{border-collapse:collapse;margin:3px 0}
.kpc-panel td{padding:1px 10px 1px 0;vertical-align:top}
.kpc-panel td:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}
.kpc-panel .kpc-note{color:#6e6e73;font-size:11.5px;margin-top:4px}
.kpc-panel a{color:#0654ba;text-decoration:underline}
.kpc-panel .kpc-links{margin-top:6px;display:flex;flex-wrap:wrap;gap:12px}
.kpc-item{margin:8px 0 4px;padding:2px 0}
.kpc-ocr{margin:10px 8px;padding:10px 12px;border:2px solid #3665f3;border-radius:12px;background:#f5f8ff;font:500 14px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:#1d1d1f;text-align:left}
.kpc-ocr-h{font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:#5a5a5f;margin-bottom:3px}
.kpc-ocr-t{font-weight:700;font-size:15px;margin-bottom:3px}
.kpc-ocr-p{color:#3a3a3c}
.kpc-item .kpc-pill{font-size:14px;padding:5px 11px}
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
  const pctTxt = v => (v.pct >= 0 ? '+' : '−') + Math.abs(v.pct).toFixed(0) + ' %';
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
        onTap = tap || null;
      },
      open() { panel.hidden = false; },
      remove() { box.remove(); },
    };
  }

  function footer(extra) {
    return h('div', { class: 'kpc-note' }, extra ? [extra, ' · '] : null, `Kartenpreis-Check ${VERSION}`);
  }
  function cmSearchUrl(game, q) {
    return `https://www.cardmarket.com/de/${game === 'onepiece' ? 'OnePiece' : 'Pokemon'}/Products/Search?searchString=${encodeURIComponent(q)}`;
  }
  function soldUrl(q) { return `https://www.ebay.de/sch/i.html?_nkw=${encodeURIComponent(q)}&LH_Sold=1&LH_Complete=1&_sop=13`; }

  // ───────────── Bewertung eines Angebots ─────────────
  async function evaluate(L, ui) {
    const offer = E.parsePrice(L.priceText);
    const ship = E.parsePrice(L.shipText);
    const pre = E.parse(L.title, L.hint);
    const ctx = { hint: L.hint, override: L.override };
    if (pre.game === 'pokemon' || (!pre.game && L.hint && L.hint.game === 'pokemon')) ctx.pokemonDb = await pokemonDb();
    if (pre.game === 'onepiece') ctx.opDb = await opDb();
    const r = E.analyze(L.title, ctx);
    const p = r.p;
    const offerVal = offer && !offer.range ? offer.value : null;
    const shipNote = [ship && offerVal ? h('div', { class: 'kpc-note' }, `mit Versand ${fmt(offerVal + ship.value)}`) : null,
      L.auction ? h('div', { class: 'kpc-note' }, 'Laufende Auktion: Verglichen wird das aktuelle Gebot, der Endpreis liegt meist höher.') : null];

    if (r.kind === 'sealed' || r.kind === 'multi') {
      if (L.mode === 'item') {
        if (r.kind === 'sealed') return ui.set('wait', 'Sealed-Produkt – kein Einzelkarten-Wert', footer());
        const why = p.multiWhy ? `„${p.multiWhy}“` : '';
        return ui.set('wait', `Sammelangebot ${why} – kein Einzelkarten-Wert`.replace('  ', ' '), [
          h('div', null, `Erkannt an ${why || 'mehreren Karten'} im Titel.`),
          h('div', { class: 'kpc-note' }, 'Ist es doch eine einzelne Karte, schick den Titel an Claude, dann wird die Erkennung angepasst.'),
          footer()]);
      }
      return ui.remove();
    }
    if (!p.game) {
      if (L.mode === 'item') return ui.set('wait', 'Karte nicht erkannt', footer());
      return ui.remove();
    }
    const condKey = p.cond || 'NM';
    const factor = E.COND_FACTOR[condKey];
    const condLine = p.cond ? `${E.COND_LABEL[condKey]}${factor < 1 ? ` (−${Math.round((1 - factor) * 100)} %, geschätzt)` : ''}` : 'nicht angegeben → Near Mint angenommen';

    // RAW Pokémon → Cardmarket über TCGdex
    if (r.kind === 'raw' && p.game === 'pokemon' && r.pokemon && r.pokemon.ok) {
      const m = r.pokemon;
      const card = await tcgdexCard(m.tcgdexId, m.tcgdexLang);
      const pr = E.pokemonPrice(card.cm, p);
      const cardTxt = `${m.card.name}${m.tcgdexLang === 'ja' ? ' (JP)' : ''} · ${m.set.name} #${m.card.localId}`;
      if (!pr) return ui.set('wait', ['Cardmarket: kein Preis', m.unsure ? ' ?' : ''], [h('div', { class: 'kpc-h' }, cardTxt), h('div', null, 'Für diese Karte liefert Cardmarket aktuell keinen Preis.'), footer()]);
      const value = pr.ref * factor;
      const v = E.verdict(offerVal, value);
      const vintage = !p.cond && m.set.released && m.set.released < '2004'; // WOTC-Ära: selten Near Mint
      const pill = [h('b', null, `CM ${fmt(value)}`), p.cond && p.cond !== 'NM' ? ` ${p.cond}` : '', v ? ` · ${pctTxt(v)}${L.auction ? ' (Gebot)' : ''}` : '', vintage ? ' · NM?' : '', m.unsure ? ' ?' : ''];
      return ui.set(v ? v.color : 'wait', pill, [
        h('div', { class: 'kpc-h' }, cardTxt),
        h('table', null,
          h('tr', null, h('td', null, `Trend${pr.variant ? ' (' + pr.variant + ')' : ''}`), h('td', null, fmt(pr.trend))),
          h('tr', null, h('td', null, 'Ø 30 Tage'), h('td', null, fmt(pr.avg30))),
          h('tr', null, h('td', null, 'Ø 7 Tage'), h('td', null, fmt(pr.avg7))),
          h('tr', null, h('td', null, 'ab-Preis'), h('td', null, fmt(pr.low))),
          h('tr', null, h('td', null, 'Wert für Zustand'), h('td', null, fmt(value))),
          offerVal != null ? h('tr', null, h('td', null, L.auction ? 'aktuelles Gebot' : 'Angebot'), h('td', null, `${fmt(offerVal)}${v ? ' (' + pctTxt(v) + ')' : ''}`)) : null),
        h('div', null, `Zustand: ${condLine}`),
        ...shipNote,
        vintage ? h('div', { class: 'kpc-note' }, 'Vintage-Karte ohne Zustandsangabe: Der Wert gilt für Near Mint. Alte Karten sind selten NM, bitte die Bilder prüfen.') : null,
        p.firstEd ? h('div', { class: 'kpc-note' }, '1st Edition: Der Cardmarket-Wert gilt meist für die normale Auflage, echte 1st Editions liegen oft deutlich höher.') : null,
        m.unsure ? h('div', { class: 'kpc-note' }, `Zuordnung unsicher. Weitere Kandidaten: ${m.alternatives.join(' · ') || '–'}`) : null,
        h('div', { class: 'kpc-links' },
          h('a', { href: cmSearchUrl('pokemon', m.card.en || m.card.name), target: '_blank', rel: 'noopener' }, 'Cardmarket'),
          h('a', { href: soldUrl(`${m.card.en || m.card.name} ${m.card.localId}`), target: '_blank', rel: 'noopener' }, 'eBay verkauft')),
        footer(`Preise: Cardmarket via TCGdex, Stand ${pr.updated ? new Date(pr.updated).toLocaleDateString('de-DE') : '?'}`),
      ]);
    }

    // RAW One Piece → Cardmarket-Preisliste
    if (r.kind === 'raw' && p.game === 'onepiece' && r.onepiece && r.onepiece.ok) {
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
        return ui.set(v && !m.unsure ? v.color : (v ? v.color : 'wait'),
          [h('b', null, `CM ${fmt(value)}`), ` ${m.chosen.label.split(' ')[0]}`, v ? ` · ${pctTxt(v)}${L.auction ? ' (Gebot)' : ''}` : '', m.unsure ? ' ?' : ''],
          [head, versions, m.unsure === 'version' ? h('div', { class: 'kpc-note' }, 'Version nicht eindeutig: steht „Alt Art“, „Parallel“ oder „Manga“ nicht im Titel, nehme ich die normale Version.') : null, ...extra]);
      }
      return ui.set('wait', [`${m.rangeLabel}: `, h('b', null, `${fmt(m.rangeOnly[0])} – ${fmt(m.rangeOnly[1])}`)],
        [head, h('div', null, 'Mehrere gleichnamige Drucke, die Version lässt sich aus dem Titel nicht sicher bestimmen.'), versions, ...extra]);
    }

    // Slabs, Topps und nicht zugeordnete Karten → eBay-Verkäufe
    if (r.queries && r.queries.length) {
      const g = p.grading;
      const label = g ? `${g.firm} ${String(g.grade).replace('.', ',')}${g.unsure ? ' (Note unsicher)' : ''}` : (p.game === 'topps' ? 'Topps' : 'Karte');
      const load = async (open = true) => {
        ui.set('wait', `${label} · eBay-Verkäufe werden geladen …`);
        let s;
        try { s = await soldValue(r); } catch (e) {
          if (e instanceof NoCache && /login/.test(e.message)) return ui.set('wait', `${label} · bei eBay einloggen`, [h('div', null, 'eBay zeigt verkaufte Artikel nur eingeloggt an. Bitte in Safari bei eBay anmelden und die Seite neu laden.'), footer()], load);
          const until = e instanceof NoCache && /^(pause|limit):(\d+)/.exec(e.message);
          if (until) {
            const st = await ebayState();
            const why = st.pausedAt ? `Ausgelöst um ${clock(st.pausedAt)}, Grund: ${st.reason}.` : 'Grund nicht gespeichert (ältere Version).';
            return ui.set('wait', `${label} · eBay-Abfragen pausiert bis ${clock(+until[2])}`, [h('div', null, until[1] === 'pause'
              ? 'eBay hat eine Abfrage abgewiesen. Damit daraus keine längere Sperre wird, fragt das Skript eBay 2 Stunden lang nicht mehr ab. Cardmarket-Werte für RAW-Karten laufen normal weiter.'
              : 'Stundenlimit für eBay-Abfragen erreicht (20 pro Stunde), damit eBay nicht sperrt. Bereits geladene Werte bleiben 12 Stunden gespeichert.'),
              until[1] === 'pause' ? h('div', { class: 'kpc-note' }, why) : null, footer()], load);
          }
          return ui.set('wait', `${label} · Fehler, antippen zum Wiederholen`, footer(String(e.message || e)), load);
        }
        show(s, open);
      };
      const show = (s, open) => {
        const rows = items => items.map(it => h('tr', null, h('td', null, (it.date || '') + ' ', it.url ? h('a', { href: it.url, target: '_blank', rel: 'noopener' }, it.title.slice(0, 60)) : it.title.slice(0, 60), it.offer ? ' (Preisvorschlag)' : ''), h('td', null, fmt(it.price))));
        const list = rows(s.items);
        const links = h('div', { class: 'kpc-links' }, h('a', { href: soldUrl(s.query), target: '_blank', rel: 'noopener' }, 'alle Verkäufe auf eBay'));
        const LANG = { de: 'Deutsch', ja: 'Japanisch', en: 'Englisch', fr: 'Französisch', it: 'Italienisch' };
        const openSet = (...a) => { ui.set(...a); if (open) ui.open(); };
        if (!s.n && s.alt.n) return openSet('wait',
          [`${label} · `, h('b', null, `eBay ${fmt(s.alt.median)}`), ` (${s.alt.n}) · andere Sprache`],
          [h('div', { class: 'kpc-h' }, `Keine Verkäufe auf ${LANG[p.lang] || 'Englisch'} gefunden`),
            h('div', null, `Zum Vergleich: Median aus ${s.alt.n} Verkäufen derselben Karte und Note in anderen Sprachen, Spanne ${fmt(s.alt.min)} – ${fmt(s.alt.max)}.${p.lang === 'de' ? ' Englische Slabs sind meist teurer als deutsche.' : ''}`),
            h('table', null, rows(s.alt.items)), links, footer(`Suche „${s.query}“`)]);
        if (!s.n) return openSet('wait', `${label} · keine passenden Verkäufe`, [h('div', null, `Suche: „${s.query}“. Keine vergleichbaren verkauften Angebote gefunden.`), list.length ? h('table', null, list) : null, links, footer()]);
        const v = E.verdict(offerVal, s.median);
        const few = s.n < 3;
        ui.set(v && !few ? v.color : 'wait',
          [`${label} · `, h('b', null, `eBay ${fmt(s.median)}`), ` (${s.n})`, v ? ` · ${pctTxt(v)}${L.auction ? ' (Gebot)' : ''}` : '', few ? ' · wenig Daten' : ''],
          [h('div', { class: 'kpc-h' }, `Median aus ${s.n} Verkäufen auf eBay.de${few ? ' (wenig Daten)' : ''}`),
            h('div', null, `Spanne ${fmt(s.min)} – ${fmt(s.max)}`), h('table', null, list),
            ...shipNote,
            r.pokemon && r.pokemon.ok ? h('div', { class: 'kpc-note' }, `Karte: ${r.pokemon.card.name} · ${r.pokemon.set.name} #${r.pokemon.card.localId}`) : null,
            links, footer(`Suche „${s.query}“`)]);
        if (open) ui.open();
      };
      // schon geladene Werte (12 h gespeichert) sofort zeigen, ohne eBay zu fragen
      const saved = await soldValue(r, true).catch(() => null);
      if (saved) return show(saved, false);
      // Artikelseite: automatisch laden (gedrosselt), Suchliste: nur per Antippen
      if (L.mode === 'item') return load(false);
      return ui.set('wait', [`${label} · `, h('b', null, 'Verkaufswert laden ▸')], null, load);
    }

    // Zugeordnet, aber nicht bewertbar
    const why = (r.pokemon && r.pokemon.reason) || (r.onepiece && r.onepiece.reason) || 'nicht erkannt';
    if (L.mode !== 'item' && /nicht erkannt|keine Kartennummer|kein Kartencode/.test(why)) return ui.remove();
    return ui.set('wait', `? ${why}`, [h('div', null, why), footer()]);
  }

  function run(L) {
    injectCss();
    const ui = mount(L.anchor, L.mode);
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

  function scanResults() {
    const hint = searchHint();
    for (const li of document.querySelectorAll('li.su-item-card:not([data-kpc]), li.s-item:not([data-kpc]), li.s-card:not([data-kpc])')) {
      li.setAttribute('data-kpc', '1');
      if (li.closest('.kpc')) continue;
      const t = li.querySelector('.su-item-card__title [role=heading], .su-item-card__title, .s-item__title, .s-card__title');
      const pr = li.querySelector('.su-item-card__price, .s-item__price, .s-card__price');
      if (!t || !pr) continue;
      const title = t.textContent.replace(/^Neues Angebot\s*/i, '').trim();
      if (!title || /Shop on eBay/i.test(title)) continue;
      const ship = [...li.querySelectorAll('span')].map(s => s.textContent).find(x => /(Lieferung|Versand)/.test(x) && /(EUR|€)\s?\d/.test(x));
      const anchor = pr.closest('.su-item-card__price-container, .s-item__details, .s-card__attribute-row') || pr;
      const auction = /\b\d+\s*Gebote?\b/.test(li.textContent);
      const L = { title, priceText: pr.textContent, shipText: ship || null, anchor, mode: 'list', hint, auction };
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
    const game = find(/^(spiel|game)$/i);
    if (game) { if (/pok/i.test(game)) hint.game = 'pokemon'; else if (/one piece/i.test(game)) hint.game = 'onepiece'; }
    const lang = find(/^(sprache|language)$/i);
    if (lang) { const n = E.norm(lang); override.lang = /japan/.test(n) ? 'ja' : /deutsch|german/.test(n) ? 'de' : /engl/.test(n) ? 'en' : /chin/.test(n) ? 'zh' : /korea/.test(n) ? 'ko' : undefined; if (!override.lang) delete override.lang; }
    const num = find(/^(kartennummer|card number)$/i); if (num) extra.push(num);
    const set = find(/^(set|serie)$/i); if (set) extra.push(set);
    const grader = find(/(professioneller grader|professional grader)/i);
    const grade = find(/^(note|grad|grade)$/i);
    if (grader && grade && /\d/.test(grade)) {
      const firm = (GRADER_NAMES.find(([re]) => re.test(grader)) || [])[1] || (/\(([A-Z]{2,5})\)/.exec(grader) || [])[1] || null;
      const g = parseFloat(String(grade).replace(',', '.').match(/\d+(\.\d)?/)[0]);
      if (firm && g >= 1 && g <= 10) override.grading = { firm, grade: g, unsure: false, pristine: /pristine/i.test(grade) };
    }
    const cond = find(/(kartenzustand|card condition|zustand der karte)/i);
    if (cond) { const c = E.conditionFromEbay(cond); if (c) override.cond = c; }
    const zustand = find(/^(artikel)?zustand$/i);
    if (zustand && /ungrad|nicht bewertet/i.test(zustand)) override.ungraded = true;
    else if (zustand && /bewertet|graded|gecategoriseerd|grad[ée]/i.test(zustand) && !override.grading) {
      const g = E.parseGrading(E.words(zustand), E.norm(zustand));
      if (g && g.firm && g.grade) override.grading = { firm: g.firm, grade: g.grade, unsure: false };
    }
    return { extra, override, hint };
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
  let itemKey = null;
  function itemPage() {
    const key = location.pathname;
    if (itemKey === key) return;
    const title = itemTitle();
    const priceEl = document.querySelector('.x-price-primary, [data-testid="x-price-primary"]');
    if (!title || !priceEl) return; // Seite noch nicht fertig → nächster Durchlauf
    itemKey = key;
    document.querySelectorAll('.kpc-item').forEach(x => x.remove()); // Etikett einer vorher angezeigten Seite
    const anchor = priceEl.closest('.x-price-section, [data-testid="x-price-section"], .x-bin-price') || priceEl;
    const auction = [...document.querySelectorAll('a, button')].some(b => /^\s*Bieten\s*$/.test(b.textContent)) || /\b\d+\s*Gebote?\b/.test((anchor.parentElement || anchor).textContent);
    const shipEl = [...document.querySelectorAll('.ux-labels-values, [data-testid="ux-labels-values"]')].find(x => /Versand|Lieferung/.test(x.textContent) && /(EUR|€)\s?\d/.test(x.textContent));
    const sp = specificsHints(readSpecifics());
    const fullTitle = [title, ...sp.extra.filter(x => !E.norm(title).includes(E.norm(x)))].join(' ');
    run({ title: fullTitle, priceText: priceEl.textContent, shipText: shipEl ? shipEl.textContent : null, anchor, mode: 'item', auction, hint: sp.hint.game ? sp.hint : searchHint(), override: sp.override });
  }

  // ───────────── Angebot aus der eBay-App (Kurzbefehl: Bildschirmfoto → Texterkennung → Safari) ─────────────
  // Startadresse: ebay.de/itm/#kpc=<Bildschirmtext>. Der Text steht nur hinter „#“ (wird nicht an den Server gesendet)
  // und wird sofort aus der Adresse entfernt. Danach geht es zu einer eBay-Suche nach der Karte, oben mit dem Angebot.
  function ocrQuery(r, title) {
    const p = r.p || {};
    const game = p.game === 'pokemon' ? 'pokemon ' : p.game === 'onepiece' ? 'one piece ' : '';
    if (r.queries && r.queries.length) return game + r.queries[0];
    if (r.pokemon && r.pokemon.ok) return `${game}${r.pokemon.card.name} ${r.pokemon.card.localId}`;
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

  // ───────────── Start ─────────────
  function scan() {
    if (/\/itm\//.test(location.pathname)) itemPage();
    else { if (/^#kpcr=/.test(location.hash)) ocrBanner(); scanResults(); }
  }
  let pending = false;
  const mo = new MutationObserver(() => { if (pending) return; pending = true; setTimeout(() => { pending = false; scan(); }, 400); });
  function start() {
    if (IS_EBAY && BLOCK_RE.test(document.body.innerText || '')) { ebayPause('Sperrseite beim Öffnen: ' + location.pathname.slice(0, 40)); return; } // eBay-Sperrseite: nichts weiter abfragen
    if (/^#kpc=/.test(location.hash)) { ocrStart().catch(e => ocrMessage('Fehler: ' + (e && e.message || e))); return; }
    scan(); mo.observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
