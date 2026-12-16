// @ts-nocheck
// Portado de ruta-2027/tests/js/nucleo-puro.test.js (v1 c960582): oraculo del nucleo.
// @vitest-environment node
import { test } from 'vitest';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as nucleo from '../nucleo.js';

const fuente = fs.readFileSync(path.join(__dirname, '..', 'nucleo.js'), 'utf8');

// Omitido: "index.html esta armado con el src/nucleo.js actual (node tools/armar.js --check)" (prueba el armado de la v1).

// Omitido: "index.html sigue teniendo UN solo script grande y los marcadores una sola vez" (prueba el armado de la v1).

// Invariante de pureza: el nucleo no toca el estado de la app ni el navegador; todo entra por parametros.
test("el nucleo no referencia S, document, window, localStorage, fetch ni el DOM", () => {
  const codigo = fuente
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/"(?:[^"\\\n]|\\.)*"/g, '""')
    .replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
  for (const prohibido of ["S", "document", "window", "localStorage", "sessionStorage", "fetch", "location", "navigator", String.raw`\$`, "render"]) {
    const re = new RegExp(String.raw`(?<![\w$.])${prohibido}(?=\s*[.(\[])`, "g");
    assert.deepEqual(codigo.match(re) || [], [], `el nucleo usa ${prohibido}`);
  }
  assert.ok(!/\bimport\b|\brequire\s*\(/.test(codigo), "el nucleo no importa nada");
});

test("el nucleo exporta lo que declara y cada funcion se puede llamar sin la app", () => {
  const declarados = [...fuente.matchAll(/^(?:function\s+([\w$]+)|const\s+([\w$]+)=)/gm)].map((m) => m[1] || m[2]);
  assert.deepEqual([...Object.keys(nucleo)].sort(), [...declarados].sort());
  assert.equal(nucleo.nights("2027-01-01", "2027-01-04"), 3);
  assert.ok(Math.abs(nucleo.hav([-34.6, -58.4], [-32.9, -68.8]) - 970) < 30);
});
