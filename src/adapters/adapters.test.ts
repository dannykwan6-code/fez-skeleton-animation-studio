import { describe, expect, it } from 'vitest';
import { adapterFor } from './index';

describe('adapter registry', () => {
  it('routes .glb/.gltf to the glTF adapter (case-insensitive)', () => {
    expect(adapterFor('warrior.glb')?.id).toBe('gltf');
    expect(adapterFor('WARRIOR.GLTF')?.id).toBe('gltf');
  });

  it('routes .ans/.bsd to the FEZ placeholder, which refuses to guess-decode', async () => {
    const adapter = adapterFor('motion.ans');
    expect(adapter?.id).toBe('fez-m009-m010');
    await expect(adapter!.load(new ArrayBuffer(0), 'motion.ans')).rejects.toThrow(
      /intentionally not implemented/,
    );
    expect(adapterFor('skeleton.bsd')?.id).toBe('fez-m009-m010');
  });

  it('returns null for unknown formats (negative control)', () => {
    expect(adapterFor('model.fbx')).toBeNull();
    expect(adapterFor('no-extension')).toBeNull();
  });
});
