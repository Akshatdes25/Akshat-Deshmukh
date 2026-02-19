
import React, { useState, useEffect } from 'react';
import { TranscriptionRecord, TranscriptionMode } from './types';
import { INDIAN_LANGUAGES, SUPPORTED_AUDIO_TYPES } from './constants';
import { transcribeAudio, translateText } from './services/geminiService';
import LanguageSelector from './components/LanguageSelector';
import AudioRecorder from './components/AudioRecorder';
import TranscriptionResult from './components/TranscriptionResult';

const AnuvaadLogo = ({ className = "w-16 h-16", isAnimating = false }: { className?: string, isAnimating?: boolean }) => {
  const bars = [
    { height: '25%', color: '#ef4444', delay: '0s' },
    { height: '45%', color: '#f97316', delay: '0.1s' },
    { height: '65%', color: '#f59e0b', delay: '0.2s' },
    { height: '85%', color: '#eab308', delay: '0.3s' },
    { height: '100%', color: '#84cc16', delay: '0.4s' },
    { height: '85%', color: '#22c55e', delay: '0.3s' },
    { height: '65%', color: '#06b6d4', delay: '0.2s' },
    { height: '45%', color: '#3b82f6', delay: '0.1s' },
    { height: '25%', color: '#6366f1', delay: '0s' },
  ];

  return (
    <div className={`${className} flex items-center justify-center gap-[4%] overflow-visible`}>
      {bars.map((bar, i) => (
        <div
          key={i}
          className={`rounded-full flex-1 transition-all duration-500 ${isAnimating ? 'animate-spectrum' : ''}`}
          style={{
            height: bar.height,
            backgroundColor: bar.color,
            minWidth: '6%',
            animationDelay: bar.delay,
            transformOrigin: 'center'
          }}
        />
      ))}
    </div>
  );
};

const BouncyBrandTitle: React.FC<{ sizeClass?: string }> = ({ sizeClass = "text-[42px] md:text-[82px]" }) => {
  return (
    <div className="flex flex-col items-center gap-1 md:gap-3">
      <div className="relative">
        <AnuvaadLogo className="w-12 h-12 md:w-20 md:h-20" isAnimating={true} />
      </div>
      <h1 className={`${sizeClass} font-serif-brand font-black tracking-tighter leading-none select-none drop-shadow-xl text-white`}>
        Anuvaad
      </h1>
    </div>
  );
};

