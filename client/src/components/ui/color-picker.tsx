import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Palette } from 'lucide-react';
import { Button } from './button';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

interface ColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  showAlpha?: boolean;
  alpha?: number;
  onAlphaChange?: (alpha: number) => void;
}

const presetColors = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  '#BB8FCE', '#85C1E9', '#F8C471', '#82E0AA',
  '#F1948A', '#85C1E9', '#F4D03F', '#AED6F1',
];

export default function ColorPicker({ color, onChange, showAlpha = true, alpha: propAlpha = 1, onAlphaChange }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [alpha, setAlpha] = useState(propAlpha);

  // Sync internal alpha state when prop changes
  useEffect(() => {
    setAlpha(propAlpha);
  }, [propAlpha]);

  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  };

  const rgbToHex = (r: number, g: number, b: number) => {
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  };

  const handleColorChange = (newColor: string) => {
    onChange(newColor);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="w-full h-10 px-3 justify-start gap-2"
        >
          <div className="relative w-6 h-6 rounded border border-gray-600 overflow-hidden">
            {/* Transparency checker pattern */}
            <div 
              className="absolute inset-0 opacity-50"
              style={{
                backgroundImage: 'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)',
                backgroundSize: '4px 4px',
                backgroundPosition: '0 0, 0 2px, 2px -2px, -2px 0px'
              }}
            />
            {/* Color with alpha */}
            <div
              className="absolute inset-0"
              style={{ 
                backgroundColor: color,
                opacity: alpha
              }}
            />
          </div>
          <span className="text-sm font-mono">{color}</span>
          {showAlpha && alpha < 1 && (
            <span className="text-xs text-gray-400">
              α{Math.round(alpha * 100)}%
            </span>
          )}
          <Palette className="w-4 h-4 ml-auto" />
        </Button>
      </PopoverTrigger>
      
      <PopoverContent className="w-80 p-4 bg-gray-800 border-gray-700">
        <div className="space-y-4">
          {/* Color Input */}
          <div>
            <label className="text-sm text-gray-300 mb-2 block">Hex Color</label>
            <input
              type="color"
              value={color}
              onChange={(e) => handleColorChange(e.target.value)}
              className="w-full h-12 rounded border border-gray-600 cursor-pointer"
            />
          </div>

          {/* Alpha Slider */}
          {showAlpha && (
            <div>
              <label className="text-sm text-gray-300 mb-2 block">
                Opacity: {Math.round(alpha * 100)}%
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={alpha}
                onChange={(e) => {
                  const newAlpha = parseFloat(e.target.value);
                  setAlpha(newAlpha);
                  onAlphaChange?.(newAlpha);
                }}
                className="w-full"
              />
            </div>
          )}

          {/* Preset Colors */}
          <div>
            <label className="text-sm text-gray-300 mb-2 block">Presets</label>
            <div className="grid grid-cols-8 gap-2">
              {presetColors.map((presetColor, index) => (
                <motion.button
                  key={index}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleColorChange(presetColor)}
                  className="w-8 h-8 rounded border-2 border-gray-600 hover:border-gray-400 transition-colors"
                  style={{ backgroundColor: presetColor }}
                />
              ))}
            </div>
          </div>

          {/* RGB Values */}
          <div>
            <label className="text-sm text-gray-300 mb-2 block">RGB Values</label>
            <div className="grid grid-cols-3 gap-2">
              {['R', 'G', 'B'].map((channel, index) => {
                const rgb = hexToRgb(color);
                const value = rgb ? Object.values(rgb)[index] : 0;
                
                return (
                  <div key={channel}>
                    <label className="text-xs text-gray-400">{channel}</label>
                    <input
                      type="number"
                      min="0"
                      max="255"
                      value={value}
                      onChange={(e) => {
                        const newValue = parseInt(e.target.value) || 0;
                        const rgb = hexToRgb(color);
                        if (rgb) {
                          const newRgb = { ...rgb };
                          (newRgb as any)[channel.toLowerCase()] = Math.min(255, Math.max(0, newValue));
                          handleColorChange(rgbToHex(newRgb.r, newRgb.g, newRgb.b));
                        }
                      }}
                      className="w-full px-2 py-1 bg-gray-700 border border-gray-600 rounded text-sm text-white"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
