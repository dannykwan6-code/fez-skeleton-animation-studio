import { extensionOf, type LoadedModel, type ModelAdapter } from './types';

/**
 * Placeholder for the future FEZ M009/M010 custom-format adapter.
 *
 * Deliberately NOT implemented: we do not guess or decode ANS / BSD here.
 * When M009 (skeleton/skin) and M010 (animation) research produces a
 * verified format spec, implement load() to build:
 *   - THREE.Bone hierarchy matching the researched bone names/order
 *   - SkinnedMesh with skinIndex/skinWeight attributes + Skeleton
 *   - THREE.AnimationClip[] from the researched keyframe data
 * The rest of the studio (tree, weight view, timeline) then works unchanged.
 */
export class FezM009M010Adapter implements ModelAdapter {
  readonly id = 'fez-m009-m010';
  readonly label = 'FEZ M009/M010 custom format (not implemented yet)';
  readonly extensions = ['.ans', '.bsd'];

  canLoad(fileName: string): boolean {
    return this.extensions.includes(extensionOf(fileName));
  }

  async load(_data: ArrayBuffer, fileName: string): Promise<LoadedModel> {
    throw new Error(
      `"${fileName}": FEZ M009/M010 custom-format decoding is intentionally ` +
        'not implemented in MUSE-04. No ANS/BSD format guessing. ' +
        'Convert/research first, then implement FezM009M010Adapter.load().',
    );
  }
}
