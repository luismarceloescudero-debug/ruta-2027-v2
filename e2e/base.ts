// `test` de todos los e2e: falla si la página choca con la CSP (vercel.json, que `vite preview` repite).
// Así cada pantalla que se prueba (mapa, OCR, iframes incluidos) queda cubierta, no solo e2e/pwa.spec.ts.
import { expect, test as base } from '@playwright/test';

export { expect };
export type { Page } from '@playwright/test';

export const test = base.extend<{ sinViolacionesCsp: void }>({
  sinViolacionesCsp: [
    async ({ page }, usar) => {
      const violaciones: string[] = [];
      await page.exposeFunction('__violacionCsp', (t: string) => violaciones.push(t));
      await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', e =>
          (window as unknown as { __violacionCsp: (t: string) => void }).__violacionCsp(
            e.violatedDirective + ' ' + e.blockedURI
          )
        );
      });
      page.on('console', m => {
        if (/Content Security Policy/i.test(m.text())) violaciones.push(m.text());
      });
      await usar();
      expect(violaciones, 'violaciones de CSP').toEqual([]);
    },
    { auto: true },
  ],
});
