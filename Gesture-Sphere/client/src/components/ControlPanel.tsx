import { useState } from "react";
import { useParticlePlayground, ParticleTemplate } from "@/lib/stores/useParticlePlayground";
import { Camera, CameraOff, ChevronDown, ChevronUp, Info, X } from "lucide-react";

const templates: { id: ParticleTemplate; label: string; icon: string }[] = [
  { id: "hearts", label: "Hearts", icon: "💖" },
  { id: "flowers", label: "Flowers", icon: "🌸" },
  { id: "saturn", label: "Saturn", icon: "🪐" },
  { id: "buddha", label: "Buddha", icon: "🧘" },
  { id: "fireworks", label: "Fireworks", icon: "🎆" },
];

export function ControlPanel() {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  
  const {
    settings,
    cameraEnabled,
    cameraPermissionDenied,
    isLoading,
    gesture,
    setCameraEnabled,
    setTemplate,
    setHue,
    setParticleCount,
    setParticleSize,
    setNoiseStrength,
    updateSettings,
  } = useParticlePlayground();
  
  const toggleCamera = () => {
    if (cameraPermissionDenied) {
      alert("Camera permission was denied. Please refresh the page and allow camera access.");
      return;
    }
    setCameraEnabled(!cameraEnabled);
  };
  
  return (
    <>
      <div className="fixed top-4 left-4 z-50">
        <div
          className="bg-black/70 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl overflow-hidden transition-all duration-300"
          style={{ width: isExpanded ? "280px" : "48px" }}
        >
          <div
            className="flex items-center justify-between p-3 cursor-pointer hover:bg-white/5 transition-colors"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? (
              <>
                <span className="text-white font-medium text-sm">Controls</span>
                <ChevronUp className="w-4 h-4 text-white/60" />
              </>
            ) : (
              <ChevronDown className="w-4 h-4 text-white/60 mx-auto" />
            )}
          </div>
          
          {isExpanded && (
            <div className="px-4 pb-4 space-y-5">
              <div>
                <label className="text-white/70 text-xs font-medium uppercase tracking-wider mb-2 block">
                  Template
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => setTemplate(template.id)}
                      className={`
                        aspect-square rounded-lg flex items-center justify-center text-xl
                        transition-all duration-200 transform hover:scale-105
                        ${settings.template === template.id
                          ? "bg-white/20 ring-2 ring-white/40 shadow-lg"
                          : "bg-white/5 hover:bg-white/10"
                        }
                      `}
                      title={template.label}
                    >
                      {template.icon}
                    </button>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="text-white/70 text-xs font-medium uppercase tracking-wider mb-2 block">
                  Color (Hue: {settings.hue})
                </label>
                <input
                  type="range"
                  min="0"
                  max="360"
                  value={settings.hue}
                  onChange={(e) => setHue(Number(e.target.value))}
                  className="w-full h-3 rounded-full appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, 
                      hsl(0, 80%, 60%), 
                      hsl(60, 80%, 60%), 
                      hsl(120, 80%, 60%), 
                      hsl(180, 80%, 60%), 
                      hsl(240, 80%, 60%), 
                      hsl(300, 80%, 60%), 
                      hsl(360, 80%, 60%)
                    )`,
                  }}
                />
                <div
                  className="w-8 h-8 rounded-lg mt-2 border border-white/20"
                  style={{ backgroundColor: settings.color }}
                />
              </div>
              
              <div>
                <label className="text-white/70 text-xs font-medium uppercase tracking-wider mb-2 flex justify-between">
                  <span>Particle Count</span>
                  <span className="text-white/50">{settings.particleCount.toLocaleString()}</span>
                </label>
                <input
                  type="range"
                  min="1000"
                  max="15000"
                  step="1000"
                  value={settings.particleCount}
                  onChange={(e) => setParticleCount(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer slider-thumb"
                />
              </div>
              
              <div>
                <label className="text-white/70 text-xs font-medium uppercase tracking-wider mb-2 flex justify-between">
                  <span>Particle Size</span>
                  <span className="text-white/50">{settings.particleSize.toFixed(1)}</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="0.5"
                  value={settings.particleSize}
                  onChange={(e) => setParticleSize(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer slider-thumb"
                />
              </div>
              
              <div>
                <label className="text-white/70 text-xs font-medium uppercase tracking-wider mb-2 flex justify-between">
                  <span>Motion Noise</span>
                  <span className="text-white/50">{(settings.noiseStrength * 100).toFixed(0)}%</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="2"
                  step="0.1"
                  value={settings.noiseStrength}
                  onChange={(e) => setNoiseStrength(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer slider-thumb"
                />
              </div>
              
              {!cameraEnabled && (
                <>
                  <div>
                    <label className="text-white/70 text-xs font-medium uppercase tracking-wider mb-2 flex justify-between">
                      <span>Spread</span>
                      <span className="text-white/50">{settings.spread.toFixed(2)}</span>
                    </label>
                    <input
                      type="range"
                      min="0.3"
                      max="2"
                      step="0.05"
                      value={settings.spread}
                      onChange={(e) => updateSettings({ spread: Number(e.target.value) })}
                      className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer slider-thumb"
                    />
                  </div>
                  
                  <div>
                    <label className="text-white/70 text-xs font-medium uppercase tracking-wider mb-2 flex justify-between">
                      <span>Scale</span>
                      <span className="text-white/50">{settings.scale.toFixed(2)}</span>
                    </label>
                    <input
                      type="range"
                      min="0.5"
                      max="2"
                      step="0.05"
                      value={settings.scale}
                      onChange={(e) => updateSettings({ scale: Number(e.target.value) })}
                      className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer slider-thumb"
                    />
                  </div>
                </>
              )}
              
              <div className="pt-2 border-t border-white/10">
                <button
                  onClick={toggleCamera}
                  disabled={isLoading}
                  className={`
                    w-full py-3 px-4 rounded-xl flex items-center justify-center gap-2
                    font-medium text-sm transition-all duration-200
                    ${cameraEnabled
                      ? "bg-green-500/20 text-green-400 hover:bg-green-500/30"
                      : cameraPermissionDenied
                        ? "bg-red-500/20 text-red-400"
                        : "bg-white/10 text-white hover:bg-white/20"
                    }
                    ${isLoading ? "opacity-50 cursor-wait" : ""}
                  `}
                >
                  {isLoading ? (
                    <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                  ) : cameraEnabled ? (
                    <Camera className="w-4 h-4" />
                  ) : (
                    <CameraOff className="w-4 h-4" />
                  )}
                  {isLoading
                    ? "Loading..."
                    : cameraEnabled
                      ? "Hand Tracking ON"
                      : cameraPermissionDenied
                        ? "Camera Denied"
                        : "Enable Hand Tracking"
                  }
                </button>
                
                {cameraEnabled && gesture.isTracking && (
                  <div className="mt-3 p-3 bg-white/5 rounded-lg text-xs text-white/60 space-y-1">
                    <div className="flex justify-between">
                      <span>Left Hand:</span>
                      <span className="text-white/80">{(gesture.leftHandOpen * 100).toFixed(0)}% open</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Right Hand:</span>
                      <span className="text-white/80">{(gesture.rightHandOpen * 100).toFixed(0)}% open</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Hand Distance:</span>
                      <span className="text-white/80">{(gesture.handDistance * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                )}
              </div>
              
              <button
                onClick={() => setShowHelp(true)}
                className="w-full py-2 px-4 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white/80 text-xs flex items-center justify-center gap-2 transition-all"
              >
                <Info className="w-3 h-3" />
                How to Use
              </button>
            </div>
          )}
        </div>
      </div>
      
      {showHelp && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-black/90 border border-white/20 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white text-lg font-semibold">How to Use</h2>
              <button
                onClick={() => setShowHelp(false)}
                className="text-white/60 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4 text-white/80 text-sm">
              <div>
                <h3 className="text-white font-medium mb-1">Hand Gestures</h3>
                <ul className="list-disc list-inside space-y-1 text-white/60">
                  <li><strong>Open hands:</strong> Particles expand and spread</li>
                  <li><strong>Close fists:</strong> Particles contract</li>
                  <li><strong>Move hands apart/together:</strong> Global scale change</li>
                  <li><strong>Quick close (Fireworks):</strong> Triggers burst effect</li>
                </ul>
              </div>
              
              <div>
                <h3 className="text-white font-medium mb-1">Manual Controls</h3>
                <ul className="list-disc list-inside space-y-1 text-white/60">
                  <li>Use sliders when camera is disabled</li>
                  <li>Adjust spread and scale manually</li>
                  <li>Works on mobile via touch</li>
                </ul>
              </div>
              
              <div>
                <h3 className="text-white font-medium mb-1">Performance Tips</h3>
                <ul className="list-disc list-inside space-y-1 text-white/60">
                  <li>Lower particle count for slower devices</li>
                  <li>Reduce particle size for better FPS</li>
                  <li>Close other browser tabs</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
