import { FezM009M010Adapter } from './fezAdapter';
import { GltfAdapter } from './gltfAdapter';
import type { ModelAdapter } from './types';

export type { LoadedModel, ModelAdapter } from './types';

/** Registry order matters: first adapter that canLoad() wins. */
export const adapters: ModelAdapter[] = [new GltfAdapter(), new FezM009M010Adapter()];

export function adapterFor(fileName: string): ModelAdapter | null {
  return adapters.find((a) => a.canLoad(fileName)) ?? null;
}
