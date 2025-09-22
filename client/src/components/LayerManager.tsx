import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { useLayerStore } from '@/lib/stores/useLayerStore';
import ParticleLayer from './ParticleLayer';
import * as THREE from 'three';

interface LayerManagerProps {
  videoRef: React.RefObject<HTMLVideoElement>;
}

export default function LayerManager({ videoRef }: LayerManagerProps) {
  const { layers, updateLayer } = useLayerStore();
  const groupRef = useRef<THREE.Group>(null);

  // Sort layers by order for proper rendering
  const sortedLayers = [...layers].sort((a, b) => a.order - b.order);

  useFrame(() => {
    if (groupRef.current) {
      // Update group transform based on any global transformations
      groupRef.current.rotation.x = 0;
      groupRef.current.rotation.y = 0;
      groupRef.current.rotation.z = 0;
    }
  });

  return (
    <group ref={groupRef}>
      {sortedLayers.map((layer) => (
        <ParticleLayer
          key={layer.id}
          layer={layer}
          videoRef={videoRef}
          onUpdate={(updates) => updateLayer(layer.id, updates)}
        />
      ))}
    </group>
  );
}
