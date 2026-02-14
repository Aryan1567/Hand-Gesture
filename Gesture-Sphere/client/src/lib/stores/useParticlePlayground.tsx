import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export type ParticleTemplate = "hearts" | "flowers" | "saturn" | "buddha" | "fireworks" | "galaxy" | "dna" | "wave";

interface GestureState {
  leftHandOpen: number;
  rightHandOpen: number;
  handDistance: number;
  isTracking: boolean;
  lastGestureTime: number;
  swipeDirection: "none" | "left" | "right";
  rotationAngle: number;
  pinchScale: number;
}

interface ParticleSettings {
  template: ParticleTemplate;
  particleCount: number;
  particleSize: number;
  noiseStrength: number;
  color: string;
  hue: number;
  spread: number;
  scale: number;
  emissionIntensity: number;
  rotationSpeed: number;
}

export interface PresetConfig {
  name: string;
  settings: ParticleSettings;
  createdAt: number;
}

interface ParticlePlaygroundState {
  cameraEnabled: boolean;
  cameraPermissionDenied: boolean;
  isLoading: boolean;
  fps: number;
  autoScaleEnabled: boolean;
  isRecording: boolean;
  gesture: GestureState;
  settings: ParticleSettings;
  targetSpread: number;
  targetScale: number;
  presets: PresetConfig[];
  activePresetAnimation: string | null;
  
  setCameraEnabled: (enabled: boolean) => void;
  setCameraPermissionDenied: (denied: boolean) => void;
  setIsLoading: (loading: boolean) => void;
  setFps: (fps: number) => void;
  setAutoScaleEnabled: (enabled: boolean) => void;
  setIsRecording: (recording: boolean) => void;
  updateGesture: (gesture: Partial<GestureState>) => void;
  updateSettings: (settings: Partial<ParticleSettings>) => void;
  setTemplate: (template: ParticleTemplate) => void;
  setColor: (color: string) => void;
  setHue: (hue: number) => void;
  setParticleCount: (count: number) => void;
  setParticleSize: (size: number) => void;
  setNoiseStrength: (strength: number) => void;
  triggerFireworksBurst: () => void;
  nextTemplate: () => void;
  prevTemplate: () => void;
  savePreset: (name: string) => void;
  loadPreset: (preset: PresetConfig) => void;
  deletePreset: (name: string) => void;
  setActivePresetAnimation: (name: string | null) => void;
}

const TEMPLATE_ORDER: ParticleTemplate[] = ["hearts", "flowers", "saturn", "buddha", "fireworks", "galaxy", "dna", "wave"];

const TEMPLATE_COLORS: Record<ParticleTemplate, { color: string; hue: number }> = {
  hearts: { color: "#ff6b9d", hue: 340 },
  flowers: { color: "#ff9ecd", hue: 320 },
  saturn: { color: "#ffd93d", hue: 45 },
  buddha: { color: "#c4a35a", hue: 42 },
  fireworks: { color: "#ff4757", hue: 0 },
  galaxy: { color: "#7c3aed", hue: 270 },
  dna: { color: "#06d6a0", hue: 160 },
  wave: { color: "#4cc9f0", hue: 195 },
};

