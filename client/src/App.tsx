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
  const [webglSupported, setWebglSupported] = useState(true);
  const [webglError, setWebglError] = useState<string>('');
  const { videoRef, startCamera } = useCamera();

  // Check WebGL support
  const checkWebGLSupport = () => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setWebglSupported(false);
        setWebglError('WebGL is not supported by your browser or device');
        return false;
      }
      return true;
    } catch (error) {
      setWebglSupported(false);
      setWebglError(`WebGL error: ${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
  };

  useEffect(() => {
    if (checkWebGLSupport()) {
      setShowCanvas(true);
      startCamera();
    }
  }, [startCamera]);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {!webglSupported ? (
        // WebGL Error Fallback
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 flex items-center justify-center bg-gray-900"
        >
          <div className="text-center text-white max-w-md mx-auto p-8">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-red-500/20 flex items-center justify-center">
              <svg className="w-10 h-10 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold mb-4">WebGL Required</h2>
            <p className="text-gray-300 mb-6">{webglError}</p>
            <div className="text-sm text-gray-400 space-y-2">
              <p>This particle system requires WebGL support. Please try:</p>
              <ul className="text-left space-y-1">
                <li>• Update your browser to the latest version</li>
                <li>• Enable hardware acceleration in browser settings</li>
                <li>• Update your graphics drivers</li>
                <li>• Try a different browser (Chrome, Firefox, Safari)</li>
              </ul>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="mt-6 px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              Retry
            </button>
          </div>
        </motion.div>
      ) : showCanvas ? (
        <>
          {/* Hidden camera video element */}
          <video
            ref={videoRef}
            style={{ display: 'none' }}
            autoPlay
            playsInline
            muted
          />

          {/* Three.js Canvas with simplified configuration */}
          <Canvas
            camera={{
              position: [0, 0, 5],
              fov: 75,
              near: 0.1,
              far: 1000
            }}
            gl={{
              antialias: false,
              alpha: true,
              powerPreference: "default",
              failIfMajorPerformanceCaveat: false,
              preserveDrawingBuffer: true
            }}
            style={{ background: 'transparent' }}
            onCreated={({ gl, scene, camera }) => {
              console.log('Three.js Canvas initialized successfully');
              console.log('WebGL Version:', gl.getContext().getParameter(gl.getContext().VERSION));
            }}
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
      ) : (
        // Initial loading
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-white text-center"
        >
          <div className="w-16 h-16 mx-auto rounded-full border-4 border-blue-500 border-t-transparent animate-spin mb-4" />
          <p>Checking system compatibility...</p>
        </motion.div>
      )}
    </div>
  );
}

export default App;
