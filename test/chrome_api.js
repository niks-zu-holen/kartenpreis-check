// Nachbau der chrome-Schnittstelle für Tests der Erweiterung im normalen Browser (?ext auf den Testseiten):
// Abrufe wie background.js, aber über den GM-Ersatz der Testseite (simulierte eBay-Antworten) bzw. fetch;
// chrome.storage.local im localStorage (Präfix kpcx:). window.__extMsgs zählt die Nachrichten an den Hintergrund.
(function () {
  window.__extMsgs = [];
  const P = 'kpcx:';
  const ls = () => Object.keys(localStorage).filter(k => k.startsWith(P));
  window.chrome = {
    runtime: {
      id: 'kpc-test',
      lastError: undefined,
      sendMessage(msg, cb) {
        window.__extMsgs.push(msg.url);
        const reply = r => setTimeout(() => cb(r), 0);
        if (window.GM && window.GM.xmlHttpRequest) return window.GM.xmlHttpRequest({ method: 'GET', url: msg.url,
          onload: r => reply({ status: r.status, finalUrl: r.finalUrl || msg.url, responseText: r.responseText }), onerror: () => reply({ error: 'netz' }) });
        fetch(msg.url).then(async r => reply({ status: r.status, finalUrl: r.url, responseText: await r.text() }), () => reply({ error: 'netz' }));
      },
    },
    storage: { local: {
      async get(k) {
        const keys = k == null ? ls().map(x => x.slice(P.length)) : [].concat(k);
        const o = {};
        for (const x of keys) { const v = localStorage.getItem(P + x); if (v != null) o[x] = JSON.parse(v); }
        return o;
      },
      async set(o) { for (const [k, v] of Object.entries(o)) localStorage.setItem(P + k, JSON.stringify(v)); },
      async remove(k) { for (const x of [].concat(k)) localStorage.removeItem(P + x); },
    } },
  };
  if (/[?&]neu(&|=|$)/.test(location.search)) ls().forEach(k => localStorage.removeItem(k));
  // Test: wie nach einem Neuladen der Erweiterung (neue Version), Seite noch offen: runtime.id fehlt
  window.__kpcAbhaengen = () => { delete window.chrome.runtime.id; };
})();
