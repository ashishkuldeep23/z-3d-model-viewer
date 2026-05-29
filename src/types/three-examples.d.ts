declare module 'three/examples/jsm/controls/OrbitControls' {
  export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls'
}
declare module 'three/examples/jsm/loaders/GLTFLoader' {
  import { Loader, LoadingManager } from 'three'
  import { AnimationClip, Object3D } from 'three'
  export interface GLTF {
    scene: Object3D
    scenes: Object3D[]
    animations: AnimationClip[]
  }
  export class GLTFLoader extends Loader {
    manager: LoadingManager
    loadAsync(url: string): Promise<GLTF>
    setDRACOLoader(draco: any): void
    setKTX2Loader(ktx2: any): void
  }
  export { GLTFLoader }
}
declare module 'three/examples/jsm/loaders/DRACOLoader' {
  export class DRACOLoader {
    setDecoderPath(path: string): void
  }
  export { DRACOLoader }
}
declare module 'three/examples/jsm/loaders/KTX2Loader' {
  import { WebGLRenderer } from 'three'
  export class KTX2Loader {
    setTranscoderPath(path: string): void
    detectSupport(renderer: WebGLRenderer): void
  }
  export { KTX2Loader }
}
declare module 'three/examples/jsm/loaders/RGBELoader' {
  import { Loader, Texture } from 'three'
  export class RGBELoader extends Loader {
    loadAsync(url: string): Promise<Texture>
  }
  export { RGBELoader }
}
