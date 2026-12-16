// @vitest-environment node
// El núcleo y el almacén de la v2 son los de la v1 byte a byte (salvo cabecera y export): nada de valores de relleno.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as N from './nucleo.js';
import * as A from '../almacen/almacen.js';

// SHA-256 de ruta-2027/src/nucleo.js y src/almacen.js en el commit 27524f88 (v1 c960582).
const HUELLA = {
  nucleo: '7d4b008f5a229b6910be8a71c334ab304406fb7e85ae79bcd73c521e76f3f116',
  almacen: 'ab3a06af3afc7a0291047dcac82c17571014729e7369037ca2c1abd9a137af40',
};

function comoEnLaV1(archivo: string) {
  const lineas = readFileSync(join(__dirname, '..', archivo), 'utf8').split('\n');
  expect(lineas[0]).toMatch(/^\/\/ Copiado TAL CUAL de ruta-2027\//);
  const cuerpo = lineas.slice(2).join('\n');
  return cuerpo.replace(
    /^export \{([^}]*)\};$/m,
    'if(typeof module!=="undefined")module.exports={$1};'
  );
}
const sha = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');

describe('copia fiel de la v1', () => {
  it('nucleo.js es el de la v1', () => {
    expect(sha(comoEnLaV1('nucleo/nucleo.js'))).toBe(HUELLA.nucleo);
  });

  it('almacen.js es el de la v1', () => {
    expect(sha(comoEnLaV1('almacen/almacen.js'))).toBe(HUELLA.almacen);
  });

  it('exporta funciones y constantes de verdad (nada vacío)', () => {
    const vacios = Object.entries(N).filter(([, v]) => v === undefined || v === null);
    expect(vacios).toEqual([]);
    expect(Object.keys(N).length).toBe(88); // los 88 nombres del module.exports de la v1
    expect(Object.keys(A).sort()).toEqual(['crearAlmacen', 'puertaLocal', 'puertaNube']);
  });
});
