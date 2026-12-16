import type * as THREE from 'three';

/**
 * Adapter interface for model sources.
 *
 * The studio UI only talks to this interface, so a future FEZ M009/M010
 * custom-format adapter can be added without touching the viewer:
 * it just has to return a THREE.Group (with THREE.Bone hierarchy +
 * SkinnedMesh skinning) and THREE.AnimationClip[].
 */
export interface LoadedModel {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
  sourceName: string;
  /** Non-fatal notes shown in the info panel (e.g. procedural test data). */
  warnings: string[];
}

export interface ModelAdapter {
  readonly id: string;
  readonly label: string;
  /** Lower-case extensions including the dot, e.g. ['.glb', '.gltf']. */
  readonly extensions: string[];
  canLoad(fileName: string): boolean;
  load(data: ArrayBuffer, fileName: string): Promise<LoadedModel>;
}

export function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot >= 0 ? fileName.slice(dot).toLowerCase() : '';
}
