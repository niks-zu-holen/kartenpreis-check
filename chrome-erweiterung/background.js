// Kartenpreis-Check als Chrome-Erweiterung (Hintergrund): Netzabrufe für die Etiketten (eBay-Verkäufe mit deiner
// eBay-Anmeldung, Cardmarket-/TCGdex-Preise, Kartenkatalog) und einmal am Tag der Blick, ob es eine neue Version gibt.
const ERLAUBT = ['www.ebay.de', 'www.ebay.com', 'api.tcgdex.net', 'downloads.s3.cardmarket.com', 'raw.githubusercontent.com', 'www.ecb.europa.eu'];
const SKRIPT = 'https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js';
const ANLEITUNG = 'https://niks-zu-holen.github.io/kartenpreis-check/#pc';

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || msg.kpc !== 'xhr') return false;
  let host = '';
  try { host = new URL(msg.url).hostname; } catch (e) { /* keine gültige Adresse */ }
  if (!ERLAUBT.includes(host) || msg.method !== 'GET') { reply({ error: 'nicht erlaubt' }); return false; } // nur die festen Quellen
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), msg.timeout || 45000);
  fetch(msg.url, { credentials: 'include', signal: ctrl.signal })
    .then(async r => reply({ status: r.status, finalUrl: r.url, responseText: await r.text() }))
    .catch(e => reply({ error: e && e.name === 'AbortError' ? 'timeout' : String((e && e.message) || e) }))
    .finally(() => clearTimeout(t));
  return true; // Antwort kommt später
});

// Die Erweiterung aktualisiert sich nicht selbst: Gibt es eine neue Version, zeigt das Symbol „neu“.
const neuer = (a, b) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};
async function pruefeUpdate() {
  const ist = chrome.runtime.getManifest().version;
  try {
    const m = /@version\s+(\S+)/.exec(await (await fetch(SKRIPT, { cache: 'no-cache' })).text());
    const neu = !!(m && neuer(m[1], ist));
    await chrome.action.setBadgeText({ text: neu ? 'neu' : '' });
    if (neu) await chrome.action.setBadgeBackgroundColor({ color: '#0b7a2a' });
    await chrome.action.setTitle({ title: neu ? `Kartenpreis-Check ${ist}: Version ${m[1]} ist da, klicken für die Anleitung` : `Kartenpreis-Check ${ist}` });
  } catch (e) { /* offline: später wieder */ }
}
chrome.runtime.onInstalled.addListener(pruefeUpdate);
chrome.runtime.onStartup.addListener(pruefeUpdate);
chrome.alarms.create('update', { periodInMinutes: 24 * 60 });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'update') pruefeUpdate(); });
chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: ANLEITUNG }));
