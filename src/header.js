// ==UserScript==
// @name         Kartenpreis-Check
// @namespace    https://github.com/niks-zu-holen/kartenpreis-check
// @version      0.6.0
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
// @run-at       document-end
// @inject-into  content
// @noframes
// @updateURL    https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js
// @downloadURL  https://raw.githubusercontent.com/niks-zu-holen/kartenpreis-check/main/kartenpreis.user.js
// ==/UserScript==
