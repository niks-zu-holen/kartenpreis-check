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
