// @ts-nocheck
// Portado de ruta-2027/tests/js/version.test.js (v1 c960582): oraculo del nucleo.
// @vitest-environment node
import { test } from 'vitest';
import assert from 'node:assert/strict';
// Version visible de la app: el CI estampa "<sha7>@<fecha UTC>" en index.html al publicar y la pantalla Cuentas la muestra.
import * as nucleo from '../nucleo.js';

test("leerBuild saca la version de un HTML y devuelve vacio si no hay", () => {
  assert.equal(nucleo.leerBuild('<script>const BUILD="abc1234@2026-12-03T17:05:00Z";</script>'), "abc1234@2026-12-03T17:05:00Z");
  assert.equal(nucleo.leerBuild("<html></html>"), "");
  assert.equal(nucleo.leerBuild(null), "");
});

test("versionTxt muestra codigo y fecha en hora argentina", () => {
  const t = nucleo.versionTxt("abc1234@2026-12-03T17:05:00Z");
  assert.ok(t.includes("abc1234"), t);
  assert.ok(t.includes("3/12/2026"), t);
  assert.ok(t.includes("14:05"), t); // UTC-3
});

test("versionTxt avisa cuando no hay version estampada (desarrollo) y no revienta con basura", () => {
  for (const x of ["__BUILD__", "", null, undefined, "sin-arroba", "abc@fecha-mala"]) {
    const t = nucleo.versionTxt(x);
    assert.equal(typeof t, "string");
    assert.ok(t.length > 0);
  }
  assert.ok(nucleo.versionTxt("__BUILD__").includes("desarrollo"));
});

// Omitido: "index.html lleva el marcador __BUILD__ una sola vez, fuera del nucleo, y la pantalla Cuentas lo usa" (prueba el armado de la v1).

// Omitido: "publicar.yml estampa la version en index.html antes de subirlo y falla si quedo el marcador" (prueba el armado de la v1).
