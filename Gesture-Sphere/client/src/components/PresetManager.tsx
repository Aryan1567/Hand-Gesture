import { useState, useRef, useEffect } from "react";
import { useParticlePlayground, PresetConfig } from "@/lib/stores/useParticlePlayground";
import { Save, Trash2, Play, ChevronDown, ChevronUp, X } from "lucide-react";

const BUILT_IN_ANIMATIONS: { name: string; steps: Array<{ template: string; hue: number; spread: number; scale: number; noiseStrength: number; duration: number }> }[] = [
  {
    name: "Color Cycle",
    steps: [
      { template: "hearts", hue: 0, spread: 1, scale: 1, noiseStrength: 0.5, duration: 2000 },
      { template: "hearts", hue: 60, spread: 1.2, scale: 1, noiseStrength: 0.5, duration: 2000 },
      { template: "hearts", hue: 120, spread: 1, scale: 1.2, noiseStrength: 0.5, duration: 2000 },
      { template: "hearts", hue: 180, spread: 0.8, scale: 1, noiseStrength: 0.5, duration: 2000 },
      { template: "hearts", hue: 240, spread: 1, scale: 0.8, noiseStrength: 0.5, duration: 2000 },
      { template: "hearts", hue: 300, spread: 1.2, scale: 1, noiseStrength: 0.5, duration: 2000 },
    ],
  },
  {
    name: "Template Tour",
    steps: [
      { template: "hearts", hue: 340, spread: 1, scale: 1, noiseStrength: 0.3, duration: 2500 },
      { template: "flowers", hue: 320, spread: 1, scale: 1, noiseStrength: 0.4, duration: 2500 },
      { template: "saturn", hue: 45, spread: 1, scale: 1, noiseStrength: 0.3, duration: 2500 },
      { template: "galaxy", hue: 270, spread: 1, scale: 1, noiseStrength: 0.5, duration: 2500 },
      { template: "dna", hue: 160, spread: 1, scale: 1, noiseStrength: 0.3, duration: 2500 },
      { template: "wave", hue: 195, spread: 1, scale: 1, noiseStrength: 0.4, duration: 2500 },
    ],
  },
  {
    name: "Breathe",
    steps: [
      { template: "buddha", hue: 42, spread: 0.5, scale: 0.7, noiseStrength: 0.2, duration: 3000 },
      { template: "buddha", hue: 42, spread: 1.5, scale: 1.3, noiseStrength: 0.8, duration: 3000 },
      { template: "buddha", hue: 42, spread: 0.5, scale: 0.7, noiseStrength: 0.2, duration: 3000 },
      { template: "buddha", hue: 42, spread: 1.5, scale: 1.3, noiseStrength: 0.8, duration: 3000 },
    ],
  },
];

