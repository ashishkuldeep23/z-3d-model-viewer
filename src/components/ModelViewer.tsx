import { useEffect, useRef, useState } from "react";
import {
   PerspectiveCamera,
   Scene,
   WebGLRenderer,
   PMREMGenerator,
   Mesh,
   Object3D,
   Color,
   AmbientLight,
   DirectionalLight,
   Box3,
   Vector3,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { createGLTFLoader, loadGLTF, loadHDR } from "../utils/loaders";
import type { ModelViewerProps } from "../types";
import { useGPUDetection } from "../hooks/useGPUDetection";
import "../styles/modelviewer.css";

const AR_LINK_CLEANUP_DELAY_MS = 1000;

function getModelLoadErrorMessage(error: unknown, modelUrl: string) {
   if (error instanceof Error && error.message.trim()) {
      return error.message;
   }

   if (error instanceof ProgressEvent) {
      const request = error.target as XMLHttpRequest | null;
      const status = request?.status ?? 0;

      if (status > 0) {
         return `Model request failed with HTTP status ${status}.`;
      }
   }

   const isRemoteModel = /^https?:\/\//i.test(modelUrl);
   if (isRemoteModel) {
      return "Model failed to load. The remote GLB may be blocked by CORS; configure the CDN to send Access-Control-Allow-Origin for this site.";
   }

   return "Model failed to load. Check that the GLB path exists and the file is valid.";
}

export default function ModelViewer({
   modelUrl,
   usdzUrl,
   envUrl,
   dracoDecoderPath = "/libs/draco/",
   ktx2TranscoderPath = "/libs/basis/",
   autoRotate: autoRotateProp = false,
   className,
}: ModelViewerProps) {
   const containerRef = useRef<HTMLDivElement | null>(null);
   const canvasRef = useRef<HTMLCanvasElement | null>(null);
   const rendererRef = useRef<WebGLRenderer | null>(null);
   const sceneRef = useRef<Scene | null>(null);
   const cameraRef = useRef<PerspectiveCamera | null>(null);
   const controlsRef = useRef<any | null>(null);
   const mountedRef = useRef(true);
   const [loading, setLoading] = useState(true);
   const [progress, setProgress] = useState(0);
   const [error, setError] = useState<string | null>(null);
   const [autoRotate, setAutoRotate] = useState(autoRotateProp);
   const [isFullscreen, setIsFullscreen] = useState(false);
   const { tier } = useGPUDetection();
   const autoRotateRef = useRef(autoRotateProp);

   useEffect(() => {
      autoRotateRef.current = autoRotate;
   }, [autoRotate]);

   const handleResize = () => {
      const container = containerRef.current;
      const camera = cameraRef.current;
      const renderer = rendererRef.current;
      if (!container || !camera || !renderer) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
   };

   // Resize handling is attached after the container is mounted in useEffect.

   useEffect(() => {
      mountedRef.current = true;
      const container = containerRef.current;
      if (!container) return;

      const canvas = document.createElement("canvas");
      canvasRef.current = canvas;
      container.appendChild(canvas);

      const renderer = new WebGLRenderer({
         canvas,
         antialias: true,
         alpha: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      rendererRef.current = renderer;

      const scene = new Scene();
      scene.background = new Color(0x0);
      sceneRef.current = scene;

      const ambient = new AmbientLight(0xffffff, 1.2);
      const directional = new DirectionalLight(0xffffff, 1.1);
      directional.position.set(1, 2, 1);
      directional.castShadow = false;
      const fill = new DirectionalLight(0xfff7e8, 0.75);
      fill.position.set(-1.5, 1.2, -1);
      const backlight = new DirectionalLight(0xe0f0ff, 0.45);
      backlight.position.set(0, 2.5, -2);
      scene.add(ambient, directional, fill, backlight);

      const camera = new PerspectiveCamera(
         45,
         container.clientWidth / container.clientHeight,
         0.1,
         1000,
      );
      camera.position.set(0, 1.2, 2.5);
      cameraRef.current = camera;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controlsRef.current = controls;

      // Adjust quality for low-end GPUs
      if (tier && tier.toString().toLowerCase().includes("low")) {
         renderer.setPixelRatio(1);
         renderer.shadowMap.enabled = false;
      }

      let pmrem: PMREMGenerator | null = null;

      const setupEnv = async () => {
         if (!envUrl) return;
         try {
            pmrem = new PMREMGenerator(renderer);
            pmrem.compileEquirectangularShader();
            const tex = await loadHDR(envUrl);
            const envMap = pmrem.fromEquirectangular(tex).texture;
            scene.environment = envMap;
            tex.dispose();
         } catch (e) {
            // ignore env load errors
         }
      };

      let rafId: number | null = null;

      const render = (_time: number) => {
         if (!renderer || !scene || !cameraRef.current) return;
         controls.update();
         if (autoRotateRef.current) scene.rotation.y += 0.002;
         renderer.render(scene, cameraRef.current);
         rafId = requestAnimationFrame(render);
      };

      // WebGL context loss handling
      const handleContextLost = (ev: Event) => {
         ev.preventDefault();
         setError("WebGL context lost");
         if (rafId) cancelAnimationFrame(rafId);
      };
      const handleContextRestored = () => {
         setError(null);
         rafId = requestAnimationFrame(render);
      };
      renderer.domElement.addEventListener(
         "webglcontextlost",
         handleContextLost,
         false,
      );
      renderer.domElement.addEventListener(
         "webglcontextrestored",
         handleContextRestored,
         false,
      );

      window.addEventListener("resize", handleResize);
      handleResize();

      // Load model
      (async () => {
         try {
            await setupEnv();
            const loader = await createGLTFLoader({
               dracoDecoderPath,
               ktx2TranscoderPath,
               renderer,
            });

            const gltf = await loadGLTF(loader, modelUrl, (event) => {
               if (event.total > 0) {
                  setProgress(Math.round((event.loaded / event.total) * 100));
               }
            });
            setProgress(100);
            if (!mountedRef.current) return;
            const root = gltf.scene || gltf.scenes[0];
            // center and frame the model
            const box = new Box3().setFromObject(root as Object3D);
            const center = new Vector3();
            box.getCenter(center);
            const size = box.getSize(new Vector3()).length();
            if (size > 0) {
               root.position.sub(center);
               const distance = Math.max(
                  size / (2 * Math.tan((Math.PI * camera.fov) / 360)),
                  size /
                     (2 * Math.tan((Math.PI * camera.fov) / 360)) /
                     camera.aspect,
               );
               camera.position.set(
                  center.x,
                  center.y + size * 0.2,
                  center.z + distance * 1.1,
               );
               controls.target.copy(center);
               controls.update();
            }
            root.traverse((c: any) => {
               if ((c as Mesh).isMesh) {
                  const m = c as Mesh;
                  m.castShadow = false;
                  m.receiveShadow = false;
               }
            });
            scene.add(root as Object3D);
            setLoading(false);
            rafId = requestAnimationFrame(render);
         } catch (e: unknown) {
            setError(getModelLoadErrorMessage(e, modelUrl));
            setLoading(false);
         }
      })();

      // cleanup
      return () => {
         mountedRef.current = false;
         if (rafId) cancelAnimationFrame(rafId);
         controls.dispose();
         renderer.domElement.removeEventListener(
            "webglcontextlost",
            handleContextLost,
         );
         renderer.domElement.removeEventListener(
            "webglcontextrestored",
            handleContextRestored,
         );
         window.removeEventListener("resize", handleResize);
         // dispose scene
         scene.traverse((obj) => {
            const anyObj = obj as any;
            if (anyObj.geometry)
               anyObj.geometry.dispose && anyObj.geometry.dispose();
            if (anyObj.material) {
               const mat = anyObj.material as any;
               if (Array.isArray(mat))
                  mat.forEach((m) => m.dispose && m.dispose());
               else mat.dispose && mat.dispose();
            }
         });
         if (scene.environment) {
            // @ts-ignore
            scene.environment.dispose && scene.environment.dispose();
         }
         renderer.forceContextLoss();
         renderer.dispose();
         if (pmrem) pmrem.dispose();
         if (canvasRef.current && canvasRef.current.parentElement)
            canvasRef.current.parentElement.removeChild(canvasRef.current);
      };
   }, [
      modelUrl,
      envUrl,
      dracoDecoderPath,
      ktx2TranscoderPath,
      tier,
   ]);

   const toggleFullscreen = async () => {
      const el = containerRef.current;
      if (!el) return;
      if (!document.fullscreenElement) await el.requestFullscreen();
      else await document.exitFullscreen();
      setIsFullscreen(!!document.fullscreenElement);
   };

   const resetCamera = () => {
      const cam = cameraRef.current;
      const controls = controlsRef.current;
      if (!cam || !controls) return;
      cam.position.set(0, 1.2, 2.5);
      controls.target.set(0, 1, 0);
      controls.update();
   };

   const getAbsoluteUrl = (url: string) => {
      return new URL(url, window.location.href).href;
   };

   const isIOSDevice = () => {
      const userAgent = window.navigator.userAgent;
      const platform = window.navigator.platform;

      return (
         /iPad|iPhone|iPod/.test(userAgent) ||
         (platform === "MacIntel" && window.navigator.maxTouchPoints > 1)
      );
   };

   const launchARAndroid = () => {
      if (!modelUrl) {
         setError("Android AR needs a valid GLB model URL.");
         return;
      }

      const fileUrl = getAbsoluteUrl(modelUrl);
      const fallbackUrl = encodeURIComponent(window.location.href);
      const sceneViewerUrl =
         `intent://arvr.google.com/scene-viewer/1.0?file=${encodeURIComponent(
            fileUrl,
         )}&mode=ar_preferred#Intent;` +
         "scheme=https;" +
         "package=com.google.android.googlequicksearchbox;" +
         "action=android.intent.action.VIEW;" +
         `S.browser_fallback_url=${fallbackUrl};end;`;

      setError(null);
      window.location.href = sceneViewerUrl;
   };

   const launchARiOS = () => {
      if (!usdzUrl) {
         setError("iOS AR needs a valid USDZ model URL.");
         return;
      }

      const usdzAbsoluteUrl = getAbsoluteUrl(usdzUrl);

      if (!isIOSDevice()) {
         setError("iOS Quick Look AR is only available on iPhone or iPad.");
         window.open(usdzAbsoluteUrl, "_blank", "noopener,noreferrer");
         return;
      }

      const arLink = document.createElement("a");
      const previewImage = document.createElement("img");

      arLink.rel = "ar";
      arLink.href = usdzAbsoluteUrl;
      arLink.setAttribute("aria-label", "Open model in iOS AR Quick Look");
      arLink.style.position = "fixed";
      arLink.style.left = "-10000px";
      arLink.style.bottom = "0";
      arLink.style.width = "1px";
      arLink.style.height = "1px";

      previewImage.alt = "";
      arLink.appendChild(previewImage);
      document.body.appendChild(arLink);

      setError(null);
      arLink.click();

      window.setTimeout(() => {
         arLink.remove();
      }, AR_LINK_CLEANUP_DELAY_MS);
   };

   return (
      <div className=" relative w-full h-[80vh] md:h-[70vh] ">
         <div
            className={`model-viewer h-[75%] sm:h-[80%]  ${className ?? ""}`}
            ref={containerRef}>
            <div className="mv-ui">
               {loading && (
                  <div
                     className="mv-loading"
                     role="status"
                     aria-live="polite"
                     aria-label={`Loading model ${progress}%`}>
                     <div className="mv-loading-circle" aria-hidden="true">
                        <span>{progress}%</span>
                     </div>
                  </div>
               )}
               {error && <div className="mv-error">Error: {error}</div>}
               {/* <div className="mv-controls justify-between items-end ">
                  <button
                     onClick={() => setAutoRotate((s) => !s)}
                     aria-pressed={autoRotate}>
                     {autoRotate ? "Stop Rotate" : "Auto Rotate"}
                  </button>
                  <button onClick={resetCamera}>Reset Camera</button>
                  <button onClick={toggleFullscreen}>
                     {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                  </button>
                  <button onClick={() => (window.location.href = modelUrl)}>
                     Download GLB
                  </button>
                  {usdzUrl && (
                     <button onClick={launchARiOS}>AR (iOS Quick Look)</button>
                  )}
                  <button onClick={launchARAndroid}>AR (Android)</button>
               </div> */}
            </div>
         </div>

         <div className=" mv-controls h-[25%] sm:h-[20%] flex justify-between items-center flex-wrap px-2 mb-2  ">
            {usdzUrl && (
               <button onClick={launchARiOS}>AR (iOS Quick Look)</button>
            )}
            <button onClick={launchARAndroid}>AR (Android)</button>
            <button
               onClick={() => setAutoRotate((s) => !s)}
               aria-pressed={autoRotate}>
               {autoRotate ? "Stop Rotate" : "Auto Rotate"}
            </button>
            <button onClick={resetCamera}>Reset Camera</button>
            <button onClick={toggleFullscreen}>
               {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            </button>
            <button onClick={() => (window.location.href = modelUrl)}>
               Download GLB
            </button>
         </div>
      </div>
   );
}
