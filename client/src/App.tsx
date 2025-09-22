import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useState } from "react";
import "@fontsource/inter";
import LayerManager from "./components/LayerManager";
import { SceneControlSpheres, SceneControlsUI } from "./components/SceneControls";
import LayerPanel from "./components/LayerPanel";
import { useCamera } from "./hooks/useCamera";
import { motion } from "framer-motion";

function App() {
  const [showCanvas, setShowCanvas] = useState(false);
  const { videoRef, startCamera } = useCamera();

  useEffect(() => {
    setShowCanvas(true);
    startCamera();
  }, [startCamera]);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {showCanvas && (
        <>
          {/* Hidden camera video element */}
          <video
            ref={videoRef}
            style={{ display: 'none' }}
            autoPlay
            playsInline
            muted
          />

          {/* Three.js Canvas */}
          <Canvas
            shadows
            camera={{
              position: [0, 0, 5],
              fov: 75,
              near: 0.1,
              far: 1000
            }}
            gl={{
              antialias: true,
              powerPreference: "high-performance",
              alpha: true
            }}
            style={{ background: 'transparent' }}
          >
            <color attach="background" args={["#0a0a0a"]} />
            
            {/* Ambient lighting */}
            <ambientLight intensity={0.5} />
            <directionalLight position={[10, 10, 5]} intensity={1} />
            
            <Suspense fallback={null}>
              <LayerManager videoRef={videoRef} />
              {/* 3D Scene control spheres inside Canvas */}
              <SceneControlSpheres />
            </Suspense>
          </Canvas>

          {/* Scene Controls UI (outside Canvas) */}
          <SceneControlsUI />

          {/* Layer Management Panel */}
          <LayerPanel />

          {/* Loading indicator */}
          {!videoRef.current && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white text-center"
            >
              <div className="w-16 h-16 mx-auto rounded-full border-4 border-blue-500 border-t-transparent animate-spin mb-4" />
              <p>Initializing camera...</p>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
