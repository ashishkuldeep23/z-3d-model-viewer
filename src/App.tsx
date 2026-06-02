import "./App.css";
import ModelViewer from "./components/ModelViewer";

function App() {
   // Example URLs — place your `sample.glb`, `sample.usdz` and `env.hdr` in `public/`.
   // const model = '/models/sample.glb'
   // const usdz = '/models/sample.usdz'
   // const env = '/hdr/studio_small_08_2k.hdr'

   // const remoteModelPath =
   //    "/mayasabha_xr/models/1769759316597-Pizza_Basalt.glb";
   // const productionModelUrl =
   //    "https://d1ubv1fp33ooxl.cloudfront.net/mayasabha_xr/models/1769759316597-Pizza_Basalt.glb";
   // const model = import.meta.env.DEV
   //    ? `/remote-models${remoteModelPath}`
   //    : productionModelUrl;
   const model = "/models/model.glb";
   const usdz = "/models/ios.usdz";
   const env = "/hdr/studio_small_08_2k.hdr";
   const dracoDecoderPath =
      "https://www.gstatic.com/draco/versioned/decoders/1.5.6/";
   const ktx2TranscoderPath =
      "https://cdn.jsdelivr.net/npm/three@0.184.0/examples/js/libs/basis/";

   return (
      <div>
         <header style={{ padding: 12 }}>
            <h1>Z Model Viewer</h1>
            <p>Model viewer demo with GLB + AR support.</p>
         </header>

         <main style={{ padding: 12 }}>
            <ModelViewer
               modelUrl={model}
               usdzUrl={usdz}
               envUrl={env}
               dracoDecoderPath={dracoDecoderPath}
               ktx2TranscoderPath={ktx2TranscoderPath}
            />
         </main>
      </div>
   );
}

export default App;
