// Chrome-Erweiterung: die GM-Schnittstelle der Userscripts-App nachgebaut, damit dasselbe Skript am PC läuft.
// Netzabrufe gehen über background.js (ohne CORS-Grenzen, mit deiner eBay-Anmeldung), der Speicher über chrome.storage.local.
const GM = (() => {
  const store = chrome.storage.local;
  return {
    xmlHttpRequest(o) {
      let done = false;
      const end = (fn, arg) => { if (done) return; done = true; clearTimeout(t); if (fn) fn(arg); };
      const t = setTimeout(() => end(o.ontimeout), (o.timeout || 45000) + 5000);
      try {
        chrome.runtime.sendMessage({ kpc: 'xhr', url: o.url, method: o.method || 'GET', timeout: o.timeout || 45000 }, r => {
          const err = chrome.runtime.lastError; // (abfragen, sonst meldet Chrome einen unbehandelten Fehler)
          if (err || !r || r.error) return end(r && r.error === 'timeout' ? o.ontimeout : o.onerror, r || err);
          end(o.onload, { status: r.status, finalUrl: r.finalUrl, responseText: r.responseText });
        });
      } catch (e) { end(o.onerror, e); } // Erweiterung neu geladen, während die Seite offen war
    },
    getValue: k => store.get(k).then(r => r[k]),
    setValue: (k, v) => store.set({ [k]: v }),
    deleteValue: k => store.remove(k),
    listValues: () => store.get(null).then(r => Object.keys(r)),
  };
})();
