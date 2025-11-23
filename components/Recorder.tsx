import { useState, useRef, useEffect } from 'react';
import { Mic, Square, X, Activity } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface RecorderProps {
  onRecordingComplete: (audioData: { data: string; mimeType: string }) => void;
  onCancel: () => void;
}

export const Recorder = ({ onRecordingComplete, onCancel }: RecorderProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    startRecording();
    return () => stopRecordingCleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
           const base64String = reader.result as string;
           const base64Content = base64String.split(',')[1];
           onRecordingComplete({ data: base64Content, mimeType: 'audio/webm' });
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
      setDuration(0);
      
      timerRef.current = window.setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Error accessing microphone:", err);
      setError("Microphone access denied. Please check your browser permissions.");
    }
  };

  const stopRecordingCleanup = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop(); // This triggers onstop logic
    }
    setIsRecording(false);
  };

  const handleFinish = () => {
    stopRecordingCleanup();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (error) {
    return (
      <Card className="max-w-md mx-auto mt-10 border-red-200 bg-white/90 backdrop-blur-sm shadow-2xl">
        <CardContent className="flex flex-col items-center justify-center p-10">
          <div className="relative mb-6">
            <div className="absolute inset-0 bg-red-500/20 rounded-full blur-xl"></div>
            <div className="relative w-16 h-16 bg-red-50 rounded-full flex items-center justify-center text-red-600">
                 <X size={32} strokeWidth={2.5} />
            </div>
          </div>
          <h3 className="text-2xl font-black text-slate-900 mb-3">Recording Failed</h3>
          <p className="text-slate-600 text-center mb-8 leading-relaxed">{error}</p>
          <Button 
            onClick={onCancel} 
            variant="default"
            className="w-full bg-gradient-to-r from-slate-800 to-slate-900 hover:from-slate-900 hover:to-black"
          >
            Close
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <Card className="rounded-3xl shadow-2xl border-blue-200 overflow-hidden relative bg-white/90 backdrop-blur-xl">
        <div className="bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500 h-2 w-full"></div>
        
        <CardContent className="p-8 sm:p-12 flex flex-col items-center">
            {/* Enhanced Visualizer Area */}
            <div className="relative mb-10 mt-4">
                {isRecording && (
                    <>
                        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite] opacity-20"></div>
                        <div className="absolute -inset-8 rounded-full bg-gradient-to-r from-blue-400 to-violet-400 animate-[ping_2.5s_cubic-bezier(0,0,0.2,1)_infinite] opacity-10"></div>
                        <div className="absolute -inset-12 rounded-full bg-gradient-to-r from-indigo-400 to-purple-400 animate-[ping_3s_cubic-bezier(0,0,0.2,1)_infinite] opacity-5"></div>
                    </>
                )}
                <div className={`relative w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 shadow-2xl ${
                  isRecording 
                    ? 'bg-gradient-to-br from-blue-50 via-indigo-50 to-violet-50 shadow-blue-500/30 animate-pulse-glow' 
                    : 'bg-slate-100'
                }`}>
                    {isRecording ? (
                        <div className="relative z-10">
                             <Mic className="w-12 h-12 text-blue-600 animate-pulse" />
                        </div>
                    ) : (
                        <Activity className="w-12 h-12 text-slate-400" />
                    )}
                </div>
            </div>

            <div className="text-center space-y-4 mb-12">
                <div className="text-6xl sm:text-7xl font-mono font-black gradient-text tracking-tighter tabular-nums">
                    {formatTime(duration)}
                </div>
                <Badge className="bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 hover:from-blue-100 hover:to-indigo-100 border-blue-200 gap-2 px-4 py-2 shadow-sm">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shadow-lg shadow-red-500/50"></span>
                    <span className="text-sm font-bold tracking-wide uppercase">Live Recording</span>
                </Badge>
                <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                  Speak clearly into your microphone. AI will transcribe and structure your content automatically.
                </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 w-full max-w-md">
                <Button 
                    variant="outline"
                    onClick={onCancel}
                    className="w-full sm:flex-1 gap-2 py-6 rounded-2xl border-2 hover:bg-slate-50 hover:border-slate-300"
                >
                    <X size={20} />
                    <span className="font-bold">Cancel</span>
                </Button>
                <Button 
                    onClick={handleFinish}
                    className="w-full sm:flex-1 gap-2 py-6 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-xl shadow-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/40 transition-all"
                >
                    <Square size={20} fill="currentColor" />
                    <span className="font-bold">Finish & Process</span>
                </Button>
            </div>
        </CardContent>
      </Card>
      
      <p className="text-center text-slate-400 text-sm mt-6 font-medium">
          Speak clearly into your microphone. <br/> Nexus AI will transcribe and format automatically.
      </p>
    </div>
  );
};