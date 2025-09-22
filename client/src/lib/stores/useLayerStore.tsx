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
  
  // Grouping actions
  createGroup: (name: string, layerIds: string[]) => void;
  addToGroup: (layerId: string, groupId: string) => void;
  removeFromGroup: (layerId: string) => void;
  toggleGroupCollapse: (groupId: string) => void;
  ungroupLayers: (groupId: string) => void;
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

    // Grouping actions
    createGroup: (name, layerIds) => {
      const { layers } = get();
      const groupId = nanoid();
      
      // Create the group layer
      const groupLayer: Layer = {
        id: groupId,
        name,
        type: 'group',
        color: '#6366F1',
        opacity: 1,
        scale: 1,
        blendMode: 'normal',
        visible: true,
        order: Math.min(...layerIds.map(id => layers.find(l => l.id === id)?.order || 0)),
        children: layerIds,
        collapsed: false,
        groupColor: '#6366F1'
      };

      // Update the selected layers to be children of the group
      const updatedLayers = layers.map(layer => {
        if (layerIds.includes(layer.id)) {
          return { ...layer, parentId: groupId };
        }
        return layer;
      });

      // Add the group layer and reorder
      const newLayers = [...updatedLayers, groupLayer].sort((a, b) => a.order - b.order);
      set({ layers: newLayers });
    },

    addToGroup: (layerId, groupId) => {
      set((state) => {
        const group = state.layers.find(l => l.id === groupId && l.type === 'group');
        const layer = state.layers.find(l => l.id === layerId);
        
        if (!group || !layer) return state;
        
        // Prevent cycles by checking if groupId is a descendant of layerId
        const isDescendant = (parentId: string, targetId: string): boolean => {
          const parent = state.layers.find(l => l.id === parentId);
          if (!parent || parent.type !== 'group') return false;
          if (parent.children?.includes(targetId)) return true;
          return parent.children?.some(childId => isDescendant(childId, targetId)) || false;
        };
        
        if (layer.type === 'group' && isDescendant(layerId, groupId)) {
          console.warn('Cannot add group to its own descendant - would create cycle');
          return state;
        }
        
        return {
          layers: state.layers.map((l) => {
            if (l.id === layerId) {
              return { ...l, parentId: groupId };
            }
            if (l.id === groupId) {
              // Initialize children array if undefined
              const children = l.children || [];
              return { ...l, children: [...children, layerId] };
            }
            return l;
          }),
        };
      });
    },

    removeFromGroup: (layerId) => {
      set((state) => {
        const layer = state.layers.find(l => l.id === layerId);
        if (!layer?.parentId) return state;

        return {
          layers: state.layers.map((l) => {
            if (l.id === layerId) {
              return { ...l, parentId: undefined };
            }
            if (l.id === layer.parentId && l.children) {
              return { ...l, children: l.children.filter(id => id !== layerId) };
            }
            return l;
          }),
        };
      });
    },

    toggleGroupCollapse: (groupId) => {
      set((state) => ({
        layers: state.layers.map((layer) =>
          layer.id === groupId ? { ...layer, collapsed: !layer.collapsed } : layer
        ),
      }));
    },

    ungroupLayers: (groupId) => {
      set((state) => {
        const group = state.layers.find(l => l.id === groupId);
        if (!group?.children) return state;

        // Remove parent references from children
        const updatedLayers = state.layers
          .filter(l => l.id !== groupId) // Remove the group
          .map(l => 
            group.children?.includes(l.id) 
              ? { ...l, parentId: undefined }
              : l
          );

        return { layers: updatedLayers };
      });
    },
  }))
);