function loadPresets(): PresetConfig[] {
  try {
    const stored = localStorage.getItem("particle-presets");
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function savePresetsToStorage(presets: PresetConfig[]) {
  try {
    localStorage.setItem("particle-presets", JSON.stringify(presets));
  } catch {}
}

export const useParticlePlayground = create<ParticlePlaygroundState>()(
  subscribeWithSelector((set, get) => ({
    cameraEnabled: false,
    cameraPermissionDenied: false,
    isLoading: false,
    fps: 60,
    autoScaleEnabled: true,
    isRecording: false,
    
    gesture: {
      leftHandOpen: 0.5,
      rightHandOpen: 0.5,
      handDistance: 0.5,
      isTracking: false,
      lastGestureTime: 0,
      swipeDirection: "none",
      rotationAngle: 0,
      pinchScale: 1,
    },
    
    settings: {
      template: "hearts",
      particleCount: 5000,
      particleSize: 3,
      noiseStrength: 0.5,
      color: "#ff6b9d",
      hue: 340,
      spread: 1,
      scale: 1,
      emissionIntensity: 1,
      rotationSpeed: 0.1,
    },
    
    targetSpread: 1,
    targetScale: 1,
    presets: loadPresets(),
    activePresetAnimation: null,
    
    setCameraEnabled: (enabled) => set({ cameraEnabled: enabled }),
    setCameraPermissionDenied: (denied) => set({ cameraPermissionDenied: denied }),
    setIsLoading: (loading) => set({ isLoading: loading }),
    setFps: (fps) => {
      set({ fps });
      
      const state = get();
      if (state.autoScaleEnabled && fps < 25 && state.settings.particleCount > 2000) {
        const newCount = Math.max(1000, state.settings.particleCount - 1000);
        set((s) => ({
          settings: { ...s.settings, particleCount: newCount },
        }));
      }
    },
    setAutoScaleEnabled: (autoScaleEnabled) => set({ autoScaleEnabled }),
    setIsRecording: (isRecording) => set({ isRecording }),
    
    updateGesture: (gesture) => set((state) => {
      const newGesture = { ...state.gesture, ...gesture };
      
      const avgHandOpen = (newGesture.leftHandOpen + newGesture.rightHandOpen) / 2;
      const targetSpread = 0.3 + avgHandOpen * 1.4;
      const targetScale = 0.5 + newGesture.handDistance * 1.0;
      
      let rotationSpeed = state.settings.rotationSpeed;
      if (newGesture.rotationAngle !== 0) {
        rotationSpeed = newGesture.rotationAngle * 0.5;
      }
      
      return {
        gesture: newGesture,
        targetSpread,
        targetScale,
        settings: {
          ...state.settings,
          emissionIntensity: 0.5 + avgHandOpen * 1.0,
          rotationSpeed,
        },
      };
    }),
    
    updateSettings: (settings) => set((state) => ({
      settings: { ...state.settings, ...settings },
    })),
    
    setTemplate: (template) => {
      set((state) => ({
        settings: {
          ...state.settings,
          template,
          color: TEMPLATE_COLORS[template].color,
          hue: TEMPLATE_COLORS[template].hue,
        },
      }));
    },
    
    setColor: (color) => set((state) => ({
      settings: { ...state.settings, color },
    })),
    
    setHue: (hue) => {
      const color = `hsl(${hue}, 80%, 60%)`;
      set((state) => ({
        settings: { ...state.settings, hue, color },
      }));
    },
    
    setParticleCount: (particleCount) => set((state) => ({
      settings: { ...state.settings, particleCount },
    })),
    
    setParticleSize: (particleSize) => set((state) => ({
      settings: { ...state.settings, particleSize },
    })),
    
    setNoiseStrength: (noiseStrength) => set((state) => ({
      settings: { ...state.settings, noiseStrength },
    })),
    
    triggerFireworksBurst: () => {
      set((state) => ({
        settings: {
          ...state.settings,
          emissionIntensity: 3,
        },
      }));
      
      setTimeout(() => {
        set((state) => ({
          settings: {
            ...state.settings,
            emissionIntensity: 1,
          },
        }));
      }, 300);
    },
    
    nextTemplate: () => {
      const state = get();
      const currentIndex = TEMPLATE_ORDER.indexOf(state.settings.template);
      const nextIndex = (currentIndex + 1) % TEMPLATE_ORDER.length;
      const next = TEMPLATE_ORDER[nextIndex];
      set((s) => ({
        settings: {
          ...s.settings,
          template: next,
          color: TEMPLATE_COLORS[next].color,
          hue: TEMPLATE_COLORS[next].hue,
        },
      }));
    },
    
    prevTemplate: () => {
      const state = get();
      const currentIndex = TEMPLATE_ORDER.indexOf(state.settings.template);
      const prevIndex = (currentIndex - 1 + TEMPLATE_ORDER.length) % TEMPLATE_ORDER.length;
      const prev = TEMPLATE_ORDER[prevIndex];
      set((s) => ({
        settings: {
          ...s.settings,
          template: prev,
          color: TEMPLATE_COLORS[prev].color,
          hue: TEMPLATE_COLORS[prev].hue,
        },
      }));
    },
    
    savePreset: (name) => {
      const state = get();
      const preset: PresetConfig = {
        name,
        settings: { ...state.settings },
        createdAt: Date.now(),
      };
      const existing = state.presets.filter((p) => p.name !== name);
      const newPresets = [...existing, preset];
      savePresetsToStorage(newPresets);
      set({ presets: newPresets });
    },
    
    loadPreset: (preset) => {
      set({ settings: { ...preset.settings } });
    },
    
    deletePreset: (name) => {
      const state = get();
      const newPresets = state.presets.filter((p) => p.name !== name);
      savePresetsToStorage(newPresets);
      set({ presets: newPresets });
    },
    
    setActivePresetAnimation: (name) => set({ activePresetAnimation: name }),
  }))
);
