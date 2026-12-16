/** Pure helpers (no Three.js dependency) so they can be unit-tested directly. */

export interface FlatBone {
  name: string;
  index: number;
  parentIndex: number | null;
}

export interface BoneTreeNode extends FlatBone {
  children: BoneTreeNode[];
}

/** Build a nested tree from a flat bone list. Orphans (missing parent) become roots. */
export function buildBoneTree(bones: FlatBone[]): BoneTreeNode[] {
  const nodes = new Map<number, BoneTreeNode>();
  for (const b of bones) nodes.set(b.index, { ...b, children: [] });
  const roots: BoneTreeNode[] = [];
  for (const b of bones) {
    const node = nodes.get(b.index)!;
    const parent = b.parentIndex === null ? undefined : nodes.get(b.parentIndex);
    if (parent && parent !== node) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}

/**
 * Weight colour ramp: 0 = deep blue, 0.25 cyan, 0.5 green, 0.75 yellow, 1 = red.
 * Returns [r, g, b] in 0..1.
 */
export function weightColor(weight: number): [number, number, number] {
  const w = Math.min(1, Math.max(0, weight));
  const stops: Array<[number, [number, number, number]]> = [
    [0, [0.05, 0.1, 0.55]],
    [0.25, [0, 0.85, 0.9]],
    [0.5, [0.1, 0.85, 0.25]],
    [0.75, [0.95, 0.85, 0.1]],
    [1, [0.95, 0.15, 0.1]],
  ];
  for (let i = 1; i < stops.length; i++) {
    if (w <= stops[i][0]) {
      const [w0, c0] = stops[i - 1];
      const [w1, c1] = stops[i];
      const t = (w - w0) / (w1 - w0);
      return [
        c0[0] + (c1[0] - c0[0]) * t,
        c0[1] + (c1[1] - c0[1]) * t,
        c0[2] + (c1[2] - c0[2]) * t,
      ];
    }
  }
  return stops[stops.length - 1][1];
}

export interface WeightStats {
  vertexCount: number;
  influencedCount: number;
  maxWeight: number;
  meanInfluencedWeight: number;
}

/**
 * Stats for one bone across a mesh's skin attributes.
 * skinIndices / skinWeights are flat arrays with 4 influences per vertex.
 */
export function computeWeightStats(
  skinIndices: ArrayLike<number>,
  skinWeights: ArrayLike<number>,
  boneIndex: number,
): WeightStats {
  const vertexCount = Math.floor(skinIndices.length / 4);
  let influenced = 0;
  let max = 0;
  let sum = 0;
  for (let v = 0; v < vertexCount; v++) {
    let w = 0;
    for (let k = 0; k < 4; k++) {
      if (skinIndices[v * 4 + k] === boneIndex) w += skinWeights[v * 4 + k];
    }
    if (w > 0) {
      influenced++;
      sum += w;
      if (w > max) max = w;
    }
  }
  return {
    vertexCount,
    influencedCount: influenced,
    maxWeight: max,
    meanInfluencedWeight: influenced ? sum / influenced : 0,
  };
}

/** Per-vertex weight for one bone (flat, one value per vertex). */
export function perVertexWeights(
  skinIndices: ArrayLike<number>,
  skinWeights: ArrayLike<number>,
  boneIndex: number,
): Float32Array {
  const vertexCount = Math.floor(skinIndices.length / 4);
  const out = new Float32Array(vertexCount);
  for (let v = 0; v < vertexCount; v++) {
    let w = 0;
    for (let k = 0; k < 4; k++) {
      if (skinIndices[v * 4 + k] === boneIndex) w += skinWeights[v * 4 + k];
    }
    out[v] = w;
  }
  return out;
}

export function formatSeconds(s: number): string {
  if (!Number.isFinite(s) || s < 0) return '0.00s';
  return `${s.toFixed(2)}s`;
}
