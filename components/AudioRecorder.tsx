import React, { useState, useRef, useEffect } from 'react';

interface AudioRecorderProps {
  onAudioReady: (blob: Blob) => void;
  isProcessing: boolean;
}

const AudioRecorder: React.FC<AudioRecorderProps> = ({ onAudioReady, isProcessing }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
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
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onAudioReady(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Please allow microphone access to record audio.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`relative flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-[2.5rem] transition-all duration-500 group overflow-hidden ${
      isRecording 
        ? 'border-red-200 bg-red-50/30' 
        : 'border-slate-200 bg-white/40 hover:border-slate-400 hover:bg-white hover:shadow-lg'
    }`}>
      
      {/* Background audio pulse effect when recording */}
      {isRecording && (
        <>
          <div className="absolute inset-0 bg-red-100/20 animate-pulse"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-40 h-40 bg-red-400/10 rounded-full animate-ping"></div>
        </>
      )}

      <div className="mb-8 z-10">
        {isRecording ? (
          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-full shadow-sm border border-red-100">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
              <span className="text-2xl font-mono font-black text-slate-800 tracking-tighter">{formatTime(recordingTime)}</span>
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-red-500 mt-2">Recording Live</span>
          </div>
        ) : (
          <div className="text-slate-400 font-bold group-hover:text-slate-900 transition-colors text-center">
            <p className="text-sm">Initiate Voice Session</p>
            <p className="text-[10px] opacity-60 mt-1 uppercase tracking-widest">Click to start capture</p>
          </div>
        )}
      </div>

      <button
        onClick={isRecording ? stopRecording : startRecording}
        disabled={isProcessing}
        className={`z-10 w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500 transform hover:scale-110 active:scale-90 shadow-2xl relative ${
          isRecording 
            ? 'bg-slate-900 text-white' 
            : 'bg-white text-slate-900 border border-slate-100 hover:shadow-slate-300'
        } disabled:opacity-20 disabled:grayscale disabled:cursor-not-allowed`}
      >
        {isRecording ? (
          <div className="flex items-center justify-center">
            <div className="w-8 h-8 bg-white rounded-md shadow-inner animate-in zoom-in duration-300"></div>
          </div>
        ) : (
          <div className="relative">
             <svg className="w-10 h-10 group-hover:scale-110 transition-transform duration-300" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
             </svg>
          </div>
        )}
      </button>
      
      {/* Decorative text underneath for recording */}
      {isRecording && (
        <p className="mt-8 text-[10px] font-bold text-slate-400 animate-pulse uppercase tracking-[0.3em] z-10">Capture In Progress</p>
      )}
    </div>
  );
};

export default AudioRecorder;