// Testseiten: lädt das Userscript; mit ?ext stattdessen die Chrome-Erweiterung (content.js + nachgebaute chrome-Schnittstelle)
if (/[?&]ext(&|=|$)/.test(location.search)) document.write('<script src="/test/chrome_api.js"><\/script><script src="/chrome-erweiterung/content.js"><\/script>');
else document.write('<script src="/kartenpreis.user.js"><\/script>');
