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

// Aus dem ZIP installiert, aktualisiert sich die Erweiterung nicht selbst: Gibt es eine neue Version, zeigt das Symbol „neu“.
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
// Wecker nur anlegen, wenn er fehlt: Jeder Neustart des Hintergrunddienstes (passiert oft, z. B. bei jeder eBay-Abfrage)
// hätte ihn sonst neu gestellt und damit immer wieder hinausgeschoben (Chrome-Test 15.12.: Ordner-Update kam nicht an)
const wecker = (name, periodInMinutes) => chrome.alarms.get(name, a => { if (!a) chrome.alarms.create(name, { periodInMinutes }); });
wecker('update', 24 * 60);
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'update') pruefeUpdate(); });
// Neue Version im Ordner (Nutzer 14.12.: kein Klick in chrome://extensions mehr): Chrome liest die Dateien einer entpackt
// geladenen Erweiterung bei jedem Abruf frisch von der Festplatte. Steht in manifest.json eine neuere Version als die
// laufende, lädt sich die Erweiterung selbst neu. Der Bau schreibt manifest.json zuletzt; 10 s Wartezeit und ein zweiter
// Blick sichern zusätzlich, dass alle Dateien fertig sind.
async function ordnerVersion() {
  try { return JSON.parse(await (await fetch(chrome.runtime.getURL('manifest.json'), { cache: 'no-store' })).text()).version || null; }
  catch (e) { return null; } // Datei gerade halb geschrieben
}
async function pruefeOrdner() {
  const v = await ordnerVersion();
  if (!v || !neuer(v, chrome.runtime.getManifest().version)) return;
  await new Promise(r => setTimeout(r, 10000));
  if ((await ordnerVersion()) === v) chrome.runtime.reload();
}
wecker('ordner', 2);
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'ordner') pruefeOrdner(); });
chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: ANLEITUNG }));