export function PresetManager() {
  const [isOpen, setIsOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [showSaveInput, setShowSaveInput] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const animationRef = useRef<number | null>(null);
  
  const {
    presets,
    activePresetAnimation,
    savePreset,
    loadPreset,
    deletePreset,
    setTemplate,
    setHue,
    updateSettings,
    setActivePresetAnimation,
  } = useParticlePlayground();
  
  useEffect(() => {
    if (showSaveInput && inputRef.current) {
      inputRef.current.focus();
    }
  }, [showSaveInput]);
  
  const handleSave = () => {
    if (presetName.trim()) {
      savePreset(presetName.trim());
      setPresetName("");
      setShowSaveInput(false);
    }
  };
  
  const playAnimation = (animationName: string) => {
    const animation = BUILT_IN_ANIMATIONS.find((a) => a.name === animationName);
    if (!animation) return;
    
    if (activePresetAnimation) {
      if (animationRef.current) clearTimeout(animationRef.current);
      setActivePresetAnimation(null);
      return;
    }
    
    setActivePresetAnimation(animationName);
    
    let stepIndex = 0;
    const runStep = () => {
      if (stepIndex >= animation.steps.length) {
        stepIndex = 0;
      }
      
      const step = animation.steps[stepIndex];
      setTemplate(step.template as any);
      setHue(step.hue);
      updateSettings({
        spread: step.spread,
        scale: step.scale,
        noiseStrength: step.noiseStrength,
      });
      
      stepIndex++;
      
      animationRef.current = window.setTimeout(() => {
        const currentAnim = useParticlePlayground.getState().activePresetAnimation;
        if (currentAnim === animationName) {
          runStep();
        }
      }, step.duration);
    };
    
    runStep();
  };
  
  useEffect(() => {
    return () => {
      if (animationRef.current) clearTimeout(animationRef.current);
    };
  }, []);
  
  return (
    <div className="mt-2">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full py-2 px-4 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white/80 text-xs flex items-center justify-between transition-all"
      >
        <span>Presets & Animations</span>
        {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      </button>
      
      {isOpen && (
        <div className="mt-3 space-y-3">
          <div>
            <div className="text-white/50 text-[10px] uppercase tracking-wider mb-2">Animations</div>
            <div className="space-y-1">
              {BUILT_IN_ANIMATIONS.map((animation) => (
                <button
                  key={animation.name}
                  onClick={() => playAnimation(animation.name)}
                  className={`w-full py-2 px-3 rounded-lg text-xs flex items-center justify-between transition-all ${
                    activePresetAnimation === animation.name
                      ? "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                      : "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>{animation.name}</span>
                  <Play className={`w-3 h-3 ${activePresetAnimation === animation.name ? "animate-pulse" : ""}`} />
                </button>
              ))}
            </div>
            {activePresetAnimation && (
              <button
                onClick={() => {
                  if (animationRef.current) clearTimeout(animationRef.current);
                  setActivePresetAnimation(null);
                }}
                className="w-full mt-1 py-1.5 px-3 rounded-lg bg-red-500/10 text-red-400 text-xs hover:bg-red-500/20 transition-all flex items-center justify-center gap-1"
              >
                <X className="w-3 h-3" />
                Stop Animation
              </button>
            )}
          </div>
          
          <div className="border-t border-white/10 pt-3">
            <div className="text-white/50 text-[10px] uppercase tracking-wider mb-2">Saved Presets</div>
            
            {presets.length === 0 && (
              <p className="text-white/30 text-xs py-2">No saved presets yet</p>
            )}
            
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {presets.map((preset) => (
                <div
                  key={preset.name}
                  className="flex items-center gap-1"
                >
                  <button
                    onClick={() => loadPreset(preset)}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-white/5 text-white/70 hover:bg-white/10 hover:text-white text-xs text-left transition-all truncate"
                  >
                    {preset.name}
                  </button>
                  <button
                    onClick={() => deletePreset(preset.name)}
                    className="p-1.5 rounded-lg bg-white/5 text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-all"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
            
            {showSaveInput ? (
              <div className="flex gap-1 mt-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSave()}
                  placeholder="Preset name..."
                  className="flex-1 bg-white/10 border border-white/10 rounded-lg px-3 py-1.5 text-white text-xs placeholder-white/30 outline-none focus:border-white/30"
                />
                <button
                  onClick={handleSave}
                  disabled={!presetName.trim()}
                  className="px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 text-xs transition-all disabled:opacity-50"
                >
                  Save
                </button>
                <button
                  onClick={() => { setShowSaveInput(false); setPresetName(""); }}
                  className="px-2 py-1.5 rounded-lg bg-white/5 text-white/50 hover:text-white text-xs transition-all"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowSaveInput(true)}
                className="w-full mt-2 py-2 px-3 rounded-lg bg-white/5 text-white/60 hover:bg-white/10 hover:text-white text-xs flex items-center justify-center gap-2 transition-all"
              >
                <Save className="w-3 h-3" />
                Save Current as Preset
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
