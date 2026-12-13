// ==UserScript==
// @name         Kartenpreis-Check
// @namespace    https://github.com/niks-zu-holen/kartenpreis-check
// @version      0.4.2
// @description  Zeigt neben Sammelkarten-Angeboten den europäischen Marktwert (Cardmarket, eBay-Verkäufe) – Pokémon, One Piece, Topps, RAW und Slabs – auf eBay, Kleinanzeigen und Vinted.
// @author       Niks-zu-holen
// @match        https://www.ebay.de/*
// @match        https://m.ebay.de/*
// @match        https://www.kleinanzeigen.de/*
// @match        https://kleinanzeigen.de/*
// @match        https://www.vinted.de/*
// @match        https://vinted.de/*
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
