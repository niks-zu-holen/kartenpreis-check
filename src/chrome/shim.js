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
