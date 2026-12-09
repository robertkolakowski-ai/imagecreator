import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERIOR_BLUEPRINT, INTERIOR_WORK_PACKAGES } from '../agents/interior-graph/blueprint';

test('interiørgrafen dekker seks separate arbeidspakker med oppgaver og kvalitetsporter', () => {
  const expected = [
    'quality_validation',
    'precise_editing',
    'visual_style',
    'comparison_variants',
    'project_presentation',
    'action_plan',
  ];
  const nodes = INTERIOR_BLUEPRINT.nodes;
  assert.equal(INTERIOR_BLUEPRINT.id, 'interior-improvement-graph');
  assert.deepEqual(
    nodes.map((node) => node.id),
    expected
  );
  assert.deepEqual(Object.keys(INTERIOR_WORK_PACKAGES).sort(), [...expected].sort());
  for (const node of nodes) {
    const pkg = INTERIOR_WORK_PACKAGES[node.id];
    assert.ok(['delvis', 'planlagt'].includes(pkg.status));
    assert.ok(pkg.tasks.length >= 2);
    assert.ok(pkg.acceptance.length >= 2);
    assert.ok(node.inputs.length && node.outputs.length && node.systemDirective);
    assert.ok(
      node.position.x >= 0 &&
        node.position.x + 224 <= 1140 &&
        node.position.y >= 0 &&
        node.position.y + 112 <= 400
    );
  }
});

test('avhengigheter viser rekkefølge uten sykluser eller ukjente noder', () => {
  const nodes = new Map(INTERIOR_BLUEPRINT.nodes.map((node) => [node.id, node]));
  const edgeIds = new Set<string>();
  for (const edge of INTERIOR_BLUEPRINT.edges) {
    assert.ok(!edgeIds.has(edge.id));
    edgeIds.add(edge.id);
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    assert.ok(from && to, `Ukjent node i ${edge.id}`);
    assert.ok(from.order < to.order, `Syklisk eller feil rekkefølge i ${edge.id}`);
  }
  assert.ok(
    INTERIOR_BLUEPRINT.edges.some(
      (edge) => edge.from === 'quality_validation' && edge.to === 'precise_editing'
    )
  );
  assert.ok(
    INTERIOR_BLUEPRINT.edges.some(
      (edge) => edge.from === 'project_presentation' && edge.to === 'action_plan'
    )
  );
});
