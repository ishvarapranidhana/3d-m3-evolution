import { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Layer } from '@/types/layer';

interface ParticleLayerProps {
  layer: Layer;
  videoRef: React.RefObject<HTMLVideoElement>;
  onUpdate: (updates: Partial<Layer>) => void;
}

export default function ParticleLayer({ layer, videoRef, onUpdate }: ParticleLayerProps) {
  const meshRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const canvasRef = useRef<HTMLCanvasElement>();
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);

  // Initialize canvas for video processing
  useEffect(() => {
    canvasRef.current = document.createElement('canvas');
    canvasRef.current.width = 128;
    canvasRef.current.height = 128;
    ctxRef.current = canvasRef.current.getContext('2d', { willReadFrequently: true });
  }, []);

  // Create particle geometry based on layer type
  const { positions, colors, uvs } = useMemo(() => {
    const particleCount = layer.particleCount || 10000;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const uvs = new Float32Array(particleCount * 2);

    const gridSize = Math.sqrt(particleCount);
    
    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const i2 = i * 2;
      const row = Math.floor(i / gridSize);
      const col = i % gridSize;

      // Position particles based on layer type
      switch (layer.type) {
        case 'motion':
          positions[i3] = (col / gridSize - 0.5) * 10;
          positions[i3 + 1] = -(row / gridSize - 0.5) * 8;
          positions[i3 + 2] = layer.zOffset || 0;
          break;
        case 'background':
          positions[i3] = (col / gridSize - 0.5) * 15 + (Math.random() - 0.5) * 2;
          positions[i3 + 1] = (row / gridSize - 0.5) * 12 + (Math.random() - 0.5) * 2;
          positions[i3 + 2] = layer.zOffset || -5;
          break;
        case 'static':
          positions[i3] = (col / gridSize - 0.5) * 12 + (Math.random() - 0.5) * 1;
          positions[i3 + 1] = (row / gridSize - 0.5) * 10 + (Math.random() - 0.5) * 1;
          positions[i3 + 2] = layer.zOffset || -2;
          break;
        default:
          positions[i3] = (col / gridSize - 0.5) * 10;
          positions[i3 + 1] = (row / gridSize - 0.5) * 8;
          positions[i3 + 2] = layer.zOffset || 0;
      }

      // Initialize colors
      colors[i3] = 1;
      colors[i3 + 1] = 1;
      colors[i3 + 2] = 1;

      // UV coordinates for texture sampling
      uvs[i2] = col / gridSize;
      uvs[i2 + 1] = row / gridSize;
    }

    return { positions, colors, uvs };
  }, [layer.type, layer.particleCount, layer.zOffset]);

  // Create shader material
  const shaderMaterial = useMemo(() => {
    const uniforms = {
      time: { value: 0 },
      color: { value: new THREE.Color(layer.color) },
      opacity: { value: layer.opacity },
      pointSize: { value: layer.size || 1.0 },
      scale: { value: layer.scale },
      videoTexture: { value: null },
      resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    };

    return new THREE.ShaderMaterial({
      uniforms,
      vertexShader: layer.customShader?.vertex || `
        uniform float time;
        uniform float pointSize;
        uniform float scale;
        varying vec3 vColor;
        varying vec2 vUv;

        void main() {
          vColor = color;
          vUv = uv;
          
          vec3 pos = position * scale;
          
          // Add some animation based on layer type
          if (${layer.type === 'motion' ? 'true' : 'false'}) {
            pos.z += sin(time + position.x * 0.1) * 0.5;
          }
          
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = pointSize * (300.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: layer.customShader?.fragment || `
        uniform vec3 color;
        uniform float opacity;
        varying vec3 vColor;
        varying vec2 vUv;

        void main() {
          vec2 center = gl_PointCoord - 0.5;
          float dist = length(center);
          
          if (dist > 0.5) discard;
          
          float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
          gl_FragColor = vec4(color * vColor, alpha * opacity);
        }
      `,
      transparent: true,
      blending: getBlendingMode(layer.blendMode),
      depthWrite: false,
      vertexColors: true,
    });
  }, [layer.color, layer.opacity, layer.size, layer.scale, layer.blendMode, layer.customShader]);

  // Animation loop
  useFrame(({ clock }) => {
    if (!meshRef.current || !materialRef.current) return;

    const time = clock.getElapsedTime();
    materialRef.current.uniforms.time.value = time;
    
    // Update color and opacity
    materialRef.current.uniforms.color.value.setHex(layer.color.replace('#', '0x'));
    materialRef.current.uniforms.opacity.value = layer.opacity;
    materialRef.current.uniforms.scale.value = layer.scale;

    // Process video for motion layers
    if (layer.type === 'motion' && videoRef.current && ctxRef.current && canvasRef.current) {
      processVideoFrame();
    }

    // Update particle positions based on layer type
    updateParticlePositions(time);
  });

  const processVideoFrame = () => {
    if (!videoRef.current || !ctxRef.current || !canvasRef.current || !meshRef.current) return;

    const video = videoRef.current;
    const ctx = ctxRef.current;
    const canvas = canvasRef.current;

    if (video.readyState === 4) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = imageData.data;

      const positions = meshRef.current.geometry.attributes.position.array as Float32Array;
      const colors = meshRef.current.geometry.attributes.color.array as Float32Array;
      const gridSize = Math.sqrt(positions.length / 3);

      for (let i = 0; i < positions.length / 3; i++) {
        const i3 = i * 3;
        const row = Math.floor(i / gridSize);
        const col = i % gridSize;

        const x = Math.floor(col * canvas.width / gridSize);
        const y = Math.floor(row * canvas.height / gridSize);
        const pixelIndex = (y * canvas.width + x) * 4;

        // Extract pixel color
        const r = pixels[pixelIndex] / 255;
        const g = pixels[pixelIndex + 1] / 255;
        const b = pixels[pixelIndex + 2] / 255;

        // Update particle colors based on video
        colors[i3] = r;
        colors[i3 + 1] = g;
        colors[i3 + 2] = b;
      }

      meshRef.current.geometry.attributes.color.needsUpdate = true;
    }
  };

  const updateParticlePositions = (time: number) => {
    if (!meshRef.current) return;

    const positions = meshRef.current.geometry.attributes.position.array as Float32Array;

    for (let i = 0; i < positions.length / 3; i++) {
      const i3 = i * 3;

      switch (layer.type) {
        case 'background':
          // Gentle floating animation
          positions[i3 + 1] += Math.sin(time * 0.5 + i * 0.01) * 0.001;
          break;
        case 'static':
          // Subtle pulsing
          positions[i3 + 2] += Math.sin(time * 0.8 + i * 0.02) * 0.0005;
          break;
      }
    }

    meshRef.current.geometry.attributes.position.needsUpdate = true;
  };

  if (!layer.visible) return null;

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-uv"
          count={uvs.length / 2}
          array={uvs}
          itemSize={2}
        />
      </bufferGeometry>
      <primitive object={shaderMaterial} ref={materialRef} />
    </points>
  );
}

function getBlendingMode(mode: string): THREE.Blending {
  switch (mode) {
    case 'normal':
      return THREE.NormalBlending;
    case 'additive':
      return THREE.AdditiveBlending;
    case 'multiply':
      return THREE.MultiplyBlending;
    case 'screen':
      return THREE.AdditiveBlending;
    default:
      return THREE.AdditiveBlending;
  }
}
