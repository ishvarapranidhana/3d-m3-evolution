import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Layers, 
  X, 
  Eye, 
  EyeOff, 
  ArrowUp, 
  ArrowDown, 
  Settings, 
  Code,
  Plus,
  Trash2,
  Copy,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  Group,
  Ungroup
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLayerStore } from '@/lib/stores/useLayerStore';
import { Layer } from '@/types/layer';
import ColorPicker from '@/components/ui/color-picker';
import ShaderEditor from './ShaderEditor';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface SortableLayerItemProps {
  layer: Layer;
  index: number;
  onUpdate: (id: string, updates: Partial<Layer>) => void;
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onEditShader: (layer: Layer) => void;
}

function SortableLayerItem({
  layer,
  index,
  onUpdate,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDuplicate,
  onEditShader,
}: SortableLayerItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: layer.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const blendModes = [
    { label: 'Normal', value: 'normal' },
    { label: 'Additive', value: 'additive' },
    { label: 'Multiply', value: 'multiply' },
    { label: 'Screen', value: 'screen' },
  ];

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-lg p-4 space-y-4"
    >
      {/* Layer Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing p-1 hover:bg-gray-700 rounded"
          >
            <Layers className="w-4 h-4 text-gray-400" />
          </div>
          <div>
            <h4 className="font-medium text-white">{layer.name}</h4>
            <p className="text-xs text-gray-400">Order: {layer.order}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onMoveUp(layer.id)}
            disabled={index === 0}
          >
            <ArrowUp className="w-3 h-3" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onMoveDown(layer.id)}
          >
            <ArrowDown className="w-3 h-3" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onEditShader(layer)}
          >
            <Code className="w-3 h-3" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onDuplicate(layer.id)}
          >
            <Copy className="w-3 h-3" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onDelete(layer.id)}
            className="text-red-400 hover:text-red-300"
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Visibility Toggle */}
      <div className="flex items-center justify-between">
        <Label className="text-sm text-gray-300">Visible</Label>
        <div className="flex items-center gap-2">
          {layer.visible ? <Eye className="w-4 h-4 text-green-400" /> : <EyeOff className="w-4 h-4 text-gray-500" />}
          <Switch
            checked={layer.visible}
            onCheckedChange={(visible) => onUpdate(layer.id, { visible })}
          />
        </div>
      </div>

      {/* Color with Alpha Channel */}
      <div>
        <Label className="text-sm text-gray-300 mb-2 block">Color & Transparency</Label>
        <ColorPicker
          color={layer.color}
          onChange={(color) => onUpdate(layer.id, { color })}
          alpha={layer.opacity}
          onAlphaChange={(opacity) => onUpdate(layer.id, { opacity })}
          showAlpha={true}
        />
      </div>

      {/* Scale Control */}
      <div>
        <Label className="text-sm text-gray-300 mb-2 block">
          Scale: {layer.scale.toFixed(1)}x
        </Label>
        <Slider
          value={[layer.scale]}
          onValueChange={([scale]) => onUpdate(layer.id, { scale })}
          min={0.1}
          max={5.0}
          step={0.1}
          className="w-full"
        />
      </div>

      {/* Blend Mode */}
      <div>
        <Label className="text-sm text-gray-300 mb-2 block">Blend Mode</Label>
        <Select
          value={layer.blendMode}
          onValueChange={(blendMode: 'normal' | 'additive' | 'multiply' | 'screen') => onUpdate(layer.id, { blendMode })}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {blendModes.map((mode) => (
              <SelectItem key={mode.value} value={mode.value}>
                {mode.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Particle Count */}
      <div>
        <Label className="text-sm text-gray-300 mb-2 block">
          Particles: {layer.particleCount?.toLocaleString()}
        </Label>
        <Slider
          value={[layer.particleCount || 10000]}
          onValueChange={([particleCount]) => onUpdate(layer.id, { particleCount })}
          min={1000}
          max={100000}
          step={1000}
          className="w-full"
        />
      </div>
    </motion.div>
  );
}

export default function LayerPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [shaderEditorLayer, setShaderEditorLayer] = useState<Layer | null>(null);
  const [selectedLayers, setSelectedLayers] = useState<string[]>([]);
  const { 
    layers, 
    updateLayer, 
    moveLayer, 
    addLayer, 
    deleteLayer, 
    duplicateLayer, 
    reorderLayers,
    createGroup,
    addToGroup,
    removeFromGroup,
    toggleGroupCollapse,
    ungroupLayers
  } = useLayerStore();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = layers.findIndex((layer) => layer.id === active.id);
      const newIndex = layers.findIndex((layer) => layer.id === over.id);
      
      const newLayers = arrayMove(layers, oldIndex, newIndex);
      reorderLayers(newLayers.map((layer, index) => ({ ...layer, order: index })));
    }
  };

  // Helper functions for layer grouping
  const handleCreateGroup = () => {
    if (selectedLayers.length > 1) {
      createGroup(`Group ${Date.now()}`, selectedLayers);
      setSelectedLayers([]);
    }
  };

  const handleToggleLayerSelection = (layerId: string, event: React.MouseEvent) => {
    if (event.ctrlKey || event.metaKey) {
      setSelectedLayers(prev => 
        prev.includes(layerId) 
          ? prev.filter(id => id !== layerId)
          : [...prev, layerId]
      );
    } else {
      setSelectedLayers([layerId]);
    }
  };

  // Get layers organized hierarchically
  const getVisibleLayers = () => {
    return layers
      .filter(layer => !layer.parentId) // Only top-level layers and groups
      .sort((a, b) => a.order - b.order);
  };

  const getChildLayers = (parentId: string) => {
    const parent = layers.find(l => l.id === parentId);
    if (!parent?.children) return [];
    
    return parent.children
      .map(childId => layers.find(l => l.id === childId))
      .filter(Boolean)
      .sort((a, b) => (a!.order || 0) - (b!.order || 0)) as Layer[];
  };

  const handleMoveUp = (id: string) => {
    const layer = layers.find(l => l.id === id);
    if (layer && layer.order > 0) {
      moveLayer(id, layer.order - 1);
    }
  };

  const handleMoveDown = (id: string) => {
    const layer = layers.find(l => l.id === id);
    if (layer && layer.order < layers.length - 1) {
      moveLayer(id, layer.order + 1);
    }
  };

  const handleAddLayer = () => {
    addLayer({
      name: `Layer ${layers.length + 1}`,
      type: 'motion',
      color: '#60A5FA',
      opacity: 1,
      scale: 1,
      blendMode: 'additive',
      visible: true,
      particleCount: 10000,
    });
  };

  const sortedLayers = [...layers].sort((a, b) => a.order - b.order);

  return (
    <>
      {/* Toggle Button */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5 }}
        className="fixed top-4 right-4 z-30"
      >
        <Button
          onClick={() => setIsOpen(!isOpen)}
          size="lg"
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          {isOpen ? <X className="w-5 h-5 mr-2" /> : <Layers className="w-5 h-5 mr-2" />}
          {isOpen ? 'Close' : 'Layers'}
        </Button>
      </motion.div>

      {/* Layer Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, x: 400 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 400 }}
            transition={{ type: "spring", damping: 20 }}
            className="fixed top-20 right-4 z-30 w-96 max-h-[80vh] overflow-y-auto rounded-xl bg-gray-900/95 backdrop-blur-xl border border-gray-700 shadow-2xl"
          >
            <div className="p-6 space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-400" />
                  Layer Manager
                </h3>
                <Button onClick={handleAddLayer} size="sm" className="bg-green-600 hover:bg-green-700">
                  <Plus className="w-4 h-4 mr-1" />
                  Add
                </Button>
              </div>

              {/* Layer List */}
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext items={sortedLayers.map(l => l.id)} strategy={verticalListSortingStrategy}>
                  <div className="space-y-3">
                    {sortedLayers.map((layer, index) => (
                      <SortableLayerItem
                        key={layer.id}
                        layer={layer}
                        index={index}
                        onUpdate={updateLayer}
                        onMoveUp={handleMoveUp}
                        onMoveDown={handleMoveDown}
                        onDelete={deleteLayer}
                        onDuplicate={duplicateLayer}
                        onEditShader={setShaderEditorLayer}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>

              {layers.length === 0 && (
                <div className="text-center py-8 text-gray-400">
                  <Layers className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No layers yet</p>
                  <p className="text-sm">Click "Add" to create your first layer</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shader Editor Modal */}
      <ShaderEditor
        layer={shaderEditorLayer}
        onClose={() => setShaderEditorLayer(null)}
        onSave={(customShader) => {
          if (shaderEditorLayer) {
            updateLayer(shaderEditorLayer.id, { customShader });
            setShaderEditorLayer(null);
          }
        }}
      />
    </>
  );
}
