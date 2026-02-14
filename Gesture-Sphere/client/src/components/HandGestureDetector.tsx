import { useEffect, useRef, useCallback, useState } from "react";
import { Hands, Results, NormalizedLandmark } from "@mediapipe/hands";
import { Camera } from "@mediapipe/camera_utils";
import { useParticlePlayground } from "@/lib/stores/useParticlePlayground";

interface HandGestureDetectorProps {
  onCameraError?: (error: string) => void;
}

function calculateHandOpenness(landmarks: NormalizedLandmark[]): number {
  const palmBase = landmarks[0];
  const fingerTips = [
    landmarks[4],
    landmarks[8],
    landmarks[12],
    landmarks[16],
    landmarks[20],
  ];
  
  let totalDistance = 0;
  for (const tip of fingerTips) {
    const dx = tip.x - palmBase.x;
    const dy = tip.y - palmBase.y;
    const dz = (tip.z || 0) - (palmBase.z || 0);
    totalDistance += Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  
  const avgDistance = totalDistance / fingerTips.length;
  return Math.min(1, Math.max(0, (avgDistance - 0.1) / 0.25));
}

function calculateHandDistance(
  leftHand: NormalizedLandmark[] | null,
  rightHand: NormalizedLandmark[] | null
): number {
  if (!leftHand || !rightHand) return 0.5;
  
  const leftPalm = leftHand[0];
  const rightPalm = rightHand[0];
  
  const dx = leftPalm.x - rightPalm.x;
  const dy = leftPalm.y - rightPalm.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  return Math.min(1, Math.max(0, (distance - 0.1) / 0.6));
}

export function HandGestureDetector({ onCameraError }: HandGestureDetectorProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handsRef = useRef<Hands | null>(null);
  const cameraRef = useRef<Camera | null>(null);
  const lastQuickCloseRef = useRef<number>(0);
  const previousOpenessRef = useRef<number>(0.5);
  
  const {
    cameraEnabled,
    setCameraEnabled,
    setCameraPermissionDenied,
    setIsLoading,
    updateGesture,
    settings,
    triggerFireworksBurst,
  } = useParticlePlayground();
  
  const [showVideo, setShowVideo] = useState(false);
  
  const onResults = useCallback((results: Results) => {
    if (!canvasRef.current) return;
    
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      let leftHand: NormalizedLandmark[] | null = null;
      let rightHand: NormalizedLandmark[] | null = null;
      
      results.multiHandLandmarks.forEach((landmarks, index) => {
        const handedness = results.multiHandedness?.[index]?.label;
        if (handedness === "Left") {
          rightHand = landmarks;
        } else {
          leftHand = landmarks;
        }
        
        ctx.fillStyle = handedness === "Left" ? "#ff6b9d" : "#6bffb8";
        ctx.strokeStyle = handedness === "Left" ? "#ff6b9d" : "#6bffb8";
        ctx.lineWidth = 2;
        
        const connections = [
          [0, 1], [1, 2], [2, 3], [3, 4],
          [0, 5], [5, 6], [6, 7], [7, 8],
          [0, 9], [9, 10], [10, 11], [11, 12],
          [0, 13], [13, 14], [14, 15], [15, 16],
          [0, 17], [17, 18], [18, 19], [19, 20],
          [5, 9], [9, 13], [13, 17],
        ];
        
        for (const [start, end] of connections) {
          const startLandmark = landmarks[start];
          const endLandmark = landmarks[end];
          ctx.beginPath();
          ctx.moveTo(
            startLandmark.x * canvasRef.current!.width,
            startLandmark.y * canvasRef.current!.height
          );
          ctx.lineTo(
            endLandmark.x * canvasRef.current!.width,
            endLandmark.y * canvasRef.current!.height
          );
          ctx.stroke();
        }
        
        for (const landmark of landmarks) {
          ctx.beginPath();
          ctx.arc(
            landmark.x * canvasRef.current!.width,
            landmark.y * canvasRef.current!.height,
            4,
            0,
            2 * Math.PI
          );
          ctx.fill();
        }
      });
      
      const leftOpenness = leftHand ? calculateHandOpenness(leftHand) : 0.5;
      const rightOpenness = rightHand ? calculateHandOpenness(rightHand) : 0.5;
      const handDistance = calculateHandDistance(leftHand, rightHand);
      
      const currentOpenness = (leftOpenness + rightOpenness) / 2;
      const opennessDelta = previousOpenessRef.current - currentOpenness;
      const now = Date.now();
      
      if (
        opennessDelta > 0.4 &&
        now - lastQuickCloseRef.current > 500 &&
        settings.template === "fireworks"
      ) {
        triggerFireworksBurst();
        lastQuickCloseRef.current = now;
      }
      
      previousOpenessRef.current = currentOpenness;
      
      updateGesture({
        leftHandOpen: leftOpenness,
        rightHandOpen: rightOpenness,
        handDistance,
        isTracking: true,
        lastGestureTime: now,
      });
    } else {
      updateGesture({
        isTracking: false,
      });
    }
  }, [updateGesture, settings.template, triggerFireworksBurst]);
  
  useEffect(() => {
    if (!cameraEnabled) {
      if (cameraRef.current) {
        cameraRef.current.stop();
        cameraRef.current = null;
      }
      if (handsRef.current) {
        handsRef.current.close();
        handsRef.current = null;
      }
      return;
    }
    
    const initializeHandTracking = async () => {
      if (!videoRef.current) return;
      
      setIsLoading(true);
      
      try {
        const hands = new Hands({
          locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });
        
        hands.setOptions({
          maxNumHands: 2,
          modelComplexity: 0,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        
        hands.onResults(onResults);
        handsRef.current = hands;
        
        const camera = new Camera(videoRef.current, {
          onFrame: async () => {
            if (videoRef.current && handsRef.current) {
              await handsRef.current.send({ image: videoRef.current });
            }
          },
          width: 640,
          height: 480,
        });
        
        await camera.start();
        cameraRef.current = camera;
        setShowVideo(true);
        setIsLoading(false);
      } catch (error) {
        console.error("Camera initialization error:", error);
        setCameraPermissionDenied(true);
        setCameraEnabled(false);
        setIsLoading(false);
        onCameraError?.("Camera access denied or unavailable");
      }
    };
    
    initializeHandTracking();
    
    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
        cameraRef.current = null;
      }
      if (handsRef.current) {
        handsRef.current.close();
        handsRef.current = null;
      }
      setShowVideo(false);
    };
  }, [cameraEnabled, onResults, setCameraEnabled, setCameraPermissionDenied, setIsLoading, onCameraError]);
  
  if (!cameraEnabled) return null;
  
  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="relative rounded-xl overflow-hidden shadow-2xl border border-white/20 bg-black/50 backdrop-blur-sm">
        <video
          ref={videoRef}
          className="w-48 h-36 object-cover"
          style={{
            transform: "scaleX(-1)",
            display: showVideo ? "block" : "none",
          }}
          playsInline
          muted
        />
        <canvas
          ref={canvasRef}
          width={192}
          height={144}
          className="absolute top-0 left-0 w-48 h-36 pointer-events-none"
          style={{ transform: "scaleX(-1)" }}
        />
        {!showVideo && (
          <div className="w-48 h-36 flex items-center justify-center">
            <div className="animate-spin w-8 h-8 border-2 border-white/30 border-t-white rounded-full" />
          </div>
        )}
        <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/60 rounded text-xs text-white/80">
          Hand Tracking
        </div>
      </div>
    </div>
  );
}
