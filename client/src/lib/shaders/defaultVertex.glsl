uniform float time;
uniform float pointSize;
uniform float scale;
attribute vec3 position;
attribute vec3 color;
attribute vec2 uv;
varying vec3 vColor;
varying vec2 vUv;

void main() {
  vColor = color;
  vUv = uv;
  
  vec3 pos = position * scale;
  
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = pointSize * (300.0 / -mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;
}
