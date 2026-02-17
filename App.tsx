import React, { useState, useRef } from 'react';
import { AppState, AudioMetadata, StemType } from './types';
import { decodeAudioData, formatFileSize } from './utils/audioUtils';
import { ProcessingView } from './components/ProcessingView';
import { WaveformPlayer } from './components/WaveformPlayer';
import { UploadCloud, Music2, Mic2, Layers, Zap, ShieldCheck } from 'lucide-react';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [metadata, setMetadata] = useState<AudioMetadata | null>(null);
  const [activeStem, setActiveStem] = useState<StemType>('original');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate type
    const validTypes = ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/flac', 'audio/x-aiff'];
    if (!validTypes.includes(file.type) && !file.name.endsWith('.flac')) { // some browsers don't detect flac mime type well
      setErrorMsg("Unsupported file format. Please upload WAV, MP3, AIFF, or FLAC.");
      return;
    }

    if (file.size > 50 * 1024 * 1024) { // 50MB limit for demo
      setErrorMsg("File too large. Max 50MB for this demo.");
      return;
    }

    try {
      setAppState(AppState.UPLOADING);
      setErrorMsg(null);
      
      const arrayBuffer = await file.arrayBuffer();
      const decodedBuffer = await decodeAudioData(arrayBuffer);
      
      setAudioBuffer(decodedBuffer);
      setMetadata({
        name: file.name,
        size: file.size,
        duration: decodedBuffer.duration,
        sampleRate: decodedBuffer.sampleRate,
        channels: decodedBuffer.numberOfChannels,
        type: file.type.split('/')[1].toUpperCase() || 'AUDIO'
      });

      setAppState(AppState.PROCESSING);

    } catch (err) {
      console.error(err);
      setErrorMsg("Failed to decode audio file. It might be corrupt.");
      setAppState(AppState.IDLE);
    }
  };

  const handleProcessingComplete = () => {
    setAppState(AppState.COMPLETED);
    setActiveStem('vocals'); // Auto switch to vocals to impress user
  };

  const handleReset = () => {
    setAppState(AppState.IDLE);
    setAudioBuffer(null);
    setMetadata(null);
    setActiveStem('original');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Mock download - in real app this fetches the processed URL
  const handleDownload = () => {
    if (!metadata) return;
    const suffix = activeStem === 'original' ? '' : `_${activeStem}`;
    const filename = `${metadata.name.split('.')[0]}${suffix}.wav`;
    alert(`Downloading ${filename}... (Simulation: In production this would download the processed ${activeStem} stem)`);
  };

  return (
    <div className="min-h-screen bg-background text-zinc-100 selection:bg-primary/30">
      
      {/* Header */}
      <header className="border-b border-zinc-800 bg-surface/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={handleReset}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Layers className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight">SonicDivision <span className="text-primary">AI</span></span>
          </div>
          <div className="flex items-center space-x-6">
            <nav className="hidden md:flex space-x-6 text-sm font-medium text-zinc-400">
              <a href="#" className="hover:text-white transition-colors">Technology</a>
              <a href="#" className="hover:text-white transition-colors">Pricing</a>
              <a href="#" className="hover:text-white transition-colors">Docs</a>
            </nav>
            <button className="px-4 py-2 bg-white text-black text-sm font-semibold rounded-full hover:bg-zinc-200 transition-colors">
              Get API Key
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        
        {/* HERO SECTION (IDLE STATE) */}
        {appState === AppState.IDLE && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="space-y-4 max-w-2xl">
              <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-white">
                Isolate Vocals. <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-accent to-purple-400">
                  Perfect Fidelity.
                </span>
              </h1>
              <p className="text-xl text-zinc-400">
                Professional-grade source separation powered by next-gen neural networks. 
                Zero vocal bleed. Studio-ready stems.
              </p>
            </div>

            <div className="w-full max-w-xl">
              <label 
                className="flex flex-col items-center justify-center w-full h-64 border-2 border-zinc-700 border-dashed rounded-2xl cursor-pointer bg-surface/30 hover:bg-surface/60 hover:border-primary/50 transition-all duration-300 group"
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <UploadCloud className="w-8 h-8 text-zinc-400 group-hover:text-primary transition-colors" />
                  </div>
                  <p className="mb-2 text-lg text-zinc-300 font-medium">Click to upload or drag and drop</p>
                  <p className="text-sm text-zinc-500">WAV, FLAC, AIFF or MP3 (Max 50MB)</p>
                </div>
                <input 
                  ref={fileInputRef}
                  type="file" 
                  className="hidden" 
                  accept="audio/*"
                  onChange={handleFileUpload}
                />
              </label>
              {errorMsg && (
                <div className="mt-4 p-3 bg-red-900/20 border border-red-800 rounded-lg text-red-200 text-sm">
                  {errorMsg}
                </div>
              )}
            </div>

            <div className="flex items-center space-x-8 text-zinc-500 text-sm mt-8">
              <div className="flex items-center space-x-2">
                <Zap size={16} /> <span>GPU Accelerated</span>
              </div>
              <div className="flex items-center space-x-2">
                <ShieldCheck size={16} /> <span>Secure Processing</span>
              </div>
              <div className="flex items-center space-x-2">
                <Music2 size={16} /> <span>48kHz / 24-bit</span>
              </div>
            </div>
          </div>
        )}

        {/* PROCESSING STATE */}
        {(appState === AppState.UPLOADING || appState === AppState.PROCESSING) && (
           <div className="min-h-[60vh] flex flex-col items-center justify-center animate-in fade-in duration-500">
             <ProcessingView onComplete={handleProcessingComplete} />
           </div>
        )}

        {/* RESULTS STATE */}
        {appState === AppState.COMPLETED && audioBuffer && metadata && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
            
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">{metadata.name}</h2>
                <div className="flex items-center space-x-4 mt-2 text-sm text-zinc-400 font-mono">
                  <span>{metadata.type}</span>
                  <span>•</span>
                  <span>{formatFileSize(metadata.size)}</span>
                  <span>•</span>
                  <span>{metadata.sampleRate}Hz / {metadata.channels}ch</span>
                </div>
              </div>
              <button onClick={handleReset} className="text-sm text-zinc-400 hover:text-white underline">
                Process New File
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* STEM SELECTORS */}
              <div className="space-y-4">
                <div 
                  onClick={() => setActiveStem('vocals')}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${activeStem === 'vocals' ? 'bg-primary/10 border-primary shadow-lg shadow-primary/10' : 'bg-surface border-zinc-800 hover:border-zinc-700'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${activeStem === 'vocals' ? 'bg-primary text-white' : 'bg-zinc-800 text-zinc-400'}`}>
                        <Mic2 size={20} />
                      </div>
                      <div>
                        <h3 className={`font-semibold ${activeStem === 'vocals' ? 'text-primary' : 'text-zinc-300'}`}>Vocals</h3>
                        <p className="text-xs text-zinc-500">Voice Only</p>
                      </div>
                    </div>
                    {activeStem === 'vocals' && <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />}
                  </div>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Isolated vocal track with removed reverb tails, instrument bleed, and background noise. Studio clean.
                  </p>
                </div>

                <div 
                  onClick={() => setActiveStem('instrumental')}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${activeStem === 'instrumental' ? 'bg-indigo-500/10 border-indigo-500 shadow-lg shadow-indigo-500/10' : 'bg-surface border-zinc-800 hover:border-zinc-700'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${activeStem === 'instrumental' ? 'bg-indigo-500 text-white' : 'bg-zinc-800 text-zinc-400'}`}>
                        <Music2 size={20} />
                      </div>
                      <div>
                        <h3 className={`font-semibold ${activeStem === 'instrumental' ? 'text-indigo-400' : 'text-zinc-300'}`}>Instrumental</h3>
                        <p className="text-xs text-zinc-500">Backing Track</p>
                      </div>
                    </div>
                    {activeStem === 'instrumental' && <div className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />}
                  </div>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Complete instrumental mix with zero vocal artifacts. Preserves transients and stereo width.
                  </p>
                </div>

                <div 
                  onClick={() => setActiveStem('original')}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${activeStem === 'original' ? 'bg-zinc-700/30 border-zinc-500' : 'bg-surface border-zinc-800 hover:border-zinc-700'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                     <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${activeStem === 'original' ? 'bg-zinc-200 text-black' : 'bg-zinc-800 text-zinc-400'}`}>
                        <Layers size={20} />
                      </div>
                      <div>
                        <h3 className={`font-semibold ${activeStem === 'original' ? 'text-white' : 'text-zinc-300'}`}>Original Mix</h3>
                        <p className="text-xs text-zinc-500">Reference</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* MAIN PLAYER AREA */}
              <div className="md:col-span-2 space-y-6">
                <div className="bg-surface rounded-2xl p-6 border border-zinc-800">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-medium text-white flex items-center">
                      <span className="w-2 h-2 rounded-full bg-red-500 mr-2 animate-pulse"></span>
                      Preview: <span className="text-zinc-400 ml-2 capitalize">{activeStem}</span>
                    </h3>
                    <div className="flex space-x-2">
                      <span className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-500 font-mono">Loudness: -14 LUFS</span>
                      <span className="px-2 py-1 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-500 font-mono">Key: Cm (Est)</span>
                    </div>
                  </div>

                  <WaveformPlayer 
                    audioBuffer={audioBuffer} 
                    activeStem={activeStem}
                    onDownload={handleDownload}
                    color={activeStem === 'vocals' ? '#6366f1' : activeStem === 'instrumental' ? '#6366f1' : '#a1a1aa'}
                  />
                  
                  <div className="mt-6 p-4 bg-zinc-900/50 rounded-lg border border-zinc-800/50 text-sm text-zinc-400">
                    <p>
                      <span className="text-primary font-bold">Note:</span> This is a client-side demo. 
                      The "separation" effect you hear when switching stems is a real-time EQ simulation (High/Low pass filters) applied to your original file via the Web Audio API to demonstrate the UX. 
                      In the production version, this would play the actual AI-generated WAV files.
                    </p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        )}
      </main>
      
      <footer className="border-t border-zinc-900 mt-12 py-8 text-center text-zinc-600 text-sm">
        <p>© 2024 SonicDivision AI. All rights reserved.</p>
        <p className="mt-2 text-xs">High-Resolution Audio Source Separation</p>
      </footer>
    </div>
  );
};

export default App;