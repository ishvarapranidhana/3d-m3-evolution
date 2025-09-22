uniform vec3 color;
uniform float opacity;
uniform float time;
uniform vec2 resolution;
varying vec3 vColor;
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  vec2 center = gl_PointCoord - 0.5;
  float dist = length(center);
  
  if (dist > 0.5) discard;
  
  // Create a soft circular gradient
  float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
  
  // Add pulsing effect based on time
  float pulse = sin(time * 2.0 + vPosition.x * 0.1 + vPosition.y * 0.1) * 0.3 + 0.7;
  alpha *= pulse;
  
  // Add color variation based on position
  vec3 finalColor = color * vColor;
  finalColor.r += sin(vPosition.x * 0.1 + time) * 0.1;
  finalColor.g += sin(vPosition.y * 0.1 + time * 1.1) * 0.1;
  finalColor.b += sin(vPosition.z * 0.1 + time * 0.9) * 0.1;
  
  gl_FragColor = vec4(finalColor, alpha * opacity);
}