const LandingPage: React.FC<{ onStart: () => void; isExiting: boolean }> = ({ onStart, isExiting }) => {
  return (
    <div className={`fixed inset-0 z-[200] flex flex-col items-center justify-center overflow-hidden bg-black text-white ${isExiting ? 'slide-up-exit' : ''}`}>
      <div className="absolute inset-0 z-0">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="h-full w-full object-cover opacity-90 scale-105"
        >
          <source src="https://assets.mixkit.co/videos/preview/mixkit-playing-an-indian-instrument-with-a-bow-close-up-4523-large.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 pixel-overlay opacity-50"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/90"></div>
      </div>

      <div className="relative z-10 flex flex-col items-center text-center px-4 w-full max-w-7xl">
        <div className="mb-6 w-full flex justify-center items-center">
          <BouncyBrandTitle />
        </div>
        
        <p className="max-w-xl text-base md:text-lg text-slate-300 font-medium mb-10 tracking-wide drop-shadow-md animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
          Neural-precision transcription for Indian languages. <br className="hidden md:block" />
          The rhythm of speech, pixelated and perfected.
        </p>

        <button
          onClick={onStart}
          className="group relative px-12 py-5 bg-white text-black font-black text-sm md:text-base rounded-full overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(255,255,255,0.1)] hover:shadow-[0_0_60px_rgba(255,255,255,0.25)] animate-in fade-in zoom-in-90 duration-700 delay-500"
        >
          <span className="relative z-10 flex items-center gap-3">
            START TRANSCRIPTION
            <svg className="w-5 h-5 transition-transform group-hover:translate-x-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </span>
          <div className="absolute inset-0 bg-gradient-to-r from-red-500 via-yellow-400 to-cyan-400 opacity-0 group-hover:opacity-15 transition-opacity"></div>
        </button>
      </div>

      <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4 opacity-40">
        <div className="flex gap-1.5">
          <div className="w-1 h-1 bg-white rounded-full animate-ping"></div>
          <div className="w-1 h-1 bg-white rounded-full animate-ping [animation-delay:0.2s]"></div>
          <div className="w-1 h-1 bg-white rounded-full animate-ping [animation-delay:0.4s]"></div>
        </div>
        <span className="text-[9px] font-black uppercase tracking-[1em] text-white">Neural-Audio Processing</span>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [hasStarted, setHasStarted] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('auto');
  const [mode, setMode] = useState<TranscriptionMode>(TranscriptionMode.TRANSLATE);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastBlob, setLastBlob] = useState<Blob | null>(null);
  const [history, setHistory] = useState<TranscriptionRecord[]>([]);
  const [showWelcome, setShowWelcome] = useState(false);

  const startApp = () => {
    setIsTransitioning(true);
    setTimeout(() => {
      setHasStarted(true);
      setShowWelcome(true);
      setTimeout(() => setShowWelcome(false), 5000);
    }, 1000); 
  };

  const processAudio = async (blob: Blob) => {
    setIsProcessing(true);
    setError(null);
    setLastBlob(blob);

    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Audio = (reader.result as string).split(',')[1];
        const mimeType = blob.type || 'audio/webm';
        
        const languageInfo = INDIAN_LANGUAGES.find(l => l.code === selectedLanguage);
        const languageName = languageInfo ? languageInfo.name : 'Detect Automatically';

        try {
          const result = await transcribeAudio(base64Audio, mimeType, languageName, mode);
          
          const newRecord: TranscriptionRecord = {
            id: Date.now().toString(),
            timestamp: Date.now(),
            language: result.detectedLanguage || languageName,
            originalText: result.original,
            translatedText: result.translation,
            audioBlobUrl: URL.createObjectURL(blob),
          };

          setHistory(prev => [newRecord, ...prev]);
          setLastBlob(null); // Success, clear cache
        } catch (err: any) {
          setError(err.message || "Failed to transcribe audio. Ensure speech is clear and audible.");
        } finally {
          setIsProcessing(false);
        }
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      setError("Error reading audio file.");
      setIsProcessing(false);
    }
  };

  const handleDeleteRecord = (id: string) => {
    setHistory(prev => prev.filter(r => r.id !== id));
  };

  const handleRemoveAudio = (id: string) => {
    setHistory(prev => prev.map(r => 
      r.id === id ? { ...r, audioBlobUrl: undefined } : r
    ));
  };

  const handleUpdateRecord = (id: string, updates: Partial<TranscriptionRecord>) => {
    setHistory(prev => prev.map(r => 
      r.id === id ? { ...r, ...updates } : r
    ));
  };

  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to clear all transcriptions? This action cannot be undone.")) {
      setHistory([]);
    }
  };

  const handleTranslateRecord = async (recordId: string) => {
    const record = history.find(r => r.id === recordId);
    if (!record || record.translatedText) return;

    try {
      const result = await translateText(record.originalText, record.language);
      setHistory(prev => prev.map(r => 
        r.id === recordId ? { ...r, translatedText: result.translation } : r
      ));
    } catch (err: any) {
      setError("Failed to translate: " + (err.message || "Unknown error"));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isSupportedType = SUPPORTED_AUDIO_TYPES.includes(file.type);
      const isSupportedExt = file.name.match(/\.(mp3|wav|m4a|webm|ogg|aac)$/i);
      
      if (isSupportedType || isSupportedExt) {
        processAudio(file);
      } else {
        setError("Unsupported file format. Please use MP3, WAV, WebM, or AAC.");
      }
    }
  };

  return (
    <div className="relative w-full min-h-screen bg-[#f8fafc]">
      <LandingPage onStart={startApp} isExiting={isTransitioning} />

      <div className={`transition-all duration-1000 ease-[cubic-bezier(0.85,0,0.15,1)] ${hasStarted ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'} min-h-screen relative`}>
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-100/40 rounded-full blur-3xl animate-float -z-10"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[30%] bg-cyan-100/40 rounded-full blur-3xl animate-float -z-10" style={{animationDelay: '-2s'}}></div>

        <header className="glass sticky top-0 z-50 border-b border-white/20">
          <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
            <div className="flex items-center gap-4 group cursor-pointer" onClick={() => {
              setIsTransitioning(false);
              setHasStarted(false);
            }}>
              <AnuvaadLogo className="w-10 h-10 group-hover:rotate-12 transition-transform duration-500" isAnimating={isProcessing} />
              <h1 className="text-3xl font-serif-brand font-bold tracking-tight text-slate-900">
                Anuvaad
              </h1>
            </div>
            <div className="hidden md:flex items-center gap-6">
               <div className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-white/50 px-4 py-2 rounded-full border border-slate-200 shadow-sm transition-all hover:bg-white">
                 <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                 GEMINI 3 PRO ENGINE
               </div>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-6 pt-12 pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            
            <div className="lg:col-span-4 flex flex-col gap-8">
              <section className="glass p-8 rounded-[2rem] shadow-xl shadow-slate-200/50">
                <h2 className="text-xl font-bold text-slate-800 mb-8 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-[#0f172a] text-white flex items-center justify-center text-sm font-serif-brand">01</span>
                  Configuration
                </h2>
                
                <div className="flex flex-col gap-8">
                  <LanguageSelector 
                    selectedLanguage={selectedLanguage}
                    onLanguageChange={setSelectedLanguage}
                  />

                  <div className="flex flex-col gap-3">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-[0.15em]">
                      Intelligence Mode
                    </label>
                    <div className="flex p-1.5 bg-slate-100/80 rounded-2xl border border-slate-200 shadow-inner">
                      <button
                        onClick={() => setMode(TranscriptionMode.TRANSLATE)}
                        className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all duration-300 ${
                          mode === TranscriptionMode.TRANSLATE 
                            ? 'bg-white text-slate-900 shadow-md ring-1 ring-slate-200' 
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        Bilingual Expert
                      </button>
                      <button
                        onClick={() => setMode(TranscriptionMode.TRANSCRIBE)}
                        className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all duration-300 ${
                          mode === TranscriptionMode.TRANSCRIBE 
                            ? 'bg-white text-slate-900 shadow-md ring-1 ring-slate-200' 
                            : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        Verbatim Only
                      </button>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-200/50">
                    <AudioRecorder onAudioReady={processAudio} isProcessing={isProcessing} />
                    
                    <div className="mt-6">
                      <input
                        type="file"
                        id="file-upload"
                        className="hidden"
                        accept="audio/*"
                        onChange={handleFileUpload}
                        disabled={isProcessing}
                      />
                      <label
                        htmlFor="file-upload"
                        className="flex items-center justify-center gap-3 py-4 px-6 rounded-2xl border-2 border-dashed border-slate-300 text-sm font-bold text-slate-600 hover:bg-white hover:border-slate-400 hover:text-slate-900 cursor-pointer transition-all active:scale-95 shadow-sm group"
                      >
                        <svg className="w-5 h-5 text-slate-400 group-hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        Import Local Media
                      </label>
                    </div>
                  </div>
                </div>
              </section>

              <section className="bg-slate-900 p-8 rounded-[2rem] text-white shadow-2xl shadow-slate-900/20 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -mr-8 -mt-8 group-hover:scale-150 transition-transform duration-700"></div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-4">Neural Engine</h3>
                <p className="text-sm text-slate-300 leading-relaxed font-medium">
                  Optimized for Indian dialects and speaker variations. Identification happens automatically during the neural processing phase.
                </p>
              </section>
            </div>

            <div className="lg:col-span-8 flex flex-col gap-8">
              {isProcessing && (
                <div className="glass rounded-[2rem] p-16 shadow-2xl flex flex-col items-center justify-center text-center gap-8 animate-in zoom-in-95 duration-500">
                  <div className="relative">
                    <div className="w-20 h-20 border-[6px] border-slate-100 border-t-slate-900 rounded-full animate-spin"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <AnuvaadLogo className="w-8 h-8 opacity-50" isAnimating />
                    </div>
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-slate-800">Processing Audio</h2>
                    <p className="text-slate-500 mt-2 font-medium">Gemini is identifying linguistic signatures and transcribing dialogue...</p>
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-red-50 text-red-700 p-6 rounded-3xl border border-red-100 flex flex-col gap-4 animate-in slide-in-from-top-4 duration-300">
                  <div className="flex items-start gap-4">
                    <svg className="w-6 h-6 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div className="flex flex-col gap-1">
                      <p className="text-sm font-bold">Transcription Error</p>
                      <p className="text-sm opacity-90">{error}</p>
                    </div>
                  </div>
                  {lastBlob && (
                    <div className="flex justify-end">
                      <button
                        onClick={() => processAudio(lastBlob)}
                        className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-red-200 active:scale-95 flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                        Retry Processing
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-8">
                {history.length > 0 && (
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] ml-4">Transcription Sessions</h2>
                    <button 
                      onClick={handleClearAll}
                      className="text-[10px] font-black text-red-400 hover:text-red-600 uppercase tracking-widest transition-colors mr-4"
                    >
                      Clear All History
                    </button>
                  </div>
                )}
                {history.length > 0 ? (
                  history.map((record, index) => (
                    <div key={record.id} className="animate-in fade-in slide-in-from-bottom-12 duration-1000 fill-mode-both" style={{animationDelay: `${index * 0.15}s`}}>
                      <TranscriptionResult 
                        record={record} 
                        onTranslate={handleTranslateRecord}
                        onDelete={handleDeleteRecord}
                        onRemoveAudio={handleRemoveAudio}
                        onUpdateRecord={handleUpdateRecord}
                      />
                    </div>
                  ))
                ) : !isProcessing ? (
                  <div className="h-[500px] flex flex-col items-center justify-center text-slate-400 gap-10 border-2 border-dashed border-slate-200 rounded-[2.5rem] bg-white/30 backdrop-blur-sm group hover:border-slate-300 transition-all duration-500">
                    <div className="opacity-10 transform transition-all duration-700 group-hover:scale-125 group-hover:opacity-20 group-hover:rotate-12">
                      <AnuvaadLogo className="w-32 h-32" />
                    </div>
                    <div className="text-center px-8">
                      <p className="font-bold text-xl text-slate-400">Ready for your first session</p>
                      <p className="text-sm mt-2 opacity-60">Record or upload media to begin automatic identification and transcription</p>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </main>
        
        {showWelcome && (
          <div className="fixed bottom-10 left-1/2 -translate-x-1/2 glass px-8 py-4 rounded-full shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-10 fade-in duration-700 z-[100]">
             <AnuvaadLogo className="w-6 h-6" isAnimating />
             <span className="font-bold text-slate-800 tracking-tight">System Online. Welcome to Anuvaad.</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
