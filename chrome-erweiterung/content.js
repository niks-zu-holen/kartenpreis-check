/* Kartenpreis-Check 1.4.64 – Chrome-Erweiterung, gebaut aus src/ (nicht direkt bearbeiten) */
// Chrome-Erweiterung: die GM-Schnittstelle der Userscripts-App nachgebaut, damit dasselbe Skript am PC läuft.
// Netzabrufe gehen über background.js (ohne CORS-Grenzen, mit deiner eBay-Anmeldung), der Speicher über chrome.storage.local.
const GM = (() => {
  const store = chrome.storage.local;
  // Hat sich die Erweiterung neu geladen (neue Version), ist dieses Skript auf schon offenen Seiten abgehängt:
  // dann ein Hinweis oben, Antippen lädt die Seite neu
  const alt = () => { try { return !chrome.runtime || !chrome.runtime.id; } catch (e) { return true; } };
  const hinweis = () => {
    if (document.getElementById('kpc-alt') || !document.body) return;
    const d = document.createElement('div');
    d.id = 'kpc-alt';
    d.textContent = 'Kartenpreis-Check wurde aktualisiert. Hier tippen, um die Seite neu zu laden.';
    d.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:2147483647;background:#0b7a2a;color:#fff;padding:7px 14px;border-radius:8px;font:13px/1.3 system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25)';
    d.addEventListener('click', () => location.reload());
    document.body.appendChild(d);
  };
  const wache = fn => (...a) => {
    if (alt()) { hinweis(); return Promise.reject(new Error('Erweiterung neu geladen')); }
    try { return fn(...a); } catch (e) { if (alt()) hinweis(); return Promise.reject(e); }
  };
  return {
    xmlHttpRequest(o) {
      let done = false;
      const end = (fn, arg) => { if (done) return; done = true; clearTimeout(t); if (fn) fn(arg); };
      const t = setTimeout(() => end(o.ontimeout), (o.timeout || 45000) + 5000);
      if (alt()) { hinweis(); return end(o.onerror, new Error('Erweiterung neu geladen')); }
      try {
        chrome.runtime.sendMessage({ kpc: 'xhr', url: o.url, method: o.method || 'GET', timeout: o.timeout || 45000 }, r => {
          const err = chrome.runtime.lastError; // (abfragen, sonst meldet Chrome einen unbehandelten Fehler)
          if (err || !r || r.error) return end(r && r.error === 'timeout' ? o.ontimeout : o.onerror, r || err);
          end(o.onload, { status: r.status, finalUrl: r.finalUrl, responseText: r.responseText });
        });
      } catch (e) { if (alt()) hinweis(); end(o.onerror, e); } // Erweiterung neu geladen, während die Seite offen war
    },
    getValue: wache(k => store.get(k).then(r => r[k])),
    setValue: wache((k, v) => store.set({ [k]: v })),
    deleteValue: wache(k => store.remove(k)),
    listValues: wache(() => store.get(null).then(r => Object.keys(r))),
  };
})();

// ==UserScript==
// @name         Kartenpreis-Check
// @namespace    https://github.com/niks-zu-holen/kartenpreis-check
// @version      1.4.64
// @description  Zeigt neben Sammelkarten-Angeboten den europäischen Marktwert (Cardmarket, eBay-Verkäufe) – Pokémon, One Piece, Topps, RAW und Slabs – auf eBay, Kleinanzeigen, Vinted, Whatnot und in Karten-Shops.
// @author       Niks-zu-holen
// @match        https://www.ebay.de/*
// @match        https://m.ebay.de/*
// @match        https://www.kleinanzeigen.de/*
// @match        https://kleinanzeigen.de/*
// @match        https://www.vinted.de/*
// @match        https://vinted.de/*
// @match        https://karacardz.com/*
// @match        https://www.karacardz.com/*
// @match        https://bayzing.com/*
// @match        https://www.bayzing.com/*
// @match        https://lotticards.de/*
// @match        https://www.lotticards.de/*
// @match        https://cardcat.de/*
// @match        https://www.cardcat.de/*
// @match        https://yugimon.de/*
// @match        https://www.yugimon.de/*
// @match        https://gate-to-the-games.de/*
// @match        https://www.gate-to-the-games.de/*
// @match        https://card-corner.de/*
// @match        https://www.card-corner.de/*
// @match        https://cardcosmos.de/*
// @match        https://www.cardcosmos.de/*
// @match        https://trader-online.de/*
// @match        https://www.trader-online.de/*
// @match        https://whatnot.com/*
// @match        https://www.whatnot.com/*
// @match        https://www.sportscardspro.com/*
// @match        https://sportscardspro.com/*
// @match        https://www.pricecharting.com/*
// @match        https://pricecharting.com/*
// @match        https://130point.com/*
// @match        https://www.130point.com/*
// @grant        GM.xmlHttpRequest
// @grant        GM_xmlhttpRequest
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.deleteValue
// @grant        GM.listValues
// @connect      api.tcgdex.net
// @connect      downloads.s3.cardmarket.com
// @connect      raw.githubusercontent.com
// @connect      www.ebay.de
// @connect      www.ebay.com
// @connect      www.ecb.europa.eu
// @run-at       document-end
// @inject-into  content
// @noframes
// @updateURL    https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js
// @downloadURL  https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js
// ==/UserScript==

