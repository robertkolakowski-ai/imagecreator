import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

export interface A11yOptions {
  tags?: string[];
  /** CSS-selektorer som skal utelates fra analysen. */
  exclude?: string[];
}

export async function runAxe(page: Page, opts: A11yOptions = {}) {
  let builder = new AxeBuilder({ page }).withTags(opts.tags ?? ['wcag2a', 'wcag2aa']);
  for (const sel of opts.exclude ?? []) builder = builder.exclude(sel);
  return (await builder.analyze()).violations;
}

/** Feiler med en lesbar liste over regelbrudd (regel-id, antall noder, første selektor). */
export async function expectNoA11yViolations(page: Page, opts: A11yOptions = {}) {
  const violations = await runAxe(page, opts);
  const summary = violations.map(
    (v) => `${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes[0]?.target.join(' ')}`
  );
  expect(summary, 'Tilgjengelighetsbrudd (axe)').toEqual([]);
}
