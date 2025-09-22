import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { Layer } from '@/types/layer';
import { nanoid } from 'nanoid';

interface LayerStore {
  layers: Layer[];
  
  // Actions
  addLayer: (layer: Omit<Layer, 'id' | 'order'>) => void;
  updateLayer: (id: string, updates: Partial<Layer>) => void;
  deleteLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  moveLayer: (id: string, newOrder: number) => void;
  reorderLayers: (newLayers: Layer[]) => void;
}

export const useLayerStore = create<LayerStore>()(
  subscribeWithSelector((set, get) => ({
    layers: [
      {
        id: nanoid(),
        name: 'Motion Particles',
        type: 'motion',
        color: '#60A5FA',
        opacity: 1,
        scale: 1,
        blendMode: 'additive',
        visible: true,
        order: 0,
        zOffset: 3,
        particleCount: 50000,
        size: 1.0,
      },
      {
        id: nanoid(),
        name: 'Background Particles',
        type: 'background',
        color: '#A855F7',
        opacity: 0.6,
        scale: 1,
        blendMode: 'normal',
        visible: true,
        order: 1,
        zOffset: -5,
        particleCount: 20000,
        size: 0.8,
      },
      {
        id: nanoid(),
        name: 'Static Particles',
        type: 'static',
        color: '#EC4899',
        opacity: 0.8,
        scale: 1,
        blendMode: 'additive',
        visible: true,
        order: 2,
        zOffset: -2,
        particleCount: 30000,
        size: 1.2,
      },
    ],

    addLayer: (layerData) => {
      const { layers } = get();
      const newLayer: Layer = {
        ...layerData,
        id: nanoid(),
        order: layers.length,
      };
      set({ layers: [...layers, newLayer] });
    },

    updateLayer: (id, updates) => {
      set((state) => ({
        layers: state.layers.map((layer) =>
          layer.id === id ? { ...layer, ...updates } : layer
        ),
      }));
    },

    deleteLayer: (id) => {
      set((state) => {
        const filteredLayers = state.layers.filter((layer) => layer.id !== id);
        // Reorder remaining layers
        return {
          layers: filteredLayers.map((layer, index) => ({
            ...layer,
            order: index,
          })),
        };
      });
    },

    duplicateLayer: (id) => {
      const { layers } = get();
      const layerToDuplicate = layers.find((layer) => layer.id === id);
      if (layerToDuplicate) {
        const newLayer: Layer = {
          ...layerToDuplicate,
          id: nanoid(),
          name: `${layerToDuplicate.name} Copy`,
          order: layers.length,
        };
        set({ layers: [...layers, newLayer] });
      }
    },

    moveLayer: (id, newOrder) => {
      set((state) => {
        const layers = [...state.layers];
        const layerIndex = layers.findIndex((layer) => layer.id === id);
        
        if (layerIndex === -1) return state;
        
        const [layer] = layers.splice(layerIndex, 1);
        layers.splice(newOrder, 0, layer);
        
        // Update order values
        return {
          layers: layers.map((l, index) => ({
            ...l,
            order: index,
          })),
        };
      });
    },

    reorderLayers: (newLayers) => {
      set({ layers: newLayers });
    },
  }))
);
