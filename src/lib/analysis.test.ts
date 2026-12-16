import { describe, expect, it } from 'vitest';
import { buildBoneTree, computeWeightStats, perVertexWeights, weightColor } from './analysis';

describe('buildBoneTree', () => {
  it('nests children under parents and keeps order', () => {
    const tree = buildBoneTree([
      { name: 'Hips', index: 0, parentIndex: null },
      { name: 'Spine', index: 1, parentIndex: 0 },
      { name: 'Head', index: 2, parentIndex: 1 },
      { name: 'Arm', index: 3, parentIndex: 1 },
    ]);
    expect(tree).toHaveLength(1);
    expect(tree[0].children[0].name).toBe('Spine');
    expect(tree[0].children[0].children.map((c) => c.name)).toEqual(['Head', 'Arm']);
  });

  it('treats a bone with a missing parent as a root (negative control)', () => {
    const tree = buildBoneTree([{ name: 'Orphan', index: 5, parentIndex: 99 }]);
    expect(tree).toHaveLength(1);
    expect(tree[0].name).toBe('Orphan');
  });
});

describe('weightColor', () => {
  it('is blue at 0 and red at 1, clamped outside the range', () => {
    expect(weightColor(0)[2]).toBeGreaterThan(weightColor(0)[0]);
    expect(weightColor(1)[0]).toBeGreaterThan(weightColor(1)[2]);
    expect(weightColor(-1)).toEqual(weightColor(0));
    expect(weightColor(2)).toEqual(weightColor(1));
  });
});

describe('weight stats', () => {
  // 3 vertices: v0 fully bone 1, v1 half bone 1 / half bone 2, v2 fully bone 2
  const indices = [1, 0, 0, 0, 1, 2, 0, 0, 2, 0, 0, 0];
  const weights = [1, 0, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0];

  it('counts influenced vertices, max and mean', () => {
    const s = computeWeightStats(indices, weights, 1);
    expect(s.vertexCount).toBe(3);
    expect(s.influencedCount).toBe(2);
    expect(s.maxWeight).toBe(1);
    expect(s.meanInfluencedWeight).toBeCloseTo(0.75);
  });

  it('returns zeros for a bone that influences nothing (negative control)', () => {
    const s = computeWeightStats(indices, weights, 7);
    expect(s.influencedCount).toBe(0);
    expect(s.maxWeight).toBe(0);
    expect(s.meanInfluencedWeight).toBe(0);
  });

  it('per-vertex weights match the influences', () => {
    expect(Array.from(perVertexWeights(indices, weights, 2))).toEqual([0, 0.5, 1]);
  });
});
