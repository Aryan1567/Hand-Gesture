import { Canvas } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Stats } from "@react-three/drei";
import { Suspense, useEffect, useRef } from "react";
import { ParticleSystem } from "./ParticleSystem";
import { ControlPanel } from "./ControlPanel";
import { HandGestureDetector } from "./HandGestureDetector";
import { useParticlePlayground } from "@/lib/stores/useParticlePlayground";

function Scene() {
  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 10]} fov={60} />
      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={5}
        maxDistance={30}
        autoRotate={false}
        dampingFactor={0.05}
        rotateSpeed={0.5}
      />
      
      <ambientLight intensity={0.3} />
      <pointLight position={[10, 10, 10]} intensity={0.5} />
      <pointLight position={[-10, -10, -10]} intensity={0.3} color="#6366f1" />
      
      <Suspense fallback={null}>
        <ParticleSystem />
      </Suspense>
      
      <mesh position={[0, 0, -20]} scale={100}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#0a0a0f" />
      </mesh>
    </>
  );
}

function FPSCounter() {
  const { setFps } = useParticlePlayground();
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());
  
  useEffect(() => {
    let animationId: number;
    
    const updateFps = () => {
      frameCount.current++;
      const now = performance.now();
      const elapsed = now - lastTime.current;
      
      if (elapsed >= 1000) {
        const fps = Math.round((frameCount.current * 1000) / elapsed);
        setFps(fps);
        frameCount.current = 0;
        lastTime.current = now;
      }
      
      animationId = requestAnimationFrame(updateFps);
    };
    
    animationId = requestAnimationFrame(updateFps);
    
    return () => cancelAnimationFrame(animationId);
  }, [setFps]);
  
  return null;
}

function StatusBar() {
  const { fps, settings, gesture, cameraEnabled } = useParticlePlayground();
  
  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-3">
      <div className="bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2 text-xs text-white/70 flex items-center gap-4">
        <span className={fps < 30 ? "text-red-400" : fps < 50 ? "text-yellow-400" : "text-green-400"}>
          {fps} FPS
        </span>
        <span>{settings.particleCount.toLocaleString()} particles</span>
        {cameraEnabled && (
          <span className={gesture.isTracking ? "text-green-400" : "text-yellow-400"}>
            {gesture.isTracking ? "Tracking" : "No hands"}
          </span>
        )}
      </div>
    </div>
  );
}

export function ParticlePlayground() {
  return (
    <div className="w-full h-full bg-black relative">
      <Canvas
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          stencil: false,
          depth: true,
        }}
        dpr={[1, 2]}
      >
        <color attach="background" args={["#0a0a0f"]} />
        <fog attach="fog" args={["#0a0a0f", 20, 50]} />
        <Scene />
      </Canvas>
      
      <ControlPanel />
      <HandGestureDetector />
      <StatusBar />
      <FPSCounter />
      
      <div className="fixed top-4 right-4 z-50">
        <h1 className="text-white/90 text-xl font-light tracking-wide">
          Particle Playground
        </h1>
        <p className="text-white/40 text-xs mt-1">
          Use hand gestures or controls to interact
        </p>
      </div>
    </div>
  );
}
