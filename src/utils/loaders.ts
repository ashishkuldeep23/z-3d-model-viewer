import { Texture } from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader'
import { WebGLRenderer } from 'three'

export async function createGLTFLoader(options?: {
  dracoDecoderPath?: string
  ktx2TranscoderPath?: string
  renderer?: WebGLRenderer
}) {
  const loader = new GLTFLoader()
  loader.setCrossOrigin("anonymous")
  loader.setWithCredentials(false)

  const dracoPath =
    options?.dracoDecoderPath ||
    "https://www.gstatic.com/draco/versioned/decoders/1.5.6/"

  const draco = new DRACOLoader() as any
  draco.setDecoderPath(dracoPath)
  draco.setDecoderConfig?.({ type: "js" })
  loader.setDRACOLoader(draco)

  if (options?.ktx2TranscoderPath && options.renderer) {
    try {
      const ktx2 = new KTX2Loader()
      ktx2.setTranscoderPath(options.ktx2TranscoderPath)
      ktx2.detectSupport(options.renderer)
      loader.setKTX2Loader(ktx2)
    } catch (e) {
      // continue without KTX2
    }
  }

  return loader
}

export function loadHDR(url: string) {
  const loader = new RGBELoader()
  return loader.loadAsync(url) as Promise<Texture>
}

export function loadGLTF(
  loader: GLTFLoader,
  url: string,
  onProgress?: (event: ProgressEvent<EventTarget>) => void,
) {
  return new Promise<GLTF>((resolve, reject) => {
    loader.load(url, (gltf) => resolve(gltf as GLTF), onProgress, reject)
  })
}
