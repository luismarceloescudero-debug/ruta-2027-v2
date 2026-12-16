import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  // src/_por-migrar: materia prima de las fases 3b a 7 (no compila todavía, docs/plan-migracion.md).
  { ignores: ['dist', 'node_modules', 'coverage', 'src/_por-migrar', 'public', 'src/lib/nucleo/nucleo.d.ts', 'src/lib/almacen/almacen.d.ts', 'src/lib/nucleo/nucleo.js', 'src/lib/almacen/almacen.js'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2020, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  { files: ['*.{js,ts}'], languageOptions: { globals: globals.node } },
  // Tests oráculo portados tal cual de la v1 (JS sin tipos): se permite @ts-nocheck solo acá.
  { files: ['src/lib/nucleo/v1/**'], rules: { '@typescript-eslint/ban-ts-comment': 'off', 'no-control-regex': 'off' } }
);
