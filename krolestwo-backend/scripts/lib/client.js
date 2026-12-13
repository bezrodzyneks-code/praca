'use strict';
// Kod klienta jest podzielony na public/index.html (HTML i style) oraz public/js/*.js (skrypty, w kolejności <script src>).
// Narzędzia (check-gamedata, extract-worlddata, gen-maps) czytają całość przez ten moduł.
const fs = require('fs');
const path = require('path');
const PUBLIC = path.join(__dirname, '..', '..', 'public');
const INDEX = path.join(PUBLIC, 'index.html');

function scriptFiles() {
  const html = fs.readFileSync(INDEX, 'utf8');
  return [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map((m) => path.join(PUBLIC, m[1]));
}
// Cały kod klienta jako jeden tekst (HTML + wszystkie skrypty).
function readClient() {
  return [INDEX, ...scriptFiles()].map((f) => fs.readFileSync(f, 'utf8')).join('\n');
}
module.exports = { PUBLIC, INDEX, scriptFiles, readClient };
