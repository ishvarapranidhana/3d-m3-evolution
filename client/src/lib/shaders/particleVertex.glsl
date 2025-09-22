uniform float time;
uniform float pointSize;
uniform float scale;
uniform vec2 resolution;
attribute vec3 position;
attribute vec3 color;
attribute vec2 uv;
varying vec3 vColor;
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  vColor = color;
  vUv = uv;
  vPosition = position;
  
  vec3 pos = position * scale;
  
  // Add wave animation
  pos.z += sin(time + position.x * 0.1 + position.y * 0.1) * 0.5;
  
  // Add slight rotation around Y axis
  float angle = time * 0.1;
  mat3 rotY = mat3(
    cos(angle), 0.0, sin(angle),
    0.0, 1.0, 0.0,
    -sin(angle), 0.0, cos(angle)
  );
  pos = rotY * pos;
  
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = pointSize * (300.0 / -mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;
}
