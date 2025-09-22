import { useRef, useState } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { motion } from 'framer-motion';
import { RotateCcw, Move3D, ZoomIn } from 'lucide-react';
import * as THREE from 'three';

interface DragSphereProps {
  position: [number, number, number];
  color: string;
  onDrag: (delta: { x: number; y: number }) => void;
  icon: React.ReactNode;
  label: string;
}

function DragSphere({ position, color, onDrag, icon, label }: DragSphereProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    document.addEventListener('mousemove', handlePointerMove);
    document.addEventListener('mouseup', handlePointerUp);
  };

  const handlePointerMove = (e: MouseEvent) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - dragStart.current.x;
    const deltaY = e.clientY - dragStart.current.y;
    
    onDrag({ x: deltaX * 0.01, y: deltaY * 0.01 });
    
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    document.removeEventListener('mousemove', handlePointerMove);
    document.removeEventListener('mouseup', handlePointerUp);
  };

  useFrame(() => {
    if (meshRef.current) {
      const scale = hovered || isDragging ? 1.2 : 1.0;
      meshRef.current.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.1);
    }
  });

  return (
    <group position={position}>
      <mesh
        ref={meshRef}
        onPointerDown={handlePointerDown}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshBasicMaterial 
          color={color} 
          transparent 
          opacity={hovered || isDragging ? 0.8 : 0.6}
        />
      </mesh>
      
      {/* Ring indicator */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.35, 0.4, 16]} />
        <meshBasicMaterial 
          color={color} 
          transparent 
          opacity={hovered || isDragging ? 0.6 : 0.3}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}

// Separate component for the Three.js scene controls
function SceneControlSpheres() {
  const { camera } = useThree();
  const cameraTarget = useRef(new THREE.Vector3(0, 0, 0));
  const worldRotation = useRef(new THREE.Vector3(0, 0, 0));

  // Camera orbit controls
  const handleCameraRotation = (delta: { x: number; y: number }) => {
    const spherical = new THREE.Spherical();
    spherical.setFromVector3(camera.position.clone().sub(cameraTarget.current));
    
    spherical.theta -= delta.x;
    spherical.phi += delta.y;
    
    // Constrain phi to prevent flipping
    spherical.phi = Math.max(0.1, Math.min(Math.PI - 0.1, spherical.phi));
    
    camera.position.setFromSpherical(spherical).add(cameraTarget.current);
    camera.lookAt(cameraTarget.current);
  };

  // Camera zoom controls
  const handleCameraZoom = (delta: { x: number; y: number }) => {
    const direction = camera.position.clone().sub(cameraTarget.current).normalize();
    const distance = camera.position.distanceTo(cameraTarget.current);
    const zoomDelta = -delta.y * distance * 0.1;
    
    const newDistance = Math.max(1, Math.min(20, distance + zoomDelta));
    camera.position.copy(
      cameraTarget.current.clone().add(direction.multiplyScalar(newDistance))
    );
  };

  // World rotation controls
  const handleWorldRotation = (delta: { x: number; y: number }) => {
    worldRotation.current.x += delta.y;
    worldRotation.current.y += delta.x;
    
    // Apply rotation to all objects in the scene (this would need to be implemented
    // in the LayerManager to actually rotate the particle layers)
  };

  return (
    <>
      {/* Control Spheres */}
      <DragSphere
        position={[-3, 2, 0]}
        color="#60A5FA"
        onDrag={handleCameraRotation}
        icon={<Move3D />}
        label="Camera Rotation"
      />
      
      <DragSphere
        position={[0, 2, 0]}
        color="#34D399"
        onDrag={handleCameraZoom}
        icon={<ZoomIn />}
        label="Camera Zoom"
      />
      
      <DragSphere
        position={[3, 2, 0]}
        color="#F472B6"
        onDrag={handleWorldRotation}
        icon={<RotateCcw />}
        label="World Rotation"
      />
    </>
  );
}

// UI component for reset button and labels
function SceneControlsUI() {
  const resetCamera = () => {
    // This would need to be implemented with a global camera control store
    window.location.reload(); // Temporary reset solution
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1 }}
      className="fixed bottom-4 left-4 space-y-2 text-white text-sm z-20"
    >
      <div className="flex items-center gap-2 bg-black/50 px-3 py-2 rounded-lg backdrop-blur-sm">
        <div className="w-3 h-3 rounded-full bg-blue-400"></div>
        <span>Camera Rotation</span>
      </div>
      <div className="flex items-center gap-2 bg-black/50 px-3 py-2 rounded-lg backdrop-blur-sm">
        <div className="w-3 h-3 rounded-full bg-green-400"></div>
        <span>Camera Zoom</span>
      </div>
      <div className="flex items-center gap-2 bg-black/50 px-3 py-2 rounded-lg backdrop-blur-sm">
        <div className="w-3 h-3 rounded-full bg-pink-400"></div>
        <span>World Rotation</span>
      </div>
      <button
        onClick={resetCamera}
        className="flex items-center gap-2 bg-black/50 px-3 py-2 rounded-lg backdrop-blur-sm hover:bg-black/70 transition-colors"
      >
        <RotateCcw className="w-3 h-3" />
        <span>Reset View</span>
      </button>
    </motion.div>
  );
}

// Export both components separately
export { SceneControlSpheres, SceneControlsUI };

// Default export for backward compatibility
export default function SceneControls() {
  return <SceneControlsUI />;
}