/* Kartenpreis-Check 1.4.64 – gebaut 2026-12-20 aus src/ (nicht direkt bearbeiten) */
/* Kartenpreis-Check – Erkennungs-Engine
 * Liest einen Angebotstitel, erkennt Spiel, Karte, Sprache, Zustand, Grading und ordnet die Karte zu.
 * Läuft unverändert im Userscript (iPhone/Safari) und in den Node-Tests. Kein Netzwerkzugriff hier:
 * Kataloge und Preise werden von außen hineingereicht.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api; else root.KPEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // ───────────────────────── Grundfunktionen ─────────────────────────
  function norm(s) {
    return String(s || '')
      .replace(/ß/g, 'ss')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[’`´‘]/g, "'")
      .replace(/[–—]/g, '-');
  }
  function words(s) {
    return norm(s)
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(new RegExp(`\\b(${GRADER_WORDS})(\\d)`, 'g'), '$1 $2')
      .split(/[^a-z0-9.]+/)
      .map(t => t.replace(/^\.+|\.+$/g, ''))
      .filter(Boolean);
  }
  // „001“ → „1“, „SWSH001“ → „SWSH1“, „TG05“ → „TG5“
  function normId(x) {
    return String(x || '').toUpperCase().replace(/-/g, '').replace(/(^|[A-Z])0+(\d)/g, '$1$2');
  }
  // Codex-Test B-043 (16.12.): Variable Preise vor dem Entfernen von Währungszeichen prüfen.
  function priceRange(text) {
    return /(?:^|\s)(?:ab|from|starting at)\s*(?:€|eur|us\s*\$|\$)?\s*\d|\d\s*(?:eur|usd|gbp|€|\$|£)?\s*(?:bis|to|[-–—−])\s*(?:eur|usd|gbp|€|us\s*\$|\$|£)?\s*\d/i.test(text || '');
  }
  function parsePrice(text) {
    if (!text || priceRange(text) || (!/€|eur/i.test(text) && /[$£¥]|\b(?:usd|jpy|chf|cad|gbp|aud)\b/i.test(text))) return null;
    // Codex-Test B-042 (16.12.): Nur vollständige Beträge lesen, auch „1 234,56“ und „1,234.56“.
    const nums = [...String(text).matchAll(/(?:^|[^\d.,])(\d{1,3}(?:[., \u00a0\u202f]\d{3})+|\d+)[.,](\d{2})(?!\d)/g)]
      .map(m => Number(m[1].replace(/\D/g, '') + '.' + m[2]));
    if (!nums.length) return null;
    return { value: nums[0], max: nums[nums.length - 1], range: nums.length > 1 && /bis|-/.test(text) };
  }

  // Preis in fremder Währung („29.000 ¥“, „$1,234.56“, „£40“, „CHF 120“) → { amount, cur } (Whatnot zeigt den Preis des
  // Verkäufers, 14.12.). Umrechnung mit dem EZB-Kurs macht das Skript.
  const FX_SYM = String.raw`(ca\$|au?\$|us\$|\$|¥|円|£|\b(?:usd|jpy|gbp|chf|cad|aud)\b)`;
  const FX_RE = new RegExp(String.raw`${FX_SYM}\s*(\d[\d.,']*)|(\d[\d.,']*)\s*${FX_SYM}`, 'i');
  function parseForeign(text) {
    if (priceRange(text)) return null;
    const m = FX_RE.exec(String(text || '').replace(/\u00a0/g, ' '));
    if (!m) return null;
    const sym = (m[1] || m[4]).toLowerCase(), num = (m[2] || m[3]).replace(/[.,']$/, '');
    const cur = /¥|円|jpy/.test(sym) ? 'JPY' : /^ca\$|cad/.test(sym) ? 'CAD' : /^au?\$|aud/.test(sym) ? 'AUD' : /\$|usd/.test(sym) ? 'USD'
      : /£|gbp/.test(sym) ? 'GBP' : /chf/.test(sym) ? 'CHF' : null;
    const d = /[.,](\d{2})$/.exec(num); // Nachkommastellen: genau 2 Ziffern hinter dem letzten Trenner
    const amount = parseFloat((d ? num.slice(0, -3) : num).replace(/[.,']/g, '') + (d ? '.' + d[1] : ''));
    return cur && amount > 0 ? { amount, cur } : null;
  }

  // ───────────────────────── Titel-Analyse ─────────────────────────
  function detectGame(n, hint) {
    // Panini-Karte mit „Topps“ als Suchwort am Ende („Panini Select … Topps Chrome PSA“, Chrome-Test 14.12.): keine Topps-Karte
    const ti = n.search(/\btopps|\bstadium\s*club\b/), pi = n.search(/\bpanini\b|\bdonruss\b|\bprizm\b/);
    if (ti >= 0 && pi >= 0 && pi < ti) return 'panini';
    if (ti >= 0) return 'topps'; // auch „ToppsNow“ (Chrome-Test 14.12.)
    if (/one\s*piece|\b(op|st|eb|prb)\s?-?\d{2}\s?-\s?\d{3}\b/.test(n)) return 'onepiece';
    if (/\bpokemon(kart\w*|cards?)?\b|\bpkmn\b|\bptcg\b/.test(n)) return 'pokemon';
    if (/\bsvp(?:\s+en)?[\s/-]*\d{3}\b/.test(n)) return 'pokemon';
    if (/(?:^|[^a-z0-9])\d{1,3}\s*\/\s*(sv|s|sm|xy|bw|m)\s?-?\s?p(?![a-z0-9])/.test(n)) return 'pokemon'; // „232/SV-P“ (japanische Promo)
    if (opSplit(n)) return 'onepiece'; // „Monkey D. Luffy #109 | OP07 | PSA 9“ (Set und Nummer getrennt, 14.12.)
    if (hint) return hint;
    if (unownNumber(n) !== null) return 'pokemon';
    if (/\b[a-z]{0,3}\d{1,3}\s*\/\s*[a-z]{0,3}\d{2,3}\b/.test(n)) return 'pokemon';
    return null;
  }

  // One-Piece-Code getrennt geschrieben: Set „OP07“/„EB03“ und Nummer „#109“ (oder „No. 109“, „109“) → „OP07-109“
  function opSplit(n) {
    const sm = /\b(op|eb|prb|st)\s?-?(\d{2})\b(?!\s?-\s?\d)/.exec(n);
    if (!sm || (sm[1] === 'st' && !/one\s*piece/.test(n))) return null; // „ST“ allein ist zu allgemein
    const rest = (n.slice(0, sm.index) + ' ' + n.slice(sm.index + sm[0].length)).replace(/\b(?:pop(?:ulation)?|top|cert(?:ificate)?)\s*[:.#-]?\s*\d+/g, ' ');
    const adj = new RegExp(`\\b${sm[1]}\\s?-?${sm[2]}\\s+(\\d{3})\\b(?!\\s*(?:years?|jahre)\\b)`).exec(n); // „OP01 016“, nicht „OP07 500 Years“
    // sonst eine einzige allein stehende dreistellige Zahl (PSA-Etikett „NAMI … OP05 AWAKENING … 2023 016“, Chrome-Test 14.12.)
    // Codex-Test B-015 (16.12.): „Population 109“, „POP: 109“ und „Top 128“ sind keine Codes.
    const solo = [...new Set([...rest.matchAll(/(?:^|[^\d\/.,#-])(\d{3})(?![\d\/.,]|\s?\/|\s*(?:years?|jahre)\b)/g)].map(x => x[1]))];
    const nm = adj || /(?:#\s?|\bno\.?\s?|\bnr\.?\s?)(\d{3})\b/.exec(rest) || /(?:^|[|\s])(\d{3})(?=\s*(?:\||$))/.exec(rest) || (solo.length === 1 ? [null, solo[0]] : null);
    return nm ? `${sm[1].toUpperCase()}${sm[2]}-${nm[1]}` : null;
  }

  // Codex-Test B-002 (16.12.): Sprachname im fremdsprachigen Titel und großgeschriebene Kürzel.
  const LANGS = [
    // Codex-Test B-055 (16.12.): SV-P kommt auch auf indonesischen Promos vor.
    ['id', /\bindonesi(?:a|an|sch\w*)\b/],
    ['ja', /\b(japanisch\w*|japanese|japan|jap|jpn|jp|japonaise?)\b|\bjapa|日本語/],
    ['zh', /\b(chinesisch\w*|chinese|s-?chinese|t-?chinese|cn|chn|simplified|traditional)\b/],
    ['ko', /\b(koreanisch\w*|korean|kor|kr)\b/],
    ['de', /\b(deutsch\w*|german|ger)\b|[(\[]de[)\]]/],
    ['en', /\b(englisch\w*|english|eng|en)\b|[(\[]en[)\]]/],
    ['fr', /\b(franzosisch\w*|french|francais|fr)\b/],
    ['es', /\b(spanisch\w*|spanish|espanol\w*)\b/],
    ['it', /\b(italienisch\w*|italian|italiano|ita)\b/],
  ];
  // Codex-Test B-052 (16.12.): Mehrere Schreibweisen derselben Sprache sind kein Konflikt.
  function languageConflict(title, n) {
    const found = new Set(LANGS.filter(([, re]) => re.test(n)).map(([code]) => code));
    for (const m of title.matchAll(/\b(DE|EN|IT|ES)\b/g)) found.add(m[1].toLowerCase());
    return found.size > 1;
  }
  function detectLang(n) {
    let best = null;
    for (const [lang, re] of LANGS) {
      const m = re.exec(n);
      if (m && (!best || m.index < best.i)) best = { lang, i: m.index };
    }
    return best ? best.lang : null;
  }

  // Nachbildungen: Proxy, Replik, Metallkarte, Fan-Art (Chrome-Test 14.12.: „Enel … Alt Art PROXY“ bekam Grün, ein „Solid Metal …
  // Gold - 1st Edition“-Glurak für 12 € zählte als Verkauf). „Metal“ allein nicht (Metall-Energie, Full Metal Wall)
  // Codex-Test B-009 (16.12.): Auch Fan-Made und Custom-Card sind Nachbildungen.
  const FAKE_RE = /\b(?:prox(?:y|ies)|replik\w*|replica|repro|fake|fan[-\s]*(?:made|art)|custom(?:er)?[-\s]*(?:cards?|karten?)|custom[-\s]*art|orica|inoffiziell\w*|unofficial|nachbildung|metal(?:l)?\s*(?:card|karte|cards|karten)|solid\s*metal|gold\s*metal|metal\s*gold|24\s*k(?:t|arat)?\s*gold|gold\s*plated|vergoldet)\b/;
  // Chrome-Test 15.12. (TRADER, Topps-Seite): „Eco-Pack“, „Collector Tin“, „Mega Tin“, „Starter Pack“, „… Trading Cards - Booster“ (nicht „Starter Set/Deck“: Set-Namen bei Pokémon und One Piece)
  // bekamen „Verkaufswert laden“. Tin nur mit Zusatz („Tin Promo“ ist eine Karte), „Booster“ nur als letztes Wort nach Strich
  // Codex-Test B-008 (16.12.): Zubehör alleine und digitale Codes, kein Ausschluss für „mit Sleeve“.
  const ACCESSORY_RE = /\b(?:(?:nur|only)\s+(?:top[- ]?loaders?|sleeves?|schutzhu(lle|llen)|hullen?)|(?:top[- ]?loaders?|sleeves?|schutzhullen?|hullen?)\s+(?:only|ohne karte)|(?:online\s+)?code[- ]?(?:karten?|cards?))\b/;
  const SEALED_RE = /\b(eco-?\s*packs?|starter\s*(?:pack|kit)s?|(?:collector|mega|mini|pocket|sammel)\s*-?\s*tins?(?!\s*promo)|booster\s*(display|box|bundle)|display|etb|elite\s*trainer|top\s*trainer\s*box|sealed|versiegelt|blister|tin\s*box|premium\s*collection|coins?\s*(?:set|box|collection|kollektion)|m(?:u|ue)nz\w*|pre-?order|(hobby|blaster|value|mega|hanger|jumbo|retail)\s*box)\b/;
  // Sammelangebote: Wörter mit Wortgrenze (sonst trifft „lot“ auch „Lotad“), Mengen erst ab 2 („1x“ = eine Karte)
  const MULTI_RE = /\b(?:(?:konvolut\w*|sammlung\w*|bundles?|job\s*lots?|lots?|bulk|paket|pakete|auswahl|aussuchen|choose|pick\s*(?:your|a|ur)|zur\s*wahl|w[aä]hlen|wahlen|mystery|zufall\w*|random|playset|binder|se?quent\w*|complete\s*(?:\d+\s*)?(?:card\s*)?set|complete|komplett\w*)\b|(?:[2-9]|\d{2,})\s*(?:x|stk|stuck|karten|cards|card set|slabs)\b|\bslabs\b|[2-9]\s*sets?\b|x\s*(?:[2-9]|\d{2})\b|\d+er[- ]set)/g;
  // Setnamen, die ein Sammel-Stichwort enthalten
  const MULTI_SETNAMES = /klassische\s*sammlung|mystery\s*of\s*the\s*fossils?|fossil\s*mystery|mystery\s*dungeon/g;
  // schwache Stichwörter: bei eindeutigem Slab (Grader + Note) kein Sammelangebot
  const MULTI_WEAK = /^(complete|komplett\w*)$/;

  // ACE, Rubin, PG (Chrome-Test 14.12.: „ACE 10 … (NOT PSA)“ und „Rubin 9.5“ galten als RAW mit Cardmarket-Wert)
  const GRADERS = { psa: 'PSA', cgc: 'CGC', bgs: 'BGS', beckett: 'BGS', aog: 'AOG', tag: 'TAG', pgs: 'PGS', sgc: 'SGC', gsg: 'GSG', rpa: 'RPA', rgs: 'RGS', graad: 'GRAAD', mnt: 'MNT', ags: 'AGS', egs: 'EGS', pca: 'PCA', crg: 'CRG',
    ace: 'ACE', rubin: 'RUBIN', pg: 'PG',
    // Gradify, HGA, KSA, Beckett BCCG/BVG, CSG, ARS (Gesamttest 15.12.: „Gradify 10 … Perfekt“ galt als RAW mit Cardmarket-Wert)
    gradify: 'Gradify', hga: 'HGA', ksa: 'KSA', bccg: 'BCCG', bvg: 'BVG', csg: 'CSG', ars: 'ARS' };
  // Codex-Test B-003 (16.12.): ARS10 und weitere kompakte Schreibweisen wie PSA10 lesen.
  const GRADER_WORDS = Object.keys(GRADERS).join('|');
  // F-064 (Chrome, 18.12.) „PSA 10 / 9“ auf mehreren Slabs. /5, /99 und 9/10 offenlassen.
  const GRADE_PAIR = new RegExp(`\\b(?:${GRADER_WORDS})\\s*(10|[1-9](?:[.,]5)?)\\s*/\\s+([1-9](?:[.,]5)?)\\b(?![.,]\\d|\\s*/)`);
  const GRADER_START = new RegExp(`^(${GRADER_WORDS})\\d`);
  const MAJOR = new Set(['PSA', 'CGC', 'BGS', 'AOG', 'PGS', 'SGC']);
  const NEG = new Set(['no', 'kein', 'keine', 'nicht', 'not', 'non', 'ohne', 'statt']);
  const GRADE_FILL = new Set(['grade', 'graded', 'gem', 'mint', 'gm', 'mt', 'pristine', 'black', 'label', 'perfect', 'note']);
  const isGrade = t => /^(10|[1-9](\.5)?)$/.test(t);
  const WORD_GRADERS = new Set(['ace', 'tag', 'rubin', 'pg', 'ars']);

  // keine echte Note (iPhone 15.12.: „PSA 10 Kandidat“ für 19,50 € zählte als PSA-10-Verkauf): als RAW behandeln
  // Codex-Test B-004 (16.12.): „könnte PSA 10 werden“ und „AOG 10 Kandidat“ sind keine Slabs.
  const GR = `(?:${GRADER_WORDS}|grad(?:e|ing)|gem\\s*mint)`;
  const PSEUDO_RE = new RegExp(`\\b${GR}\\W{0,3}(?:(?:10|[1-9](?:[.,]5)?)\\W{0,3})?(?:candidate|kandidat\\w*|ready|worthy|potential|quality|qualitat|f(?:a|ae)hig|tauglich|w(?:u|ue)rdig|material|prospect|contender|style|like|chance|possible|m(?:o|oe)glich\\w*|werden)\\b` +
    `|\\b(?:candidate|kandidat\\w*|potential|possible|m(?:o|oe)glich\\w*|perfe(?:c|k)t\\s+f(?:o|u|ue)r|ideal\\s+f(?:u|ue)r|ready\\s+for|for|f(?:u|ue)r|wie|like|quasi)\\W{0,3}${GR}\\b` +
    `|\\b${GR}\\s?(?:10|[1-9](?:[.,]5)?)\\s?\\?`);
  function parseGrading(w, n) {
    if (PSEUDO_RE.test(n)) {
      // F-028 (Archiv-Gegenprobe, 17.12.): „PSA10 Contender“ allein ist RAW.
      // Steht daneben noch eine Note, erst den Artikelzustand abwarten.
      const notes = w.filter((t, i) => (GRADERS[t] || t === 'grade') && isGrade(w[i + 1]));
      if (notes.length < 2) return null;
      // „NM Raw – TAG 10 / PSA 10 Kandidat“ beschreibt zwei mögliche Bewertungen.
      if (notes.length === 2 && /\b(?:raw|ungraded|unbewertet|ungegradet)\b/.test(n) &&
          /\b[a-z]+\s*(?:10|[1-9](?:[.,]5)?)\s*[/&]\s*[a-z]+\s*(?:10|[1-9](?:[.,]5)?)\s+(?:kandidat\w*|candidate\w*|contender\w*)\b/.test(n)) return null;
      return { firm: null, grade: null, unsure: true };
    }
    const occ = [];
    let neg = false;
    for (let i = 0; i < w.length; i++) {
      const t = w[i];
      if (NEG.has(t)) { neg = true; continue; }
      const firm = GRADERS[t];
      // „PORTGAS D. ACE PSA 10“ (Chrome-Test 15.12.: galt als ACE-Slab, Verkauf für 1.228 € fiel heraus): „Ace“ nach „D“/„Portgas“
      // ist die Figur; ein Wort-Grader direkt vor einem anderen Grader („One Piece Ace PSA 10“) ebenso
      if (firm && WORD_GRADERS.has(t) && ((t === 'ace' && /^(d|portgas)$/.test(w[i - 1] || '')) || GRADERS[w[i + 1]])) { neg = false; continue; }
      if (firm) { occ.push({ i, firm, neg }); continue; }
      if (isGrade(t) || GRADE_FILL.has(t)) continue; // Note nach verneintem Grader beendet die Verneinung nicht
      neg = false;
    }
    const gradeAfter = (from) => {
      // F-063 (Chrome, 18.12.) In „PSA AGS 9.5“ gehört die Note nur zum
      // unmittelbar davorstehenden Grader. Die frühere Nennung belegt keine PSA-Note.
      if (GRADERS[w[from + 1]] && isGrade(w[from + 2])) return [];
      const cand = [];
      for (let j = from + 1; j < Math.min(w.length, from + 8); j++) {
        const t = w[j];
        if (isGrade(t)) { cand.push({ g: parseFloat(t), direct: cand.length === 0 && j <= from + 2 }); continue; }
        if (GRADERS[t] || NEG.has(t) || GRADE_FILL.has(t)) continue;
        if (cand.length) break;
        if (j > from + 2) break;
      }
      return cand;
    };
    // echter Grader = erster nicht verneinter; Neben-Grader (TAG, RGS …) zählen nur mit Note direkt dahinter
    let real = null, cand = [];
    for (const o of occ) {
      if (o.neg) continue;
      const c = gradeAfter(o.i);
      if (!MAJOR.has(o.firm) && !(c.length && c[0].direct)) continue;
      real = o; cand = c; break;
    }
    // „PSA 10/CGC10 … CGC 10“: ein Grader, der öfter mit Note direkt dahinter steht, ist der echte
    if (real) {
      const cnt = {};
      for (const o of occ) { if (o.neg) continue; const c = gradeAfter(o.i); if (c.length && c[0].direct) (cnt[o.firm] = cnt[o.firm] || []).push(c); }
      const own = (cnt[real.firm] || []).length;
      // F-058 (Chrome, 18.12.) „PSA One Piece … PSA 10“ hat erst hinten eine Note.
      // Nur eine eindeutige direkte Note desselben, nicht verneinten Graders übernehmen.
      if (!cand.length && own) {
        if (new Set(cnt[real.firm].map(c => c[0].g)).size > 1) return { firm: real.firm, grade: null, unsure: true };
        cand = cnt[real.firm][0];
      }
      // „PSA CGC Pristine 10“ (Chrome-Test 14.12.): erster Grader ohne eigene Note, ein anderer mit Note direkt dahinter → der andere
      const weak = !own && !(cand.length && cand[0].direct);
      const best = Object.entries(cnt).filter(([f, l]) => f !== real.firm && (weak ? l.length >= 1 : l.length >= 2 && l.length > own)).sort((a, b) => b[1].length - a[1].length)[0];
      if (best) { real = occ.find(o => !o.neg && o.firm === best[0]); cand = best[1][0]; }
    }
    const slabWords = /\b(graded|slab|gem\s*mint|pristine)\b/.test(n);
    if (!real) {
      // F-015 (eBay, 17.12.): „Grade 9“ in der Liste, PGS erst in den Artikelmerkmalen.
      const grade = /\bgrade\s*[:.-]?\s*(10|[1-9](?:[.,]5)?)\b(?![.,]\d|\s*[/?])/.exec(n);
      if (grade && !DESC_SPEC_RE.test(n)) return { firm: null, grade: Number(grade[1].replace(',', '.')), unsure: true, note: 'Grader unbekannt' };
      // „GG 10 - NO PSA/BGS“ (Chrome-Test 14.12.): Haupt-Grader nur verneint, aber eine Note im Titel → Slab eines anderen Graders
      if (occ.some(o => o.neg && MAJOR.has(o.firm))) {
        const m = /(?:^|[^\d\/.,#a-z-])(10|[1-9](?:\.5)?)(?![\d\/.,a-z]|\s?\/)/.exec(n.replace(/(\d),(\d)/g, '$1.$2'));
        if (m) return { firm: null, grade: parseFloat(m[1]), unsure: true, note: 'anderer Grader' };
      }
      if (!slabWords) return null;
      const m = /(?:grade|graded card|gem mint|mint)\s*(10|[1-9](?:\.5)?)\b|\b(10|[1-9](?:\.5)?)\s*(?:gem\s*mint|pristine)/.exec(n.replace(/(\d),(\d)/g, '$1.$2'));
      const g = m ? parseFloat(m[1] || m[2]) : null;
      return { firm: null, grade: g, unsure: true, note: 'Grader unbekannt' };
    }
    if (!cand.length) {
      // „Grade 10“, „10 Gem Mint“ irgendwo im Titel
      const m = /(?:grade|gem mint|pristine)\s*(10|[1-9](?:\.5)?)\b|\b(10|[1-9](?:\.5)?)\s*(?:gem\s*mint|pristine)/.exec(n.replace(/(\d),(\d)/g, '$1.$2'));
      // „CGC Pristine“ ohne Zahl ist immer die Pristine 10, „PSA Gem Mint“ immer die PSA 10 (Chrome-Test 14.12.)
      const imp = PRISTINE_RE.test(n) && ['CGC', 'SGC', 'TAG', 'BGS'].includes(real.firm) ? 10 : /\bgem\s*(?:mint|mt)\b/.test(n) && ['PSA', 'CGC'].includes(real.firm) ? 10 : null;
      if (!m && imp) return { firm: real.firm, grade: imp, unsure: false, firms: [...new Set(occ.filter(o => !o.neg).map(o => o.firm))], ...tierFlags(n) };
      if (!m) return slabWords ? { firm: real.firm, grade: null, unsure: true } : null; // nur Stichwort-Spam → als RAW behandeln
      return { firm: real.firm, grade: parseFloat(m[1] || m[2]), unsure: false, firms: [...new Set(occ.filter(o => !o.neg).map(o => o.firm))], ...tierFlags(n) };
    }
    const distinct = [...new Set(cand.map(c => c.g))];
    // F-021 (Archiv, 17.12.): „AOG no PSA 10 BGS CGC 9.5“ belegt keine AOG 10.
    if (!cand[0].direct && distinct.length > 1) return { firm: real.firm, grade: null, unsure: true };
    return {
      firm: real.firm, grade: cand[0].g,
      unsure: false,
      firms: [...new Set(occ.filter(o => !o.neg).map(o => o.firm))],
      ...tierFlags(n),
    };
  }
  // „CGC 10 Deoxys … Pristine 185/172“ (Chrome-Test 14.12.): „Pristine“ irgendwo im Titel einer 10 genügt
  const PRISTINE_RE = /\bpristine\b(?!\s*(?:condition|zustand|cond\b|state|centering|corners|edges|surface|look))/;
  // Codex-Test B-022 (16.12.): Graderetiketten und Teamnamen auch mit Bindestrich ausschließen.
  const GRADE_GOLD = /\b(?:pristine[-\s]*gold|gold[-\s]*(?:label|pristine))\b/g; // Beckett-Etikett (Pristine 10 = goldenes Etikett)
  // Codex-Test B-010 (16.12.): „kein Black Label“ ist kein Aufpreis.
  const tierFlags = n => ({ pristine: PRISTINE_RE.test(n) && !/\b(?:not|no|kein\w*|nicht)\s+pristine\b/.test(n), blackLabel: /\bblack[-\s]*label\b/.test(n.replace(/\b(?:not|no|kein\w*|nicht|ohne)\s+black[-\s]*label\b/g, ' ')), perfect: /\bperfect\s*10\b|\b10\s*perfect\b/.test(n) });
  // Sondernoten (Nutzer 14.12.): CGC/TAG „Pristine 10“ und CGC „Perfect 10“ liegen über „Gem Mint 10“, BGS „Black Label“
  // über der normalen BGS 10 (BGS „Pristine 10“ ist die normale BGS 10, SGC hat wie CGC eine Pristine 10). Schlüssel 10,2/10,3/10,4: eigene Stufe im Filter, beim Ersatzwert „nächste Note“ = die normale 10.
  const TIERS = { CGC: [['perfect', 0.4, 'Perfect'], ['pristine', 0.2, 'Pristine']], TAG: [['pristine', 0.2, 'Pristine']], SGC: [['pristine', 0.2, 'Pristine']], BGS: [['blackLabel', 0.3, 'Black Label']] };
  const tierOf = g => (g && g.grade === 10 && (TIERS[g.firm] || []).find(([f]) => g[f])) || null;
  function gradeKey(g) {
    if (!g || g.grade == null) return null;
    const t = tierOf(g);
    return t ? 10 + t[1] : g.grade;
  }
  function gradeName(firm, key) {
    const t = key > 10 && (TIERS[firm] || []).find(x => 10 + x[1] === key);
    return t ? `${firm} 10 ${t[2]}` : `${firm} ${String(key).replace('.', ',')}`;
  }
  const gradeQuery = g => { const t = tierOf(g); return `${g.firm} ${g.grade}${t ? ' ' + t[2].toLowerCase() : ''}`; };

  // Grader + Note aus der Beschreibung (Kleinanzeigen, Gesamttest 15.12.: „Mega Glurak X ex 013/080“, „Slab CGC 10 Pristine“ stand nur
  // im Text → RAW-Wert 1,71 €). Nur eine eindeutige Angabe, nichts Vermutetes („könnte eine 10 werden“, „zum Graden“, „raw“)
  const DESC_SPEC_RE = /\b(?:k(?:o|oe)nnte\w*|w(?:a|ae)re|w(?:u|ue)rde\w*|vielleicht|eventuell|evtl|m(?:o|oe)glich\w*|potenzial|potential|chance|kandidat\w*|candidate|ungraded|ungegradet|raw|graden|einschicken|einsenden|zum\s+grad\w*|for\s+grading)\b/;
  function gradingFromText(text, title) {
    const n = norm(text || ''), nt = norm(title || '');
    if (!n || DESC_SPEC_RE.test(n) || DESC_SPEC_RE.test(nt) || PSEUDO_RE.test(nt)) return null;
    const g = parseGrading(words(text), n);
    return g && g.firm && g.grade && !g.unsure && (g.firms || []).length === 1 ? g : null;
  }

  // Zustand bei RAW-Karten (eBay-/TCGplayer-Begriffe auf Cardmarket-Stufen abgebildet)
  // Codex-Test B-005 (16.12.): „Lightly Played“ vor dem einfachen „Played“ auswerten.
  const COND = [
    ['PO', /\b(poor|damaged|dmg|beschadigt|knick\w*|crease\w*|wasserschaden)\b/],
    ['PL', /\b(heavily played|heavy played|hp|stark bespielt)\b/],
    ['GD', /\b(moderately played|mp|massig bespielt|good condition|very good|good|gd)\b/],
    ['EX', /\b(lightly played|light played|lp|excellent|leicht bespielt|ex\+|ex\/nm|ex-nm|nm\/ex|nm-ex|nm\s\/\sex)\b/], // „nm/ex“: vorsichtshalber Excellent (Chrome-Test 14.12.)
    ['PL', /\b(played|bespielt)\b/],
    ['NM', /\b(near\s*mint|nm|nm\/m|nm-mt|nm\+|neuwertig|pack\s*fresh|booster\s*frisch|direkt aus (dem )?booster|mint condition|mint)\b/],
  ];
  const COND_FACTOR = { NM: 1.0, EX: 0.85, GD: 0.7, PL: 0.5, PO: 0.3 };
  const COND_LABEL = { NM: 'Near Mint', EX: 'Excellent / leicht bespielt', GD: 'Good / mäßig bespielt', PL: 'Played / stark bespielt', PO: 'Poor / beschädigt' };
  // eBay-Artikelmerkmal „Zustand – Einzelkarte“
  function conditionFromEbay(text) {
    const n = norm(text);
    if (/near mint|nm/.test(n)) return 'NM';
    if (/excellent|leicht/.test(n)) return 'EX';
    if (/\bgood\b|massig|moderately/.test(n)) return 'GD';
    if (/played|bespielt|stark|heavily/.test(n)) return 'PL';
    if (/poor|damaged|beschadigt/.test(n)) return 'PO';
    return null;
  }
  function parseCondition(n) {
    // Codex-Test B-006 (16.12.): 330 HP und HP: 330 sind aufgedruckte Werte.
    n = n.replace(/\/\s*\d{2,3}\b/g, ' # ').replace(/\b(?:\d{2,3}\s*hp|hp\s*:?\s*\d{2,3})\b/g, ' ');
    // Codex-Test B-007 (16.12.): „ohne Knick“ ist keine Beschädigung.
    n = n.replace(/\b(?:ohne|kein\w*|nicht|no|without|not)\s+(?:knick\w*|crease\w*|damag\w*|beschadig\w*|wasserschaden)\b/g, ' ');
    for (const [c, re] of COND) if (re.test(n)) return c; // schlechtester genannter Zustand gewinnt
    return null;
  }

  // F-014 (eBay, 17.12.): Der Produktname nennt weder Spieler noch Kartensprache.
  const SAMURAI_JAPAN = /\b(?:team[-\s]+)?samurai[-\s]+(?:japan|jp|jpn)\b(?:[-\s]+coll(?:ection)?\b)?/i;
  // F-048 (Chrome, 17./18.12.): „Japan Ed.“ ist Teil der Ausgabe, kein Spieler
  // und keine bloße Sprachangabe. „Samurai Japan“ bleibt eine eigene Serie.
  const JAPAN_EDITION = /\b(?:japan(?:ese)?|jpn|jp|japanische)[-\s]+(?:ed(?:ition)?|ausgabe)\b\.?/i;
  // F-057 (Chrome, 18.12.) Messeaufdruck, weder „National Team“ noch der Verein aus Chicago.
  const NATIONAL_CHICAGO = /\b(?:the[-\s]+)?(?:national[-\s]+chicago|chicago[-\s]+national)(?:[-\s]+(?:exklusiv|exclusive))?\b/i;
  // F-027 (Archiv, 17.12.): „Auto PSA-ND SV Elversberg PSA 10“. Der erste Code verdeckte die Note.
  // F-033 (Chrome, 17.12.): Zweiter vollständiger Spielername bei „Ohtani & Sandy Koufax“.
  // F-065 (Chrome, 18.12.) Zwei Fahrer auf derselben Karte, aber nicht „Black / White“.
  const F1 = /\b(?:f(?:ormula|ormel)?\s*1|formula[-\s]+one)\b/i;
  const driverPair = n => F1.test(n) && [...n.matchAll(/\b([a-z]{3,})\s*[/&]\s*([a-z]{3,})\b/g)]
    .some(([, a, b]) => [a,b].every(w => !TOPPS_VOCAB.has(w) && !NO_NAME.has(w) && !TEAM.has(w) &&
      !GRADERS[w] && !COLOR_DE[w] && !TEXTURES.includes(w)));
  const secondPlayer = n => driverPair(n) || /\b[a-z]{2,}\s*&\s*[a-z]{2,}\s+[a-z]{2,}\b/.test(n) &&
    n.split('&').some((part, i) => {
      if (!i) return false;
      const names = part.trim().split(/\s+/).slice(0, 2);
      return names.length === 2 && names.every(w => /^[a-z]{2,}$/.test(w) && !TOPPS_VOCAB.has(w) &&
        !NO_NAME.has(w) && !TEAM.has(w) && !GRADERS[w] && !TEXTURES.includes(w));
    });
  // F-053 (Gegenprobe zum Glurak-Slab, 18.12.) „Auto 10“ ist eine Signaturnote.
  // Eine Verneinung gilt nur für den unmittelbar folgenden Hinweis.
  function hasSignature(n = '') {
    const re = /\b(?:(non|no|not|ohne|nicht|kein(?:e|en)?)[-\s]+)?(?:hand[-\s]*)?(?:auto(?:10|[1-9])?|autograph\w*|autogramm\w*|signed|signiert\w*|signatur(?:e|en|es)?|unterschrift(?:en)?|unterschrieben\w*)\b/g;
    for (const m of n.matchAll(re)) if (!m[1]) return true;
    return false;
  }
  const autoGradeCode = (a, b) => GRADERS[a] && !GRADERS[b] && !GRADE_FILL.has(b) &&
    !/^(?:dna|auth|cert|qual|pop|oc|st|pd|mk|mc|ex|nm|vg|gd|sg|fr|pr)$/.test(b) && !TOPPS_VOCAB.has(b);
  function parse(title, hint) {
    const raw = norm(title);
    const w = words(title);
    const game = detectGame(raw, hint && hint.game);
    // Codex-Test B-033 (16.12.): „Super-Alt-Art“, „Treasure-Cup“ und „Pre Release“.
    // F-022: „3rd ANV“ im Etikett ist wie „3rd Ann.“ ein Jubiläum.
    const n = game === 'onepiece' ? raw.replace(/\b(\d+\s*(?:st|nd|rd|th))[-\s]*anv\b/g, '$1 anniversary')
      .replace(/\b(pre)[- ]+release\b/g, 'prerelease')
      .replace(/\b(red|super|treasure|alt|alternate|standard|comic|one|piece)-(?=[a-z])/g, '$1 ') :
      game === 'pokemon' ? raw.replace(/\b(?:no|non|without|ohne|kein)[-\s]+(?:stamp(?:ed)?|stempel)\b/g, 'unstamped')
        .replace(/\bsvp(?:\s+en)?[\s/-]+(?=\d{3}\b)/g, 'svp ') : raw;
    // F-023: „PSA Magazine“ kann auch auf einer BGS-Karte oder vor einem zweiten „PSA 10“ stehen.
    const gradeText = game === 'onepiece' ? n.replace(OP_MAGAZINE, ' ')
      : game === 'topps' && hasSignature(n) ? norm(String(title).replace(/\b([A-Z]{2,4})[-–]([A-Z]{2,4})\b/g,
        (code, a, b) => autoGradeCode(norm(a), norm(b)) ? ' ' : code)) : n;
    const grading = parseGrading(gradeText === n ? w : words(gradeText), gradeText);
    // F-071 (Chrome, 18.12.) Die ETB kann die Herkunft der einzelnen Promo bezeichnen.
    // Nur diesen Ausdruck entfernen. Weitere Boxen und „sealed“ bleiben Ausschlussgründe.
    const fromEtb = game === 'pokemon' && /\b(?:svp|mep)[-\s/]*\d{2,3}\b/.test(n) &&
      /\b(?:stamp(?:ed)?|gestempelt|stempel)\b/.test(n) && !/\+|\b(?:mit|with|inkl|inklusive|including)\b/.test(n) &&
      ((grading?.firm && grading.grade) || /\bpromo(?:karte)?\b/.test(n));
    const packaging = n.replace(/\b(?:etb|elite\s*trainer\s*box)\b(?=\s*prom)/g, ' ');
    // F-035 (Chrome, 17.12.): Das Graderetikett „OP09 KO“ und die eBay-Merkmale nennen Koreanisch.
    // KO allein kann auch ein Spieleffekt sein. Nur direkt nach dem Set- oder Kartencode lesen.
    // F-068 (lokaler Browser, 18.12.) Nummern wie „#IT-1“ dürfen keine Sprache vortäuschen.
    // Nur für die Sprachprüfung auslassen, die Kartennummer bleibt im Original erhalten.
    const langTitle = game === 'topps' ? String(title).replace(/\b[a-z]{2,4}[-–—]\d{1,3}\b/gi, ' ') : String(title);
    const langText = game === 'topps' ? norm(langTitle).replace(SAMURAI_JAPAN, ' ').replace(JAPAN_EDITION, ' ')
      : game === 'pokemon' ? raw
      : game === 'onepiece' ? n.replace(/\b((?:op|prb|st|eb)[- ]?\d{2}(?:-\d{3})?)\s+ko\b(?![- ](?:effect|effects|effekt|effekte)\b)/g, '$1 korean')
        .replace(/\b(?:from|aus|made in|versand aus)\s+(?:japan|jp|jpn)\b/g, ' ') : n;
    const p = {
      title, n, w, game, langConflict: languageConflict(langTitle, langText),
      lang: detectLang(langText) || (/\bDE\b/.test(langTitle) ? 'de' : /\bIT\b/.test(langTitle) ? 'it' : /\bES\b/.test(langTitle) ? 'es' : /\bEN\b/.test(langTitle) ? 'en' : null), // „DE“/„EN“ nur in Großbuchstaben
      sealed: (SEALED_RE.test(fromEtb ? packaging.replace(/\b(?:etb|elite\s*trainer\s*box)\b/g, ' ') : packaging) || /\s-\s*booster(?:\s*packs?)?\s*$/.test(n))
        && !/\bsealed\s+(?:in|with|mit)\b.{0,25}\bsleeves?\b/.test(n), // „Prize Card … Sealed with T128 sleeves“ (Gesamttest 15.12.)
      fake: FAKE_RE.test(n),
      multi: ACCESSORY_RE.test(n), multiWhy: ACCESSORY_RE.test(n) ? 'Zubehör oder Spielcode' : null, multiWeak: false,
      grading,
      cond: grading ? null : parseCondition(n),
      reverse: !!ballPrint(n) || REVERSE_RE.test(n),
      // auch „1 Edition“, „1. Auflage“, „Erstauflage“ (Chrome-Test 14.12.: deutsche 1st-Edition-Krabby bekam englische Unlimited-Verkäufe)
      // Codex-Test B-011 (16.12.): „1st-Ed“ und „First-Edition“ ebenfalls trennen.
      firstEd: /\b(1st[-\s]*ed\w*|1\.?[-\s]*(?:edition|ed\.?|auflage)|first[-\s]*ed(?:ition)?|erste[-\s]*(?:edition|auflage)|erstauflage)(?![a-z0-9])/.test(n),
      opCode: null, opPromo: null,
    };
    // „Klassische Sammlung“, „Mystery of the Fossils“ … sind Sets, kein Sammelangebot
    // „Cert Auswahl“: dieselbe Karte, Zertifikat wählbar (Chrome-Test 14.12.)
    // Codex-Test B-023 (16.12.): „#22 X-Fractor“ ist eine Karte.
    // F-073 (Härtetest, 18.12.) Nur den Namen ausnehmen, ein weiteres „Bundle“ bleibt erhalten.
    // F-085. „Icognito X 30/105“ hat eine Kartennummer, „2x Icognito“ bleibt eine Menge.
    const lotText = game === 'pokemon' ? n.replace(/\biron[-\s]+bundle\b/g, ' ')
      .replace(/\b(icognito|unown)\s+x(?=\s+\d{1,3}\s*\/\s*\d{2,3}\b)/g,'$1') : n;
    const mm = [...lotText.replace(/\bx[-\s]+fractor\b/g, 'xfractor').replace(MULTI_SETNAMES, ' ').replace(/\bcert\w*\s*(?:auswahl|wahl|choice|choose)\b/g, ' ').matchAll(MULTI_RE)].map(m => m[0].trim());
    if (mm.length) { p.multi = true; p.multiWhy = mm[0]; p.multiWeak = mm.every(x => MULTI_WEAK.test(x)); }
    // F-070 (Chrome, 18.12.) „/99 Green + /150 Blue + Base“ sind mehrere Drucke.
    // „Auto + Patch“, Versand oder Zubehör allein sind kein zweiter Druck.
    if (game === 'topps' && n.includes('+')) {
      const parts = n.split('+').filter(part => toppsSerial(part) ||
        /\b(?:base|basis|refractor|parallel|raywave|wave|speckle|pixel|logofractor)\b/.test(part));
      if (parts.length > 1) {
        p.multi = true; p.multiWeak = false; p.multiWhy = 'mehrere Drucke mit Pluszeichen';
      }
    }
    const pair = GRADE_PAIR.exec(n);
    if (pair && pair[1] !== pair[2]) {
      p.multi = true; p.multiWeak = false; p.multiWhy = 'mehrere mögliche Noten ' + pair[1] + ' / ' + pair[2];
    }
    if (game === 'onepiece') {
      const m = /\b(op|st|eb|prb)\s?-?(\d{2})\s?-\s?(\d{2,3})[a-z]?\b/.exec(n); // auch „OP08-23“ (Chrome-Test 14.12.), „ST13-003L“ (Gesamttest 15.12.)
      if (m) p.opCode = `${m[1].toUpperCase()}${m[2]}-${m[3].padStart(3, '0')}`;
      else { const pm = /\bp\s?-\s?(\d{3})\b/.exec(n); if (pm) p.opCode = `P-${pm[1]}`; else { p.opCode = opSplit(n); p.opSplit = !!p.opCode; } }
      const codes = [...n.matchAll(/\b(?:(?:op|st|eb|prb)\s?-?\d{2}|p)\s?-\s?\d{3}(?=[a-z]?\b)/g)].map(x => x[0].replace(/\s/g, ''));
      if (new Set(codes).size > 1 && !/\d{3}\/\d{3}/.test(n)) { p.multi = true; p.multiWeak = false; p.multiWhy = p.multiWhy || 'mehrere Kartencodes ' + [...new Set(codes)].join(', ').toUpperCase(); }
      // Versionen mit derselben Nummer (iPhone 15.12.: „Ace OP13-119 Super Alternate Art“ bekam Wanted-Poster- und Alt-Art-Verkäufe,
      // „Romance Dawn OP01-024“ bekam PRB-01-Nachdrucke „The Best“). Englische Namen wie bei TCGplayer: Alternate Art = Parallel,
      // Super Alternate Art = Manga / Super Parallel, Red Super Alternate Art = Red Manga, Wanted Poster = eigene Version
      // „Red Parallel“ nur mit Manga/Super/Comic im Titel (rote Leader-Karten: „Luffy Leader Red Parallel“)
      const red = /\bred\s*(?:super\s*(?:alt\w*|parallel|aa)|manga|comic|saa)\b/.test(n) || (/\bred\s*parallel\b/.test(n) && /\b(?:manga|super|comic)\b/.test(n));
      const prbNo = /\bprb\s*-?\s*0?([1-9])\b/.exec(n);
      p.variant = {
        red,
        manga: red || /\bmanga\b|\bsuper\s*(?:parallel|alt\w*|aa)\b|\bsaa\b|\bcomic\s*parallel\b|\bsp\s*manga/.test(n),
        // auch „Alt.Art“ (Chrome-Test 14.12.), japanische Kürzel „SR-P“, „SEC-P“ (= Parallel) und „Alt“/„Alternate“ allein
        // (iPhone 15.12.: „OP07-001 Monkey D. Dragon Alt Leader“ galt als normale Karte, PriceCharting öffnete die normale);
        // „(V.2)“ = Cardmarkets Schreibweise der Parallele (Chrome 15.12.)
        alt: /\b(alt\s*[-.]?\s*art|alternat\w*(?:\s*art)?|alt|aa|parallel|v\.?\s?2)\b|\b(?:sr|sec|uc|r|l|c)-p\b|\b(?:srp|secp)\b/.test(n),
        // Nachdruck im Premium Booster „The Best“ (PRB-01, PRB-02): null = keiner, 0 = ohne Nummer
        prb: prbNo ? +prbNo[1] : /\bpremium\s*booster\b|\bthe\s*best\b/.test(n) ? Number(/\bvol(?:ume)?\.?\s*0?([1-9])\b/.exec(n)?.[1] || 0) : null,
        sp: /\bsp\b|\bspecial\b/.test(n),
        wanted: /\bwanted\b/.test(n),
        tr: /\b(treasure\s*rare|tr)\b/.test(n),
        gold: /\bgold\b/.test(n.replace(GRADE_GOLD, ' ')), // „BGS 10 Pristine Gold“ = Beckett-Etikett, keine Gold-Version
        // Silber-/Gold-Druck (iPhone 16.12.: „Shanks OP09-004 Silver SP“ aus OP13 bekam die normale SP aus OP09)
        silver: /\bsilver\b|\bsilber\b/.test(n),
        // Jubiläums-/Nachdruck-Ausgaben liegen in anderen Sets (Chrome-Test 14.12.: „Zoro OP01-001 Leader Alt Art 25th Anniversary“
        // bekam den Wert der normalen EN-Parallel 565,92 € → Grün −93 %)
        anniv: /\b(?:\d+\s*(?:st|nd|rd|th)\s*ann(?:iv\w*|i)?\b|anniversary|jubil\w*|premium\s*card\s*collection|reprint|nachdruck)\b/.test(n),
      };
    }
    if (game === 'pokemon') {
      const slash = [...n.matchAll(/(?:^|[^a-z0-9])([a-z]{0,3}\d{1,3}[a-z]?)\s*\/\s*([a-z]{0,3}\d{2,3}|[a-z]{1,2}-?p)(?![a-z0-9])/g)]
        .filter(m => !(m[2] === '10' && /^\d+$/.test(m[1]) && +m[1] <= 10) // Notenangabe „9.5/10“, „10/10“
          && !GRADER_START.test(m[1]) && !GRADER_START.test(m[2])); // „PSA 10/CGC10“
      const distinct = new Set(slash.map(m => normId(m[1]) + '/' + m[2]));
      if (distinct.size > 1) { p.multi = true; p.multiWeak = false; p.multiWhy = p.multiWhy || 'mehrere Kartennummern ' + [...distinct].join(', '); }
      // „Complete 10 Set 223-232/193“, „Einzelkarten … 1-128“: Auswahl/Bereich statt einer Karte (Chrome-Test 14.12.)
      const rng = /(?:^|[^a-z0-9])(\d{1,3})\s?-\s?(\d{1,3})\s?\/\s?\d{2,3}(?![0-9])/.exec(n.replace(new RegExp(`\\b(?:${GRADER_WORDS}|ace|beckett)\\s?(?:10|[1-9](?:\\.5)?)\\b`, 'g'), ' '));
      if (rng && +rng[2] > +rng[1]) { p.multi = true; p.multiWeak = false; p.multiWhy = p.multiWhy || 'Nummernbereich ' + rng[1] + '-' + rng[2]; }
      // Codex-Test B-047 (16.12.): Ein einzelner Slab kann unter „Einzelkarten“ gelistet sein.
      if (!slash.length && /\beinzelkarten\b/.test(n) && (!(grading && grading.firm && grading.grade && !grading.unsure) || /\b\d{1,3}\s*-\s*\d{1,3}\b/.test(n))) { p.multi = true; p.multiWeak = false; p.multiWhy = p.multiWhy || 'einzelkarten'; }
    }
    return p;
  }

  // ───────────────────────── Pokémon ─────────────────────────
  const GENERIC = new Set(['ex', 'gx', 'v', 'vmax', 'vstar', 'vunion', 'break', 'prime', 'lv', 'x', 'delta', 'star', 'mega', 'm', 'team', 's', 'of', 'the', 'de', 'der', 'die', 'das', 'von', 'und', 'and', 'trainer', 'energie', 'energy', 'pokemon', 'tag', 'team']);
  const SUFFIX = new Set(['ex', 'gx', 'v', 'vmax', 'vstar']);
  const CODE_STOP = new Set(['ex', 'mew', 'go', 'sc', 'll', 'ds', 'mf', 'mc', 'm', 's', 'pr', 'np', 'bs', 'e', 'v', 'pop', 'cel', 'dp', 'tg', 'gg', 'rc', 'sv', 'svk', 'svp', 'mep', 'dex', 'mega']);
  // Nachdrucke alter Karten mit Originalnummer (Celebrations 2021, 30 Jahre 2026)
  const CLASSIC_RE = /classic\s*coll\w*|clsc\.?\s*coll\w*|klassische\s*(sammlung|kollektion)/;
  // „celeb…“ ohne „Celebi“ (iPhone 14.12.: Celebi 009/185 Vivid Voltage landete bei Shining Celebi aus der Classic Collection)
  const REPRINT_WORD = /\bceleb(?:rations?)?\b|\b25th\b|\b30th\b|\b(25|30)\s*jahre\b/;
  const REPRINT_RE = new RegExp(CLASSIC_RE.source + '|' + REPRINT_WORD.source);
  // F-081 (TCGScout-Gegenprobe, 19.12.) Nummern wie #25 sind kein Jahrgang.
  // „Celebrations“ wird auch für den späteren Druck als Zusatz verwendet.
  function jubilee(n) {
    const old = /\b(?:2021|25th|25\s*jahre)\b/.test(n);
    const current = /\b(?:2026|30th|30\s*jahre)\b/.test(n);
    if (old && current) return 'Konflikt';
    if (current) return '2026';
    return old || /\b(?:celebrations|celeb)\b/.test(n) ? '2021' : null;
  }
  // Gesamtzahlen aus „Nummer/Gesamt“; ohne Notenangaben („9.5/10“) und Grader („10/CGC10“)
  const GRADER_ONLY = new RegExp(`^(${GRADER_WORDS})$`);
  const slashDens = n => [...n.matchAll(/(\d+(?:\.\d)?)[ab]?\s*\/\s*([a-z]{0,3})(\d{2,3})(?![0-9])/g)]
    .filter(m => !GRADER_ONLY.test(m[2]) && !(m[3] === '10' && !m[2] && parseFloat(m[1]) <= 10)).map(m => parseInt(m[3], 10));
  // Nachdruck-Titel: „Classic Collection“ oder „Celebrations/25th/30th“ mit Originalnummer (nicht der Nummer des Hauptsets)
  const isReprintTitle = (n, mainDens) => CLASSIC_RE.test(n) || (REPRINT_WORD.test(n) && slashDens(n).some(d => !mainDens.has(d)));
  const isClassicSet = s => /classic collection/i.test(s.en || '');
  // F-075 (TCGScout, 19.12.) Die 2023er Classic-Decks fehlen im Katalog.
  // Ohne eindeutige Decknummer keine allgemeine Suche nach Jubiläumsdrucken.
  const classicDeck = n => (CLASSIC_RE.test(n) || /\bclassic\b/.test(n)) &&
    (/\b2023\b|\b(?:tcg|trading card game) classic\b(?!\s*coll)/.test(n) || slashDens(n).includes(34));
  const foreignClassic = n => CLASSIC_RE.test(n) && yearsOf(n).some(y=>y>=2020 && y!==2021 && y!==2026);
  const deckNumber = (n,total=34) => {
    const m = /\b(\d{1,3})\s*\/\s*0?3[24]\b/.exec(n);
    return m && +m[1]>0 && +m[1]<=total && cardNums(n).size===1 &&
      slashDens(n).every(d=>d===total) && yearsOf(n).every(y=>y===2023) &&
      !REPRINT_WORD.test(n) ? m[1] : null;
  };
  // F-080 (Titelkontrolle, 19.12.) Eigener Set-Hinweis ohne TCGdex-ID.
  // Gleiche Gesamtzahl allein genügt weder für CP3 noch für TCG Classic.
  const JP_CLASSIC = {id:'tcg-classic-jp',g:'j',en:'Pokemon TCG Classic',o:32,t:32,
    r:'2023',k:[],nws:[['tcg','classic']],codeList:[]};
  // /030 bezeichnet die laufende Nummer des Nachdrucks, /102 usw. die Originalnummer.
  const classicIndex = n => /\b(\d{1,3})\s*\/\s*0?30\b/.exec(n)?.[1];
  const printedPair = n => {
    const m=/\b(\d{1,3})\s*\/\s*(\d{2,3})\b/.exec(n);
    return m && [+m[1],+m[2]];
  };
  const PROMO_SETS = { svp: 'svp', swsh: 'swshp', sm: 'smp', smp: 'smp', xy: 'xyp', xyp: 'xyp', bw: 'bwp', bwp: 'bwp', hgss: 'hgssp', dp: 'dpp', dpp: 'dpp', mep: 'mep' };

  // Japanische Sets, für die TCGdex weder englischen Namen noch Kartenliste hat (14.12.: 80 von 204, darunter beliebte
  // Sets). Mit dem Namen erkennt das Skript „Eevee Heroes“ im Titel; die Karte selbst findet emptySetMatch.
  const JP_SET_EN = { S1a: 'VMAX Rising', S2: 'Rebellion Crash', S2a: 'Explosive Walker', S3: 'Infinity Zone', S3a: 'Legendary Heartbeat',
    S4: 'Amazing Volt Tackle', S4a: 'Shiny Star V', S5a: 'Matchless Fighters', S6a: 'Eevee Heroes', S7R: 'Blue Sky Stream',
    S8a: '25th Anniversary Collection', S10b: 'Pokemon GO', CP3: 'PokeKyun Collection', CP4: 'Premium Champion Pack',
    CP5: 'Mythical & Legendary Dream Shine Collection', CP6: '20th Anniversary', SMP2: 'Detective Pikachu',
    // auch für Sets mit Kartenliste: eindeutige Namen erkennt das Skript im Titel („Shiny Treasure ex“ → SV4a)
    SM2K: 'Islands Await You', SM2L: 'Alolan Moonlight', SM3H: 'To Have Seen the Battle Rainbow', SM3N: 'Darkness that Consumes Light',
    SM3p: 'Shining Legends', SM4A: 'Ultradimensional Beasts', SM4S: 'Awakened Heroes', SM4p: 'GX Battle Boost', SM6: 'Forbidden Light',
    SM6a: 'Dragon Storm', SM6b: 'Champion Road', SM7: 'Charisma of the Wrecked Sky', SM7a: 'Thunderclap Spark', SM7b: 'Fairy Rise',
    SM8: 'Super-Burst Impact', SM8a: 'Dark Order', SM8b: 'GX Ultra Shiny', SM9: 'Tag Bolt', SM9a: 'Night Unison', SM9b: 'Full Metal Wall',
    SM10: 'Double Blaze', SM10a: 'GG End', SM10b: 'Sky Legend', SM11: 'Miracle Twin', SM11a: 'Remix Bout', SM11b: 'Dream League',
    SM12: 'Alter Genesis', SM12a: 'Tag Team GX All Stars', S5R: 'Rapid Strike Master', S5I: 'Single Strike Master', S6K: 'Jet-Black Spirit',
    S6H: 'Silver Lance', S7D: 'Skyscraping Perfection', S8: 'Fusion Arts', S8b: 'VMAX Climax', S9: 'Star Birth', S9a: 'Battle Region',
    S10P: 'Space Juggler', S10D: 'Time Gazer', S10a: 'Dark Phantasma', S11: 'Lost Abyss', S11a: 'Incandescent Arcana', S12: 'Paradigm Trigger',
    S12a: 'VSTAR Universe', SV1a: 'Triplet Beat', SV2P: 'Snow Hazard', SV2D: 'Clay Burst', SV3: 'Ruler of the Black Flame', SV3a: 'Raging Surf',
    SV4K: 'Ancient Roar', SV4M: 'Future Flash', SV4a: 'Shiny Treasure ex', SV5K: 'Wild Force', SV5M: 'Cyber Judge', SV5a: 'Crimson Haze',
    SV6: 'Mask of Change', SV6a: 'Night Wanderer', SV7: 'Stellar Miracle', SV7a: 'Paradise Dragona', SV8: 'Super Electric Breaker',
    SV8a: 'Terastal Festival ex', SV9: 'Battle Partners', SV9a: 'Heat Wave Arena', SV10: 'Glory of Team Rocket', M1L: 'Mega Brave',
    M1S: 'Mega Symphonia', M2: 'Inferno X', M2a: 'Mega Dream ex', M4: 'Ninja Spinner', M5: 'Abyss Eye' };
  // nur zur Anzeige (zu allgemein oder gleichnamig mit einem englischen Set, würde die Erkennung stören)
  const JP_SET_LABEL = { S1H: 'Shield', S1W: 'Sword', SM1S: 'Collection Sun', SM1M: 'Collection Moon', SM5S: 'Ultra Sun', SM5M: 'Ultra Moon',
    SM5p: 'Ultra Force', SV1S: 'Scarlet ex', SV1V: 'Violet ex', SV2a: 'Pokemon Card 151', SV11W: 'White Flare', SV11B: 'Black Bolt',
    'SV-P': 'Scarlet & Violet Promo', 'M-P': 'Mega Promo', M6a: '30th Celebration' };
  // F-002 (iPhone 16.12.): englische Namen der japanischen LEGEND-, BW- und XY-Sets ohne Kartenliste.
  // Nur im japanischen Kontext auswerten. HeartGold & SoulSilver ist auch ein internationales Set.
  const JP_EARLY = {
    L1a: 'HeartGold Collection', L1b: 'SoulSilver Collection', L2: 'Reviving Legends', L3: 'Clash at the Summit',
    BW1a: 'Black Collection', BW1b: 'White Collection', BW2: 'Red Collection', BW3a: 'Psycho Drive', BW3b: 'Hail Blizzard',
    BW4: 'Dark Rush', BW5a: 'Dragon Blast', BW5b: 'Dragon Blade', BW6a: 'Freeze Bolt', BW6b: 'Cold Flare',
    BW7: 'Plasma Gale', BW8b: 'Thunder Knuckle', BW9: 'Megalo Cannon',
    XY1a: 'Collection X', XY1b: 'Collection Y', XY2: 'Wild Blaze', XY3: 'Rising Fist', XY4: 'Phantom Gate',
    XY5a: 'Gaia Volcano', XY5b: 'Tidal Storm', XY6: 'Emerald Break', XY7: 'Bandit Ring', XY8a: 'Blue Shock',
    XY8b: 'Red Flash', XY9: 'Rage of the Broken Heavens', XY10: 'Awakening Psychic King',
    XY11a: 'Fever-Burst Fighter', XY11b: 'Cruel Traitor', CP6: '20th Anniversary',
  };
  const earlyNames = Object.entries(JP_EARLY).map(([id, name]) =>
    [id, ' ' + norm(name).replace(/-/g, ' ').replace(/^(heartgold|soulsilver) collection$/, '$1') + ' ']);
  function earlySets(n) {
    const text = ' ' + n.replace(/\bsoul[- ]*silver\b/g, 'soulsilver').replace(/\bheart[- ]*gold\b/g, 'heartgold')
      .replace(/\bcoll\b/g, 'collection').replace(/[^a-z0-9]+/g, ' ') + ' ';
    return earlyNames.filter(([id, name]) => text.includes(name) || text.includes(' ' + id.toLowerCase() + ' ')).map(([id]) => id);
  }
  // Keine Population, KP, Note oder Zertifikatsnummer als Karte lesen. „023“, „#23“ und „023/070“ sind gleichwertig.
  function jpTitleNumbers(n, withSet) {
    const clean = n.replace(/\b(?:pop(?:ulation)?|lv|level|hp|kp|cert(?:ificate)?|zertifikat)\b[. :#-]*\d+|\b\d+\s*(?:hp|kp)\b/g, ' ')
      .replace(/\b(?:1|2|3)\.?\s*(?:auflage|edition|ed)\b/g, ' ');
    const nums = cardNums(clean);
    for (const m of clean.matchAll(/\b(?:nr|no)\.?\s*(\d{1,3})\b/g)) nums.add(normId(m[1]));
    const rest = clean.replace(/\b\d+\s*\/\s*\d+\b/g, ' ');
    for (const m of rest.matchAll(/\b(\d{2,3})\b/g)) {
      if (/^0\d\d$/.test(m[1]) || (withSet && +m[1] > 10)) nums.add(normId(m[1]));
    }
    return nums;
  }
  function preparePokemon(index) {
    // japanische Promo-Reihen, die TCGdex gar nicht führt („227/S-P“, „SM-P 288“): leere Sets, Karte über emptySetMatch
    for (const [id, en] of [['S-P', 'Sword & Shield Promo'], ['SM-P', 'Sun & Moon Promo'], ['XY-P', 'XY Promo'], ['BW-P', 'BW Promo']])
      if (!index.sets.some(s => s.id === id)) index.sets.push({ id, g: 'j', en, ja: null, codes: [], o: 0, t: 0, r: null, k: [] });
    const db = { sets: index.sets, byCode: new Map(), byId: new Map(), byDen: new Map(), names: [] };
    for (const s of index.sets) {
      if (s.g === 'j' && !s.en && JP_SET_EN[s.id]) s.en = JP_SET_EN[s.id];
      if (s.g === 'j' && !s.label) s.label = s.en || JP_SET_LABEL[s.id] || null;
      s.cardMap = new Map(s.k.map(c => [normId(c[0]), c]));
      // Promo-Sets mit Präfix-Nummern (SM224, XY121, SWSH261) auch über die reine Zahl finden
      for (const c of s.k) { const m = /^([A-Z]+)(\d+)$/.exec(normId(c[0])); if (m && !s.cardMap.has(m[2])) s.cardMap.set(m[2], c); }
      db.byId.set(s.id, s);
      const codes = new Set(s.codes || []);
      if (s.g === 'i' && /\d/.test(s.id)) codes.add(s.id.toLowerCase());
      for (const c of codes) { if (!db.byCode.has(c)) db.byCode.set(c, []); db.byCode.get(c).push(s); }
      s.codeList = [...codes]; s.nws = [];
      for (const d of new Set([s.o, s.t])) { if (!d) continue; if (!db.byDen.has(d)) db.byDen.set(d, []); db.byDen.get(d).push({ s, official: d === s.o }); }
      for (const nm of [s.en, s.de]) {
        if (!nm) continue;
        const nw = words(nm).filter(x => !['pokemon', 'tcg', 'the', 'of'].includes(x));
        if (nw.length && (nw.join('').length >= 4 || /^\d{3}$/.test(nw.join('')))) { db.names.push({ s, nw }); s.nws.push(nw); }
      }
    }
    // Karten ohne deutschen Namen (z. B. Celebrations Classic Collection): häufigsten DE-Namen derselben EN-Karte übernehmen
    const deOf = new Map();
    for (const s of index.sets) if (s.g === 'i') for (const c of s.k) if (c[1] && c[2]) {
      const m = deOf.get(c[1]) || new Map(); m.set(c[2], (m.get(c[2]) || 0) + 1); deOf.set(c[1], m);
    }
    for (const s of index.sets) if (s.g === 'i') for (const c of s.k) if (c[1] && !c[2] && deOf.has(c[1])) c[2] = [...deOf.get(c[1])].sort((a, b) => b[1] - a[1])[0][0];
    db.mainDens = new Set(index.sets.filter(s => s.id === 'cel25' || s.id === '30th').flatMap(s => [s.o, s.t]).filter(Boolean));
    return db;
  }

  // Pokémon-Namen aus dem Katalog (das Wort vor „ex/GX/V/VMAX …“: „Pikachu V“, „Glurak-ex“): erkennt Pokémon-Karten
  // ohne „Pokémon“ im Titel (Whatnot führt auch Sport und Magic). Allgemeine Wörter aus Paradox-Namen zählen nicht.
  const SPECIES_STOP = new Set(['bolt', 'moon', 'fire', 'tail', 'wake', 'tusk', 'long', 'hands', 'leaves', 'thorns', 'mane', 'moth',
    'treads', 'crown', 'boulder', 'valiant', 'bonnet', 'wing', 'shocks', 'jugulis', 'bundle', 'toro', 'king', 'queen', 'star', 'baby']);
  // Verzeichnis: Name → er selbst und sein Gegenstück in der anderen Sprache derselben Karte („electivire“ ↔ „elevoltek“)
  function speciesIndex(db) {
    if (db.species) return db.species;
    const idx = new Map();
    const add = (a, b) => { if (!idx.has(a)) idx.set(a, new Set([a])); if (b) idx.get(a).add(b); };
    for (const s of db.sets) for (const c of s.k) {
      const per = c.slice(1).map(nm => {
        const w = words(nm || ''), out = [];
        for (let i = 1; i < w.length; i++) if (/^(ex|gx|v|vmax|vstar|break|prime|lv)$/.test(w[i]) && w[i - 1].length >= 3 && !/\d/.test(w[i - 1]) && !SPECIES_STOP.has(w[i - 1])) out.push(w[i - 1]);
        return [...new Set(out)];
      }).filter(x => x.length);
      for (const ws of per) for (const w of ws) add(w);
      const one = per.filter(x => x.length === 1).map(x => x[0]); // nur eindeutige Namen verknüpfen
      for (const a of one) for (const b of one) if (a !== b) add(a, b);
      // Codex-Test B-001 (16.12.): Weitere direkt belegte Artnamen wie Farfetch’d, Nidoran♀ und Type: Null.
      if (s.g === 'i') for (const name of c.slice(1, 3)) {
        const key = norm(name);
        if (/^(?:[a-z]+['’][a-z]|[a-z]+[♀♂]|[a-z]+:\s*[a-z]+)$/.test(key)) add(words(key).join(''));
      }
      // japanische Karten tragen den Artnamen aus PokéAPI (EN/DE, ein Wort): so kennt das Verzeichnis auch Pokémon ohne
      // ex/V-Karte („Bulbasaur“, „Wattrel“; iPhone 14.12.)
      if (s.g === 'j' && c[2] && /^[A-Za-zÀ-ÿ'.-]{4,}$/.test(c[2])) {
        const en = words(c[2]).join(''), de = c[3] && /^[A-Za-zÀ-ÿ'.-]{4,}$/.test(c[3]) ? words(c[3]).join('') : null;
        if (!SPECIES_STOP.has(en)) { add(en, de); if (de && de !== en && !SPECIES_STOP.has(de)) add(de, en); }
      }
    }
    return db.species = idx;
  }
  // auch zweiteilige Namen („Ho-Oh“ → „hooh“, „Porygon-Z“, „Chi-Yu“; iPhone 16.12.: „Ethans Ho-Oh ex … PSA 10“ ohne Etikett)
  function pokemonNamed(title, db) {
    // Codex-Test B-046 (16.12.): „Golem Statue“ allein ist kein Kartenangebot.
    if (/\b(?:statue\w*|figur(?:en|e|ine|ines|es)?|plush|plusch\w*)\b/.test(norm(title)) && !cardLike(title, db)) return false;
    const idx = speciesIndex(db), w = words(title);
    return w.some((t, i) => idx.has(t) || (i && idx.has(w[i - 1] + t)));
  }
  // sieht nach einer Karte aus: Nummer („009/185“, „232/SV-P“, „#133“) oder ein Set-Kürzel („MEG“, „s4a“); damit nicht jede
  // „Golem-Statue“ als Pokémon gilt
  function cardLike(title, db) {
    const n = norm(title);
    if (unownNumber(n) !== null) return true;
    return /(?:^|[^a-z0-9])[a-z]{0,3}\d{1,3}\s*\/\s*[a-z]{0,3}[\d-]*[a-z\d]{1,3}(?![a-z0-9])|#\s?\d{1,3}\b/.test(n)
      || words(title).some(t => db.byCode.has(t) && !CODE_STOP.has(t));
  }
  // Pokémon-Namen im Titel, je mit Gegenstück: [["electivire", "elevoltek"], …]
  // Codex-Test B-029 (16.12.): Bei „Ethan’s Ho-Oh“ ist die Art maßgeblich.
  function speciesTokens(w) {
    return new Set([...w, ...w.slice(1).map((t, i) => w[i] + t)]);
  }
  function speciesOf(title, db) {
    const idx = speciesIndex(db);
    return [...speciesTokens(words(title))].filter(t => idx.has(t)).map(t => [...idx.get(t)]);
  }

  function nameScore(names, wset, n) {
    let best = null;
    const nc = n.replace(/[^a-z0-9]/g, ''); // „Wasser-Energie“ ↔ „Wasserenergie“
    for (const name of names) {
      if (!name) continue;
      let nw = words(name).filter(x => x.length > 1 && !GENERIC.has(x));
      if (!nw.length) nw = words(name);
      if (!nw.length) continue;
      const hit = nw.filter(x => wset.has(x) || (x.length >= 4 && nc.includes(x))).length / nw.length;
      if (best === null || hit > best) best = hit;
    }
    return best;
  }

  // F-079 (TCGScout, 19.12.) words() zerlegt nur lateinische Namen.
  // Japanischen Kartennamen und Set als vollständige, getrennte Angaben prüfen.
  function japanesePrint(n, name, set) {
    if (!name || !set || !/[\u3040-\u30ff\u3400-\u9fff]/.test(name)) return false;
    const text=' '+n.replace(/[\s|・【】()[\]]+/g,' ')+' ';
    return text.includes(' '+norm(name)+' ') && text.includes(' '+norm(set)+' ');
  }

  // Set-Merkmale für den Verkaufsfilter. Für fremde Sets nur eindeutige: keine Ären-Namen („Sword & Shield“ steht auch bei
  // Evolving Skies im Titel), keine reinen Zahlen („151“), keine mehrdeutigen Kürzel („mew“, „pre“ …)
  const ERA_SET = new Set(['Base Set', 'Grundset', 'Sword & Shield', 'Schwert & Schild', 'Scarlet & Violet', 'Karmesin & Purpur', 'Sun & Moon',
    'Sonne & Mond', 'Black & White', 'Schwarz & Weiß', 'Diamond & Pearl', 'Diamant & Perl', 'HeartGold SoulSilver', 'Mega Evolution',
    'Mega-Entwicklung', 'Evolution', 'Evolutions', 'Entwicklungen'].map(x => words(x).join(' ')));
  const PROMO_SET_RE = /(^|-)p$|promo/i;
  const JP_PROMO_RE = /(?:^|[^a-z0-9])(?:s|sm|xy|bw|dp|sv|m)\s?-\s?p(?![a-z0-9])/; // japanische Promo-Kürzel („261/SV-P“, „S-P 227“)
  function setTags(s, strict) {
    const nws = (s.nws || []).filter(nw => !strict || (!ERA_SET.has(nw.join(' ')) && !/^\d+$/.test(nw.join(''))));
    const codes = (s.codeList || []).filter(c => !strict || (c.length >= 3 && !CODE_STOP.has(c)));
    return { id: s.id, year: +(s.r || '').slice(0, 4) || null, promo: PROMO_SET_RE.test(s.id) || PROMO_SET_RE.test(s.en || ''), nws, codes };
  }
  // F-054 (Chrome, 18.12.) Glurak 151 mit „Pikachu“ und „Drachenwandel“ in den
  // Merkmalen. Nur bekannte Namen bzw. eindeutige Sets prüfen, keine Ären oder Sammelbegriffe.
  function pokemonIdentityConflict(p, match, db, info) {
    if (!info || (!info.cardName && !info.edition)) return false;
    const card = match?.ok && !match.unsure && match.card;
    if (info.cardName && !/[,;|/]/.test(info.cardName)) {
      const named = speciesOf(info.cardName, db);
      const expected = card ? speciesOf(card.en || card.de || card.name, db) : p.species;
      if (named.length === 1 && expected.length && !expected.some(group => group.some(t => named[0].includes(t)))) return true;
    }
    if (!info.edition || !card || !match.set || match.noCatalog) return false;
    const key = words(info.edition).join(' ');
    if (!key || ERA_SET.has(key)) return false;
    const sets = db.sets.filter(s => s.g === match.set.g && s.nws.some(nw => nw.join(' ') === key));
    return sets.length === 1 && sets[0].id !== match.set.id;
  }
  // F-082 (TCGScout, 20.12.) Nummern wie 50a und XY67a sind eigene Drucke.
  // Japanische Setcodes wie S12a und SV1a sind keine solchen Nummern.
  function printNumbers(n) {
    const prints = new Set([...n.matchAll(/\b(?:xy[ -]?)?(\d{1,3}[ab])\b/g)].map(m => normId(m[1])));
    // Zwei Varianten in einem Titel („77a 77“) widersprechen der Einzelkarte.
    if (prints.size === 1) {
      const base = [...prints][0].slice(0, -1);
      if ([...n.matchAll(/\b(?:xy)?(\d{1,3})\b/g)].some(m => normId(m[1]) === base)) prints.add(base);
    }
    return prints;
  }
  // F-084 (20.12.) In EX Verborgene Mächte ist das Zeichen die Nummer.
  // null = kein Hinweis auf diese Reihe, '' = Reihe erkennbar, Nummer unklar.
  function unownNumber(n) {
    if (!/\b(?:icognito|unown)\b/.test(n)) return null;
    const set = /\b(?:unseen[- ]+forces|verborgene[- ]+mae?chte|exu)\b/.test(n);
    const text = n.replace(/%3f/g, '?');
    const pair = /(?:^|[\s#(\[-])([a-z!?])\s*\/\s*0?28\b/g;
    const ids = new Set([...text.matchAll(pair)].map(m=>m[1]));
    if (!set && !ids.size) return null;
    const rest = text.replace(pair, ' ').replace(/\bpop(?:ulation)?\s*:?\s*\d+/g, ' ')
      .replace(new RegExp('\\b'+GR+'\\s*(?:(?:gem|mint|mt|grade|pristine)\\s+)*(?:10|[1-9](?:[.,]5)?)\\b','g'),' ');
    if (cardNums(n).size || yearsOf(n).some(y=>y!==2005 && y!==2006) ||
        /\b(?:\d{1,3}|vstar|promo|deck|swsh|hgss|neo)\b/.test(rest) ||
        /(?:^|[\s#(\[-])[a-z!?]\s*\/\s*(?!0?28\b)\S/.test(text)) return '';
    // Ein Satzzeichen am Namen oder Titelende ist keine verlässliche Nummer.
    // Als eigenes Feld im vollständigen Katalogtitel ist es eindeutig.
    for (const m of text.matchAll(/\b(?:icognito|unown)[ -]+([a-z])(?![a-z0-9])/g)) ids.add(m[1]);
    for (const m of text.matchAll(/(?:#\s*([a-z!?])(?![a-z0-9])|[\[(]\s*([a-z!?])\s*[\])])/g)) ids.add(m[1]||m[2]);
    const full = /\b(?:icognito|unown)\s+([!?])\s+(?:ex verborgene mae?chte icognito|(?:ex )?unseen forces unown collection)\b/.exec(text);
    if (full) ids.add(full[1]);
    if (/\b(?:icognito|unown)\s+%3f\b/.test(n)) ids.add('?');
    if (ids.size !== 1) return '';
    const id = [...ids][0];
    if ([...text.matchAll(/\b([a-z])\b/g)].some(m=>m[1]!==id) ||
        /(?:^|\s)[a-z!?](?:\s*\/\s*0?28)?\s*(?:[+&,]|und\b|and\b|[-/])\s*[a-z!?](?![a-z0-9])/.test(text)) return '';
    return id==='?' ? '%3F' : id.toUpperCase();
  }
  // Andere Icognito-Reihen aus demselben Katalog ausschließen. Nur eine
  // flüchtige Referenz für den Verkaufsvergleich, kein Katalog im Cache.
  function unownConflict(p, db) {
    if (speciesOf(p.title,db).some(gr=>!gr.includes('unown'))) return true;
    const phrase = ' '+p.w.join(' ')+' ';
    return db.names.some(({s,nw}) => s.g==='i' && s.id!=='exu' && phrase.includes(' '+nw.join(' ')+' ') &&
      s.k.some(c=>/^unown\b/i.test(c[1])));
  }
  // F-085. Bei nummerierten Drucken darf der Buchstabe fehlen, aber nicht
  // dem Katalognamen widersprechen. Auch „Unown [X]“ ist eine Namensform.
  function wrongUnownLetter(n, name) {
    const expected = /^Unown \[?([a-z!?])\]?$/i.exec(name || '');
    if (!expected) return false;
    return [...n.matchAll(/\b(?:icognito|unown)[ -]+\[?([a-z!?])\]?(?![a-z0-9])/g)]
      .some(m=>m[1]!==expected[1].toLowerCase());
  }
  function matchPokemon(p, db) {
    // F-076 (TCGScout, 19.12.) Der Nenner in 97/146 XY ist keine zweite
    // Kartennummer. Die Position für den Kürzelabgleich behalten. Die Auswertung
    // von Nummer/Gesamt und Setnamen liest weiterhin den vollständigen Titel.
    const n = p.n;
    const localText = n.replace(/(\b[a-z]{0,3}\d{1,3}[a-z]?\s*\/\s*)(?:\d{2,3}|(?:tg|gg|sv|rc)\d{2,3})\b/g,'$1nenner');
    const w = localText===n ? p.w : words(localText);
    const wset = new Set(p.w);
    const group = p.lang === 'ja' ? 'j' : (p.lang === 'de' || p.lang === 'en' || p.lang === 'fr' || p.lang === 'it') ? 'i' : null;
    if (p.lang === 'zh' || p.lang === 'ko' || p.lang === 'es' || p.lang === 'id') return { ok: false, reason: 'Sprache wird nicht unterstützt (' + p.lang + ')' };
    const okGroup = s => !group || s.g === group;
    const symbol = unownNumber(n);
    if (symbol !== null) {
      if (!symbol || group==='j' || p.firstEd || !db.byId.get('exu')?.cardMap.has(symbol) ||
          unownConflict(p,db)) return {ok:false,conflict:true};
      Object.defineProperty(p,'unownConflict',{value:q=>unownConflict(q,db),configurable:true});
    }
    if (group==='j' && classicDeck(n) && deckNumber(n,32) && !/\bcp3\b/.test(n) &&
        p.species?.length && /\b(?:tcg|trading card game) classic\b/.test(n)) {
      return emptySetMatch(p,db,[],new Set([JP_CLASSIC]),okGroup,deckNumber(n,32).padStart(3,'0'));
    }
    if (classicDeck(n)) return deckNumber(n)
      ? {ok:false,reason:'TCG Classic ohne Katalogeintrag'}
      : {ok:false,conflict:true};
    if (foreignClassic(n)) return {ok:false,conflict:true};

    // F-008 (Chrome, 16.12.): S8a-P ist ein eigener Promodruck. Das Wort „s8a“ allein
    // würde sonst beim Hauptset /028 landen. Keine künstliche TCGdex-ID erzeugen.
    const packCode = PACK_CODE.test(n);
    const packCandidate = group === 'j' && (anniversaryJP(n) || slashDens(n).includes(25));
    if (packCandidate || (!group && packCode)) {
      const ids = jpTitleNumbers(n, true);
      const id = [...ids][0];
      const species = p.species || speciesOf(n, db);
      const expected = PACK_SPECIES[id];
      const named = expected && species.some(names => names.includes(expected));
      const packHint = isAnniversaryPack(n) || (named && !JP_PROMO_RE.test(n) &&
        (slashDens(n).includes(25) || (!slashDens(n).length && !/\bs8a\b/.test(n))));
      if (packHint) {
        if (ids.size > 1 || (id && !(+id >= 1 && +id <= 25)) || slashDens(n).some(d => d !== 25) ||
            (expected && species.length && !named) || wrongPackYear(n) || JP_PROMO_RE.test(n) ||
            [...jpCodes(n)].some(c => c !== 's8a')) return { ok: false, conflict: true };
        if (!id) return { ok: false, reason: 'keine Kartennummer im Set erkannt' };
        return emptySetMatch(p, db, [], new Set([JP_PACK]), okGroup, id.padStart(3, '0')) ||
          { ok: false, reason: 'Kartenname fehlt' };
      }
    }
    // F-002: Ein eindeutiger japanischer Setname hat Vorrang vor zufälligen Treffern über „/070“.
    if (group === 'j' || (!group && p.firstEd && /\b20(?:0\d|1\d)\b/.test(n))) {
      const ids = earlySets(n);
      const set = db.byId.get(ids[0]);
      if (set && !set.k.length) {
        const nums = jpTitleNumbers(n, true);
        if (ids.length > 1 || nums.size > 1 || slashDens(n).some(d => d !== set.o) ||
            [...jpCodes(n)].some(c => !set.id.toLowerCase().startsWith(c))) return { ok: false, conflict: true };
        if (nums.size) {
          const num = [...nums][0];
          const raw = w.find(x => /^\d{1,3}$/.test(x) && normId(x) === num) || num;
          return emptySetMatch(p, db, [], new Set([set]), okGroup, raw);
        }
        return { ok: false, reason: 'keine Kartennummer im Set erkannt' };
      }
    }
    // Zahl, die selbst der Set-Name ist („Mew 151“, „Evoli … 151“), ist keine Kartennummer (Chrome-Test 14.12.: „Evoli Reverse
    // Holo (Mew 151)“ wurde zu Mew ex 151/165). Ausnahmen: Zahl steht zweimal im Titel, oder die einzige Pokémon-Art im Titel
    // ist genau die Karte mit dieser Nummer („Mew ex 151“)
    const sp1 = (p.species || []).length === 1 ? p.species[0] : null;
    const isSetNum = (x, sets) => w.filter(y => y === x).length < 2 && db.names.some(e => sets.includes(e.s) && e.nw.includes(x)) &&
      !(sp1 && sets.some(s => { const c = s.k.find(k => normId(k[0]) === normId(x)); return c && sp1.some(t => words(c.slice(1).join(' ')).includes(t)); }));
    // Set-Namen im Titel („Stellarkrone“, „151“, „Paldean Fates“ …)
    const nameSets = new Set();
    const named = db.names.filter(({ s, nw }) => okGroup(s) && nw.every(x => wset.has(x)));
    // längerer Set-Name als zusammenhängende Wortfolge im Titel schlägt den kürzeren („Base Set 2“ ist nicht auch „Base Set“,
    // Chrome-Stichprobe 15.12.: Squirtle Base Set 2 → „Grundset/Base Set 2“ mit #63 und #93)
    const phrase = ` ${p.w.join(' ')} `, inTitle = nw => phrase.includes(` ${nw.join(' ')} `);
    for (const { s, nw } of named)
      if (!named.some(o => o.s !== s && o.nw.length > nw.length && nw.every(x => o.nw.includes(x)) && inTitle(o.nw))) nameSets.add(s);
    // Set-Kürzel im Titel („sm11b“, „s12a“, „POR“, „PAF“ …)
    const codeHits = [];
    w.forEach((t, i) => {
      const sets = db.byCode.get(t);
      if (!sets) return;
      // „Glurak ex 006“: „ex“/„v“ hinter einem Pokémon-Namen ist der Kartenzusatz, nicht das Kürzel von Expedition (EX)
      // (Test 14.12.: wurde zu Expedition #6 Glurak statt 151 Glurak-ex)
      if ((t === 'ex' || t === 'v') && i > 0 && (p.species || []).some(g => g.includes(w[i - 1]))) return;
      const num = x => x && /^\d{1,3}$/.test(x) && !isSetNum(x, sets); // „Mew 151“: Kürzel MEW + Set „151“
      const adjNum = num(w[i + 1]) ? w[i + 1] : num(w[i - 1]) ? w[i - 1] : null;
      if (CODE_STOP.has(t) && !adjNum) return;
      codeHits.push({ code: t, sets: sets.filter(okGroup), adjNum });
    });

    const refs = [];
    if (symbol) refs.push({ local:symbol, sets:[{s:db.byId.get('exu'),base:50}], kind:'zeichen/28' });
    for (const m of n.matchAll(/(?:^|[^a-z0-9])([a-z]{0,3}\d{1,3}[a-z]?)\s*\/\s*([a-z]{0,3}\d{2,3}|[a-z]{1,2}-?p)(?![a-z0-9])/g)) {
      const den = m[2];
      if (/^\d+$/.test(den)) {
        const d = parseInt(den, 10);
        refs.push({ local: m[1], sets: (db.byDen.get(d) || []).filter(x => okGroup(x.s)).map(x => ({ s: x.s, base: x.official ? 40 : 35 })), kind: 'nummer/gesamt' });
        if (/[a-z]/.test(m[1])) refs.push({ local: m[1], sets: db.sets.filter(okGroup).filter(s => s.cardMap.has(normId(m[1]))).map(s => ({ s, base: 30 })), kind: 'sondernummer' });
      } else if (/\d/.test(den)) {
        const [, pre, dd] = /^([a-z]{1,3})(\d{2,3})$/.exec(den);
        const d = parseInt(dd, 10), P = pre.toUpperCase();
        const sets = db.sets.filter(okGroup).filter(s => s.cardMap.has(normId(m[1])));
        refs.push({ local: m[1], sets: sets.map(s => {
          const cnt = s.k.filter(c => new RegExp(`^${P}\\d`, 'i').test(c[0])).length;
          return { s, base: cnt === d || s.o === d || s.t === d ? 40 : 30 };
        }), kind: 'sondernummer/gesamt' });
      } else {
        const id = den.replace('-', '').toUpperCase() === 'SVP' ? 'SV-P' : den.toUpperCase().replace(/^([A-Z]+)-?P$/, '$1-P');
        const s = db.byId.get(id);
        if (s) refs.push({ local: m[1], sets: [{ s, base: 45 }], kind: 'promo' });
      }
    }
    for (const m of n.matchAll(/(?:^|[^a-z0-9])(svp|swsh|smp?|xyp?|bwp?|hgss|dpp?|mep)\s?-?\s?(\d{1,3}[ab]?)(?![a-z0-9])/g)) {
      const s = db.byId.get(PROMO_SETS[m[1]]);
      if (s && okGroup(s)) refs.push({ local: m[2], alt: m[1].replace(/p$/, '').toUpperCase() + m[2], sets: [{ s, base: 45 }], kind: 'promo' });
    }
    // japanische Promos mit der Nummer dahinter („[SV-P 261]“, „M-P 020“), gleichwertig zu „261/SV-P“ (Whatnot, 14.12.)
    for (const m of n.matchAll(/(?:^|[^a-z0-9])(sv|m|sm|xy|bw|s)-p\s?#?(\d{1,3})(?![0-9])/g)) {
      const s = db.byId.get(m[1].toUpperCase() + '-P');
      if (s) refs.push({ local: m[2], sets: [{ s, base: 45 }], kind: 'promo' });
    }
    for (const h of codeHits) if (h.adjNum) refs.push({ local: h.adjNum, sets: h.sets.map(s => ({ s, base: 45 })), kind: 'kürzel+nummer' });
    const loose = [...n.matchAll(/(?:#\s?|\bno\.?\s?|nr\.?\s?)(\d{1,3})\b/g)].map(m => m[1])
      .concat([...localText.matchAll(/(?:^|\s)(0\d{1,2})(?=\s|$)/g)].map(m => m[1]));
    const promoWord = /\bpromo/.test(n);
    for (const num of new Set(loose)) {
      for (const h of codeHits) refs.push({ local: num, sets: h.sets.map(s => ({ s, base: 40 })), kind: 'kürzel+#' });
      if (nameSets.size) refs.push({ local: num, sets: [...nameSets].map(s => ({ s, base: 35 })), kind: 'setname+#' });
      // Codex-Test B-013 (16.12.): Bei WOTC keine modernen Promo-Reihen als Ersatz wählen.
      const vintage = /\b(?:wotc|wizards(?: of the coast)?)\b/.test(n);
      if (promoWord) for (const id of vintage ? ['basep'] : ['svp', 'mep', 'SV-P']) { const s = db.byId.get(id); if (s && okGroup(s)) refs.push({ local: num, sets: [{ s, base: 25 }], kind: 'promo?' }); }
    }
    // nackte Zahl + Set-Name („Glurak VSTAR 174 … Brilliant Stars“), nicht die Note hinter dem Grader
    if (nameSets.size) w.forEach((t, i) => {
      if (isSetNum(t, [...nameSets])) return;
      if (/^\d{1,3}[ab]?$/.test(t) && !(i > 0 && (GRADERS[w[i - 1]] || GRADE_FILL.has(w[i - 1])))) refs.push({ local: t, sets: [...nameSets].map(s => ({ s, base: 30 })), kind: 'setname+zahl' });
    });
    // Sondernummer ohne Nenner („#SV107“, „TG03“, „GG44“, „RC5“)
    for (const t of new Set(w)) {
      if (!/^[a-z]{1,4}\d{1,3}$/.test(t) || db.byCode.has(t)) continue;
      const sets = db.sets.filter(okGroup).filter(s => s.k.some(c => normId(c[0]) === normId(t)));
      if (sets.length && sets.length <= 12) refs.push({ local: t, sets: sets.map(s => ({ s, base: 30 })), kind: 'sondernummer' });
    }

    // „Classic Collection“: Nachdruck mit Originalnummer → Karte über den Namen im Nachdruck-Set suchen
    // F-078 (TCGScout, 19.12.) Ohne Nummer nur bei eindeutigem Namen,
    // expliziter Sprache und ohne konkurrierende Karte im Hauptset.
    if (p.lang==='de' && sp1 && /\b(?:30th\s+celebration|30\s+jahre)\b/.test(n) &&
        !/[#\/]/.test(n) && w.every((x,i)=>sp1.includes(x) ||
          /^(?:30th|celebration|30|jahre|2026|pokemon|tcg|karte|de|deutsch|german|holo|nm|raw)$/.test(x) ||
          (p.grading && (GRADERS[x] || GRADE_FILL.has(x) || (isGrade(x) && GRADERS[w[i-1]]))))) {
      const main=db.byId.get('30th'), sub=db.byId.get('30th-c');
      const same=c=>words(c.slice(1,3).join(' ')).some(x=>sp1.includes(x));
      const hits=sub?.k.filter(same);
      if (main?.k.length && hits?.length===1 && !main.k.some(same) &&
          hits[0].slice(1,3).some(name=>name && wset.has(norm(name))))
        refs.push({local:hits[0][0],sets:[{s:sub,base:55}],kind:'eindeutiger Jubiläumsdruck'});
    }
    const classic = isReprintTitle(n, db.mainDens);
    const index30 = classic && group !== 'j' && classicIndex(n);
    let classicRefs = 0;
    if (classic) {
      const year = jubilee(n);
      if (year==='Konflikt' || (index30 && year==='2021')) return {ok:false,conflict:true};
      for (const s of db.sets.filter(s => okGroup(s) && isClassicSet(s))) {
        const is30 = (s.r || '') >= '2026';
        const pref = year ? (year==='2026')===is30 : null;
        if (pref === false) continue;
        for (const c of s.k) if (nameScore([c[1], c[2]], wset, n) >= 0.5) { refs.push({ local: c[0], sets: [{ s, base: 55 + (pref === null && is30 ? 2 : 0) }], kind: 'classic collection' }); classicRefs++; }
      }
    }

    // F-077 (TCGScout, 19.12.) Die Originalnummer kann zu mehreren Sets
    // gehören. Nur bei bekanntem Widerspruch in allen diesen Sets sperren.
    const pair = classicRefs && !index30 && printedPair(n);
    if (pair && !db.mainDens.has(pair[1])) {
      const originals = (db.byDen.get(pair[1]) || [])
        .filter(({s})=>s.g==='i' && !isClassicSet(s))
        .map(({s})=>s.cardMap.get(String(pair[0]))).filter(Boolean);
      if (originals.length && !originals.some(c=>nameScore([c[1],c[2]],wset,n)>=0.5))
        return {ok:false,conflict:true};
    }
    const cands = [];
    for (const r of refs) {
      for (const { s, base } of r.sets) {
        const c = s.cardMap.get(normId(r.local)) || (r.alt && s.cardMap.get(normId(r.alt)));
        if (!c) continue;
        if (index30 && (!isClassicSet(s) || s.o!==30 || normId(c[0])!==normId(index30))) continue;
        const names = s.g === 'i' ? [c[1], c[2]] : [c[2], c[3]];
        // F-076. Vollständiges Promo-Set mit Nummer/Gesamt oder explizites
        // Promo-Kürzel mit Nummer. Ein Motivzusatz („with …“) darf fehlen.
        const shortPromo = s.g==='i' && /black star promos/i.test(s.en) &&
          ((r.kind==='nummer/gesamt' && nameSets.has(s)) || (r.kind==='promo' && promoWord)) &&
          sp1 && words(c[1])[1]==='with' && sp1.includes(words(c[1])[0]);
        const jaPrint = s.g==='j' && r.kind==='nummer/gesamt' && s.o && slashDens(n).includes(s.o) &&
          !sp1 && japanesePrint(n,c[1],s.label || s.ja);
        const ns = shortPromo || jaPrint ? 1 : nameScore(names, wset, n);
        let score = base + (ns === null ? 15 : ns * 45);
        // Kartenzusatz (ex, GX, V, VMAX, VSTAR) muss zum Titel passen (Test 14.12.: „Glurak ex 006/165“ landete bei
        // Expedition #6 Glurak, beide Sets haben 165 Karten). „EX“ ohne Zusatz in der Karte nicht bestrafen (Zustand „EX“, EX-Ära)
        const suf = words(names.filter(Boolean).join(' ')).filter(x => SUFFIX.has(x));
        if (suf.length) score += suf.some(x => wset.has(x)) ? 8 : -6;
        if (nameSets.has(s)) score += 10;
        if (codeHits.some(h => h.sets.includes(s))) score += 8;
        if (group && s.g === group) score += 5;
        if (classicRefs && !isClassicSet(s)) score -= 20;
        cands.push({ s, c, score, ns, base, kind: r.kind });
      }
    }
    const seen = new Map();
    for (const c of cands) { const k = c.s.id + '|' + c.c[0]; if (!seen.has(k) || seen.get(k).score < c.score) seen.set(k, c); }
    const list = [...seen.values()].sort((a, b) => b.score - a.score);
    const best = list[0];
    if (best?.s.g==='i' && wrongUnownLetter(n,best.c[1])) return {ok:false,conflict:true};
    if (best && best.s.g === 'i' && /\d[ab]\b/.test(n)) {
      const prints = printNumbers(n);
      if (prints.size) {
        const id = normId(best.c[0]), num = id.replace(/^[A-Z]+/, '');
        if (prints.size !== 1 || !prints.has(num) ||
            [...cardNums(n)].some(x => x !== id && x !== num) ||
            slashDens(n).some(d => d !== best.s.o && d !== best.s.t))
          return {ok:false,conflict:true};
      }
    }
    if (!best) return emptySetMatch(p, db, codeHits, nameSets, okGroup) || { ok: false, reason: 'keine Kartennummer/Set erkannt', setHint: setHintFor(p, db, nameSets, okGroup) };
    // Japanische Trainerkarten haben keinen übersetzbaren Namen → nur Set + Nummer, dann als „unsicher“
    const trainerJa = best.ns === null && best.base >= 40 && !list.some(x => x !== best && x.ns >= 0.5);
    const accept = best.ns === null ? trainerJa : (best.score >= 70 && best.ns >= 0.5);
    // Kürzel nennt ein japanisches Set ohne Kartenliste, der Treffer liegt aber woanders (oder ist unsicher) → dort suchen
    // (14.12.: „Rayquaza VMAX 088/067 S7R“ landete über die 067 in S10P)
    const emptyCode = codeHits.filter(h => (db.byCode.get(h.code) || []).some(s => s.g === 'j' && !s.k.length));
    if (emptyCode.length && (!accept || !codeHits.some(h => h.sets.includes(best.s)))) {
      const e = emptySetMatch(p, db, codeHits, nameSets, okGroup);
      if (e) return e;
    }
    // Codex-Test B-014 (16.12.): Auch ein starker Namenstreffer erklärt keinen Widerspruch im Druck.
    const codes = jpCodes(n);
    const conflict = best.s.g === 'j' && accept && !PROMO_SET_RE.test(best.s.id) &&
      ((codes.size && ![...codes].some(x => (db.byCode.get(x) || []).includes(best.s)) &&
        [...codes].some(x => (db.byCode.get(x) || []).some(s => s.g === 'j'))) ||
       (best.s.o && slashDens(n).some(d => d !== best.s.o && d !== best.s.t)));
    const second = list.find(x => x !== best && x.c[1] !== best.c[1]);
    // Sets mit gleichnamiger Karte unter derselben Nummer (Pikachu #27 gibt es in 5 Sets): ihre Namen/Kürzel und das Jahr
    // helfen dem Verkaufsfilter, fremde Sets auszusortieren (Nutzer 14.12.: „Set-Prüfung bitte prüfen“)
    const enOf = (s, c) => ((s.g === 'i' ? c[1] : c[2]) || '').toLowerCase();
    const bestEn = enOf(best.s, best.c), numKey = normId(best.c[0]);
    const rivals = bestEn ? db.sets.filter(s => s !== best.s && s.g === best.s.g && !isClassicSet(s))
      .filter(s => { const c = s.cardMap.get(numKey); return c && enOf(s, c) === bestEn; }) : [];
    return {
      ok: accept,
      conflict: !!conflict, unsure: !!conflict || !!(second && best.score - second.score < 8) || (accept && best.ns === null),
      reason: accept ? null : 'Treffer zu unsicher',
      set: { id: best.s.id, name: best.s.de || best.s.en || best.s.label || best.s.ja, en: best.s.en || null, g: best.s.g, total: best.s.o, totalAll: best.s.t, released: best.s.r || null, classic: isClassicSet(best.s) },
      mainDens: [...db.mainDens],
      card: { localId: best.c[0], name: best.s.g === 'i' ? (p.lang === 'de' && best.c[2] ? best.c[2] : best.c[1]) : (best.c[2] || best.c[1]), en: best.s.g === 'i' ? best.c[1] : best.c[2], de: best.s.g === 'i' ? best.c[2] : best.c[3], ja: best.s.g === 'j' ? best.c[1] : null },
      setTags: setTags(best.s, false), rivals: rivals.map(s => setTags(s, true)),
      jpOnly: best.s.g === 'j' && !list.some(x => x.s.g === 'i' && x.score >= best.score - 10), // kein ähnlich guter Treffer außerhalb Japans
      tcgdexId: `${best.s.id}-${best.c[0]}`,
      tcgdexLang: best.s.g === 'j' ? 'ja' : 'en',
      score: Math.round(best.score), via: best.kind,
      alternatives: list.slice(1, 4).map(x => `${x.s.id}-${x.c[0]} ${x.c[1]} (${Math.round(x.score)})`),
    };
  }

  // Japanische Sets ohne Kartenliste (14.12.): Set über Kürzel („s6a“), Set-Namen („Eevee Heroes“) oder Nummer/Gesamt
  // („095/069“), Karte über die Nummer und den Pokémon-Namen aus dem Titel. Kein Katalogeintrag → kein Cardmarket-Preis,
  // nur eBay-Verkäufe; der Verkaufsfilter prüft dann Name + Nummer + Sprache wie sonst auch.
  const RARITY_WORDS = new Set(['sar', 'sr', 'ar', 'chr', 'csr', 'ur', 'hr', 'ssr', 'rr', 'rrr', 'sa', 'alt', 'art', 'full', 'rare', 'secret', 'holo',
    'promo', 'slab', 'graded', 'gem', 'mint', 'card', 'cards', 'karte', 'karten', 'tcg', 'pokemon', 'japanese', 'japanisch', 'japan', 'jap', 'jpn', 'jp',
    'special', 'shiny', 'vintage', 'cert', 'pop', 'edition', 'neu', 'new', 'top', 'selten']);
  // Set genannt, aber keine Kartennummer (Chrome-Test 15.12.: „Pokémon TCG 151 Glurak SIR PSA 10 Deutsch“ zählte Glurak aus
  // Paldeas Schicksale 234/091, Celebrations 4/102 und die UPC-Promo VSTAR → „✓ lohnt“, max. Gebot 305 €): Nummern, Gesamtzahlen
  // und Kartenzusätze der Karten dieses Pokémon in den genannten Sets für den Verkaufsfilter, dazu die Sets, in denen es das
  // Pokémon sonst gibt (ein Verkauf, der nur so ein anderes Set nennt, zählt nicht)
  const HINT_SUF = /^(gx|vmax|vstar|break|prime)$/;
  function setHintFor(p, db, nameSets, okGroup) {
    if (cardNums(p.n).size || !p.species?.length) return null;
    const sp = new Set(p.species.flat());
    // F-051 (Katalogprobe, 18.12.): „GO“ allein ist zu kurz. Nur der vollständige Name
    // mit ausdrücklicher westlicher Sprache belegt den /078-Katalog statt S10b.
    if (!nameSets.size && ['de', 'en', 'fr', 'it'].includes(p.lang) && /\bpokemon[- ]+go\b/.test(p.n)) {
      const go = db.byId.get('swsh10.5');
      if (go) nameSets = new Set([go]);
    }
    if (!nameSets.size) return null;
    // „Arceus“ ist auch ein Setname. Bei ausdrücklich genanntem mehrteiligen Set
    // hat der einzelne Pokémon-Name ohne eigenen Setcode keinen zweiten Beleg.
    if (nameSets.size > 1) {
      const full = [...nameSets].filter(s => s.nws.some(nw => nw.length > 1 &&
        (' ' + p.w.join(' ') + ' ').includes(' ' + nw.join(' ') + ' ')));
      if (full.length === 1 && [...nameSets].every(s => s === full[0] ||
          (s.nws.some(nw => nw.length === 1 && sp.has(nw[0])) && !s.codeList.some(c => p.w.includes(c)))))
        nameSets = new Set(full);
    }
    const isSp = c => c.slice(1).some(nm => nm && words(nm).some(x => sp.has(x)));
    const nums = new Set(), dens = new Set(), suf = new Set(), own = [];
    for (const st of nameSets) {
      const ks = st.k.filter(isSp);
      if (!ks.length) continue;
      own.push(setTags(st, false));
      if (st.o) dens.add(st.o); if (st.t) dens.add(st.t);
      for (const c of ks) { nums.add(normId(c[0])); for (const nm of c.slice(1)) for (const x of words(nm || '')) if (HINT_SUF.test(x)) suf.add(x); }
    }
    if (!nums.size) return null;
    const rivals = db.sets.filter(st => okGroup(st) && !nameSets.has(st) && st.k.some(isSp)).map(st => setTags(st, true)).filter(t => t.nws.length || t.codes.length);
    return { nums: [...nums], dens: [...dens], suf: [...suf], own, rivals, sets: [...nameSets].filter(st => st.k.some(isSp)).map(st => st.de || st.en || st.id) };
  }
  function emptySetMatch(p, db, codeHits, nameSets, okGroup, suppliedNum) {
    const w = p.w, n = p.n;
    const empty = s => s && s.g === 'j' && !s.k.length && okGroup(s);
    const isNum = t => /^\d{1,3}$/.test(t);
    const afterGrade = i => i > 0 && (GRADERS[w[i - 1]] || GRADE_FILL.has(w[i - 1]) || isGrade(w[i - 1]) && GRADERS[w[i - 2]]);
    const pairs = [...n.matchAll(/(?:^|[^a-z0-9])(\d{1,3})\s*\/\s*(\d{2,3})(?![0-9])/g)].map(m => ({ local: m[1], den: m[2] }));
    const dens = new Set(pairs.map(x => x.den));
    const local = x => { const pr = pairs.find(q => q.den === x); return pr ? pr.local : x; }; // „095/069 S6a“: nicht die 069
    const loose = [...n.matchAll(/(?:#\s?|\bno\.?\s?|nr\.?\s?)(\d{1,3})\b/g)].map(m => m[1]);
    const bare = w.filter((t, i) => isNum(t) && !afterGrade(i) && !(isGrade(t) && GRADERS[w[i + 1]]) && !dens.has(t)); // nicht die Note („PSA 10“, „10 PSA“)
    const anyNum = suppliedNum || (pairs[0] && pairs[0].local) || loose[0] || bare[0] || null;
    const cand = new Map(); // Set → { num, how }
    const add = (s, num, how) => { if (empty(s) && num && !cand.has(s)) cand.set(s, { num, how }); };
    for (const m of n.matchAll(/(?:^|[^a-z0-9])(s|sm|xy|bw)\s?-\s?p\s?#?(\d{1,3})(?![0-9])/g)) add(db.byId.get(m[1].toUpperCase() + '-P'), m[2], 'promo');
    for (const m of n.matchAll(/(?:^|[^a-z0-9])(\d{1,3})\s*\/\s*(s|sm|xy|bw)\s?-?\s?p(?![a-z0-9])/g)) add(db.byId.get(m[2].toUpperCase() + '-P'), m[1], 'promo');
    for (const h of codeHits) for (const s of db.byCode.get(h.code) || []) add(s, h.adjNum ? local(h.adjNum) : anyNum, 'kürzel');
    for (const s of nameSets) add(s, anyNum, 'setname');
    for (const pr of pairs) for (const x of db.byDen.get(parseInt(pr.den, 10)) || []) if (x.official) add(x.s, pr.local, 'nummer/gesamt');
    if (!cand.size) return null;
    let list = [...cand];
    const strong = list.filter(([, c]) => c.how !== 'nummer/gesamt');
    if (strong.length) list = strong;
    // Nummer/Gesamt allein passt oft auf mehrere Sets (69: BW4 und S6a): Ära aus dem Kartennamen (V/VMAX/VSTAR → S…)
    if (list.length > 1) {
      const era = /\b(vmax|vstar|v)\b/.test(n) ? /^S\d/ : /\bgx\b/.test(n) ? /^SM/ : null;
      if (era) list = list.filter(([s]) => era.test(s.id));
    }
    if (list.length !== 1) return null;
    const [s, { num, how }] = list[0];
    // Kartenname: Pokémon aus dem Titel (+ ex/GX/V …), sonst (Trainer) das erste sinnvolle Wort → dann „unsicher“
    const setWords = new Set([...s.nws.flat(), ...s.codeList]);
    const sp = speciesOf(n, db);
    let en = null, de = null, sure = false;
    if (sp.length) {
      const tok = sp[0][0], i = w.indexOf(tok), sx = w[i + 1] || '';
      const suf = /^(gx|v|vmax|vstar)$/.test(sx) ? ' ' + sx.toUpperCase().replace('VMAX', 'VMAX').replace('VSTAR', 'VSTAR') : sx === 'ex' ? ' ex' : '';
      const enW = enWords(db), names = sp[0];
      const enName = names.find(x => enW.has(x)) || tok, deName = names.find(x => x !== enName) || null;
      const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
      en = cap(enName) + suf; de = deName ? cap(deName) + suf : null; sure = true;
    } else {
      const t = w.find((x, i) => /^[a-z][a-z'-]{2,}$/.test(x) && !RARITY_WORDS.has(x) && !setWords.has(x) && !GRADERS[x] && !GRADE_FILL.has(x) && !GENERIC.has(x) && !NEG.has(x)
        && !LANGS.some(([, re]) => re.test(x)) && !/^(psa|bgs|cgc|holo|reverse)$/.test(x));
      if (!t) return null;
      en = t.charAt(0).toUpperCase() + t.slice(1);
    }
    const tags = setTags(s, false);
    return {
      ok: true, unsure: !sure, reason: null, noCatalog: true,
      set: { id: s.id, name: s.en || JP_EARLY[s.id] || s.ja, en: s.en || JP_EARLY[s.id] || null, g: 'j', total: s.o, totalAll: s.t, released: s.r || null, classic: false },
      mainDens: [...db.mainDens],
      card: { localId: num, name: en, en, de, ja: null },
      setTags: tags, rivals: [], jpOnly: true,
      tcgdexId: null, tcgdexLang: 'ja', score: sure ? 60 : 45, via: how + ' (Set ohne Kartenliste)', alternatives: [],
    };
  }
  function enWords(db) {
    if (db.enWords) return db.enWords;
    const set = new Set();
    for (const s of db.sets) for (const c of s.k) for (const x of words((s.g === 'i' ? c[1] : c[2]) || '')) set.add(x);
    return (db.enWords = set);
  }

  // Cardmarket-Preise aus der TCGdex-Antwort (pricing.cardmarket)
  // mixed (Gesamttest 15.12.): Bei WOTC-Sets mit 1. Edition zählt Cardmarket 1. Edition und Unlimited im selben Produkt (Digdri 19/102:
  // Trend 14,67 €, eBay-Verkäufe Unlimited DE 5–8 €, 1. Edition 22–30 €) → der niedrigere Wert aus Trend und Ø 30 Tage
  function pokemonPrice(cm, p, mixed) {
    if (p.centerPrint && p.centerPrint !== 'plain') return null;
    // F-020: Der allgemeine Reverse-Preis belegt kein bestimmtes Ballmuster, auch beim Slab-Richtwert.
    if (!cm || hasSignature(p.n) || physicalDefect(p.n || '') || eventStamp(p.n || '') || fourthPrint(p.n || '') || (!p.ballTrainer && ballPrint(p.n || ''))) return null;
    const rev = p.reverse && (cm['trend-holo'] || cm['avg30-holo']);
    const pick = k => (rev ? cm[k + '-holo'] : cm[k]);
    const trend = pick('trend'), avg30 = pick('avg30'), avg7 = pick('avg7'), low = pick('low');
    const lowerOf = mixed && trend && avg30 && avg30 < trend;
    const ref = lowerOf ? avg30 : trend || avg30 || avg7;
    if (!ref) return null;
    return { ref, trend, avg30, avg7, low, variant: rev ? 'Reverse Holo' : null, idProduct: cm.idProduct, updated: cm.updated, refFrom: lowerOf ? 'avg30' : 'trend' };
  }

  // ───────────────────────── One Piece ─────────────────────────
  // products: Cardmarket products_singles_18.json  ·  guides: price_guide_18.json
  function prepareOnePiece(products, guides) {
    const price = new Map(guides.map(g => [g.idProduct, g]));
    const codes = new Map(), exp = new Map();
    const re = /\(([A-Z]{1,4}\d{0,2}-\d{3})[A-Z]?\)/;
    for (const p of products) {
      const m = re.exec(p.name);
      if (!m) continue;
      const code = m[1], prefix = code.split('-')[0];
      const e = exp.get(p.idExpansion) || { id: p.idExpansion, pre: {}, first: '9999', n: 0, dates: [], codes: new Set() };
      e.pre[prefix] = (e.pre[prefix] || 0) + 1; e.n++;
      if (p.dateAdded && p.dateAdded > '1000' && p.dateAdded < e.first) e.first = p.dateAdded;
      if (p.dateAdded) e.dates.push(p.dateAdded); e.codes.add(code);
      exp.set(p.idExpansion, e);
      const g = price.get(p.idProduct) || {};
      if (!codes.has(code)) codes.set(code, []);
      codes.get(code).push({ id: p.idProduct, name: p.name.replace(re, '').trim(), exp: p.idExpansion, trend: g.trend ?? null, avg30: g.avg30 ?? null, avg7: g.avg7 ?? null, low: g.low ?? null });
    }
    // Heimat-Sets je Präfix: Set, in dem dieser Präfix dominiert; das früher angelegte ist die japanische Ausgabe (außer OP01–OP04,
    // siehe OP_JP_LATE in matchOnePiece)
    const home = new Map();
    for (const e of exp.values()) {
      const [pre, cnt] = Object.entries(e.pre).sort((a, b) => b[1] - a[1])[0];
      if (cnt / e.n < 0.6 || pre === 'P') continue;
      if (!home.has(pre)) home.set(pre, []);
      home.get(pre).push(e);
    }
    for (const list of home.values()) list.sort((a, b) => a.first.localeCompare(b.first));
    // Premium Booster „The Best“ (PRB-01, PRB-02 …): Nachdrucke aus vielen Sets, fast alle Karten auf einmal angelegt (Promo-Sammlungen
    // wachsen über Jahre). JP- und EN-Ausgabe enthalten dieselben Codes; das früher angelegte Set ist die japanische Ausgabe
    // (Abgleich 15.12.: PRB-01 JP 30.07.2024 / EN 07.11.2024, PRB-02 JP 27.07.2025 / EN 01.10.2025)
    const day = t => Date.parse(String(t).slice(0, 10)) || 0;
    const prbExp = [...exp.values()].filter(e => e.n >= 150 && Object.keys(e.pre).length >= 10 && Math.max(...Object.values(e.pre)) / e.n < 0.6
      && e.dates.filter(t => day(t) - day(e.first) <= 45 * 864e5).length / e.n >= 0.75).sort((a, b) => a.first.localeCompare(b.first));
    const gens = [];
    for (const e of prbExp) {
      const g = gens.find(x => { const c = x[0].codes; let k = 0; for (const t of e.codes) if (c.has(t)) k++; return k / Math.min(c.size, e.codes.size) >= 0.7; });
      if (g) g.push(e); else gens.push([e]);
    }
    const prb = gens.map((g, i) => ({ no: i + 1, ja: g[0].id, en: g[1] ? g[1].id : null }));
    for (const e of exp.values()) { delete e.dates; delete e.codes; }
    const names = new Set();
    for (const list of codes.values()) for (const x of list) for (const t of opNameWords(x.name)) names.add(t);
    return { codes, home, exp, names, prb };
  }
  // Wörter eines Kartennamens („Monkey.D.Luffy“ → monkey, luffy); ohne Wörter, die auch in Set-Namen und Titeln allgemein vorkommen
  const OP_NAME_STOP = new Set(('one piece game art special gem all super don ice time dawn will haki two day captain card cards rare alt parallel manga ' +
    'gold red black the and you who can king world new era leader promo mint sec edition booster pack box set film wanted treasure pirates sea seas ' +
    'emperors kingdoms wings awakening pillars strength paramount war memorial collection premium tournament winner judge champion prize standard ' +
    'battle storage alternate foil holo romance intrigue years future legends royal blood extra best four legacy master azure seven heroines carrying ' +
    'his starter deck warlords japanese english sp sr uc psa cgc bgs grade graded big mom fire for with from her are not our this that what').split(' '));
  const opNameWords = name => words(String(name || '').replace(/\./g, ' ')).filter(t => t.length > 2 && !/\d/.test(t) && !OP_NAME_STOP.has(t));

  const OP_JP_LATE = { OP01: 5484, OP02: 5483, OP03: 5482, OP04: 5485 };
  function matchOnePiece(p, op) {
    // F-069 (eBay, 18.12.) Die Katalogpreise belegen keine bestimmte Textfassung.
    if (!p.grading && opTextPrint(p.n)) return { ok: false, reason: 'Textfassung unklar im Preiskatalog · kein Kaufwert' };
    if (!p.opCode) return { ok: false, reason: 'kein Kartencode (z. B. OP05-119) im Titel' };
    // Codex-Test B-019 (16.12.): Die EN-Annahme gilt nur bei fehlender Sprachangabe.
    if (p.lang && !['ja', 'en'].includes(p.lang)) return { ok: false, reason: 'Sprache wird nicht unterstützt (' + p.lang + ')' };
    const all = op.codes.get(p.opCode);
    if (!all || !all.length) return { ok: false, reason: 'Code nicht im Cardmarket-Katalog: ' + p.opCode, dropCode: !!p.opSplit };
    // „Ms. All Sunday OP06 #064“ ergab OP06-064 = Vinsmoke Niji (Chrome-Test 14.12.): Set + Nummer sind bei SP-Drucken nicht der Code
    {
      const tw = new Set(p.w.flatMap(t => t.split('.')));
      const nameOk = all.some(x => words(String(x.name || '').replace(/\./g, ' ')).some(t => t.length > 2 && tw.has(t)));
      // voller Code: nur ablehnen, wenn im Titel der Name einer anderen Figur steht (ohne Namen zählt der Code)
      const foreign = !nameOk && op.names && [...tw].some(t => op.names.has(t));
      if (!nameOk && (p.opSplit || foreign)) return { ok: false, reason: `${p.opCode} passt nicht zum Namen im Titel (${all[0].name})`, dropCode: true };
    }
    // Codex-Test B-018 (16.12.): Preise der normalen Version gelten nicht für Signaturen oder Aktionsdrucke.
    if (!p.grading && (hasSignature(p.n) || OP_PRIZE_ANY.test(p.n) || prizeKinds(p.n).length || OP_LOOSE.some(re => re.test(p.n)))) {
      return { ok: false, reason: 'Sonderdruck ohne getrennten Cardmarket-Preis' };
    }
    const pre = p.opCode.split('-')[0];
    // F-016 (eBay, 17.12.): ST21 und ST31 sind zusätzliche Drucksets, keine Basispreise.
    // F-023 (eBay-Archiv): „PSA exclusive“ bezeichnet den Druck, nicht die reguläre Leader-Karte.
    if (OP_MAGAZINE.test(p.n)) return { ok: false, reason: 'PSA-Sonderdruck ohne gesicherten Cardmarket-Preis' };
    const heroineSet = heroines(p);
    // F-018: Ohne belegten Druck darf auch bei fehlenden Slab-Verkäufen kein RAW-Richtwert erscheinen.
    if (heroineSet && heroineSet !== pre) return { ok: false, reason: 'Heroines-Ausgabe ohne gesicherten Einzelpreis' };
    if (opDecks(p).size) return { ok: false, reason: 'Abweichendes Druckset, kein sicherer Preis für den Starterdeck-Nachdruck' };
    // Codex-Test B-016 (16.12.): Ein ausdrücklich fremdes Druckset sperrt den Preis des Originals.
    const foreignPrint = !p.grading && p.variant.prb == null && pre !== 'P' &&
        (opForeignCodes(p, new Set([pre])).length || opNamedSets(p.n).some(code => code !== pre && !(pre === 'EB04' && /^(OP14|OP15)$/.test(code))));
    let homes = op.home.get(pre) || [];
    // nur die vollen Ausgaben (JP und EN), keine kleinen Neben-Sets mit demselben Präfix (Chrome-Test 14.12.: OP01 hatte 4 „Heimat-Sets“,
    // als Englisch galt ein 79-Karten-Set ohne OP01-120 → „alle Drucke 0,84 – 5.033 €“ statt Parallel-Preis)
    if (homes.length > 2) { const mx = Math.max(...homes.map(e => e.pre[pre] || 0)); homes = homes.filter(e => (e.pre[pre] || 0) >= mx * 0.8); }
    if (!homes.length) {
      // Fallback (z. B. Starterdecks): Sets, in denen der Code vorkommt, nach Anlagedatum
      const exps = [...new Set(all.map(x => x.exp))].map(id => op.exp.get(id)).filter(Boolean).sort((a, b) => a.first.localeCompare(b.first));
      homes = exps.filter(e => (e.pre[pre] || 0) / e.n >= 0.3).slice(0, 2);
      if (!homes.length) homes = exps.slice(0, 1);
    }
    let jaExp = homes.length >= 2 ? homes[0].id : null;
    let enExp = homes.length >= 2 ? homes[1].id : (homes[0] ? homes[0].id : null);
    // OP01–OP04: Cardmarket hat die japanischen Sets erst nachträglich angelegt (IDs 5482–5485), dort ist das früher angelegte
    // das englische. Ab OP05 passen die Anlagedaten genau zu den JP-/EN-Erscheinungsterminen (Abgleich 14.12.: OP07 JP 24.02.2024
    // ↔ 27.02., EN 28.06. ↔ 21.06.; OP01 EN 02.12.2022 ↔ 28.12.2022, JP-Set erst 03.05.2024)
    const late = OP_JP_LATE[pre];
    if (late && homes.length >= 2 && homes.some(e => e.id === late)) { jaExp = late; enExp = homes.find(e => e.id !== late).id; }
    const want = p.lang === 'ja' ? 'ja' : 'en';
    // PRB-Nachdruck (iPhone 15.12.): Preise aus dem PRB-Set statt aus dem Original-Set (PRB-01 Shanks OP01-120 Alt Art 5–18 €,
    // Original-Parallel 69 €)
    const pv = p.variant || {};
    let prbTag = null;
    if (pv.prb != null && !/^PRB/.test(pre) && op.prb) {
      const gs = op.prb.filter(g => all.some(x => x.exp === g.ja || x.exp === g.en) && (!pv.prb || g.no === pv.prb));
      if (gs.length !== 1) {
        const xs = all.filter(x => gs.some(g => x.exp === g.ja || x.exp === g.en) && x.trend != null);
        if (!xs.length) return { ok: false, reason: `${p.opCode} als PRB-Nachdruck nicht im Cardmarket-Katalog` };
        const r = [Math.min(...xs.map(x => x.trend)), Math.max(...xs.map(x => x.trend))];
        return { ok: true, unsure: true, code: p.opCode, name: xs[0].name, lang: want, assumedLang: !p.lang, chosen: null, rangeOnly: r,
          rangeLabel: 'PRB-Nachdruck (Ausgabe unklar)', versions: [], otherPrints: 0, otherRange: null };
      }
      jaExp = gs[0].ja; enExp = gs[0].en || gs[0].ja; prbTag = `PRB-0${gs[0].no}`;
    }
    const homeExp = want === 'ja' ? (jaExp || enExp) : enExp;
    // Versionen im Heimat-Set nach Preis: günstigste = Normal, dann Parallel, Rest = Sonderversionen
    const label = i => (prbTag ? prbTag + ' ' : '') + (['Normal', 'Parallel / Alt Art'][i] || 'Sonderversion (Manga, Red Super …)');
    // ohne Preis nicht mitzählen (Chrome-Test 14.12.: Luffy PRB02-005 „CM – Parallel“ = Version ohne Preis gewählt)
    const inHome = all.filter(x => x.exp === homeExp && x.trend != null)
      .sort((a, b) => a.trend - b.trend).map((x, i) => ({ ...x, label: label(i) }));
    const others = all.filter(x => x.exp !== homeExp && x.exp !== (want === 'ja' ? enExp : jaExp));
    const priced = xs => xs.filter(x => x.trend != null);
    const range = xs => priced(xs).length ? [Math.min(...priced(xs).map(x => x.trend)), Math.max(...priced(xs).map(x => x.trend))] : null;
    const v = p.variant || {};
    let chosen = null, unsure = false, rangeOnly = null, rangeLabel = null;
    const anniv = v.anniv && v.prb == null; // „Reprint“ im PRB-Titel: das PRB-Set ist schon gewählt
    if (v.sp || v.wanted || v.tr || v.gold || anniv) {
      // SP-/Wanted-/TR-Drucke liegen in späteren Sets und tragen denselben Namen → nur Spanne ehrlich zeigen. Neuere Sets (OP17)
      // führen sie als 3. Version im eigenen Set. Sonderdrucke kosten mehr als das normale Alt Art: billigere Drucke sind Nachdrucke
      // (Chrome-Test 14.12.: Newgate OP17-005 „Special“ zeigte 0,17 – 700 €)
      let pool = priced(others);
      // im eigenen Set: Wanted Poster ab OP13 (iPhone 15.12.: Ace OP13-119) und Sonderdrucke im PRB-Set
      if (!pool.length || prbTag || (v.wanted && inHome.length >= 3)) pool = inHome.slice(2);
      const par = inHome[1] && inHome[1].trend;
      if (par && pool.some(x => x.trend > par)) pool = pool.filter(x => x.trend > par);
      const lab = anniv && !(v.sp || v.wanted || v.tr || v.gold) ? 'Jubiläum / Nachdruck' : 'SP / Sonderdruck';
      if (anniv && !(v.sp || v.wanted || v.tr || v.gold)) pool = priced(others); // Nachdrucke: keine Preis-Untergrenze
      if (pool.length === 1) chosen = { ...pool[0], label: lab };
      else if (pool.length > 1) { rangeOnly = range(pool); rangeLabel = lab; }
    }
    if (foreignPrint && !chosen && !rangeOnly) return { ok: false, reason: 'Abweichendes Druckset, kein sicherer Preis für den Nachdruck' };
    // F-066 (Chrome, 18.12.) Ein allgemeiner Promo-Hinweis belegt bei mehreren
    // Drucken weder den günstigsten noch den zweitgünstigsten Katalogeintrag.
    if (!p.grading && !prbTag && !chosen && !rangeOnly && /\bpromo(?:tional|karte|card)?\b/.test(p.n) &&
        (others.length || inHome.length > 1 || pre === 'P' && all.length > 1)) {
      rangeOnly = range(all);
      rangeLabel = 'Promo unklar · alle Drucke';
    }
    if (!chosen && !rangeOnly && inHome.length) {
      if (v.manga) {
        const special = inHome.slice(2);
        if (special.length === 1) chosen = special[0];
        else if (special.length > 1) { rangeOnly = range(special); rangeLabel = 'Manga / Sonderversion'; }
        // Codex-Test B-017 (16.12.): Eine reguläre Parallelkarte belegt keinen Manga-Druck.
        else return { ok: false, reason: 'Kein eigener Manga-Preis in dieser Ausgabe belegt' };
      } else if (v.alt) { if (inHome.length >= 2) chosen = inHome[1]; } // sonst: Spanne aller Drucke statt Normal-Preis
      else { chosen = inHome[0]; if (inHome.length > 1) unsure = 'version'; }
    }
    if (!chosen && !rangeOnly) { const pool = priced(all); if (pool.length) { rangeOnly = range(pool); rangeLabel = 'alle Drucke'; } }
    if (!chosen && !rangeOnly) return { ok: false, reason: 'keine Preise vorhanden' };
    return {
      ok: true, unsure: unsure || !!rangeOnly, code: p.opCode, name: (chosen || all[0]).name, lang: want, assumedLang: !p.lang,
      chosen, rangeOnly, rangeLabel, versions: inHome, otherPrints: others.length, otherRange: range(others),
    };
  }

  // F-050 (18.12.): Mehrere Nummern desselben Pokémon im selben Set, z. B. Glurak in 151.
  // Die häufigste verkaufte Nummer sagt nichts über das angebotene Motiv aus.
  function pokemonChoices(r, db) {
    const { p, pokemon } = r, hint = pokemon?.setHint;
    if (!db || !hint || hint.own.length !== 1 || hint.nums.length < 2 || !p.species?.length ||
        !['raw', 'graded'].includes(r.kind) || r.rawSpecial || (!p.grading && p.w.some(w => GRADER_ONLY.test(w))) ||
        (p.grading && !(p.grading.firm && p.grading.grade))) return [];
    const set = db.byId.get(hint.own[0].id);
    if (!set || !set.o || [...jpCodes(p.n)].some(c => c !== set.id.toLowerCase() && !set.codeList.includes(c))) return [];
    // Eine unaufgelöste lose Nummer könnte der Auswahl widersprechen. Setname und Note auslassen.
    const setWords = new Set(set.nws.flat());
    if (p.w.some((w, i) => /^\d{1,3}$/.test(w) && !setWords.has(w) &&
        !(+w === p.grading?.grade && (GRADERS[p.w[i - 1]] || GRADERS[p.w[i + 1]])))) return [];
    // Der Set-Hinweis enthält auch andere Formen derselben Art. Den vollständigsten
    // passenden Namen verwenden (M Charizard EX, Ice Rider, Tag Teams).
    const form = w => w === 'mega' ? 'm' : w;
    const titleWords = new Set(p.w.map(form));
    const suffix = /^(?:ex|gx|v|vmax|vstar|break|prime)$/;
    const suffixes = p.w.filter(w => suffix.test(w));
    let best = -1;
    const choices = [];
    for (const number of hint.nums) {
      const card = set.cardMap.get(number);
      if (!card || !/^\d+$/.test(number)) continue;
      const name = (set.g === 'j' ? card[2] : p.lang === 'de' ? card[2] || card[1] : card[1]);
      if (!name) continue;
      let score = -1;
      for (const alias of card.slice(set.g === 'j' ? 2 : 1)) {
        const ws = words(alias || '').map(form);
        if (!ws.length || !p.species.every(group => group.some(x => ws.includes(x))) ||
            !suffixes.every(x => ws.includes(x)) ||
            !ws.every(x => titleWords.has(x) || (!suffixes.length && suffix.test(x)))) continue;
        score = Math.max(score, ws.length - (ws.some(x => suffix.test(x)) && !suffixes.length ? 2 : 0));
      }
      if (score < 0 || score < best) continue;
      const text = '#' + card[0] + '/' + String(set.o).padStart(String(card[0]).length, '0');
      const tag = set.id === 'swsh10.5' ? text : '#' + card[0], title = p.title + ' ' + tag;
      const m = matchPokemon({ ...p, title, n: norm(title), w: words(title) }, db);
      if (!m.ok || m.unsure || m.set.id !== set.id || normId(m.card.localId) !== number) continue;
      if (score > best) { choices.length = 0; best = score; }
      choices.push({ key: 'num-' + number, number, tag, text, hint: name, setId: set.id });
    }
    return choices.length > 1 ? choices : [];
  }

  // F-046 (Chrome, 17.12.): Bei mehreren Motiven verrät SEC allein nicht, welches
  // abgebildet ist. Keine Wahl über bekannte Sonderdrucke oder unklare Noten hinweg.
  function opChoices(r) {
    const { p, onepiece: m } = r;
    if (!m || m.unsure !== 'version' || m.versions.length < 2 || r.rawSpecial ||
        (p.grading && !(p.grading.firm && p.grading.grade)) || opRarity(p.n) === 'unklar' ||
        hasSignature(p.n) || OP_ANNIV.test(p.n) || OP_PRIZE_ANY.test(p.n) || prizeKinds(p.n).length ||
        OP_LOOSE.some(re => re.test(p.n)) || p.variant.silver ||
        /\b(?:v\.?\s*1|normal|regular|standard|base(?:\s+art)?)\b/.test(p.n)) return [];
    const options = [
      { key: 'normal', text: 'Normal', tag: '', hint: 'Standardmotiv' },
      { key: 'alt', text: 'Parallel / Alt Art', tag: 'Alt Art', hint: 'Anderes Motiv oder „Alternate Art“ auf dem Label' },
    ];
    if (m.versions.length > 2) options.push({ key: 'manga', text: 'Manga', tag: 'Manga', hint: 'Comicbilder im Hintergrund' });
    return options;
  }

  // ───────────────────────── eBay-Verkäufe (Slabs, Topps) ─────────────────────────
  // Topps: Spieler, Jahrgang, Produkt, Parallel, Seriennummer
  // Codex-Test B-021 (16.12.): Auch deutsche Farben und Autogrammhinweise beenden den Spielernamen.
  const TOPPS_VOCAB = new Set(('signed signiert handsigniert signatur signature unterschrift unterschrieben unsigned player worn photo trikot memorabilia pop population ' +
    'topps chrome stadium club sapphire finest museum merlin match attax flagship dynasty uefa champions league competitions summer signings ' +
    'competition bundesliga premier ucc ucl uel uecl pl rc rookie auto autograph autogramm autographs refractor refractors parallel numbered nummeriert wave prizm ' +
    'case hit selten sehr gold orange red green blue purple aqua black pink silver yellow sepia mojo speckle raywave lava future stars all etch rush members ' +
    'only wot variation variations logo lightboard leather football soccer fussball trading card cards karte graded slab top rar new neu sammelkarte hologramm ' +
    'holo insert short print sp ssp ex image foil chrome-refractor gem mint pristine now living joga bonito base cosmic inception deco tier ' +
    'eccellenza knockout heritage lost rookies update bowman debut first edition cl uel euro em mls liga serie patch relic jersey ' +
    'xfractor x-fractor superfractor logofractor lazer laser shimmer prism atomic pulsar pixel sparkle ice geometric negative foilboard magenta teal bronze nr no ' +
    'ref var psa cgc bgs sgc beckett tag simplicidad infranqueables infra gilt transcendent luminaries toppsnow lineage reverence allen ginter ' +
    'paddock fireworks nucleus helix diecut die-cut cut radiating ageless alchemy renaissance gamers selections celebration legends legend duo ' +
    'jumbo sticker issue platinum wonderkids youthquake hunters cheese feeling beast goalazo moon ballers prodigy prodigies xi behind lens ' +
    'gypsy queen anniversary ultimate stage bonafide shadow national progression facing forward star-ball starball buli scc').split(' '));
  // nur für die Namenserkennung bei Topps (in der Pokémon-Suche bleiben „Team Magma“ & Co. erhalten)
  const NO_NAME = new Set(('team set autos eng english mint authentic dna cert gem pokemon tcg on card years jahre kits class the of ' +
    'wwe raw smackdown nxt night berlin man weltfussballer last dance nba nfl mlb basketball baseball formula season day pass').split(' '));
  const TEAM = new Set(('fc vfl vfb sc sv tsg rb bvb bayern munchen borussia dortmund wolfsburg leverkusen bayer union berlin freiburg stuttgart chelsea arsenal ' +
    'barcelona barca madrid real atletico inter milan ac juventus psg paris city united manchester man liverpool tottenham spurs mainz koln hoffenheim frankfurt ' +
    'eintracht bremen werder augsburg gladbach monchengladbach bochum heidenheim kiel st pauli hsv hamburg schalke hertha napoli roma lazio benfica porto ' +
    'ajax psv celtic rangers newcastle aston villa everton brighton fcsp b04 svw bmg saintgermain saint germain elversberg mavericks').split(' '));
  const COLORS = ['gold', 'orange', 'red', 'green', 'blue', 'purple', 'aqua', 'black', 'pink', 'silver', 'yellow', 'sepia', 'lava'];

  // Saison „2020-21“, „2020/21“, „20/21“, „20-21“ (zweite Zahl = erste + 1)
  const SEASON_RE = /(^|[^0-9\/#])((?:19|20)\d{2}|\d{2})\s?[-\/]\s?((?:19|20)\d{2}|\d{2})(?![0-9])/g;
  const seasonStart = (a, b) => { const x = +a.slice(-2), y = +b.slice(-2); return y === (x + 1) % 100 && (a.length === 4 || (x >= 10 && x <= 40)) ? (a.length === 4 ? +a : 2000 + x) : null; };
  // F-052 (Chrome, 18.12.): „UCL 2024 25“ neben #17 ist die Saison 2024/25.
  // Eine einzelne lose Kartennummer oder „25/50“ muss dagegen erhalten bleiben.
  function spacedSeason(n) {
    if (!/\b(?:ucl|ucc|uefa|uel|champions league|premier league|bundesliga|soccer|fussball)\b/.test(n)) return n;
    const hasNumber = /#\s*[a-z]*-?\d{1,3}\b(?!\s*\/)/.test(n);
    return n.replace(/\b((?:19|20)\d{2})\s+((?:19|20)\d{2}|\d{2})\b(?!\s*(?:\/|of\b|years?\b|jahre?\b))/g,
      (m, a, b) => (b.length === 4 ? +b === +a + 1 : hasNumber && seasonStart(a, b)) ? a + '-' + b : m);
  }
  // Codex-Test B-024 (16.12.): „2021/22 … serial 24/25“ nennt nur eine Saison.
  function seasonIn(n, m, pre, a, b, offset) {
    if (a.length === 2 && m.includes('/') && (/\b(?:serial|nummeriert|numbered|no\.?)\s*$/i.test(n.slice(0, offset + pre.length)) ||
        /\b(?:19|20)\d{2}[-/]\d{2,4}\b/.test(n))) return null;
    return seasonStart(a, b);
  }
  const noSeason = n => n.replace(SEASON_RE, (...args) => seasonIn(n, ...args) ? args[1] + ' ' : args[0]);
  // mögliche Startjahre der Saison: „2020-21“ → {2020}; ein einzelnes Jahr „2021“ → {2020, 2021} (Saison 20/21 oder 21/22)
  function toppsSeasons(n) {
    const out = new Set();
    for (const m of n.matchAll(SEASON_RE)) { const y = seasonIn(n, ...m, m.index); if (y) out.add(y); }
    if (out.size) return out;
    for (const m of noSeason(n).matchAll(/(?:^|[^0-9\/#.,])((?:19|20)\d{2})(?![0-9])/g)) { out.add(+m[1] - 1); out.add(+m[1]); }
    return out;
  }
  // Seriennummer „/25“, „12/25“, „#/25“, „1/1“, „1 of 1“, „numbered to 99“, aber nicht die Saison „2020/21“ oder „20/21“
  function toppsSerial(n) {
    const s = noSeason(n);
    for (const m of s.matchAll(/(?:^|[\s#(]|(\d+))\/\s?(\d{1,3})(?![0-9])/g)) {
      if (m[1] && m[1].length >= 4) continue;
      // Note „PSA 9/10“, „Zustand 9/10“ (aber „#3/10“ und „Red 7/10“ = Auflage, Chrome-Test 14.12.)
      if (m[2] === '10' && m[1] && +m[1] <= 10 && s[m.index - 1] !== '#' && (/(?:psa|bgs|cgc|sgc|tag|ace|grade[d]?|note|zustand|condition|cond|mint|nm|score|bewertung)\W{0,3}$/.test(s.slice(0, m.index)) || !/\S/.test(s.slice(0, m.index)))) continue;
      return String(+m[2]);
    }
    const o = /\b\d{1,3}\s*of\s*(\d{1,3})\b/.exec(s) || /\b(?:numbered|nummeriert|#'?d)\s*(?:to|auf|bis)?\s*\/?\s*(\d{1,3})\b/.exec(s);
    return o ? String(+o[1]) : null;
  }
  // Kartennummer „#54“, „#BCP-50“, „No. 54“ (nicht „#12/50“ = Seriennummer)
  function toppsNumber(n, title, auto) {
    const trax = /\binside[-\s]+trax\b/.test(n) && /\bit-?0*(\d{1,3})\b/.exec(n);
    if (trax) return 'it' + trax[1];
    // F-029 (Chrome, 17.12.): „#91CB-1“ ist weder die Basiskarte #1 noch „#91CB-2“.
    const retro = /\b(\d{2}[a-z]{2,5})-?0*(\d{1,3})\b(?!\s*\/)/.exec(n);
    if (retro) return retro[1] + retro[2];
    const m = /(?:#|\bno\.?\s?|\bnr\.?\s?)\s?([a-z]{0,6}-?\d{1,4}[a-z]?|[a-z]{2,6}-[a-z]{1,6})(?![a-z0-9]|\s?\/)/.exec(noSeason(n));
    if (m) return m[1].replace(/-/g, '').replace(/^([a-z]*)0+(?=\d)/, '$1');
    // F-014: WK-8 und WK-9 tragen dasselbe Kürzel. PSA-10 und UCL-23 sind keine Insert-Nummern.
    for (const [, prefix, id] of n.matchAll(/\b([a-z]{1,4})-0*(\d{1,3})\b(?!\s*\/)/g)) {
      if (!GRADERS[prefix] && !TOPPS_VOCAB.has(prefix) && !TEAM.has(prefix)) return prefix + id;
    }
    // F-025 (Archiv): „CAC-ANT“ und „BA-JI“ im Autogrammtitel. Bindestriche in Wörtern bleiben erhalten.
    if (auto) for (const [, a, b] of String(title).matchAll(/\b([A-Z]{2,4})[-–]([A-Z]{2,4})\b/g)) {
      const prefix = norm(a), suffix = norm(b);
      if (autoGradeCode(prefix, suffix)) return prefix + suffix;
      if ([prefix, suffix].some(t => TOPPS_VOCAB.has(t) || NO_NAME.has(t) || TEAM.has(t) || GRADERS[t])) continue;
      return prefix + suffix;
    }
    return null;
  }
  // Produktlinien schließen sich gegenseitig aus (iPhone 15.12.: bei Stadium Club Chrome zählten Topps Now und Joga Bonito)
  // Codex-Test B-025 (16.12.): Match-Attax ist eine eigene Serie.
  const TOPPS_PRODUCTS = [['now', /\bnow\b/], ['living', /\bliving\b/], ['sapphire', /\bsapphire\b/], ['bowman', /\bbowman\b/],
    ['stadium club chrome', n => (/\bstadium\s*club\b/.test(n) && /\bchrome\b/.test(n)) || /\bscc\b|\bstadium\s*chrome\b/.test(n)], ['stadium club', /\bstadium\s*club\b/], // „SCC“ (Chrome-Test 14.12.)
    ['cosmic chrome', /\bcosmic\b/], ['finest', /\bfinest\b/], ['merlin', /\bmerlin\b/], ['museum', /\bmuseum\b/], ['dynasty', /\bdynasty\b/],
    ['inception', /\binception\b/], ['deco', /\bdeco\b/], ['joga bonito', /\bjoga\b|\bbonito\b/], ['match attax', /\bmatch[-\s]*attax\b/],
    ['tier one', /\btier\s*(one|1)\b/], ['eccellenza', /\beccellenza\b/], ['knockout', /\bknockout\b/], ['heritage', /\bheritage\b/],
    ['lost rookies', /\blost\s*rookies\b/], ['simplicidad', /\bsimplicidad\b/], ['gilt', /\bgilt\b/], ['transcendent', /\btranscendent\b/],
    ['luminaries', /\bluminaries\b/], ['lineage', /\blineage\b/], ['reverence', /\breverence\b/], ['allen & ginter', /\ballen\s*(?:&|and)?\s*ginter\b/],
    // F-013 (eBay, 17.12.): Eigene Produktlinien vor dem Oberbegriff Chrome erkennen.
    ['chrome samurai japan', SAMURAI_JAPAN],
    ['platinum anniversary', /\bplatinum[-\s]*anniv(?:ersary)?\b/],
    ['gypsy queen chrome', n => /\bgypsy[-\s]*queen\b/.test(n) && /\bchrome\b/.test(n)],
    ['gypsy queen', /\bgypsy[-\s]*queen\b/],
    // F-036 (Chrome, 17.12.): Update und Hauptserie haben auch bei gleichem Spieler eigene Nummern.
    ['chrome update', n => /\bchrome\b/.test(n) && /\bupdate\b/.test(n)], ['update', /\bupdate\b/],
    ['paddock pass', /\bpaddock\s*pass\b/], ['chrome black', /\bchrome\s*black\b/], ['chrome', /\bchrome\b/]]; // „Chrome Black“ ist ein Produkt (Chrome-Test 14.12.)
  const TOPPS_LEAGUES = [['euro', /\b(euro|em)\s*20\d{2}\b|\buefa\s*euro\b/], ['bundesliga', /\bbundesliga\b|\bbuli\b/], // „BULI“ (Chrome-Test 14.12.)
    ['uefa', /\b(ucc|ucl|uel|uecl|cl|uefa|champions\s*league|club\s*competitions?|europa\s*league)\b/], ['premier league', /\bpremier\s*league\b|\bepl\b/],
    ['mls', /\bmls\b/], ['laliga', /\bla\s*liga\b/], ['serie a', /\bserie\s*a\b/], ['world cup', /\bworld\s*cup\b|\bwm\s*20\d{2}\b/]];
  // F-024 (Archiv): Auch ohne Kartennummer keine Basisverkäufe mit benannten Inserts mischen.
  // F-030 (Chrome, 17.12.): Bei „Shohei Ohtani Big Ticket Player“ endete der Spielername mit „Big“.
  const BIG_TICKET = /\bbig[-\s]+ticket[-\s]+players?\b/i;
  // F-032 (Chrome, 17.12.): „Wrecking Crew“ hinter Ohtani oder vor einem anderen Spieler.
  const WRECKING_CREW = /\bwrecking[-\s]+crew\b/i;
  // F-037 (Chrome, 17.12.): „Perspectives“ hinter dem Spielernamen, mit und ohne Nummer.
  const PERSPECTIVES = /\bperspectives\b/i;
  const F1_INSERTS = [['inside trax', /\binside[-\s]+trax\b/i], ['la passione', /\bla[-\s]+passione\b/i],
    ['driver of the day', /\bdriver[-\s]+of[-\s]+the[-\s]+day\b/i], ['grand prix winner', /\bgrand[-\s]+prix[-\s]+winner\b/i],
    ['podium', /\bpodium\b/i], ['camber', /\bcamber\b/i], ['portrait', /\bportrait\b/i]];
  const TOPPS_INSERTS = [['perspectives', PERSPECTIVES], ['wrecking crew', WRECKING_CREW], ['big ticket players', BIG_TICKET], ['radiating rookies', /\bradiating[-\s]+rookies?\b/], ['helix', /\bhelix\b/],
    ['gamers', /\bgamers\b/], ['ageless alchemy', /\bageless[-\s]+alchemy\b/], ['renaissance', /\brenaissance\b/],
    ['neon nights', /\bneon[-\s]+nights?\b/], ['sensational samurai', /\bsensational[-\s]+samurai\b/],
    ['wonderkids', /\bwonder\s*kids\b/], ['youthquake', /\byouthquake\b/], ['cup hunters', /\bcup\s*hunters?\b/],
    ['say cheese', /\bsay\s*cheese\b/], ['ucl feeling', /\bucl\s*feeling\b/], ['beast mode', /\bbeast\s*mode\b/], ['goalazo', /\bgoalazo\b/],
    ['members only', /\bmembers[-\s]*only\b/], ['moon ballers', /\bmoon\s*ballers?\b/], ['die cut', /\bdie-?\s?cut\b|\bdiecut\b/],
    ['future stars', /\bfuture\s*stars?\b/], ['national debut', /\bnational\s*debut\b/], ['shadow etch', /\bshadow\s*etch\b/],
    ['starball', /\bstar-?\s?ball\b/], ['prodigy', /\bprodig(?:y|ies)\b/], ['first xi', /\bfirst\s*xi\b/], ['behind the lens', /\bbehind\s*the\s*lens\b/],
    ['ultimate stage', /\bultimate\s*stage\b/], ['bonafide ballers', /\bbonafide\b/], ['progression', /\bprogression\b/], ['facing forward', /\bfacing\s*forward\b/], ['last dance', /\blast\s*dance\b/]];
  const toppsInserts = n => new Set((F1.test(n) ? TOPPS_INSERTS.concat(F1_INSERTS) : TOPPS_INSERTS)
    .filter(([, re]) => re.test(n)).map(([k]) => k));
  // F-019: Derselbe Nummernparser entscheidet auch, ob ein Insert-Kürzel vorliegt.
  const toppsCode = number => /^((?:\d{2})?[a-z]{2,6})\d/.exec(number || '')?.[1] || null;
  // Kartennummer ohne „#“ („REFRACTOR 32 TOPPS FINEST“, „BUNDESLIGA 2021 83 PSA 10“, Chrome-Test 14.12.): nur eine einzige allein stehende Zahl
  // ohne Note, Auflage, Saison, Jahr, Pop
  function toppsSoft(n) {
    const s = noSeason(n)
      .replace(new RegExp(`\\b(?:${GRADER_WORDS}|ace|beckett|gem\\s*mint|mint|grade[d]?|pop(?:ulation)?|auto(?:graph)?|on\\s*card\\s*auto)\\s?(?:10|[1-9](?:\\.5)?)(?![0-9])`, 'g'), ' ')
      .replace(/\d*\s?\/\s?\d+/g, ' ').replace(/#\s?[a-z]{0,6}-?\d+/g, ' ').replace(/\b\d+\s*of\s*\d+\b/g, ' ')
      .replace(/\b(?:pop(?:ulation)?|pr|print\s*run|cert)\s?\d+/g, ' '); // „Pop 595“, „PR 477“ sind keine Kartennummern
    const out = new Set();
    for (const m of s.matchAll(/(?:^|[\s(])(\d{1,3})(?=[\s),!.]|$)/g)) {
      const after = s.slice(m.index + m[0].length);
      if (/^\s*(?:jahre|years?|anniversary|jubil\w*|x\b|stk|karten|cards?|tore|goals?|min)/.test(after)) continue;
      out.add(String(+m[1]));
    }
    return out.size === 1 ? [...out][0] : null;
  }
  const COLOR_DE = { rot: 'red', grun: 'green', gruen: 'green', blau: 'blue', lila: 'purple', violett: 'purple', schwarz: 'black', silber: 'silver', gelb: 'yellow', weiss: 'white' };
  // F-056 (Chrome, 18.12.) Grün Pixel /99 hat trotz gleicher Auflage ein eigenes Muster.
  const TEXTURES = ['pixel', 'nucleus', 'fireworks', 'wave', 'raywave', 'mini diamonds', 'mojo', 'speckle', 'shimmer', 'prism', 'prizm', 'atomic', 'pulsar', 'lava', 'sparkle', 'ice', 'geometric', 'negative', 'foilboard', 'superfractor', 'xfractor', 'sepia', 'lazer', 'laser', 'disco', 'snakeskin'];
  const sameSet = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
  // Vereins-Sets („Topps Chrome FC Bayern München“): Verein für die Such-Links zu anderen Preisquellen (nur ohne Liga im Titel)
  const TOPPS_TEAMS = [['Bayern', /\bbayern\b|\bfcb\b/], ['Dortmund', /\bdortmund\b|\bbvb\b/], ['Real Madrid', /\breal\s*madrid\b/],
    ['Barcelona', /\bbarcelona\b|\bbarca\b/], ['Manchester City', /\bman(chester)?\s*city\b/], ['Manchester United', /\bman(chester)?\s*(united|utd)\b/],
    ['Liverpool', /\bliverpool\b/], ['Arsenal', /\barsenal\b/], ['Chelsea', /\bchelsea\b/], ['PSG', /\bpsg\b|\bparis\s*saint/],
    ['Juventus', /\bjuventus\b/], ['AC Milan', /\bac\s*milan\b/], ['Inter', /\binter\s*(milan|mailand)?\b/], ['Tottenham', /\btottenham\b|\bspurs\b/]];
  const toppsTeam = n => { const m = TOPPS_TEAMS.find(([, re]) => re.test(n)); return m ? m[0] : null; };
  // Titel ganz in Großbuchstaben („MANUEL NEUER TOPPS UCC …“, iPhone 15.12.): Kürzel-Regel (UCC, RC) gilt dann nur für 2–3 Buchstaben
  const allCaps = s => { const L = s.replace(/[^A-Za-zÀ-ÿ]/g, ''); return L.length >= 8 && L.replace(/[^A-ZÀ-Þ]/g, '').length / L.length > 0.8; };
  const nameCase = w => w.toLowerCase().replace(/(^|[-'’])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
  // F-034 (Chrome, 17.12.): „Topps Chrome 50/50 … #43 HR #27“. Die Serie kann selbst nummeriert sein.
  function toppsEventNumbers(n) {
    if (!/\b50\/50\b/.test(n) || !/\btopps\s+(?:chrome\s+)?50\/50\b|\b(?:hr|sb|home run|stolen base)\s*#\s*\d+\b/.test(n))
      return { cardText: n, eventSeries: false, event: null };
    const milestone = /\b(hr|sb|home run|stolen base)\s*#\s*0*(\d{1,3})\b/.exec(n);
    const event = milestone ? (/^h/.test(milestone[1]) ? 'hr' : 'sb') + milestone[2] : null;
    const text = n.replace(/\b50\/50\b/, ' ');
    return { cardText: milestone ? text.replace(milestone[0], ' ') : text, eventSeries: true, event };
  }
  function toppsParts(p) {
    const player = [];
    let ambiguous = false;
    let started = false;
    const caps = allCaps(String(p.title));
    // Codex-Test B-057 (16.12.): „Pop 3“ ist kein Spieler.
    // F-010 (Chrome, 16.12.): Druckmuster vor dem Spielernamen sind keine Namensteile.
    // F-065 (Chrome, 18.12.) „Formel 1“ enthält weder den Fahrernamen noch die Kartennummer.
    const racing = F1.test(p.n);
    const series = new RegExp('(?<!#)' + F1.source, 'gi');
    let subject = String(p.title);
    if (racing) {
      subject = subject.replace(series, ' ').replace(/\b(?:oracle[-\s]+)?red[-\s]*bull(?:[-\s]+racing)?\b/gi, ' ')
        .replace(/\bit-?\d{1,3}\b/gi, ' ').replace(/\b(?:abu dhabi|italien|italy|usa)(?:[-\s]+gp)?\b/gi, ' ');
      for (const [, re] of F1_INSERTS) subject = subject.replace(re, ' ');
    }
    const nameTitle = subject.replace(SAMURAI_JAPAN, ' ').replace(JAPAN_EDITION, ' ').replace(NATIONAL_CHICAGO, ' ')
      .replace(/\blogo[-\s]+fractor\b/gi, ' ')
      .replace(BIG_TICKET, ' ').replace(WRECKING_CREW, ' ')
      .replace(PERSPECTIVES, ' ')
      .replace(/\b(?:(?:los angeles|la)\s+)?(?:dodgers|angels)\b/gi, ' ')
      .replace(/\b(?:neon[-\s]+nights?|sensational[-\s]+samurai)\b/gi, ' ').replace(/\bpop(?:ulation)?\s*[:.#-]?\s*\d+\b/gi, ' ')
      .replace(/\b(?:mini[-\s]*diamonds?|ray[-\s]*wave|members[-\s]*only)\b/gi, ' ');
    for (let raw of nameTitle.split(/[^A-Za-zÀ-ÿ'’.-]+/)) {
      if (raw === '-' && player.length === 1) continue; // Getrennte Nachname - Vorname-Schreibweise
      if (/^[A-ZÀ-Þ][A-Za-zÀ-ÿ]{3,}RC$/.test(raw)) raw = raw.slice(0, -2); // „BELLINGHAMRC“ (Chrome-Test 14.12.)
      const t = norm(raw).replace(/[.'’-]/g, '');
      const bare = raw.replace(/[-.]/g, '');
      // „AUTO-GREEN“: Bindestrich-Wort mit Fachbegriff ist kein Name („Alexander-Arnold“ schon)
      const vocabPart = /-/.test(raw) && norm(raw).split('-').some(x => TOPPS_VOCAB.has(x.replace(/[.'’]/g, '')) || GRADERS[x]);
      // Kurze Vornamen in Versalien (MAX VERSTAPPEN) vor dem Nachnamen erhalten.
      const shortFirst = racing && !started && /^[A-Z]{3}$/.test(bare) &&
        new RegExp('\\b' + bare + '\\s+[A-Z]{4,}\\b').test(nameTitle);
      const abbr = !shortFirst && (caps ? bare.length <= 3 && !started : /^[A-Z0-9]{2,3}$/.test(bare) || /\d/.test(bare));
      // Codex-Test B-056 (16.12.): Ein einzelner Vorname vor einer Farbe oder einem Vereinswort reicht nicht.
      // Ein ausdrücklich genannter Verein (Aston Villa), eine Auflage oder ein Refractor liefert zusätzlichen Kontext.
      if (player.length === 1 && (TEAM.has(t) || COLORS.includes(t) || t === 'bronze') &&
          !toppsTeam(p.n) && !/\b(?:aston[- ]villa|red[- ]bull|red[- ]star|black[- ]label|gold[- ]label|refractor|fc|sv|vfl)\b/.test(p.n) &&
          !toppsSerial(p.n) && !/[#\d]/.test(p.n.slice(p.n.indexOf(norm(player[0])), p.n.indexOf(t, p.n.indexOf(norm(player[0])) + player[0].length)))) {
        ambiguous = true;
        player.push(raw);
        break;
      }
      const isName = bare.length >= 2 && !/-$/.test(raw) && !/^[A-Z]{1,4}-[A-Z0-9]{1,4}$/.test(raw) && // Kartencode „BA-JI“, „CA-KY“
         /^[A-ZÀ-Þ]/.test(raw) && !abbr && !vocabPart && !COLOR_DE[t] && !TOPPS_VOCAB.has(t) && !NO_NAME.has(t) && !TEAM.has(t) && !GRADERS[t];
      if (isName) { player.push(raw.replace(/[.'’]$/, '')); started = true; if (player.length === 3) break; }
      else if (started) break;
    }
    // Codex-Test B-020 (16.12.): Namen nach der Serie auch in Kleinschreibung lesen.
    if (!player.length) {
      const candidate = [];
      for (const word of nameTitle.split(/[^A-Za-zÀ-ÿ'’-]+/)) {
        const k = norm(word);
        if (/^[a-zà-ÿ][a-zà-ÿ'’-]+$/.test(word) && !TOPPS_VOCAB.has(k) && !TEAM.has(k) &&
            !NO_NAME.has(k) && !GRADERS[k] && !COLOR_DE[k] && !TEXTURES.includes(k)) candidate.push(nameCase(word));
        else if (candidate.length >= 2) break;
        else candidate.length = 0;
        if (candidate.length === 3) break;
      }
      if (candidate.length >= 2) player.push(...candidate);
    }
    if (caps) player.forEach((w, i) => { player[i] = nameCase(w); });
    const seasonText = spacedSeason(p.n);
    const ym = /\b(20\d{2})\s*[-\/]\s*(\d{2,4})\b/.exec(seasonText) || /\b((?:19|20)\d{2})\b/.exec(seasonText);
    const year = ym ? (ym[2] ? `${ym[1]}-${ym[2].slice(-2)}` : ym[1]) : null;
    // Codex-Test B-036 (16.12.): „Super Fractor“ und „Case-Hit“ sind keine Basisdrucke.
    const pn = seasonText.replace(/\b(x|super)[-\s]+fractor\b/g, '$1fractor').replace(/\bcase-hit\b/g, 'case hit').replace(/\btoppsnow\b/g, 'topps now')
      .replace(/\bray[-\s]+wave\b/g, 'raywave').replace(/\bmini[-\s]*diamonds?\b/g, 'mini diamonds');
    const prod = TOPPS_PRODUCTS.find(([, re]) => typeof re === 'function' ? re(pn) : re.test(pn));
    const lg = TOPPS_LEAGUES.find(([, re]) => re.test(pn));
    const { cardText, eventSeries, event } = toppsEventNumbers(racing ? pn.replace(series, ' ') : pn);
    const serial = toppsSerial(cardText);
    const auto = hasSignature(pn);
    const number = toppsNumber(cardText, p.title, auto);
    const cn = pn.replace(GRADE_GOLD, ' ').replace(/\b(red[-\s]*bull|red[-\s]*star|red[-\s]*devils|black[-\s]*label)\b/g, ' ').replace(/\bchrome\s*black\b/g, 'chrome');
    const colors = new Set([...cn.matchAll(/\b(gold|orange|red|green|blue|purple|aqua|black|pink|silver|yellow|magenta|teal|bronze|white|weiss|rot|grun|gruen|blau|lila|violett|schwarz|silber|gelb)\b/g)].map(m => COLOR_DE[m[1]] || m[1]));
    const textures = new Set(TEXTURES.filter(t => new RegExp(`\\b${t}\\b`).test(pn)));
    if (/\blogo[-\s]*fractor\b/.test(pn)) textures.add('logofractor');
    const first = player.length >= 2 ? norm(player[0]).replace(/[^a-z]/g, '') : null;
    return {
      nationalChicago: NATIONAL_CHICAGO.test(pn),
      japanEdition: JAPAN_EDITION.test(pn.replace(SAMURAI_JAPAN, ' ')),
      player: player.join(' '), ambiguous, first, surname: player.length ? norm(player[player.length - 1]) : null, year, seasons: toppsSeasons(pn),
      product: prod ? prod[0] : null, league: lg ? lg[0] : null, number, soft: toppsSoft(cardText), serial, auto, eventSeries, event,
      inserts: toppsInserts(pn), code: toppsCode(number),
      color: [...colors][0] || null, colors, textures,
      refractor: /\b(refractors?|ref|xfractor|superfractor)\b/.test(pn),
      variation: /\b(variation|var|ssp|case\s*hit)\b/.test(pn), relic: /\b(patch|relic|jersey|trikot|memorabilia)\b/.test(pn),
      parallelWord: /\bparallel\b/.test(pn),
    };
  }

  // Suchbegriffe für eBay „verkaufte Artikel“: von genau nach grob
  function soldQueries(p, match) {
    const g = p.grading;
    const gradeTxt = g && g.firm && g.grade ? gradeQuery(g) : '';
    const J = a => a.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    if (p.game==='pokemon' && classicDeck(p.n)) {
      const total=match?.set?.id===JP_CLASSIC.id ? 32 : 34;
      const num=deckNumber(p.n,total), name=p.species?.[0]?.find(t=>p.w.includes(t));
      if (!num || !name) return [];
      return [J([name, p.w.includes('ex') && 'ex', num.padStart(3,'0')+'/0'+total,gradeTxt]),
        J([name,'tcg classic',gradeTxt])];
    }
    if (p.game === 'pokemon' && match && match.ok) {
      if (match.set.id === 'exu') {
        const de = p.lang === 'de', name = de ? 'icognito' : 'unown';
        const id = match.card.localId === '%3F' ? '?' : match.card.localId;
        return [J([name,id+'/28',gradeTxt]),J([name,de?'verborgene mächte':'unseen forces',gradeTxt])];
      }
      const nm = x => words(x || '').filter(t => !GENERIC.has(t) && t.length > 1).slice(0, 2).join(' ');
      // wie gedruckt („023“, „SM211“, „TG03“): steht die Nummer im Titel mit führenden Nullen („009/185“), diese Form
      // (TCGdex führt manche Sets als „9“, iPhone 14.12. Celebi 009/185)
      const num = p.w.find(t => /\d/.test(t) && t.length > match.card.localId.length && normId(t) === normId(match.card.localId)) || match.card.localId;
      const den = match.set.total && /^\d+$/.test(num) ? `${num}/${String(match.set.total).padStart(num.length, '0')}` : null;
      const qs = [];
      if (match.set.classic) {
        for (const k of (match.set.released || '') >= '2026' ? ['classic collection', '30th'] : ['celebrations', 'classic collection']) {
          if (p.lang === 'de') qs.push(J([nm(match.card.de), k, gradeTxt]));
          qs.push(J([nm(match.card.en), k, gradeTxt]));
        }
        return [...new Set(qs)];
      }
      if (p.lang === 'de') qs.push(J([nm(match.card.de), num, gradeTxt]));
      qs.push(J([nm(match.card.en), num, gradeTxt]));
      if (den) qs.push(J([den, gradeTxt]));
      // Promos schreiben Verkäufer sehr unterschiedlich („SM211“, „SM 211“, „#211“) → breite Suche, Nummer prüft der Filter
      if (Object.values(PROMO_SETS).includes(match.set.id) || /-P$/.test(match.set.id)) qs.push(J([nm(p.lang === 'de' ? match.card.de : match.card.en), 'promo', gradeTxt]));
      return [...new Set(qs)];
    }
    if (p.game === 'onepiece' && p.opCode) {
      const v = p.variant || {};
      const extra = v.red ? 'red' : v.manga ? (/\bsuper\b/.test(p.n) && !/\bmanga\b/.test(p.n) ? 'super' : 'manga') : v.wanted ? 'wanted'
        : v.sp ? 'sp' : v.alt ? 'alt art' : '';
      const prbWord = v.prb == null || /^PRB/.test(p.opCode) ? '' : /\bprb\b|\bprb\s*-?\s*0?\d\b/.test(p.n) ? 'prb' : 'best';
      const series = OP_MAGAZINE.test(p.n) ? 'magazine' : /\bheroines?\b/.test(p.n) ? 'heroines' : [...opDecks(p)][0];
      return [...new Set([J([p.opCode, series, prbWord, extra, gradeTxt]), J([p.opCode, gradeTxt])])];
    }
    if (p.game === 'topps') {
      const t = toppsParts(p);
      if (!t.player || secondPlayer(p.n)) return [];
      // Jahr und Liga nicht in die Suche (Schreibweisen „2020/21“, „20-21“, „UCL“, „Champions League“ …): prüft der Filter
      const ser = t.serial ? `/${t.serial}` : '';
      const par = [...t.colors, t.refractor && 'refractor', ...t.textures];
      const ev = t.product === 'now' && !t.number && !t.soft ? toppsEventWords(p).slice(0, 2) : []; // „Derby Win“ (Nutzer 14.12.)
      return [...new Set([
        J([t.player, 'topps', t.product, t.japanEdition && 'japan', t.nationalChicago && 'national chicago',
          t.eventSeries && '50/50', ...t.inserts, ...ev, t.auto && 'auto', ...par, ser, gradeTxt]),
        J([t.player, 'topps', t.product, t.auto && 'auto', ...(t.product ? [] : par), gradeTxt]),
        J([t.player, 'topps', t.auto && 'auto', gradeTxt]),
      ])];
    }
    // F-001: Setname vor Füllwörtern und Auflagenzusätzen, damit „D&P“ die Suche nicht abschneidet.
    if (p.game === 'pokemon' && p.species?.length) {
      const print = dpPrint(p.n);
      const series = p.lang === 'ja' && eSeriesName(p.n);
      if (series || print?.name) {
        const name = p.species[0].find(x => p.w.includes(x));
        if (name) return [J([name, series || print.name, gradeTxt])];
      }
    }
    // unbekannt: Titel ohne Füllwörter
    // „Portgas D. Ace“: Grader-Namen, die auch normale Wörter sind, nur mit Note direkt dahinter weglassen
    const keep = p.w.filter((t, i) => !TOPPS_VOCAB.has(t) && !(GRADERS[t] && !(WORD_GRADERS.has(t) && !isGrade(p.w[i + 1] || ''))) && !NEG.has(t) && !GRADE_FILL.has(t) && !isGrade(t) && !/^\d{5,}$/.test(t) &&
      !['pokemon', 'tcg', 'karte', 'card', 'game', 'mit', 'with', 'und', 'and', 'japanisch', 'japanese', 'deutsch', 'englisch', 'english', 'jp', 'jap', 'cert', 'pop', 'vintage', 'swirl', 'bandai', 'one', 'piece',
      'karten', 'carte', 'cartes', 'carta', 'nintendo', 'sammelkarte', 'company', 'the', 'de', 'fr', 'it', 'en', 'jpn', 'giapponese', 'chinesisch', 'koreanisch', 'francais', 'franzosisch', 'ccg', 'holo', 'gem', 'mt', 'set'].includes(t));
    // Pokémon-Name zuerst und doppelte Wörter weg (iPhone 14.12.: „Vstar Universe Fa/Electivire Vstar Universe“ ergab
    // „sword shield vstar universe fa“ ohne Electivire); „Sword & Shield“ / „Scarlet & Violet“ sind nur die Ära
    const era = new Set([...(/\bsword\s*(?:&|and|und)?\s*shield\b/.test(p.n) ? ['sword', 'shield'] : []), ...(/\bscarlet\s*(?:&|and|und)?\s*violet\b/.test(p.n) ? ['scarlet', 'violet'] : [])]);
    const names = new Set((p.species || []).map(g => g[0]).filter(x => keep.includes(x)));
    const order = [...new Set([...keep.filter(t => names.has(t)), ...keep.filter(t => !names.has(t) && !era.has(t))])];
    return [J([order.slice(0, 5).join(' '), gradeTxt])];
  }

  // Filter für verkaufte Treffer: gleicher Grader + gleiche Note (bzw. ungegradet), gleiche Karte, passende Sprache
  // Sammel-Slabs im Verkauf („Tohoku Hiroshima Fukuoka Pikachu 260 261 289/SV-P“): drei oder mehr verschiedene
  // Kartennummern im Titel (ohne Noten bis 10, Gesamtzahlen hinter „/“, Jahreszahlen, „Pop 123“)
  function lotNumbers(n) {
    const set = new Set();
    for (const m of n.replace(/\bpop\s*\d+/g, ' ').matchAll(/(^|[^a-z0-9.,\/#])#?(\d{2,3})(?![0-9a-z.,])/g)) if (+m[2] > 10) set.add(+m[2]);
    return set.size;
  }
  // F-031 (Machollo in Chrome, 17.12.): Das PSA-Label nennt „BASE SET 1999-2000“.
  const fourthPrint = n => /\b(?:4th|fourth)[- ]*print(?:ing)?\b|\b4\.?\s*druck\b/.test(n) ||
    (/\b1999\s*[-/]\s*2000\b/.test(n) && /\b(?:base[- ]?set|grundset|basis[- ]?set)\b(?!\s*(?:2|ii)\b)|\/\s*102\b/.test(n));
  const SHADOWLESS_RE = /\bshadow\s?less\b/;
  // F-039 (Chrome, 17.12.): „Crimp Error“ erhielt den normalen RAW-Preis. Das Ausmaß ist individuell.
  // „Error“ allein kann auch einen katalogisierten Druck bezeichnen, z. B. eine fehlerhafte Textauflage.
  const physicalDefect = n => /\b(?:crimp(?:ed|ing|fehler)?|mis[- ]?cut|fehl[- ]?schnitt|fehlstanzung|verschnittene?)\b/.test(n);
  // F-038 (Chrome, 17.12.): Evoli 133/165 hat mehrere Stempel, teils ohne das Wort „Stamp“.
  const EVENT_STAMPS = [
    [/\b(?:snow[- ]?flake|schneeflocke|(?:weihnachts|advents?|festtags)[- ]?kalender|(?:holiday|advent|christmas)[- ]+calendar)\b/, 'Schneeflocke', 'snowflake'],
    [/\b(?:pokemon[- ]+(?:together|gemeinsam)|(?:gemeinsam|together)[- ]+(?:post|stamp|stempel|event))\b/, 'Pokémon Together', 'pokemon together'],
  ];
  const eventStamp = n => EVENT_STAMPS.find(([re]) => re.test(n));
  // F-072 (Chrome, 18.12.) EN-Promos aus ETBs mit zweitem Druck unter derselben Nummer.
  // Abgleich der Nummern mit https://miketendo64.com/2023/03/24/guide-pokemon-tcg-scarlet-violet-black-star-promos/
  const CENTER_SVP = new Set([13,14,27,44,51,65,66,75,97,98,123,129,141,159,173,189,203,209,210]);
  function centerPrint(n) {
    const center = /\b(?:pokemon[-\s]*cent(?:er|re)|p\.?c\.?[-\s]+(?:stamp(?:ed)?|logo|etb)|center[-\s]+stamp(?:ed)?)\b/.test(n);
    const plain = /\b(?:un[-\s]?stamped|ungestempelt\w*|regular[-\s]+etb|standard[-\s]+etb)\b/.test(n);
    const other = /\b(?:gamestop|game[-\s]+stop|best[-\s]*buy|staff|prerelease)\b/.test(n) || eventStamp(n);
    if (other || (plain && (center || POKE_VARIANTS[0].test(n)))) return 'conflict';
    if (center) return 'center';
    return plain ? 'plain' : 'missing';
  }
  // Codex-Test B-012 (16.12.): „Pokémon Center Logo“ kennzeichnet den Sonderdruck.
  const POKE_VARIANTS = [/\bpokemon[-\s]+cent(?:er|re)[-\s]+(?:promo|logo)\b|\bstamp(ed|s)?\b|\bstempel\b|\bgestempelt\b/, /\bpre[-\s]?release\b/, /\bstaff\b/, /\bbox\s*-?topper\b|\bjumbo\b|\boversized?\b/,
    /\b(error|misprint|fehldruck|miscut|fehlschnitt|crimp\w*)\b/];
  const differentPrint = (a, b, skipStamp = false) => {
    const stamp = eventStamp(a);
    return stamp !== eventStamp(b) || POKE_VARIANTS.some((re, i) => (i !== 0 || (!stamp && !skipStamp)) && re.test(a) !== re.test(b));
  };
  // Kartennummern im Titel: „011/020“ (vor dem Schrägstrich) und „#011“, ohne Noten, Jahre und Zertifikatsnummern
  const cardNums = n => {
    const out = new Set();
    for (const m of n.matchAll(/(?:^|[^a-z0-9.])([a-z]{0,3}\d{1,3}[a-z]?)\s*\/\s*([a-z]{0,3}\d{2,3}|[a-z]{1,2}-?p)(?![a-z0-9])/g))
      if (!(m[2] === '10' && /^\d+$/.test(m[1]) && +m[1] <= 10) && !GRADER_START.test(m[1]) && !GRADER_START.test(m[2])) out.add(normId(m[1]));
    for (const m of n.matchAll(/#\s?([a-z]{0,3}\d{1,3}[a-z]?)(?![0-9a-z\/])/g)) out.add(normId(m[1]));
    return out;
  };
  // Codex-Test B-027 (16.12.): „Sprung im Case“ und „case with crack“.
  const CRACK_RE = /\b(?:sprung|riss|crack)\s+(?:im|in|am|in the)\s+(?:case|slab|holder|hulle)\b|\b(?:case|slab|holder|hulle)\s+(?:mit|with)\s+(?:a |einem )?(?:riss|sprung|crack)\b|\bcrack(?:ed)?\s*(?:slab|case|holder|hulle)\b|\b(?:slab|case|holder)\s*(?:is\s*)?crack(?:ed)?\b|\b(?:broken|damaged|beschadigt\w*|gebrochen\w*|gesprungen\w*|kaputt\w*)\s*(?:slab|case|holder|hulle)\b|\b(?:slab|case|hulle)\s*(?:beschadigt|gebrochen|gesprungen|kaputt)\w*/;
  // Turnier-/Preiskarten (Treasure Cup, Winner, Judge …) sind eigene Drucke mit eigenem Preis
  // F-009 (Chrome, 16.12.): „OP Day '24“ und „One Piece Day 2024“ benennen dieselbe Veranstaltung.
  const OP_DAY = /\b(?:one\s*piece|op)\s*day\b/;
  const dayYear = n => /\b(?:one\s*piece|op)\s*day\s*[-']?\s*(?:20)?(2\d|3\d)\b/.exec(n)?.[1];
  const OP_PRIZE = [[/\btreasure\s*cup\b/, 'Treasure Cup', 'treasure cup'], [/\bwinner\b/, 'Winner', 'winner'], [/\bjudge\b/, 'Judge', 'judge'],
    [/\bchampion(?:ship)?s?\b/, 'Championship', 'championship'], [/\bfinalist\b/, 'Finalist', 'finalist'], [OP_DAY, 'One Piece Day', 'one piece day']];
  // Jubiläumsdrucke („2nd Anniversary“) sind eigene Karten (Gesamttest 15.12.: Teach 2nd Anniversary OP09-081 PSA 10 bekam
  // ST-27-Verkäufe für 24–40 € dazu, nur als Ausreißer aussortiert)
  const OP_ANNIV = /\b\d+\s*(?:st|nd|rd|th)\s*ann(?:iv\w*|i)?\b|\banniversary\b|\bjubil\w*/; // auch „2nd Anni Set“ (Stichprobe 15.12.), „3rd Ann“ (iPhone 15.12.)
  const annivNo = n => { const m = /\b(\d+)\s*(?:st|nd|rd|th)\s*(?:ann\b|anni)/.exec(n); return m ? +m[1] : null; };
  // Englische Set-Namen: nennt ein Verkauf ein anderes Set als das der Kartennummer, ist es ein Nachdruck/SP aus diesem Set
  // (Chrome-Stichprobe 15.12.: „Shirahoshi EB01-057 Alt Art“ zählte „2025 … A Fist of Divine Speed … Alternate Art“ = SP aus OP11)
  const OP_SET_NAMES = [['OP01', /\bromance\s*dawn\b/], ['OP02', /\bparamount\s*war\b/], ['OP03', /\bpillars?\s*of\s*strength\b/],
    ['OP04', /\bkingdoms?\s*of\s*intrigue\b/], ['OP05', /\bawakening\s*of\s*the\s*new\s*era\b/], ['OP06', /\bwings\s*of\s*the\s*captain\b/],
    ['OP07', /\b500\s*years\s*in\s*the\s*future\b/], ['OP08', /\btwo\s*legends\b/], ['OP09', /\bemperors\s*in\s*the\s*new\s*world\b/],
    ['OP10', /\broyal\s*blood\b/], ['OP11', /\bfist\s*of\s*divine\s*speed\b/], ['OP12', /\blegacy\s*of\s*the\s*master\b/],
    ['OP13', /\bcarrying\s*on\s*his\s*will\b/], ['EB01', /\bmemorial\s*collection\b/], ['EB02', /\banime\s*25th\s*collection\b/],
    // iPhone 16.12.: „Katakuri OP11-067 Alt Art“ zählte „2026 One Piece The Time of Battle … #OP11-067“ (Nachdruck aus OP16)
    ['OP14', /\bazure\s*seas?'?s?\s*seven\b/], ['OP15', /\badventure\s*on\s*kami'?s?\s*island\b/], ['OP16', /\btime\s*of\s*battle\b/],
    // Codex-Test B-030 (16.12.): Nachdrucke auch ohne explizites Kürzel erkennen.
    ['OP17', /\bworld'?s?\s*strongest\s*warriors\b/], ['OP18', /\bdominance\s*of\s*god\b/],
    ['OP19', /\bcome\s+in,?\s+world\b/],
    ['EB03', /\bheroines?\s*(?:edition\s*)?vol(?:ume)?\.?\s*1\b/],
    ['EB05', /\bheroines?\s*(?:edition\s*)?vol(?:ume)?\.?\s*2\b/]];
  // F-017 (eBay, 17.12.): Ein SP ohne Setbeleg bestätigt keine Heroines-Ausgabe.
  // EB03 kann selbst die Kartennummer eines späteren EB05-Nachdrucks sein.
  const yearsOf = n => [...n.matchAll(/(?:^|[^0-9])(199\d|20[0-3]\d)(?![0-9])/g)].map(m => +m[1]);
  function heroines(p) {
    const sets = new Set([...p.n.matchAll(/\beb\s*-?\s*(03|05)\b(?!\s*-\s*\d)/g)].map(m => 'EB' + m[1]));
    for (const code of opNamedSets(p.n)) if (code === 'EB03' || code === 'EB05') sets.add(code);
    if (sets.size > 1) return 'conflict';
    if (sets.size) return [...sets][0];
    if (/^EB(?:03|05)-/.test(p.opCode || '')) return p.opCode.split('-')[0];
    return /\bheroines?\b/.test(p.n) ? 'heroines' : null;
  }
  function otherHeroines(p, q) {
    const a = heroines(p), b = heroines(q);
    if (a !== b || a === 'conflict') return true;
    if (a !== 'heroines') return false;
    const py = yearsOf(p.n), qy = yearsOf(q.n);
    return py.length > 0 && qy.length > 0 && !py.some(y => qy.includes(y));
  }
  const opNamedSets = n => OP_SET_NAMES.filter(([, re]) => re.test(n)).map(x => x[0]);
  // Set-Kürzel im Verkaufstitel, die nicht zum Angebot gehören (PSA-Etikett „2026 ONE PIECE OP16 EN … #067“ mit Code OP11-067);
  // EB04 erschien auf Englisch in OP14/OP15 („OP14-EB04“)
  const opForeignCodes = (q, own) => [...q.n.matchAll(/\b(op|eb)\s?-?(\d{2})\b/g)].map(x => x[1].toUpperCase() + x[2])
    .filter(c => !own.has(c) && !(c === 'EB04' && (own.has('OP14') || own.has('OP15'))) && !((c === 'OP14' || c === 'OP15') && own.has('EB04')));
  // Ein ST-Code in der Kartennummer selbst (ST04-003) ist kein zusätzlicher Nachdruck.
  const opDecks = p => new Set([...p.n.matchAll(/\bst\s*-?\s*(\d{2})\b/g)]
    .map(m => 'ST' + m[1]).filter(code => !p.opCode?.startsWith(code + '-')));
  const opOwnSets = p => { // Set aus dem Kartencode (auch „OP01-120“ ohne Katalog), Set-Kürzeln und Set-Namen im Titel
    const m = /^([a-z]+)-?(\d{2})/i.exec(p.opCode || '');
    const out = new Set([m ? m[1].toUpperCase() + m[2] : null, ...[...p.n.matchAll(/\b(op|eb|st|prb)\s?-?(\d{2})\b/g)].map(x => x[1].toUpperCase() + x[2]), ...opNamedSets(p.n)].filter(Boolean));
    if (out.has('EB04')) { out.add('OP14'); out.add('OP15'); } // EB04 erschien auf Englisch in OP14/OP15
    return out;
  };
  // F-044 (Chrome, 17.12.): Derselbe Code steht auf mehreren Drucken. Auch ohne
  // Jahr widersprechen sich ausdrücklich genannte SR und SEC. SP bleibt separat.
  function opRarity(n) {
    const sec = /\b(?:secp?|secret[- ]*rare)\b/.test(n);
    const sr = /\b(?:srp?|super[- ]*rare)\b/.test(n);
    return sec && sr ? 'unklar' : sec ? 'SEC' : sr ? 'SR' : null;
  }
  const OP_MAGAZINE = /\bpsa[-\s]+(?:magazin(?:e)?|exclusive?)\b/;
  const OP_PRIZE_ANY = /\bprize\b|\bpreis\s?karte\b/; // nur „Prize Card“ / „Preiskarte“ ohne Turniernamen
  const prizeKinds = n => OP_PRIZE.filter(([re]) => re.test(n)).map(x => x[1]);
  const OP_RANK = /\btop\s?(4|8|16|32|64|128|256)\b/;
  // F-060 (Chrome, 18.12.) Die College-Basketball-Promo kann auch US Voyage
  // nennen. US Voyage allein belegt das Basketball-Motiv nicht.
  const OP_BASKETBALL = /\bcollege[-\s]+basketball\b/;
  const OP_VOYAGE = /\bu\.?s\.?[-\s]+voyage\b/;
  const OP_LOOSE = [/\bpre-?release\b/, /\bstorage\s*box\b/, /\bstandard\s*battle\b/, /\bflagship\b/, OP_RANK,
    /\bcampaign\b/, OP_DAY, OP_BASKETBALL, OP_VOYAGE]; // auch „Treasure Campaign Pack“, „One Piece Day '24“ (iPhone 15.12.)
  // Codex-Test B-032 (16.12.): Auch das Angebot kann den Sonderdruck tragen.
  const rankOf = n => (OP_RANK.exec(n) || [])[1];
  function otherEvent(p, q) {
    const py = dayYear(p), qy = dayYear(q);
    if (py && qy && py !== qy) return true;
    const a = rankOf(p), b = rankOf(q);
    if (a !== b && (a && b || ![p, q].every(x => OP_PRIZE_ANY.test(x) || prizeKinds(x).length))) return true;
    return OP_LOOSE.some(re => re !== OP_RANK && re.test(p) !== re.test(q) &&
      !(re === OP_VOYAGE && OP_BASKETBALL.test(p) && OP_BASKETBALL.test(q)));
  }
  // Wie unterscheidet sich ein Verkauf (gleiche Karte) vom Angebot? Kurzer Name für „nicht gezählt“ im Etikett (D, Nutzer 15.12.)
  // F-069 (eBay, 18.12.) „Pre-Errata“ enthält selbst „Errata“. Jeden Hinweis nur einmal auswerten.
  function opTextPrint(n) {
    const prints = new Set();
    for (const [, prefix] of n.matchAll(/\b(?:(pre|post|non|no|before|after)[-\s]*)?errat(?:a|um)\b/g))
      prints.add(/^(pre|non|no|before)$/.test(prefix) ? 'Pre-Errata' : 'Errata');
    return prints.size > 1 ? 'unklar' : [...prints][0] || null;
  }
  const OP_VNAME = { red: 'Red Manga', manga: 'Super Alt Art / Manga', wanted: 'Wanted Poster', sp: 'SP', tr: 'Treasure Rare', alt: 'Alt Art', normal: 'ohne Versionsangabe im Titel' };
  function versionDiff(p, title) {
    const q = parse(title, { game: p.game }), out = [];
    if (p.game === 'onepiece') {
      if (opVariant(q) !== opVariant(p)) out.push(OP_VNAME[opVariant(q)]);
      if (opTextPrint(p.n) !== opTextPrint(q.n)) out.push(opTextPrint(q.n) || 'Textfassung fehlt');
      if (opRarity(q.n) && opRarity(q.n) !== opRarity(p.n)) out.push('Seltenheit ' + opRarity(q.n));
      const a = (p.variant || {}).prb, b = (q.variant || {}).prb;
      if (a !== b) out.push(b == null ? 'Original statt PRB' : b ? `PRB-0${b}-Nachdruck` : a ? 'PRB-Ausgabe fehlt' : 'PRB-Nachdruck');
      if (hasSignature(q.n) !== hasSignature(p.n)) out.push(hasSignature(q.n) ? 'signiert' : 'ohne „signiert“ im Titel');
      if (OP_ANNIV.test(q.n) !== OP_ANNIV.test(p.n) ||
          (annivNo(p.n) && annivNo(q.n) && annivNo(p.n) !== annivNo(q.n))) out.push('Jubiläum');
      { const qv = q.variant || {}, pv = p.variant || {}; if (!!qv.silver !== !!pv.silver) out.push(pv.silver ? 'ohne „Silver“' : 'Silver'); if (!!qv.gold !== !!pv.gold) out.push(pv.gold ? 'ohne „Gold“' : 'Gold'); }
      const qk = prizeKinds(q.n);
      if (qk.length && !prizeKinds(p.n).some(k => qk.includes(k))) out.push(qk[0]);
      else if (!qk.length && OP_PRIZE_ANY.test(q.n) && !OP_PRIZE_ANY.test(p.n)) out.push('Preiskarte');
      if (otherEvent(p.n, q.n)) out.push((/\bcampaign\b/.test(q.n) || OP_DAY.test(q.n)) && !OP_LOOSE.slice(0, 5).some(re => re.test(q.n)) ? 'Aktions-/Promo-Druck' : 'Turnier-/Pre-Release-Druck');
      if (OP_MAGAZINE.test(p.n) !== OP_MAGAZINE.test(q.n)) out.push('PSA-Sonderdruck');
      if (otherHeroines(p, q)) out.push('Heroines-Ausgabe nicht belegt');
      if (!sameSet(opDecks(p), opDecks(q))) out.push('anderes Starterdeck');
      const qs = opNamedSets(q.n), own = opOwnSets(p);
      const qf = opForeignCodes(q, own);
      if (qs.length && !qs.some(c => own.has(c)) && !out.includes(OP_VNAME.sp)) out.push(`Nachdruck/SP aus ${qs[0]}`);
      else if (qf.length && !out.includes(OP_VNAME.sp)) out.push(`Nachdruck/SP aus ${qf[0]}`);
      // „ohne Versionsangabe, Jubiläum“ (Chrome-Test 15.12.): der genauere Grund genügt; Treasure Cup ist schon ein Turnierdruck
      if (out.length > 1 && out[0] === OP_VNAME.normal) out.shift();
      if (out.includes('Turnier-/Pre-Release-Druck') && out.length > 1) out.splice(out.indexOf('Turnier-/Pre-Release-Druck'), 1);
    } else if (p.game === 'pokemon') {
      // fehlt das Wort nur im Verkaufstitel, kann es dieselbe Karte sein: so benennen (iPhone 15.12.: „ohne Reverse“ war unklar)
      if (hasSignature(q.n)) out.push('Signatur');
      if (!!q.firstEd !== !!p.firstEd) out.push(q.firstEd ? '1. Edition' : 'ohne „1st Edition“ im Titel');
      if (fourthPrint(q.n) !== fourthPrint(p.n)) out.push('4. Druck');
      if (ballPrint(q.n) !== ballPrint(p.n)) out.push(ballPrint(q.n) || 'ohne passendes Ballmuster');
      if (!!q.reverse !== !!p.reverse) out.push(q.reverse ? 'Reverse Holo' : 'ohne „Reverse“ im Titel');
      if (SHADOWLESS_RE.test(q.n) && !SHADOWLESS_RE.test(p.n)) out.push('Shadowless');
      if ((p.centerPrint && p.centerPrint !== centerPrint(q.n)) || differentPrint(p.n, q.n, !!p.centerPrint)) out.push('Stempel/Prerelease/Sonderdruck');
    } else if (p.game === 'topps') {
      // Codex-Test B-037 (16.12.): Das tatsächlich abweichende Merkmal benennen.
      const a = toppsParts(p), b = toppsParts(q);
      if (a.nationalChicago !== b.nationalChicago) out.push(b.nationalChicago ? 'National Chicago' : 'ohne National Chicago');
      if (a.japanEdition !== b.japanEdition) out.push(b.japanEdition ? 'Japan Edition' : 'ohne Japan Edition');
      if (a.auto !== b.auto) out.push('Autogramm');
      if (a.relic !== b.relic) out.push('Patch/Relic');
      if (a.variation !== b.variation) out.push('Variation');
      if (!out.length) out.push('andere Parallele/Auflage');
    }
    return out.join(', ') || 'andere Version';
  }
  // Zertifikatsnummer im Text („Cert 83635367“, „Cert#: 150366337“, „Zertifikat-Nr. …“) für den Link zur Grader-Seite (D, Nutzer 15.12.)
  function certNo(text) {
    const m = /\b(?:cert(?:ificate|ifikat)?|zertifi\w*)\s*[\s#:.]*(?:(?:-\s*)?(?:nr|no|nummer|number)\b)?[\s#:.]*(\d{7,10})\b/i.exec(String(text || ''));
    return m ? m[1] : null;
  }
  const opVariant = q => { const v = q.variant || {}; return v.red ? 'red' : v.manga ? 'manga' : v.wanted ? 'wanted' : v.sp ? 'sp' : v.tr ? 'tr' : v.alt ? 'alt' : 'normal'; };
  // japanische Set-Kürzel „sv1S“, „s12a“, „sm11b“, „m2a“ (ohne „SV9/SV94“ = Shiny-Vault-Nummer)
  const jpCodes = n => new Set([...n.matchAll(/(?:^|[^a-z0-9])((?:sv|sm|xy|bw|s|m)(?:1[0-2]|\d)[a-z]?)(?![a-z0-9\/])/g)].map(m => m[1]));
  // Name ohne Katalogtreffer (Trainer, Lücken im JP-Katalog): die ersten beiden Wörter, die kein Seltenheits-, Set-, Sprach-
  // oder Zustandswort sind (Gesamttest 15.12.: „Jacq SAR 104/078 sv1S“ bekam „Pepper SAR 104/078 sv1V“)
  const NAME_SKIP = new Set(['scarlet', 'violet', 'sword', 'shield', 'sun', 'moon', 'black', 'white', 'near', 'excellent', 'played', 'good', 'poor',
    'lightly', 'light', 'used', 'gebraucht', 'neuwertig', 'sehr', 'gut', 'top', 'rare', 'ultra', 'hyper', 'illustration', 'trainer', 'supporter', 'item',
    'stadium', 'unterstutzer', 'unterstuetzer', 'ex', 'gx']);
  const pokeNameWords = p => p.w.filter(x => /^[a-z][a-z'-]{2,}$/.test(x) && !RARITY_WORDS.has(x) && !NAME_SKIP.has(x) && !GRADERS[x] && !GRADE_FILL.has(x)
    && !GENERIC.has(x) && !NEG.has(x) && !LANGS.some(([, re]) => re.test(x)) && !jpCodes(x).size).slice(0, 2);
  // Codex-Test B-026 (16.12.): PSA 9 (OC) hat eine andere Aussage als PSA 9 oder PSA 9 MK.
  function qualifier(n) {
    const m = /\bpsa\s*(?:[a-z ]{0,14}\s+)?(?:10|[1-9](?:[.,]5)?)\s*[-(.[ ]*\s*(oc|mk|st|of|pd|mc|qualifier)\b/.exec(n);
    return m ? m[1] : /\bqualifier\b/.test(n) ? 'qualifier' : null;
  }
  // F-001 (iPhone 16.12.): DPBP bezeichnet die Art, auch bei verschiedenen Drucken.
  // Japanische D&P-Ausgaben ohne eigene Kartenliste. DP4 allein trennt die beiden Teilsets nicht.
  const DP_PRINTS = [
    [1, /\bdiamond collection\b/], [1, /\bpearl collection\b/],
    [2, /\bsecret of the lakes?\b/], [3, /\bshining darkness\b/],
    [4, /\bmoonlit pursuit\b/], [4, /\bdawn dash\b/],
    [5, /\bcry (?:from )?(?:the )?mysterious\b/], [5, /\btemple of anger\b/],
    [6, /\bintense fight in (?:the )?destroyed sky\b/],
    [null, /\bregigigas half deck\b/], [null, /\bheatran half deck\b/],
  ];
  function dpPrint(n) {
    const text = n.replace(/[-\s]+/g, ' ');
    const prints = DP_PRINTS.filter(([, re]) => re.test(text));
    const codes = new Set([...text.matchAll(/\bdp ?0?([1-6])\b/g)].map(m => +m[1]));
    if (!prints.length && !codes.size) return null;
    const [code, re] = prints[0] || [];
    if (prints.length > 1 || codes.size > 1 || (code && codes.size && !codes.has(code))) return { conflict: true };
    if (code !== null && /\b(?:half deck|starter deck|vs\.? deck)\b/.test(text)) return { conflict: true };
    if (/\b(?:cp\s*\d|20th anniversary|(?:sv|sm|xy|bw|s|m)\d)|\d\s*\/\s*[a-z]{1,3} ?p\b/.test(text) || slashDens(n).length) return { conflict: true };
    return { print: re, code: code || [...codes][0], name: re?.exec(text)[0] };
  }
  // Nur im DP-Kontext auch lose Nummern lesen. Level, KP, Population, Jahre und Noten auslassen.
  function dpNumbers(n) {
    const clean = n.replace(/\bdpbp(?=\d)/g, 'dpbp #').replace(/\b(?:pop(?:ulation)?|lv|level|hp|kp|cert)\b[. :#-]*\d+|\b\d+\s*(?:hp|kp)\b/g, ' ')
      .replace(/\bdp[- ]?0?[1-6]\b/g, ' ');
    const nums = cardNums(clean);
    for (const m of clean.matchAll(/\b(\d{2,3})\b/g)) {
      if (+m[1] > 10 || m[1].startsWith('0')) nums.add(normId(m[1]));
    }
    return nums;
  }
  function dpFilter(p) {
    const own = dpPrint(p.n);
    if (!own) return null;
    if (own.conflict) return () => false;
    const nums = dpNumbers(p.n);
    const years = new Set(p.n.match(/\b(?:19|20)\d{2}\b/g) || []);
    const variants = [/\blv[. -]*x\b|\blevel[. -]*x\b/, /\bnon[- ]?holo\b/, /\b(?:ex|gx|v|vmax|vstar|break|prime)\b/];
    return q => {
      const sale = dpPrint(q.n);
      if (!sale || sale.conflict || nums.size > 1) return false;
      if (own.print && sale.print !== own.print) return false;
      if (own.code && sale.code !== own.code && (!own.print || sale.code)) return false;
      const other = dpNumbers(q.n);
      if (other.size > 1 || (nums.size && [...other].some(x => !nums.has(x)))) return false;
      if (years.size && (q.n.match(/\b(?:19|20)\d{2}\b/g) || []).some(y => !years.has(y))) return false;
      return !variants.some(re => re.test(p.n) !== re.test(q.n));
    };
  }
  // F-007 (eBay, 16.12.): Auch „2002 28 PSA 10“ muss zu Nummer und Set passen.
  const E_SERIES = /\b(?:mysterious mountains|wind from the sea|split earth|(?:the )?town on no map)\b/;
  const eSeriesName = n => E_SERIES.exec(n)?.[0].replace(/^the /, '');
  // F-012: Nummern im Promo Card Pack (https://bulbapedia.bulbagarden.net/wiki/S8aP).
  // Index 0 bleibt frei. Trainer und nicht eindeutig verknüpfte Namen nie aus der Nummer ableiten.
  const PACK_SPECIES = [null, 'charizard', 'venusaur', 'blastoise', null, 'gyarados', null, 'pikachu',
    'zapdos', 'cleffa', 'magikarp', 'groudon', 'umbreon', null, 'mew', 'gardevoir', 'claydol', 'luxray',
    'garchomp', 'donphan', 'reshiram', 'zekrom', 'mewtwo', 'xerneas', 'rayquaza', null];
  const JP_PACK = { id: 'S8a-P', g: 'j', en: 'Promo Card Pack 25th Anniversary Edition',
    o: 25, t: 25, r: '2021-10-22', k: [], nws: [['promo', 'card', 'pack', '25th', 'anniversary', 'edition']], codeList: ['s8ap'] };
  const wrongPackYear = n => /\b(?:30th|30\s*jahre|(?:19|20)(?!21\b)\d{2})\b/.test(n);
  const PACK_CODE = /\bs8a[- ]?p\b/;
  const anniversaryJP = n => /\b25th\b/.test(n) || PACK_CODE.test(n);
  const isAnniversaryPack = n => PACK_CODE.test(n) || (/\b25th\b/.test(n) &&
    (slashDens(n).includes(25) || (/\bpromo\b/.test(n) && !slashDens(n).length && !JP_PROMO_RE.test(n) && !/\bs8a\b/.test(n))));
  // F-002: Bei alten japanischen Sets ohne Kartenliste müssen Nummer und Ausgabe zusammenpassen.
  function earlyJpFilter(p, match) {
    const set = match?.noCatalog && JP_EARLY[match.set.id] ? match.set : null;
    const pack = match?.set?.id === 'S8a-P';
    if (match?.set?.id === 'S8a') return q => !isAnniversaryPack(q.n);
    if (!set && !pack && (match?.ok || p.lang !== 'ja' || !p.grading)) return null;
    const series = !set && eSeriesName(p.n);
    const anniversary = pack || (!set && anniversaryJP(p.n) && !JP_PROMO_RE.test(p.n));
    if (!set && !series && !anniversary && cardNums(p.n).size) return null;
    const nums = set ? new Set([normId(match.card.localId)]) : jpTitleNumbers(p.n, series || anniversary);
    if (!nums.size) return series || earlySets(p.n).length ? () => false : null;
    const totals = slashDens(p.n);
    const years = p.n.match(/\b(?:19|20)\d{2}\b/g) || [];
    const marks = [/\bnon[- ]?holo\b/, /\blv[. -]*x\b/, /\bex\b/, /\bgx\b/, /\bv(?:star|max)?\b/];
    return q => {
      const other = jpTitleNumbers(q.n, true);
      if (nums.size !== 1 || other.size !== 1 || !nums.has([...other][0])) return false;
      const saleYears = q.n.match(/\b(?:19|20)\d{2}\b/g) || [];
      if (years.length && saleYears.some(y => !years.includes(y))) return false;
      if (marks.some(re => re.test(p.n) !== re.test(q.n))) return false;
      if (series || anniversary) {
        const dens = slashDens(q.n);
        if (totals.length && dens.some(d => !totals.includes(d))) return false;
        if (series) return eSeriesName(q.n) === series;
        if (JP_PROMO_RE.test(q.n) || (/\bs8a\b/.test(q.n) && !PACK_CODE.test(q.n) && !dens.includes(25))) return false;
        if (pack && (dens.some(d => d !== 25) || wrongPackYear(q.n) || [...jpCodes(q.n)].some(c => c !== 's8a'))) return false;
        return anniversaryJP(q.n) || dens.includes(25);
      }
      if (!set) return true;
      const ids = earlySets(q.n);
      if (ids.some(id => id !== set.id) || [...jpCodes(q.n)].some(c => !set.id.toLowerCase().startsWith(c))) return false;
      const dens = slashDens(q.n);
      return !dens.some(d => d !== set.total) && (ids.length > 0 || dens.length > 0);
    };
  }
  // F-003: Bei Gym-Karten kann dieselbe Pokédex-Nummer zu verschiedenen Trainern gehören.
  const gymOwners = [
    /\b(?:giovanni|sakaki)(?:'?s)?\b/, /\b(?:misty|kasumi)(?:'?s)?\b/,
    /\b(?:brock|rocko|takeshi)(?:'?s)?\b/, /\b(?:erika|erica)(?:'?s)?\b/,
    /\b(?:sabrina|natsume)(?:'?s)?\b/, /\bkoga(?:'?s)?\b/,
    /\b(?:blaine|pyro)(?:'?s)?\b/, /\b(?:lt[. -]*surge|major bob)(?:'?s)?\b/,
  ];
  function gymOwner(n) {
    return gymOwners.findIndex(re => re.test(n));
  }
  // F-004: Bei unaufgelösten Mega-EX-Drucken „M Gyarados“ und „Mega Gyarados“ gleich lesen.
  function megaPrint(p) {
    const names = new Set((p.species || []).flat());
    const isMega = x => x.w.some((w, i) => (w === 'mega' || w === 'm') && names.has(x.w[i + 1]));
    if (!isMega(p) || !p.w.includes('ex')) return null;
    const nums = cardNums(p.n), dens = slashDens(p.n);
    return q => {
      if (!isMega(q) || !q.w.includes('ex')) return false;
      if (!nums.size) return true;
      const sale = jpTitleNumbers(q.n, true);
      return sale.size === 1 && nums.has([...sale][0]) && (!dens.length || slashDens(q.n).every(d => dens.includes(d)));
    };
  }
  // F-005: Das Ballmuster unterscheidet mehrere Reverse-Drucke derselben Nummer.
  const REVERSE_RE = /\b(reverse|reserve\s*holo|rev\.?\s*holo|rh|mirror)\b/; // auch „Reserve Holo“ und „Mirror“
  function ballPrint(n) {
    const master = /\b(?:master|meister)[ -]*ball\b/.test(n);
    const poke = /\b(?:poke|monster)[ -]*ball\b/.test(n);
    return master && poke ? 'unklar' : master ? 'Meisterball' : poke ? 'Pokéball' : '';
  }
  // F-059 (Nutzer, 18.12.) Beim Luffy OP13-118 war ein Verkauf ohne Sprachangabe
  // laut PSA-Foto japanisch. Auch bei Ersatznoten gilt keine EN-Annahme für Slabs.
  const opSlab = p => p.game === 'onepiece' && !!p.grading;
  function soldFilter(p, match, opts) {
    if (p.centerPrint === 'missing' || p.centerPrint === 'conflict') return () => false;
    // F-055 (Chrome, 18.12.) Auch „Customer Card“ kann eine Fan-Karte bezeichnen.
    if (p.fake || (p.multi && !p.multiWeak)) return () => false;
    const anyLang = !!(opts && opts.anyLang);
    const mainDens = new Set((match && match.mainDens) || []);
    const g = p.grading;
    const tp = p.game === 'topps' ? toppsParts(p) : null;
    const ownNums = p.game === 'pokemon' ? cardNums(p.n) : new Set();
    const prints = p.game === 'pokemon' ? printNumbers(p.n) : null;
    const deck = p.game==='pokemon' && classicDeck(p.n);
    const opOwn = p.game === 'onepiece' ? opOwnSets(p) : null;
    const anyGrade = !!(opts && opts.anyGrade);
    // anyVariant (D, Nutzer 15.12.): Version (Alt Art, Wanted, PRB, 1. Edition, Parallele …) nicht prüfen, nur um aussortierte Verkäufe
    // derselben Karte im Etikett zu erklären („3 andere Versionen nicht gezählt“); gezählt wird damit nie
    const anyVariant = !!(opts && opts.anyVariant);
    // Set-Prüfung (14.12.), nur bei sicherem Treffer: Jahr im Verkaufstitel (PSA-Etikett) muss zum Set passen (±1),
    // und ein anderes Set mit derselben Karte darf nicht genannt sein, ohne dass das eigene Set dasteht
    const has = (q, t) => t.nws.some(nw => nw.every(x => q.wset.has(x))) || t.codes.some(c => q.wset.has(c));
    const own = match && match.ok && !match.unsure && !match.set.classic ? match.setTags : null;
    const ownYears = own ? yearsOf(p.n) : [];
    const yearOk = y => Math.abs(y - own.year) <= 1;
    const checkYear = own && own.year && !own.promo && ownYears.every(yearOk); // Angebot selbst mit fremdem Jahr: lieber nicht prüfen
    const setCheck = own ? q => {
      q.wset = q.wset || new Set(q.w);
      if (checkYear) { const ys = yearsOf(q.n); if (ys.length && !ys.some(yearOk)) return false; }
      if ((match.rivals || []).some(t => has(q, t)) && !has(q, own)) return false;
      return true;
    } : null;
    const opNum = p.game === 'onepiece' && !p.opCode ? (p.opNum || null) : null;
    // ST-Karte als Parallele in einem OP-Set (Kaido ST04-003 „Wanted“ in OP03): Das PSA-Etikett schreibt „OP03-PILLARS OF STRENGTH #003 KAIDO“,
    // manche nur den Set-Namen („PILLARS OF STRENGTH … #003 KAIDO“). Zählt nur, wenn das Angebot dieses Set selbst nennt (bei normalen
    // Karten: das Set aus dem eigenen Code), die Nummer gleich ist und der Name passt (Chrome-Test 15.12., PriceCharting-Verkäufe).
    // Ergebnis: Set des Verkaufs oder null
    const opReprint = q => {
      const names = (p.opNames || []).filter(t => t.length > 2);
      if (!p.opCode || !opOwn || !names.length) return null;
      const pn = p.opCode.split('-')[1];
      let qs, qn;
      if (q.opCode) { if (!q.opSplit) return null; [qs, qn] = q.opCode.split('-'); }
      else {
        const sets = opNamedSets(q.n), m = /#\s?0*(\d{1,3})\b/.exec(q.n);
        if (sets.length !== 1 || !m) return null;
        qs = sets[0]; qn = m[1].padStart(3, '0');
      }
      if (qn !== pn || !opOwn.has(qs)) return null;
      const qw = new Set(q.w.flatMap(t => t.split('.')));
      return names.some(t => qw.has(t)) ? qs : null;
    };
    const noCat = p.game === 'pokemon' && !(match && match.ok);
    if (noCat && /\b(?:icognito|unown)\b/.test(p.n) && !ownNums.size) return () => false;
    const symbol = p.game === 'pokemon' ? unownNumber(p.n) : null;
    if (symbol !== null && (!symbol || match?.set?.id !== 'exu' || !match.ok)) return () => false;
    const nameWords = noCat && !(p.species && p.species.length) ? pokeNameWords(p) : [];
    const hint = noCat && match && match.setHint ? match.setHint : null;
    const ball = p.game === 'pokemon' && ballPrint(p.n);
    const mega = noCat && megaPrint(p);
    const trainer = noCat ? gymOwner(p.n) : -1;
    const samePrint = p.game === 'pokemon' && ((noCat && dpFilter(p)) || earlyJpFilter(p, match));
    const ownJp = p.game === 'pokemon' ? jpCodes(p.n) : new Set();
    const opYears = p.game === 'onepiece' ? yearsOf(p.n) : [];
    const rarity = p.game === 'onepiece' && opRarity(p.n);
    const textPrint = p.game === 'onepiece' && opTextPrint(p.n);
    return function (title) {
      const q = parse(title, { game: p.game });
      if (physicalDefect(p.n) || physicalDefect(q.n)) return false;
      if (p.game === 'pokemon' && (hasSignature(p.n) || (!anyVariant && hasSignature(q.n)))) return false;
      if (q.langConflict || p.langConflict) return false;
      if (opSlab(p) && (!p.lang || p.lang !== q.lang)) return false;
      if (samePrint && !samePrint(q)) return false;
      if (mega && !mega(q)) return false;
      if (p.game === 'pokemon' && !anyVariant && fourthPrint(p.n) !== fourthPrint(q.n)) return false;
      // F-046: Eine manuell bestätigte Folgeauflage braucht denselben Beleg im Verkauf.
      if (p.manualPrint === 'unlimited' && !anyVariant && !/\b(?:unlimited|unlimitiert\w*)\b/.test(q.n)) return false;
      if (p.ballTrainer && ballPrint(q.n)) q.reverse = REVERSE_RE.test(q.n);
      if (p.game === 'pokemon' && !anyVariant && (ball === 'unklar' || ball !== ballPrint(q.n))) return false;
      if (noCat && trainer !== gymOwner(q.n)) return false;
      if ((q.multi && !(q.multiWeak && q.grading && q.grading.firm && q.grading.grade)) || q.sealed || q.fake) return false;
      // beschädigter Slab (Chrome-Test 14.12.: „Cracked Slab“ zählte mit)
      if (CRACK_RE.test(q.n) !== CRACK_RE.test(p.n)) return false;
      // zweiter Haupt-Grader im Verkaufstitel („PSA 10 CGC“, Chrome-Test 14.12.): unklar, welcher gilt
      if (g && g.firm && q.grading && (q.grading.firms || []).some(f => f !== g.firm && MAJOR.has(f)) && !(g.firms || []).some(f => f !== g.firm && MAJOR.has(f))) return false;
      if (p.game === 'onepiece') {
        const soldRarity = opRarity(q.n);
        const soldPrint = opTextPrint(q.n);
        if (textPrint === 'unklar' || soldPrint === 'unklar' || (!anyVariant && textPrint !== soldPrint)) return false;
        if (!anyVariant && (rarity === 'unklar' || soldRarity === 'unklar' || (rarity && soldRarity && rarity !== soldRarity))) return false;
        if (!anyVariant && OP_MAGAZINE.test(p.n) !== OP_MAGAZINE.test(q.n)) return false;
        if (!anyVariant && otherHeroines(p, q)) return false;
        if (!anyVariant && !sameSet(opDecks(p), opDecks(q))) return false;
        // Jahr im Etikett (Chrome-Test 14.12.: 2022er Winner-Promo bekam 2024er Storage-Box-Drucke, 2024er SP bekam 2026er Neudrucke)
        const qy = yearsOf(q.n);
        // F-041 (Chrome, 17.12.): „2025 … SR OP06-118 EN“ war laut PSA-Label PRB02, nicht der englische Druck von 2024.
        // Der Jahresversatz für unterschiedliche Sprachregionen gilt nicht für Slabs mit derselben ausdrücklich genannten Sprache.
        const tolerance = g && q.grading && p.lang && !p.langFromSet && p.lang === q.lang ? 0 : 1;
        if (opYears.length === 1 && qy.length && !qy.some(y => Math.abs(y - opYears[0]) <= tolerance)) return false;
        // Codex-Test B-054 (16.12.): Ein Promo-Code kann mehrere Event-Drucke haben.
        if (/^P-/.test(p.opCode || '') && !anyVariant) {
          const key = n => n.replace(/\bcs\b/g, 'championship');
          const a = key(p.n), b = key(q.n);
          if (otherEvent(a, b) || [...OP_PRIZE.map(x => x[0]), /\bevent[- ]pack\b/, /\bgift[- ]collection\b/, OP_PRIZE_ANY]
            .some(re => re.test(a) !== re.test(b))) return false;
        }
        // Winner, Judge, One Piece Day … sind eigene Karten.
        if (!/^P-/.test(p.opCode || '') && !anyVariant) {
          if (OP_ANNIV.test(q.n) !== OP_ANNIV.test(p.n) || otherEvent(p.n, q.n)) return false;
          const qs = opNamedSets(q.n);
          if (qs.length && !qs.some(c => opOwn.has(c))) return false; // anderes Set genannt: Nachdruck/SP
          if (opForeignCodes(q, opOwn).length) return false; // anderes Set-Kürzel genannt
          // Preiskarte: gleiche Turnierart; nennt eine Seite nur „Prize Card“ / „Preiskarte“, genügt das (Gesamttest 15.12.:
          // „Luffy OP16-015 Preiskarte Top 64“ für 1.324 € war dieselbe Treasure-Cup-Karte)
          const pk = prizeKinds(p.n), qk = prizeKinds(q.n);
          if ((pk.length > 0 || OP_PRIZE_ANY.test(p.n)) !== (qk.length > 0 || OP_PRIZE_ANY.test(q.n))) return false;
          if (pk.length && qk.length && !qk.some(k => pk.includes(k))) return false;
        }
        if (!/^P-/.test(p.opCode || '') && !anyVariant && annivNo(p.n) && annivNo(q.n) && annivNo(p.n) !== annivNo(q.n)) return false; // 2nd ≠ 4th Anniversary
        // ohne Kartencode (PSA-Etikett „NAMI … OP05 … 016“): Figurenname und Nummer müssen im Verkauf stehen
        if (!p.opCode) {
          const qw = new Set(q.w.flatMap(t => t.split('.')));
          if (!(p.opNames || []).some(t => qw.has(t))) return false;
          if (opNum && !qw.has(opNum) && !qw.has(String(+opNum))) return false;
        }
      }
      // F-011 (17.12.): „2025-26 #16 Gold 13/50“ ist eine Karte. Nur bei Topps die Saison herausnehmen.
      if (lotNumbers(tp ? noSeason(toppsEventNumbers(q.n).cardText) : q.n) >= 3) return false; // mehrere Karten in einem Verkauf (iPhone 14.12.: 471 € für 3 Pikachu-Slabs)
      if (q.game && p.game && q.game !== p.game) return false; // anderes Spiel (iPhone 14.12.: One Piece „P-080“ bei Pokémon #080)
      // F-083. Ohne eigene Nummer brauchen wir auch die Verkäufe mit
      // Buchstaben, damit mixedNumbers vor der Mehrheitswahl warnen kann.
      if (prints && (prints.size || ownNums.size || match?.ok)) {
        const soldPrints = printNumbers(q.n);
        if (prints.size !== soldPrints.size || prints.size > 1 ||
            (prints.size && !soldPrints.has([...prints][0]))) return false;
      }
      if (g && g.firm) {
        if (!q.grading || q.grading.firm !== g.firm || q.grading.unsure || !q.grading.grade) return false;
        if (g.firm === 'PSA' && qualifier(p.n) !== qualifier(q.n)) return false;
        if (!anyGrade && gradeKey(q.grading) !== gradeKey(g)) return false;
      } else if (q.grading) return false;
      if (p.game === 'onepiece' && p.opCode && q.opCode !== p.opCode && !opReprint(q)) return false;
      if (p.opIdentity && q.opCode === p.opCode) {
        const names = opNameWords(q.n).filter(t => p.opIdentity.names.has(t));
        if (names.length && !names.some(t => p.opIdentity.expected.has(t))) return false;
      }
      // Varianten kosten ein Vielfaches (14.12.): One Piece Manga/SP/Treasure/Alt Art, Pokémon 1. Edition, Shadowless, Reverse Holo
      // Nachdruck im anderen Set laut PSA-Etikett ohne Versionswort: Das Set selbst ist die Version (OP03 #003 Kaido gibt es nur als Wanted)
      const viaReprint = p.game === 'onepiece' && p.opCode && q.opCode !== p.opCode && opVariant(q) === 'normal' && opReprint(q) !== p.opCode.split('-')[0]; // nur echtes anderes Set
      if (p.game === 'onepiece' && !anyVariant && !viaReprint && opVariant(q) !== opVariant(p)) {
        // ältere Wanted-Poster heißen bei Bandai „SP CARD“: „Wanted SP“ passt zu „SP“ und zu „Wanted“, „Wanted“ allein nicht zu „SP“ allein
        const both = x => x.variant && x.variant.sp && x.variant.wanted;
        if (!([opVariant(q), opVariant(p)].every(c => c === 'sp' || c === 'wanted') && (both(p) || both(q)))) return false;
      }
      // F-040 (Chrome, 17.12.): „The Best“ ohne Ausgabe wurde bei Vol. 2 als sicherer Treffer gezählt.
      if (p.game === 'onepiece' && !anyVariant) {
        if (hasSignature(q.n) !== hasSignature(p.n)) return false;
        const qv = q.variant || {}, pv = p.variant || {}; // Silber- und Gold-Drucke nur unter sich (iPhone 16.12.)
        if (!!qv.silver !== !!pv.silver || !!qv.gold !== !!pv.gold) return false;
        const a = (p.variant || {}).prb, b = (q.variant || {}).prb;
        if (a !== b) return false;
      }
      if (p.game === 'pokemon' && !anyVariant && (!!q.firstEd !== !!p.firstEd || !!q.reverse !== !!p.reverse || (!(p.firstEd && q.firstEd) && SHADOWLESS_RE.test(q.n) !== SHADOWLESS_RE.test(p.n)))) return false; // 1st Edition Base Set ist immer Shadowless
      // gestempelt, Prerelease, Staff, Box-Topper/Jumbo, Fehldruck: eigene Karten mit eigenem Preis (iPhone 15.12.: Bisasam 133/132
      // PSA 10 bekam die gestempelte Box-Topper-Karte für 969 € dazu)
      if (p.game === 'pokemon' && !anyVariant && ((p.centerPrint && p.centerPrint !== centerPrint(q.n)) ||
          differentPrint(p.n, q.n, !!p.centerPrint))) return false;
      if (symbol !== null) {
        if (unownNumber(q.n) !== symbol || p.unownConflict?.(q) || (setCheck && !setCheck(q))) return false;
      } else if (p.game === 'pokemon' && unownNumber(q.n) !== null) return false;
      else if (p.game === 'pokemon' && match && match.ok && match.set.classic) {
        if (classicDeck(q.n) || foreignClassic(q.n)) return false;
        const idx = classicIndex(q.n);
        if (idx && (match.set.total!==30 || normId(idx)!==normId(match.card.localId))) return false;
        const from=printedPair(p.n), to=printedPair(q.n);
        if (from && to && !idx && !classicIndex(p.n) && (from[0]!==to[0] || from[1]!==to[1])) return false;
        if (!isReprintTitle(q.n, mainDens)) return false;
        if (!(nameScore([match.card.en, match.card.de], new Set(q.w), q.n) >= 0.5)) return false;
        const year = jubilee(q.n);
        if (year && year!==match.set.released?.slice(0,4)) return false;
      } else if (p.game === 'pokemon' && match && match.ok) {
        if (match.set.id===JP_CLASSIC.id && (!classicDeck(q.n) || !deckNumber(q.n,32) || /\bcp3\b/.test(q.n))) return false;
        if (REPRINT_RE.test(q.n) && !REPRINT_RE.test(p.n) && match.set.id !== 'S8a-P') return false; // Nachdruck ≠ Original
        // gleicher Kartenname (EN oder DE) im Verkauf (iPhone 14.12.: bei Toedscool #080 zählten Gastly und Magikarp #080)
        const ns = nameScore([match.card.en, match.card.de, match.card.name], new Set(q.w), q.n); // null: nur japanischer Name im Katalog
        const jaPrint = match.set.g==='j' && slashDens(q.n).includes(match.set.total) &&
          japanesePrint(q.n,match.card.ja,match.set.name);
        if (ns !== null && ns < 0.5 && !jaPrint) {
          const names=p.species?.length===1 && p.species[0];
          if (!names || !/black star promos/i.test(match.set.en) || words(match.card.en)[1]!=='with' ||
              !slashDens(q.n).includes(match.set.total) ||
              !match.setTags?.nws.some(nw=>nw.every(x=>q.w.includes(x))) ||
              !words(match.card.en).some(x=>names.includes(x) && q.w.includes(x))) return false;
        }
        if (match.set.g==='i' && wrongUnownLetter(q.n,match.card.en)) return false;
        const id = normId(match.card.localId);
        // „Pop 14“ (PSA-Population) ist keine Kartennummer (Chrome-Stichprobe 15.12.: „Pop 14 - PSA 10 Crobat #6 Sun & Moon“ zählte
        // bei Crobat 14/95); nennt der Verkauf „#6“ oder „6/149“, muss das die eigene Nummer sein
        // Codex-Test B-053 (16.12.): „PSA 4“ belegt nicht die Kartennummer 4.
        const qnum = q.n.replace(/\bpop(?:ulation)?\s*:?\s*\d+/g, ' ')
          .replace(new RegExp(`\\b(?:${GRADER_WORDS})\\s*(?:(?:gem|mint|mt|grade|pristine)\\s+)*(?:10|[1-9](?:[.,]5)?)\\b(?!\\s*/\\d{2,3})`, 'g'), ' ');
        const nums = [...qnum.matchAll(/(?:^|[^a-z0-9])([a-z]{0,4}\d{1,3}[ab]?)(?![a-z0-9])/g)].map(m => normId(m[1]));
        const digits = id.replace(/^[A-Z]+(?=\d)/, '');
        // Codex-Test B-028 (16.12.): GG30 ist weder TG30 noch SM30. Eine zweite Nummer widerspricht dem Einzelangebot.
        const sameNum = x => x === id || x === digits || (!/^[A-Z]/.test(id) && x.replace(/^[A-Z]+(?=\d)/, '') === digits && /^[A-Z]+\d+$/.test(x));
        if (!nums.some(sameNum)) return false;
        const named = cardNums(qnum);
        if ([...named].some(x => !sameNum(x))) return false;
        // steht im Treffer „Nummer/Gesamt“, muss die Gesamtzahl zum Set passen (4/102 ≠ 4/25)
        const dens = [match.set.total, match.set.totalAll].filter(Boolean), qd = slashDens(q.n);
        if (dens.length && qd.length && !qd.some(d => dens.includes(d))) return false;
        if (setCheck && !setCheck(q)) return false;
        // japanische Promo-Reihen: „227/S-P“ ≠ „227/SV-P“ (eigene Reihe muss es sein, wenn eine genannt ist)
        const pm = /^(SV|SM|XY|BW|S|M)-P$/.exec(match.set.id);
        if (pm) { const qp = [...q.n.matchAll(/(?:^|[^a-z0-9])(sv|sm|xy|bw|s|m)\s?-\s?p(?![a-z0-9])/g)].map(m => m[1].toUpperCase()); if (qp.length && !qp.includes(pm[1])) return false; }
      }
      // ohne Katalogtreffer: einer der Pokémon-Namen des Angebots (oder sein Gegenstück) muss im Verkauf stehen
      if (p.game === 'pokemon' && !(match && match.ok) && p.species && p.species.length) {
        const qw = speciesTokens(q.w);
        if (!p.species.some(g => g.some(x => qw.has(x)))) return false;
      }
      if (nameWords.length) { const qw = new Set(q.w); if (!nameWords.some(x => qw.has(x))) return false; }
      // ohne Nummer, aber mit Set im Angebot: Nummer, Gesamtzahl und Zusatz (VSTAR, GX …) müssen zu einer Karte dieses Pokémon
      // im genannten Set passen, ein nur anderes Set im Verkauf zählt nicht
      if (hint) {
        const qn = cardNums(q.n), qd = slashDens(q.n);
        if (qn.size && ![...qn].some(x => hint.nums.includes(x))) return false;
        if (qd.length && hint.dens.length && !qd.some(d => hint.dens.includes(d))) return false;
        if (q.w.some(x => HINT_SUF.test(x) && !hint.suf.includes(x) && !hint.own.some(t => t.nws.some(nw => nw.includes(x))))) return false; // „VSTAR Universe“ ist das Set
        q.wset = q.wset || new Set(q.w);
        if (hint.rivals.some(t => has(q, t)) && !hint.own.some(t => has(q, t))) return false;
        // ohne Set-Namen und ohne passende Nummer kein Beleg für dieselbe Karte (Chrome-Stichprobe 15.12.: „Squirtle Base Set 2“
        // ohne Nummer zählte Squirtle-Promos aus 151 Poster, First Partner und MEP)
        if (!hint.own.some(t => has(q, t)) && !(qn.size && [...qn].some(x => hint.nums.includes(x)))) return false;
      }
      // japanisches Set-Kürzel: nennt der Verkauf eins, muss das eigene dabei sein (sv1S ≠ sv1V)
      if (ownJp.size === 1) { const qj = jpCodes(q.n); if (qj.size && !qj.has([...ownJp][0])) return false; }
      // ohne Katalogtreffer: nennen Angebot und Verkauf eine Kartennummer, muss es dieselbe sein (iPhone 15.12.: Meloetta EX
      // 011/020 bekam 025/020 dazu)
      if (p.game === 'pokemon' && !(match && match.ok) && ownNums.size) {
        if (deck) {
          const number=deckNumber(q.n);
          if (!number || !ownNums.has(normId(number))) return false;
        }
        const qn = cardNums(q.n);
        if (qn.size && ![...qn].some(x => ownNums.has(x))) return false;
      }
      if (tp) { // Topps (Nutzer 15.12.): nur dieselbe Karte – Spieler, Produkt, Nummer, Jahrgang, Liga, Parallele, Seriennummer
        if (secondPlayer(q.n) || secondPlayer(p.n)) return false;
        const qw = q.n.replace(/[^a-z ]/g, ' ').split(' ').filter(Boolean);
        const sur = (tp.surname || '').replace(/[^a-z]/g, '');
        let at = qw.indexOf(sur);
        // Doppelname mit Bindestrich („Son Heung-Min“, „Alexander-Arnold“): im Verkaufstitel auch getrennt oder ohne Strich
        if (sur && at < 0) for (let i = 0; i + 1 < qw.length; i++) if (qw[i] + qw[i + 1] === sur) { at = i; break; }
        if (sur && at < 0) return false;
        if (tp.first && !qw.includes(tp.first) && at > 0) { // anderer Vorname vor dem Nachnamen (Jobe ≠ Jude Bellingham)
          const b = qw[at - 1];
          if (b.length >= 3 && !TOPPS_VOCAB.has(b) && !TEAM.has(b) && !GRADERS[b]) return false;
        }
        const qt = toppsParts(q);
        if (!anyVariant && tp.nationalChicago !== qt.nationalChicago) return false;
        if (!anyVariant && tp.japanEdition !== qt.japanEdition) return false;
        if ((tp.ambiguous || qt.ambiguous) && norm(tp.player) !== norm(qt.player)) return false;
        // Codex-Test B-034 (16.12.): Auch „Bellingham, Jobe“ nennt einen anderen Vornamen.
        if (tp.first && !qw.includes(tp.first) && qt.first === sur && qt.surname && qt.surname !== tp.first &&
            !/^(?:pop|population|signed|signiert|player|photo|german|deutsch|japanese)$/.test(qt.surname)) return false;
        if (!anyVariant) {
        // Auflage: muss gleich sein. Nennt das Angebot eine Farbe, aber keine Auflage („AUTO-GREEN“, iPhone 15.12.), zählt dieselbe
        // Farbe auch mit Auflage (Gold ist meist /50); die Mehrheitsprüfung wirft abweichende Auflagen dann heraus
        if (tp.serial ? tp.serial !== qt.serial : qt.serial && !tp.colors.size) return false;
        // F-010: Members Only ist auch mit derselben Kartennummer ein eigener Druck.
        if (tp.inserts.has('members only') !== qt.inserts.has('members only')) return false;
        if (tp.auto !== qt.auto) return false;
        if (tp.variation !== qt.variation || tp.relic !== qt.relic) return false;
        if (tp.parallelWord && !tp.refractor && !tp.colors.size && !tp.textures.size) { // nur „Parallel“: irgendeine Parallele
          if (!(qt.refractor || qt.colors.size || qt.textures.size || qt.parallelWord)) return false;
        } else if ((tp.refractor !== qt.refractor && !(tp.colors.size && tp.product !== 'stadium club')) || !sameSet(tp.colors, qt.colors) || !sameSet(tp.textures, qt.textures)) return false;
        }
        // („Green Auto“ = „Green Refractor Auto“: Farb-Parallelen bei Chrome & Co. sind Refractor, das Wort fehlt oft)
        // Nummer auch ohne „#“ (Chrome-Test 14.12.: „REFRACTOR 32 … BULI“ bekam #6, „#44“ bekam „2021 83“)
        const oNum = tp.number || tp.soft, sNum = qt.number || qt.soft;
        if (tp.eventSeries !== qt.eventSeries) return false;
        if (tp.eventSeries && (tp.event && qt.event ? tp.event !== qt.event : !oNum || !sNum)) return false;
        if (oNum && sNum && oNum !== sNum) return false;
        // Topps Now: jede Nummer ist ein eigenes Ereignis → Verkauf ohne Nummer zählt nicht (Chrome-Test 14.12.)
        if (tp.product === 'now' && oNum && !sNum) return false;
        // Insert-Reihe muss gleich sein (außer bei gleicher Kartennummer: „Future Stars #27“ = „#27“)
        const sameNum = !!(oNum && sNum && oNum === sNum);
        if (tp.code && !sNum && !tp.inserts.size) return false;
        if ((!sameNum || (tp.inserts.size && qt.inserts.size)) && !sameSet(tp.inserts, qt.inserts)) return false;
        if (!sameNum && qt.code && qt.code !== tp.code) return false;
        if (tp.product !== qt.product && [tp.product, qt.product].some(x => /^(?:(?:chrome )?update|chrome samurai japan|platinum anniversary|gypsy queen(?: chrome)?)$/.test(x))) return false;
        if (tp.product && qt.product !== tp.product && !(!qt.product && tp.number && qt.number === tp.number)) return false;
        if (tp.league && qt.league && tp.league !== qt.league) return false;
        if ((F1.test(p.n) || F1.test(q.n)) && tp.year && qt.year && tp.year !== qt.year) return false;
        if (tp.seasons.size && qt.seasons.size && ![...tp.seasons].some(y => qt.seasons.has(y))) return false;
      }
      // Sprache: DE und JP nur bei ausdrücklicher Angabe, EN auch ohne Angabe
      // Codex-Test B-035 (16.12.): Unterschiedliche explizite Sprachen nicht zusammenfassen.
      if (p.game === 'topps' && !anyLang && p.lang && q.lang && p.lang !== q.lang) return false;
      if (p.game !== 'topps' && !anyLang) {
        if (p.lang && p.lang !== 'en') { if (q.lang !== p.lang && !(p.langFromSet && !q.lang)) return false; } // Karte gibt es nur auf JP
        else if (q.lang && q.lang !== 'en') return false;
      }
      return anyGrade && q.grading ? gradeKey(q.grading) : true; // Ersatzwert: die Note des Verkaufs (mit Sonderstufe)
    };
  }
  // Mehrheitsprüfung (15.12.): fehlt im Angebot Jahrgang, Kartennummer oder Produktlinie, gilt der Wert, den die meisten
  // gezählten Verkäufe nennen. Verkäufe mit anderem Wert sind eine andere Ausgabe derselben Karte und zählen nicht.
  // Rückgabe je Titel: null oder der Grund („anderer Jahrgang“ …)
  // Ereigniswörter eines Topps-Now-Titels ohne Kartennummer („Haaland Derby Win PR 477“ → derby, win; Nutzer 14.12.:
  // Ereignistext zur Zuordnung nutzen): was nach Spieler, Verein, Produkt, Note und Füllwörtern übrig bleibt
  const EVENT_STOP = new Set(('pr print run psa bgs cgc sgc gem mint card cards karte rookie rc the of and und for vs with from in on at to a an ' +
    'spain spanien england germany deutschland france frankreich italy italien portugal brazil brasil argentina netherlands belgium norway ' +
    'national team nationalmannschaft soccer football fussball edition limited only numbered sold out low pop graded slab gemmint ' +
    'barcelona madrid real atletico city united liverpool juventus milan inter psg paris dallas mavericks lakers dodgers yankees los angeles ' +
    'miami boston celtics warriors knicks').split(' '));
  function toppsEventWords(p) {
    const tp = toppsParts(p);
    const name = new Set(words(tp.player || ''));
    return [...new Set(p.w.filter(t => /^[a-z][a-z'-]{2,}$/.test(t) && !TOPPS_VOCAB.has(t) && !TEAM.has(t) && !NO_NAME.has(t) && !GRADERS[t]
      && !GRADE_FILL.has(t) && !NEG.has(t) && !name.has(t) && !EVENT_STOP.has(t)))];
  }
  function consensus(p, match, titles, eventOnly = false) {
    const out = titles.map(() => null);
    const pick = (vals, why) => { // vals: je Titel eine Menge möglicher Werte oder null
      const cnt = new Map();
      for (const v of vals) if (v) for (const x of v) cnt.set(x, (cnt.get(x) || 0) + 1);
      let best = null, bc = 0;
      for (const [x, c] of cnt) if (c > bc) { best = x; bc = c; }
      if (bc < 2) return;
      const off = vals.map((v, i) => (v && v.size && !v.has(best) ? i : -1)).filter(i => i >= 0);
      if (off.length && bc > off.length) for (const i of off) out[i] = out[i] || why;
    };
    if (p.game === 'topps') {
      const tp = toppsParts(p);
      const qs = titles.map(t => toppsParts(parse(t, { game: 'topps' })));
      if (!eventOnly && !tp.product) pick(qs.map(q => (q.product ? new Set([q.product]) : null)), 'andere Produktlinie');
      // Topps Now ohne Nummer: zuerst die Verkäufe mit denselben Ereigniswörtern („Derby Win“) entscheiden lassen
      const ev = !tp.number && tp.product === 'now' ? toppsEventWords(p) : [];
      if (ev.length) {
        const hitsEv = titles.map(t => { const w = new Set(words(t)); return ev.filter(x => w.has(x)).length; });
        const cnt = new Map();
        qs.forEach((q, i) => { if (hitsEv[i] && q.number) cnt.set(q.number, (cnt.get(q.number) || 0) + hitsEv[i]); });
        const best = [...cnt].sort((a, b) => b[1] - a[1]);
        if (best.length && (best.length === 1 || best[0][1] > best[1][1])) {
          qs.forEach((q, i) => { if (q.number && q.number !== best[0][0]) out[i] = out[i] || 'anderes Ereignis (andere Nr.)'; });
          titles.forEach((t, i) => { if (!qs[i].number && !hitsEv[i]) out[i] = out[i] || 'anderes Ereignis'; });
        }
      }
      if (eventOnly) return out;
      if (!tp.number) pick(qs.map(q => (q.number ? new Set([q.number]) : null)), 'andere Kartennummer');
      if (!tp.seasons.size) pick(qs.map(q => (q.seasons.size ? q.seasons : null)), 'anderer Jahrgang');
      if (!tp.serial) pick(qs.map(q => (q.serial ? new Set([q.serial]) : null)), 'andere Auflage');
    }
    if (p.game === 'pokemon' && !(match && match.ok) && !cardNums(p.n).size)
      pick(titles.map(t => { const s = cardNums(norm(t)); return s.size ? s : null; }), 'andere Kartennummer');
    return out;
  }
  // Nummern der gezählten Verkäufe, wenn das Angebot selbst keine nennt (Chrome-Test 14.12.: Haaland Topps Now ohne Nummer,
  // gezählt wurden #144 und #173): ab zwei verschiedenen Nummern ist der Wert nur grob
  function toppsField(q, field) {
    if (field === 'Produktlinie') return q.product;
    if (field === 'Auflage') return q.serial ? '/' + q.serial : null;
    if (field === 'Jahrgang') return q.year || [...q.seasons].join('/');
    if (field === 'Parallele') return [...q.colors].sort().concat([...q.textures].sort(),
      q.refractor && !q.colors.size && !q.textures.size ? ['refractor'] : []).join(' ');
    const number = q.number || q.soft;
    return number ? '#' + number.toUpperCase() : null;
  }
  function mixedNumbers(p, match, titles) {
    let nums = null;
    // Codex-Test B-051 (16.12.): Nach dem Mehrheitsfilter auch verbleibende Produkt- und Saisonkonflikte prüfen.
    if (p.game === 'topps') {
      const offer = toppsParts(p), sales = titles.map(t => toppsParts(parse(t, { game: 'topps' })));
      const products = new Set(sales.map(q => q.product).filter(Boolean));
      if (!offer.product && products.size > 1) return ['Produktlinie', ...products];
      const seasons = sales.filter(q => q.seasons.size);
      const years = new Set(seasons.map(q => toppsField(q, 'Jahrgang')));
      // F-046: Zwei einzelne Jahrgänge sind ohne genannte Saison keine gemeinsame Ausgabe.
      if (!offer.seasons.size && years.size > 1 && (seasons.every(q => /^\d{4}$/.test(q.year)) ||
          ![...seasons[0].seasons].some(y => seasons.every(q => q.seasons.has(y))))) {
        return ['Jahrgang', ...years];
      }
      if (offer.parallelWord && !offer.refractor && !offer.colors.size && !offer.textures.size) {
        const variants = new Set(sales.map(q => toppsField(q, 'Parallele')).filter(Boolean));
        if (variants.size > 1) return ['Parallele', ...variants];
      }
      // F-049 (18.12.): Die gleiche Farbe kann mehrere Auflagen haben.
      const serials = new Set(sales.map(q => toppsField(q, 'Auflage')).filter(Boolean));
      if (!offer.serial && serials.size > 1) return ['Auflage', ...serials];
      if (!offer.number && !offer.soft) nums = sales.map(q => q.number || q.soft);
    }
    else if (p.game === 'pokemon' && !match?.ok && !cardNums(p.n).size && !printNumbers(p.n).size) {
      const sales = titles.map(norm);
      const prints = sales.map(printNumbers);
      const bases = new Set(prints.flatMap(ids => [...ids].map(x => x.replace(/[AB]$/, ''))));
      nums = sales.map((n,i) => {
        if (prints[i].size) return [...prints[i]][0];
        const marked = [...cardNums(n)][0];
        if (marked || !bases.size) return marked;
        // Nur eine zu einem beobachteten Buchstabendruck passende Grundnummer.
        return [...n.matchAll(/\b(?:xy)?(\d{1,3})\b/g)].map(m => normId(m[1])).find(x => bases.has(x));
      });
    }
    const set = [...new Set((nums || []).filter(Boolean))];
    return set.length >= 2 ? set.map(x => '#' + x.toUpperCase()) : null;
  }
  function median(xs) {
    const a = xs.filter(x => x > 0).sort((x, y) => x - y);
    if (!a.length) return null;
    const m = Math.floor(a.length / 2);
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }

  // ───────────────────────── Bewertung ─────────────────────────
  function verdict(offer, market) {
    if (!offer || !market) return null;
    const pct = (offer - market) / market * 100;
    return { pct, color: pct <= -10 ? 'green' : pct <= 10 ? 'yellow' : 'red' };
  }

  // F-042 (Chrome, 17.12.): Derselbe eBay-Verkauf kam aus zwei Suchen zu verschiedenen Eurokursen.
  // Verschiedene Verkaufstage bei einem Mehrfachangebot bleiben eigenständige Verkäufe.
  const soldId = url => /\/itm\/(?:[^/?#]+\/)?(\d{9,})(?:[/?#]|$)/.exec(url || '')?.[1];
  function addSale(rows, item) {
    const id = soldId(item.url);
    const i = rows.findIndex(h => h.date === item.date && (id ? soldId(h.url) === id
      : h.url === item.url && h.price === item.price && h.title === item.title));
    if (i < 0) rows.push(item);
    else if (item.offer && !rows[i].offer) rows[i] = item; // verdeckten Preis nie als bezahlt werten
  }

  const fieldNumber = s => /^#?\s*([a-z]{0,3}\d{1,3}[a-z]?)\s*\/\s*([a-z]{0,3}\d{2,3}|[a-z]{1,2}-?p)$/i.exec(s || '');
  function analyze(title, ctx) {
    ctx = ctx || {};
    let p = parse(title, ctx.hint);
    // F-061 (Chrome, 18.12.) Die Nummer kann nur in den Artikelmerkmalen stehen.
    // Den Nenner mitnehmen, vorhandene Angaben nicht still überschreiben.
    const pair = p.game === 'pokemon' && fieldNumber(ctx.override?.cardNumber);
    if (pair && cardNums(norm(pair[0])).size) {
      const ids = cardNums(p.n);
      const printed = [...p.n.matchAll(/\b([a-z]{0,3}\d{1,3}[a-z]?)\s*\/\s*([a-z]{0,3}\d{2,3}|[a-z]{1,2}-?p)\b/g)]
        .filter(m => normId(m[1]) === normId(pair[1]) && cardNums(m[0]).size);
      if ((ids.size && !ids.has(normId(pair[1]))) || printed.some(m => normId(m[2]) !== normId(pair[2]))) {
        p.numberConflict = true;
      } else if (!printed.length) {
        title += ' ' + pair[1] + '/' + pair[2];
        p = parse(title, ctx.hint);
      }
    }
    // Angaben aus den eBay-Artikelmerkmalen (Grader, Note, Kartenzustand, Sprache) sind verlässlicher als der Titel
    if (ctx.override) {
      const o = ctx.override;
      if (o.grading) { // Sonderstufe aus dem Titel behalten, wenn die Merkmale nur „10“ sagen
        const t = p.grading && p.grading.firm === o.grading.firm ? p.grading : {};
        p.grading = { ...o.grading, pristine: !!(o.grading.pristine || t.pristine), blackLabel: !!(o.grading.blackLabel || t.blackLabel), perfect: !!(o.grading.perfect || t.perfect) };
        p.cond = null;
      }
      if (o.ungraded && p.grading && !o.grading) p.grading = null;
      if (o.cond && !p.grading) p.cond = o.cond;
      // F-006: Nur ausdrücklich genannte Auflagen aus den Artikelmerkmalen übernehmen.
      if (p.game === 'pokemon' && o.firstEd != null) {
        p.editionConflict = o.firstEd === 'conflict' || (p.firstEd && !o.firstEd) ||
          (o.firstEd && /\b(?:unlimited|unlimitiert\w*)\b/.test(p.n));
        if (o.firstEd === true) p.firstEd = true;
      }
      if (opSlab(p)) {
        if (o.langConflict || (o.lang && p.lang && o.lang !== p.lang)) p.langConflict = true;
        if (!p.lang && o.lang) p.lang = o.lang;
      } else if (o.lang) { p.lang = o.lang; p.langConflict = false; }
    }
    const r = { p, kind: null, pokemon: null, onepiece: null, queries: null };
    if (p.sealed) { r.kind = 'sealed'; return r; }
    if (p.fake) { r.kind = 'fake'; return r; }
    if (p.numberConflict) { r.kind = 'identityConflict'; return r; }
    if (p.multi && p.multiWeak && p.grading && p.grading.firm && p.grading.grade) p.multi = false; // „Komplett“ im Slab-Titel
    if (p.multi) { r.kind = 'multi'; return r; }
    if (physicalDefect(p.n)) { r.kind = 'physicalDefect'; return r; }
    // F-053: Bei Pokémon sind Unterzeichner und Echtheit aus dem Kartencode nicht bestimmbar.
    if (p.game === 'pokemon' && hasSignature(p.n)) { r.kind = 'signature'; return r; }
    if (p.game === 'topps' && toppsParts(p).ambiguous) { r.kind = 'ambiguousPlayer'; return r; }
    if (p.editionConflict) { r.kind = 'editionConflict'; return r; }
    if (p.langConflict) { r.kind = 'languageConflict'; return r; }
    if (opSlab(p) && !p.lang) { r.kind = 'languageMissing'; return r; }
    if (p.game === 'onepiece' && opTextPrint(p.n) === 'unklar') { r.kind = 'editionConflict'; return r; }
    r.kind = p.grading ? 'graded' : 'raw';
    if (p.game === 'pokemon' && ctx.pokemonDb) {
      p.species = speciesOf(title, ctx.pokemonDb);
      // „Charizard Blastoise Venusaur PSA 10 Set“ (Chrome-Test 14.12.): drei verschiedene Pokémon ohne „&“ = mehrere Karten
      const kinds = new Set(p.species.map(gr => [...gr].sort().join('|')));
      r.pokemon = matchPokemon(p, ctx.pokemonDb);
      if (!r.pokemon?.ok && !cardNums(p.n).size && /\b(?:icognito|unown)\b/.test(p.n)) {
        // F-086. Die Wahl der gedruckten Nummer im bekannten Set bleibt
        // möglich. Erst die bestätigte Nummer darf eine Preissuche auslösen.
        if (r.pokemon?.setHint && pokemonChoices(r,ctx.pokemonDb).length) return r;
        r.pokemon = {ok:false,conflict:true};
        return r;
      }
      if (pokemonIdentityConflict(p, r.pokemon, ctx.pokemonDb, ctx.override)) {
        r.kind = 'identityConflict'; r.pokemon = null; return r;
      }
      // F-020: „Master Ball“ als Trainername ist kein Holo-Muster.
      if (r.pokemon?.ok && ballPrint(p.n) && [r.pokemon.card.en, r.pokemon.card.de].some(s => /^(?:master|meister|poke)[ -]*ball$/.test(norm(s)))) {
        p.ballTrainer = true;
        p.reverse = REVERSE_RE.test(p.n);
      }
      // Tag-Team-Karte („Lavados Zapdos Arktos-GX“): der Kartenname selbst enthält mehrere Pokémon
      const cardHas = c => c && p.species.filter(gr => gr.some(x => [c.en, c.de, c.name].some(nm => nm && words(nm).includes(x)))).length >= 2;
      const tagTeam = r.pokemon && r.pokemon.ok ? cardHas(r.pokemon.card) : /&|\band\b|\bund\b/.test(p.n);
      if (kinds.size >= 3 && !tagTeam) {
        p.multi = true; p.multiWhy = 'mehrere Pokémon im Titel'; r.kind = 'multi'; r.pokemon = null; return r;
      }
    }
    // Codex-Test B-014 (16.12.): Den Setkonflikt nicht in eine allgemeine Namenssuche umwandeln.
    if (r.pokemon && r.pokemon.conflict) {
      r.pokemon = { ok: false, conflict: true, reason: 'Set oder Kartennummer widersprüchlich' };
      return r;
    }
    // unsicherer Treffer mit anderem Namen (Chrome-Test 14.12.: „Pikachu 190/SV-P“ → Energie-Karte, Suche „190 PSA 10“) oder ohne
    // lesbaren Namen: lieber kein Treffer, dann sucht das Skript mit den Wörtern aus dem Titel
    if (r.pokemon && r.pokemon.ok && r.pokemon.unsure && r.pokemon.card) {
      const c = r.pokemon.card;
      const cw = [c.de, c.en, c.name].filter(Boolean).flatMap(x => words(x)).filter(t => t.length > 2 && !GENERIC.has(t) && /^[a-z]/.test(t));
      const sp = new Set((p.species || []).flat());
      if (!cw.length || (sp.size && !cw.some(t => sp.has(t) || p.w.includes(t))))
        r.pokemon = { ok: false, reason: 'Treffer zu unsicher (Name passt nicht zur Karte ' + (c.name || '') + ')' };
    }
    // ohne Sprachangabe: Gibt es die Karte nur auf Japanisch (Set nur in JP, Promo „SV-P“, „S-P“ …), Japanisch annehmen
    // (Nutzer 14.12.; vorher stand bei „Hiroshima's Pikachu SV-P 261“ in Listen „andere Sprache“)
    if (p.game === 'pokemon' && !p.lang && ((r.pokemon && r.pokemon.ok && r.pokemon.jpOnly) || JP_PROMO_RE.test(p.n))) { p.lang = 'ja'; p.langFromSet = true; }
    // 1st Edition ab 2003 gibt es praktisch nur auf Japanisch: die englische 1st Edition endete 2002 mit Neo Destiny
    // (Chrome-Test 14.12.: „2008 Pokemon 1st Edition Giratina … Cry Mysterious“ bekam „andere Sprache“)
    const yr = +((/(?:^|[^0-9])(20[0-2]\d)(?![0-9])/.exec(p.n) || [])[1] || 0);
    if (p.game === 'pokemon' && !p.lang && p.firstEd && yr >= 2003 && yr <= 2021) { p.lang = 'ja'; p.langFromSet = true; }
    // Bei japanischen E-Series-Slabs mit unklarer Auflage erst die Artikeldetails prüfen.
    if (p.game === 'pokemon' && p.grading && p.lang === 'ja' && !p.firstEd &&
        E_SERIES.test(p.n) &&
        ctx.override?.firstEd !== false && !/\b(?:unlimited|unlimitiert\w*)\b/.test(p.n)) {
      r.kind = 'editionMissing'; return r;
    }
    if (p.game === 'onepiece' && ctx.opDb) {
      const num = p.opCode ? p.opCode.split('-')[1] : null;
      r.onepiece = matchOnePiece(p, ctx.opDb);
      // Bei Slabs die Motivwahl erhalten, aber keinen RAW-Ersatzpreis ohne Druckbeleg.
      if (p.grading && opTextPrint(p.n) && r.onepiece.ok)
        r.onepiece = { ...r.onepiece, ok: false, chosen: null, rangeOnly: null };
      if (r.onepiece.dropCode) { p.opCode = null; p.opNum = num; }
      // Codex-Test B-031 (16.12.): Das Namensverzeichnis nur referenzieren, nicht mit dem Angebot speichern.
      if (p.opCode && ctx.opDb.names) {
        const expected = new Set((ctx.opDb.codes.get(p.opCode) || []).flatMap(x => opNameWords(x.name)));
        if (expected.size) Object.defineProperty(p, 'opIdentity', { value: { expected, names: ctx.opDb.names } });
      }
      p.opNames = [...new Set(p.w.flatMap(t => t.split('.')))].filter(t => ctx.opDb.names && ctx.opDb.names.has(t));
    }
    // F-072. Die Auswahl nur bei einem identifizierten Druckpaar anbieten.
    if (p.game === 'pokemon' && (!p.lang || p.lang === 'en') && r.pokemon?.ok &&
        r.pokemon.set.id === 'svp' && CENTER_SVP.has(+r.pokemon.card.localId)) {
      p.centerPrint = centerPrint(p.n);
      if (p.centerPrint === 'conflict') { r.kind = 'stampConflict'; return r; }
      if (p.centerPrint === 'missing') { r.kind = 'stampMissing'; return r; }
    }
    // eBay-Verkäufe: Slabs mit bekanntem Grader, Topps, und Pokémon ohne sicheren Katalog-Treffer
    const slabOk = r.kind !== 'graded' || (p.grading.firm && p.grading.grade);
    if (slabOk && (r.kind === 'graded' || p.game === 'topps' || (p.game === 'pokemon' && r.pokemon && !r.pokemon.ok && !/keine Kartennummer/.test(r.pokemon.reason || '')
      && (r.kind === 'graded' || cardNums(p.n).size || (p.species && p.species.length))))) r.queries = soldQueries(p, r.pokemon); // ohne Nummer (Figur, Shirt, „Glurak Holo“) keine eBay-Suche
    // RAW 1st Edition / Shadowless: Cardmarket hat dafür keinen eigenen Preis (der Preis gilt praktisch für die normale Auflage,
    // Chrome-Test 14.12.: Glurak 4/102 1st Edition „CM 228 €“) → eBay-Verkäufe derselben Auflage, ungegradet
    // Ebenso gestempelte Karten, Prerelease und Staff (Chrome-Test 14.12.: „Evoli 116/128 Promo 30 Jahre Stamp“ bekam den
    // Cardmarket-Preis der normalen Karte, 0,10 €)
    const pattern = p.game === 'pokemon' && !p.ballTrainer && ballPrint(p.n);
    if (pattern === 'unklar') {
      r.queries = null;
      r.pokemon = { ok: false, conflict: true, ballConflict: true, reason: 'Widersprüchliche Ballmuster im Titel' };
      return r;
    }
    const stampV = p.game === 'pokemon' && r.kind === 'raw' && !p.firstEd && !SHADOWLESS_RE.test(p.n) &&
      (p.centerPrint === 'center' ? [null, 'Pokémon Center', 'pokemon center'] :
      pattern ? [null, pattern, pattern === 'Meisterball' ? 'master ball' : 'poke ball'] :
      fourthPrint(p.n) ? [null, '4. Druck', '4th print'] :
      eventStamp(p.n) || [[POKE_VARIANTS[0], 'Stamp', 'stamp'], [POKE_VARIANTS[1], 'Prerelease', 'prerelease'], [POKE_VARIANTS[2], 'Staff', 'staff']].find(([re]) => re.test(p.n)));
    if (p.game === 'pokemon' && r.kind === 'raw' && r.pokemon && r.pokemon.ok && (p.firstEd || SHADOWLESS_RE.test(p.n) || stampV)) {
      r.rawSpecial = p.firstEd ? '1st Edition' : stampV ? stampV[1] : 'Shadowless';
      if (stampV) p.rawSpecial = stampV[1]; // fürs Etikett „Stamp RAW“
      const tag = p.firstEd ? '1st edition' : stampV ? stampV[2] : 'shadowless', q = soldQueries(p, r.pokemon);
      r.queries = [...new Set([...q.filter(x => !x.includes('/')).map(x => x + ' ' + tag), ...q])];
    }
    // One Piece Turnier-/Preiskarte RAW (Gesamttest 15.12.: „OP16-015 Treasure Cup Top 64“ für 1.000 € bekam den Normalpreis 0,89 €):
    // Cardmarket führt sie nicht erkennbar getrennt → ungegradete eBay-Verkäufe derselben Preiskarte
    const prize = p.game === 'onepiece' && r.kind === 'raw' && p.opCode && !/^P-/.test(p.opCode) && (!p.lang || ['ja', 'en'].includes(p.lang))
      && (OP_PRIZE.find(([re]) => re.test(p.n)) || (OP_PRIZE_ANY.test(p.n) && [null, 'Preiskarte', 'prize']));
    if (prize) { r.rawSpecial = prize[1]; p.rawSpecial = prize[1]; r.queries = soldQueries(p, null).map(x => x + ' ' + prize[2]); }
    // Ersatzwert (14.12.): gibt es keine Verkäufe mit dieser Note, sucht das Skript einmal ohne Note (nur Grader)
    const g = p.grading;
    if (r.queries && r.queries.length && g && g.firm && g.grade && !g.unsure) {
      const tail = ' ' + gradeQuery(g);
      if (r.queries[0].endsWith(tail)) r.ersatzQuery = r.queries[0].slice(0, -tail.length) + ' ' + g.firm;
    }
    return r;
  }

  // ───────────── Bildschirmtext aus der eBay-App (Texterkennung per Kurzbefehl) ─────────────
  // Aufbau der Artikelansicht: Bild(er) … Titel (1–3 Zeilen) · Verkäufer „name (123)“ · „100% positiv“ · Preis · Gebote/Sofort-Kaufen · Versand
  const OCR_PRICE = /^(?:EUR\s*)?(\d{1,3}(?:[.\s]\d{3})*,\d{2})\s*(?:€|EUR)?$/i;
  function parseOcr(text) {
    const lines = String(text || '').split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const pos = lines.findIndex(l => /\d{1,3}(?:[.,]\d)?\s*%\s*positiv/i.test(l));
    const firstPrice = lines.findIndex((l, i) => i > pos && OCR_PRICE.test(l));
    let end = pos >= 0 ? pos - 1 : firstPrice - 1; // letzte Zeile vor dem Titelende
    if (pos >= 0) {
      if (end >= 0 && /\(\d[\d.]*\)\s*$/.test(lines[end])) end--;   // Verkäufername „xyz (54)“
      if (end >= 0 && lines[end].length <= 2) end--;                 // Profilbild-Buchstabe „S“
    }
    const isText = l => (l.match(/\p{L}/gu) || []).length >= 3 && l.length <= 60 && !/[.!?]$/.test(l) && !OCR_PRICE.test(l);
    const parts = [];
    let len = 0;
    for (let i = end; i >= 0 && parts.length < 3; i--) {
      const l = lines[i];
      if (!isText(l) || len + l.length > 90) break;
      parts.unshift(l); len += l.length + 1;
    }
    const title = parts.join(' ').trim() || null;
    let price = null, auction = false, bin = null, ship = null;
    for (let i = Math.max(pos, 0); i < lines.length; i++) {
      const l = lines[i], next = lines[i + 1] || '';
      if (OCR_PRICE.test(l)) {
        const v = l.match(OCR_PRICE)[1];
        if (/sofort/i.test(next)) { bin = bin || v; if (!price) price = v; }
        else if (!price) { price = v; if (/gebot/i.test(next)) auction = true; }
      }
      if (ship == null) {
        const m = /(\d{1,3},\d{2})\s*€\s*(Versand|Lieferung)/i.exec(l);
        if (m) ship = m[1]; else if (/kostenlose?r?\s*(versand|lieferung)/i.test(l)) ship = '0,00';
      }
    }
    if (!price && firstPrice >= 0) price = lines[firstPrice].match(OCR_PRICE)[1];
    return { title, price, auction, bin, ship };
  }

  // eBay-Suchbegriff für eine erkannte Karte (Vergleichsangebote)
  function ocrQuery(r, title) {
    const p = (r && r.p) || {};
    const game = p.game === 'pokemon' ? 'pokemon ' : p.game === 'onepiece' ? 'one piece ' : '';
    if (r && r.queries && r.queries.length) return game + r.queries[0];
    if (r && r.pokemon && r.pokemon.ok) return `${game}${r.pokemon.card.name} ${r.pokemon.card.localId}`;
    if (p.opCode) return `${game}${p.opCode}`;
    return String(title || '').split(' ').slice(0, 8).join(' ');
  }

  return {
    parseOcr, ocrQuery, opSlab, languageConflict, detectLang, fieldNumber,
    norm, words, normId, priceRange, parsePrice, parseForeign, parse, analyze, parseGrading, gradingFromText, parseCondition, conditionFromEbay,
    preparePokemon, matchPokemon, pokemonPrice, pokemonChoices, prepareOnePiece, matchOnePiece, opChoices, versionDiff, certNo, toppsParts, toppsTeam, toppsField,
    addSale, soldQueries, soldFilter, consensus, toppsEventWords, mixedNumbers, cardNumbers: t => [...cardNums(norm(t))], pokemonNamed, cardLike, median, verdict, gradeKey, gradeName, COND_FACTOR, COND_LABEL,
  };
});

/* Kartenpreis-Check – Laufzeit im Browser (Userscript für Safari/iPhone).
 * Hängt an jedes Angebot ein Preis-Etikett. Nutzt KPEngine aus src/engine.js.
 */
(function () {
  'use strict';
  const E = (typeof KPEngine !== 'undefined' ? KPEngine : globalThis.KPEngine);
  const VERSION = 'v1.4.64';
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
