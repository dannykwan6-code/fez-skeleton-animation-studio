import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { extensionOf, type LoadedModel, type ModelAdapter } from './types';

export class GltfAdapter implements ModelAdapter {
  readonly id = 'gltf';
  readonly label = 'glTF / GLB (Three.js GLTFLoader)';
  readonly extensions = ['.glb', '.gltf'];

  canLoad(fileName: string): boolean {
    return this.extensions.includes(extensionOf(fileName));
  }

  async load(data: ArrayBuffer, fileName: string): Promise<LoadedModel> {
    const loader = new GLTFLoader();
    // parseAsync handles both binary GLB and JSON glTF with embedded
    // (data-URI) buffers. A .gltf referencing external .bin/texture files
    // cannot resolve those siblings from a single picked file — that is a
    // documented limitation; use GLB for self-contained models.
    const gltf = await loader.parseAsync(data, '');
    return {
      scene: gltf.scene,
      animations: gltf.animations ?? [],
      sourceName: fileName,
      warnings: [],
    };
  }
}
