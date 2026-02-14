import { useCallback, useRef, useState } from "react";
import { useParticlePlayground } from "@/lib/stores/useParticlePlayground";
import { Camera, Download, Square } from "lucide-react";

export function CanvasRecorder() {
  const { isRecording, setIsRecording } = useParticlePlayground();
  const [showNotification, setShowNotification] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  
  const getCanvas = useCallback((): HTMLCanvasElement | null => {
    return document.querySelector("canvas");
  }, []);
  
  const takeScreenshot = useCallback(() => {
    const canvas = getCanvas();
    if (!canvas) return;
    
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `particle-playground-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      
      setShowNotification("Screenshot saved!");
      setTimeout(() => setShowNotification(null), 2000);
    } catch (err) {
      console.error("Screenshot failed:", err);
      setShowNotification("Screenshot failed");
      setTimeout(() => setShowNotification(null), 2000);
    }
  }, [getCanvas]);
  
  const startRecording = useCallback(() => {
    const canvas = getCanvas();
    if (!canvas) return;
    
    try {
      const stream = canvas.captureStream(30);
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "video/webm;codecs=vp9",
      });
      
      chunksRef.current = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.download = `particle-playground-${Date.now()}.webm`;
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
        
        setShowNotification("Recording saved!");
        setTimeout(() => setShowNotification(null), 2000);
      };
      
      mediaRecorder.start(100);
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      
      setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
          stopRecording();
        }
      }, 15000);
    } catch (err) {
      console.error("Recording failed:", err);
      setShowNotification("Recording not supported");
      setTimeout(() => setShowNotification(null), 2000);
    }
  }, [getCanvas, setIsRecording]);
  
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
      setIsRecording(false);
    }
  }, [setIsRecording]);
  
  return (
    <div className="fixed top-16 right-4 z-50 flex flex-col items-end gap-2">
      <div className="flex gap-2">
        <button
          onClick={takeScreenshot}
          className="bg-black/60 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-2 text-white/70 hover:text-white hover:bg-white/10 transition-all flex items-center gap-2 text-xs"
          title="Take Screenshot"
        >
          <Camera className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Screenshot</span>
        </button>
        
        {!isRecording ? (
          <button
            onClick={startRecording}
            className="bg-black/60 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-2 text-white/70 hover:text-white hover:bg-white/10 transition-all flex items-center gap-2 text-xs"
            title="Start Recording (max 15s)"
          >
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span className="hidden sm:inline">Record</span>
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="bg-red-500/20 backdrop-blur-sm border border-red-500/30 rounded-lg px-3 py-2 text-red-400 hover:bg-red-500/30 transition-all flex items-center gap-2 text-xs animate-pulse"
            title="Stop Recording"
          >
            <Square className="w-3 h-3 fill-current" />
            <span className="hidden sm:inline">Stop</span>
          </button>
        )}
      </div>
      
      {showNotification && (
        <div className="bg-black/80 backdrop-blur-sm border border-white/20 rounded-lg px-4 py-2 text-white text-xs flex items-center gap-2 animate-in fade-in">
          <Download className="w-3 h-3" />
          {showNotification}
        </div>
      )}
    </div>
  );
}
