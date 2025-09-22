import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, RotateCcw, Save, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Layer } from '@/types/layer';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Editor from '@monaco-editor/react';

interface ShaderEditorProps {
  layer: Layer | null;
  onClose: () => void;
  onSave: (customShader: { vertex: string; fragment: string }) => void;
}

// GLSL language definition for Monaco Editor
const setupGLSLLanguage = (monaco: any) => {
  // Register GLSL language
  monaco.languages.register({ id: 'glsl' });

  // Define GLSL tokens
  monaco.languages.setMonarchTokensProvider('glsl', {
    keywords: [
      'attribute', 'const', 'uniform', 'varying', 'break', 'continue', 'do', 'for', 'while', 
      'if', 'else', 'in', 'out', 'inout', 'float', 'int', 'void', 'bool', 'true', 'false',
      'discard', 'return', 'mat2', 'mat3', 'mat4', 'vec2', 'vec3', 'vec4', 'ivec2', 'ivec3', 
      'ivec4', 'bvec2', 'bvec3', 'bvec4', 'sampler2D', 'samplerCube', 'precision', 'lowp', 
      'mediump', 'highp', 'struct'
    ],
    builtins: [
      'gl_Position', 'gl_FragColor', 'gl_FragCoord', 'gl_PointSize', 'gl_PointCoord',
      'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'pow', 'exp', 'log', 'exp2', 'log2',
      'sqrt', 'inversesqrt', 'abs', 'sign', 'floor', 'ceil', 'fract', 'mod', 'min', 'max',
      'clamp', 'mix', 'step', 'smoothstep', 'length', 'distance', 'dot', 'cross', 'normalize',
      'reflect', 'refract', 'texture2D', 'textureCube'
    ],
    tokenizer: {
      root: [
        [/[a-zA-Z_]\w*/, {
          cases: {
            '@keywords': 'keyword',
            '@builtins': 'predefined',
            '@default': 'identifier'
          }
        }],
        [/\/\/.*$/, 'comment'],
        [/\/\*/, 'comment', '@comment'],
        [/\d*\.\d+([eE][\-+]?\d+)?[fF]?/, 'number.float'],
        [/\d+[fF]/, 'number.float'],
        [/\d+/, 'number'],
        [/"([^"\\]|\\.)*$/, 'string.invalid'],
        [/"/, 'string', '@string'],
        [/[{}()\[\]]/, '@brackets'],
        [/[<>]=?|[!=]=|&&|\|\||[<>=!+\-*/%&|^~]/, 'operator'],
        [/[;,.]/, 'delimiter'],
      ],
      comment: [
        [/[^\/*]+/, 'comment'],
        [/\*\//, 'comment', '@pop'],
        [/[\/*]/, 'comment']
      ],
      string: [
        [/[^\\"]+/, 'string'],
        [/"/, 'string', '@pop']
      ],
    },
  });

  // Define GLSL theme
  monaco.editor.defineTheme('glsl-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword', foreground: '569cd6' },
      { token: 'predefined', foreground: '4ec9b0' },
      { token: 'number', foreground: 'b5cea8' },
      { token: 'number.float', foreground: 'b5cea8' },
      { token: 'string', foreground: 'ce9178' },
      { token: 'comment', foreground: '6a9955' },
    ],
    colors: {}
  });
};

export default function ShaderEditor({ layer, onClose, onSave }: ShaderEditorProps) {
  const [vertexShader, setVertexShader] = useState('');
  const [fragmentShader, setFragmentShader] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [monacoInstance, setMonacoInstance] = useState<any>(null);

  const defaultVertexShader = `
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
  
  // Add wave animation
  pos.z += sin(time + position.x * 0.1) * 0.5;
  
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = pointSize * (300.0 / -mvPosition.z);
  gl_Position = projectionMatrix * mvPosition;
}
  `.trim();

  const defaultFragmentShader = `
uniform vec3 color;
uniform float opacity;
uniform float time;
varying vec3 vColor;
varying vec2 vUv;

void main() {
  vec2 center = gl_PointCoord - 0.5;
  float dist = length(center);
  
  if (dist > 0.5) discard;
  
  // Animated pulsing effect
  float pulse = sin(time * 2.0) * 0.2 + 0.8;
  float alpha = (1.0 - smoothstep(0.0, 0.5, dist)) * pulse;
  
  gl_FragColor = vec4(color * vColor, alpha * opacity);
}
  `.trim();

  useEffect(() => {
    if (layer) {
      setVertexShader(layer.customShader?.vertex || defaultVertexShader);
      setFragmentShader(layer.customShader?.fragment || defaultFragmentShader);
      setErrors([]);
    }
  }, [layer]);

  const validateShaders = () => {
    const newErrors: string[] = [];
    
    // Basic validation
    if (!vertexShader.includes('gl_Position')) {
      newErrors.push('Vertex shader must set gl_Position');
    }
    if (!fragmentShader.includes('gl_FragColor')) {
      newErrors.push('Fragment shader must set gl_FragColor');
    }
    
    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleSave = () => {
    if (validateShaders()) {
      onSave({ vertex: vertexShader, fragment: fragmentShader });
    }
  };

  const handleReset = () => {
    setVertexShader(defaultVertexShader);
    setFragmentShader(defaultFragmentShader);
    setErrors([]);
  };

  if (!layer) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-6xl h-[80vh] bg-gray-900 rounded-xl border border-gray-700 overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-700">
            <div>
              <h2 className="text-xl font-bold text-white">Shader Editor</h2>
              <p className="text-gray-400">Editing: {layer.name}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={handleReset} variant="outline" size="sm">
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset
              </Button>
              <Button onClick={handleSave} size="sm" className="bg-green-600 hover:bg-green-700">
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
              <Button onClick={onClose} variant="ghost" size="sm">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Errors */}
          {errors.length > 0 && (
            <div className="p-4 bg-red-900/50 border-b border-red-700">
              <div className="flex items-center gap-2 text-red-300">
                <AlertCircle className="w-4 h-4" />
                <span className="font-medium">Shader Errors:</span>
              </div>
              <ul className="mt-2 space-y-1">
                {errors.map((error, index) => (
                  <li key={index} className="text-red-200 text-sm ml-6">
                    • {error}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Editor Tabs */}
          <div className="flex-1 overflow-hidden">
            <Tabs defaultValue="vertex" className="h-full flex flex-col">
              <TabsList className="w-full bg-gray-800 border-b border-gray-700 rounded-none">
                <TabsTrigger value="vertex" className="flex-1">
                  Vertex Shader
                </TabsTrigger>
                <TabsTrigger value="fragment" className="flex-1">
                  Fragment Shader
                </TabsTrigger>
                <TabsTrigger value="uniforms" className="flex-1">
                  Uniforms Reference
                </TabsTrigger>
              </TabsList>

              <TabsContent value="vertex" className="flex-1 m-0">
                <Editor
                  height="100%"
                  defaultLanguage="glsl"
                  theme="glsl-dark"
                  value={vertexShader}
                  onChange={(value) => setVertexShader(value || '')}
                  onMount={(editor, monaco) => {
                    if (!monacoInstance) {
                      setupGLSLLanguage(monaco);
                      setMonacoInstance(monaco);
                    }
                  }}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbers: 'on',
                    automaticLayout: true,
                    tabSize: 2,
                    insertSpaces: true,
                    wordWrap: 'on',
                    suggest: {
                      showKeywords: true,
                      showSnippets: true,
                    },
                    quickSuggestions: true,
                    contextmenu: true,
                    renderLineHighlight: 'all',
                    scrollBeyondLastLine: false,
                  }}
                />
              </TabsContent>

              <TabsContent value="fragment" className="flex-1 m-0">
                <Editor
                  height="100%"
                  defaultLanguage="glsl"
                  theme="glsl-dark"
                  value={fragmentShader}
                  onChange={(value) => setFragmentShader(value || '')}
                  onMount={(editor, monaco) => {
                    if (!monacoInstance) {
                      setupGLSLLanguage(monaco);
                      setMonacoInstance(monaco);
                    }
                  }}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbers: 'on',
                    automaticLayout: true,
                    tabSize: 2,
                    insertSpaces: true,
                    wordWrap: 'on',
                    suggest: {
                      showKeywords: true,
                      showSnippets: true,
                    },
                    quickSuggestions: true,
                    contextmenu: true,
                    renderLineHighlight: 'all',
                    scrollBeyondLastLine: false,
                  }}
                />
              </TabsContent>

              <TabsContent value="uniforms" className="flex-1 m-0 p-4 overflow-y-auto">
                <div className="space-y-4 text-gray-300">
                  <h3 className="text-lg font-semibold text-white">Available Uniforms</h3>
                  
                  <div className="space-y-3">
                    <div className="bg-gray-800 p-3 rounded">
                      <code className="text-blue-300">uniform float time</code>
                      <p className="text-sm mt-1">Elapsed time in seconds</p>
                    </div>
                    
                    <div className="bg-gray-800 p-3 rounded">
                      <code className="text-blue-300">uniform vec3 color</code>
                      <p className="text-sm mt-1">Layer base color</p>
                    </div>
                    
                    <div className="bg-gray-800 p-3 rounded">
                      <code className="text-blue-300">uniform float opacity</code>
                      <p className="text-sm mt-1">Layer opacity (0.0 - 1.0)</p>
                    </div>
                    
                    <div className="bg-gray-800 p-3 rounded">
                      <code className="text-blue-300">uniform float pointSize</code>
                      <p className="text-sm mt-1">Base particle size</p>
                    </div>
                    
                    <div className="bg-gray-800 p-3 rounded">
                      <code className="text-blue-300">uniform float scale</code>
                      <p className="text-sm mt-1">Layer scale multiplier</p>
                    </div>
                    
                    <div className="bg-gray-800 p-3 rounded">
                      <code className="text-blue-300">uniform vec2 resolution</code>
                      <p className="text-sm mt-1">Screen resolution</p>
                    </div>
                  </div>

                  <h4 className="text-md font-semibold text-white mt-6">Attributes</h4>
                  <div className="space-y-3">
                    <div className="bg-gray-800 p-3 rounded">
                      <code className="text-green-300">attribute vec3 position</code>
                      <p className="text-sm mt-1">Particle position</p>
                    </div>
                    
                    <div className="bg-gray-800 p-3 rounded">
                      <code className="text-green-300">attribute vec3 color</code>
                      <p className="text-sm mt-1">Particle color from video</p>
                    </div>
                    
                    <div className="bg-gray-800 p-3 rounded">
                      <code className="text-green-300">attribute vec2 uv</code>
                      <p className="text-sm mt-1">Texture coordinates</p>
                    </div>
                  </div>

                  <h4 className="text-md font-semibold text-white mt-6">Fragment Shader Variables</h4>
                  <div className="space-y-3">
                    <div className="bg-gray-800 p-3 rounded">
                      <code className="text-yellow-300">gl_PointCoord</code>
                      <p className="text-sm mt-1">Point sprite coordinates (0.0 - 1.0)</p>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
