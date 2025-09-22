export interface CustomShader {
  vertex: string;
  fragment: string;
}

export interface Layer {
  id: string;
  name: string;
  type: 'motion' | 'background' | 'static' | 'custom';
  color: string;
  opacity: number;
  scale: number;
  blendMode: 'normal' | 'additive' | 'multiply' | 'screen';
  visible: boolean;
  order: number;
  zOffset?: number;
  particleCount?: number;
  size?: number;
  customShader?: CustomShader;
}
