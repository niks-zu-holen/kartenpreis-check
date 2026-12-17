// F-050/051 (18.12.): Reproduzierbare Probe aus dem lokalen Pokémon-Katalog.
// node tools/test_kartennummern.js · Keine Webanfragen oder Preisprüfung.
'use strict';
const E = require('../src/engine.js');
const pokemonDb = E.preparePokemon(require('../data/pokemon_index.json'));
const analyse = title => E.analyze(title, { pokemonDb });
let sets = 0, titles = 0, choices = 0, direct = 0, errors = 0;
const fail = (...details) => { errors++; console.error('FALSCH', ...details); };

for (const set of pokemonDb.sets) {
  if (set.g !== 'i' || !set.en || !set.o || set.o < 40 || set.en.includes('Promo')) continue;
  const groups = new Map();
  for (const [id, name] of set.k) {
    if (!name || !/^\d+$/.test(id)) continue;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(id);
  }
  // Je Set bis zu vier Namen mit mindestens einem Druck über der regulären Setgröße.
  let samples = 0;
  for (const [name, ids] of groups) {
    if (ids.length < 2 || !ids.some(id => +id > set.o)) continue;
    const title = 'Pokemon ' + set.en + ' ' + name + ' EN PSA 10';
    const result = analyse(title);
    if (!result.p.species?.length) continue;
    if (samples++ === 0) sets++;
    titles++;
    const options = E.pokemonChoices(result, pokemonDb);
    const offered = new Set(options.map(o => Number(o.number)));
    if (result.pokemon?.ok || options.length !== ids.length || !ids.every(id => offered.has(+id)))
      fail(title, 'erwartet', ids, 'angeboten', [...offered]);
    for (const option of options) {
      choices++;
      const m = analyse(title + ' ' + option.tag).pokemon;
      if (!m?.ok || m.unsure || m.set.id !== set.id || m.card.en !== name || +m.card.localId !== +option.number)
        fail(title, option.text, m?.set?.id, m?.card?.en, m?.card?.localId);
    }
    for (const id of ids) {
      direct++;
      const clear = title + ' ' + id + '/' + set.o;
      if (E.pokemonChoices(analyse(clear), pokemonDb).length) fail('Unnötige Auswahl', clear);
    }
    if (samples >= 4) break;
  }
}
if (!titles || !choices) fail('Katalogprobe leer');
console.log(sets, 'Sets,', titles, 'offene Titel,', choices, 'Optionen,', direct, 'Titel mit Nummer,', errors, 'Fehler');
if (errors) process.exitCode = 1;
