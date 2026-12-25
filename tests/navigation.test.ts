import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ME_PAGES, SECTIONS, TASKS, TITLES, parentOf, sectionOf } from '../src/data/navigation';
import { closestAspectRatio } from '../src/services/uploadedItem';
import type { MainTabId } from '../src/types/studio';

test('alle sider kan nås fra startsiden, menyen, Meg eller idélenken', () => {
  const reachable = new Set<MainTabId>([
    ...SECTIONS.map((s) => s.home),
    ...TASKS.map((t) => t.id),
    ...ME_PAGES,
    'prompts',
  ]);
  assert.deepEqual([...reachable].sort(), Object.keys(TITLES).sort());
});

test('pilen øverst går alltid til en side i samme del av appen', () => {
  for (const tab of Object.keys(TITLES) as MainTabId[]) {
    const parent = parentOf(tab);
    if (parent) assert.equal(sectionOf(parent), sectionOf(tab));
    else assert.ok(SECTIONS.some((s) => s.home === tab));
  }
});

test('eget bilde får nærmeste format', () => {
  assert.equal(closestAspectRatio(1000, 1000), '1:1');
  assert.equal(closestAspectRatio(1920, 1080), '16:9');
  assert.equal(closestAspectRatio(1080, 1920), '9:16');
});
