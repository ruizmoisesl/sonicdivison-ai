import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Play, Pause, Volume2, VolumeX, Download } from 'lucide-react';
import { formatTime, getWaveformData } from '../utils/audioUtils';
import { StemType } from '../types';

interface WaveformPlayerProps {
  audioBuffer: AudioBuffer | null;
  activeStem: StemType;
  onDownload: () => void;
  color: string;
}

export const WaveformPlayer: React.FC<WaveformPlayerProps> = ({ 
  audioBuffer, 
  activeStem,
  onDownload,
  color
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Audio playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  // Web Audio API refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const filterNodeRef = useRef<BiquadFilterNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const pauseTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);

  // Initialize Waveform Data
  const [waveformData, setWaveformData] = useState<number[]>([]);

  useEffect(() => {
    if (audioBuffer) {
      setDuration(audioBuffer.duration);
      setWaveformData(getWaveformData(audioBuffer, 200));
      setCurrentTime(0);
      pauseTimeRef.current = 0;
      if (isPlaying) stopAudio();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBuffer]);

  // Handle Stem Switching (Simulated via EQ)
  useEffect(() => {
    if (filterNodeRef.current && audioContextRef.current) {
        // This is a simulation of "separation" for the frontend preview using Filters
        // In a real app, we would load a different AudioBuffer (the actual processed file)
        const ctx = audioContextRef.current;
        const now = ctx.currentTime;
        
        if (activeStem === 'vocals') {
            filterNodeRef.current.type = 'highpass';
            filterNodeRef.current.frequency.setValueAtTime(300, now);
            filterNodeRef.current.Q.setValueAtTime(1, now);
        } else if (activeStem === 'instrumental') {
            filterNodeRef.current.type = 'lowpass';
            filterNodeRef.current.frequency.setValueAtTime(2000, now); // Dampen vocals
            filterNodeRef.current.Q.setValueAtTime(0.5, now);
        } else {
            // Original - flat response
            filterNodeRef.current.type = 'allpass';
        }
    }
  }, [activeStem]);

  const drawWaveform = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || waveformData.length === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const padding = 20;

    ctx.clearRect(0, 0, width, height);
    
    // Draw center line
    ctx.beginPath();
    ctx.strokeStyle = '#27272a';
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    // Draw waveform
    ctx.beginPath();
    const barWidth = width / waveformData.length;
    const gap = 1;

    // Gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, `${color}33`); // Transparent version

    ctx.fillStyle = gradient;

    waveformData.forEach((amp, index) => {
        const x = index * barWidth;
        // Amplify for visualization
        const barHeight = Math.max(2, amp * (height - padding * 2)); 
        const y = (height - barHeight) / 2;
        
        // Only fill if previously played (progress style) or just fill all?
        // Let's fill all but change opacity for unplayed
        
        const progress = currentTime / duration;
        const isPlayed = index / waveformData.length < progress;
        
        ctx.fillStyle = isPlayed ? color : '#3f3f46';
        
        ctx.fillRect(x, y, barWidth - gap, barHeight);
    });
  }, [waveformData, color, currentTime, duration]);

  useEffect(() => {
    drawWaveform();
  }, [drawWaveform]);

  // Audio Control Logic
  const initAudioContext = () => {
    if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  };

  const playAudio = async () => {
    initAudioContext();
    const ctx = audioContextRef.current!;
    if (ctx.state === 'suspended') await ctx.resume();

    if (!audioBuffer) return;

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;

    const gainNode = ctx.createGain();
    const filterNode = ctx.createBiquadFilter();

    // Setup initial filter state based on active stem
    if (activeStem === 'vocals') {
        filterNode.type = 'highpass';
        filterNode.frequency.value = 300;
    } else if (activeStem === 'instrumental') {
        filterNode.type = 'lowpass';
        filterNode.frequency.value = 2000;
    } else {
        filterNode.type = 'allpass';
    }

    gainNode.gain.value = isMuted ? 0 : volume;

    source.connect(filterNode);
    filterNode.connect(gainNode);
    gainNode.connect(ctx.destination);

    // Start playback
    // Handle pause resume
    const offset = pauseTimeRef.current % audioBuffer.duration;
    source.start(0, offset);
    
    startTimeRef.current = ctx.currentTime - offset;

    sourceNodeRef.current = source;
    gainNodeRef.current = gainNode;
    filterNodeRef.current = filterNode;

    source.onended = () => {
        if (Math.abs(ctx.currentTime - startTimeRef.current - audioBuffer.duration) < 0.1) {
             setIsPlaying(false);
             pauseTimeRef.current = 0;
             setCurrentTime(0);
        }
    };

    setIsPlaying(true);
    requestAnimationFrame(updateProgress);
  };

  const updateProgress = () => {
      if (!audioContextRef.current || !isPlaying || !sourceNodeRef.current) return;
      
      const ctx = audioContextRef.current;
      const elapsed = ctx.currentTime - startTimeRef.current;
      
      if (elapsed > duration) {
          setIsPlaying(false);
          setCurrentTime(0);
          pauseTimeRef.current = 0;
          return;
      }

      setCurrentTime(elapsed);
      animationFrameRef.current = requestAnimationFrame(updateProgress);
  };

  const pauseAudio = () => {
      if (sourceNodeRef.current && audioContextRef.current) {
          sourceNodeRef.current.stop();
          sourceNodeRef.current.disconnect();
          pauseTimeRef.current = audioContextRef.current.currentTime - startTimeRef.current;
          setIsPlaying(false);
          if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      }
  };

  const stopAudio = () => {
      if (sourceNodeRef.current) {
          sourceNodeRef.current.stop();
      }
      setIsPlaying(false);
      setCurrentTime(0);
      pauseTimeRef.current = 0;
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
      if (!containerRef.current || !duration) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percent = Math.min(Math.max(0, x / rect.width), 1);
      const newTime = percent * duration;
      
      setCurrentTime(newTime);
      pauseTimeRef.current = newTime;

      if (isPlaying) {
          pauseAudio();
          playAudio(); // Restart at new time
      }
  };

  const toggleMute = () => {
      const newMuted = !isMuted;
      setIsMuted(newMuted);
      if (gainNodeRef.current) {
          gainNodeRef.current.gain.value = newMuted ? 0 : volume;
      }
  };

  // Cleanup
  useEffect(() => {
      return () => {
          if (sourceNodeRef.current) sourceNodeRef.current.stop();
          if (audioContextRef.current) audioContextRef.current.close();
          if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      };
  }, []);

  return (
    <div className="bg-zinc-900/50 rounded-xl p-4 border border-zinc-800">
        {/* Waveform Canvas */}
        <div 
            ref={containerRef}
            className="relative h-32 w-full cursor-pointer group mb-4"
            onClick={handleSeek}
        >
            <canvas 
                ref={canvasRef}
                width={800}
                height={128}
                className="w-full h-full rounded bg-zinc-950/50"
            />
            {/* Hover line */}
            <div className="absolute top-0 bottom-0 w-px bg-white opacity-0 group-hover:opacity-50 pointer-events-none transition-opacity" />
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
                <button 
                    onClick={isPlaying ? pauseAudio : playAudio}
                    className="p-3 bg-white text-black rounded-full hover:bg-zinc-200 transition-colors shadow-lg shadow-white/10"
                >
                    {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5"/>}
                </button>

                <div className="font-mono text-sm text-zinc-400 tabular-nums">
                    {formatTime(currentTime)} <span className="text-zinc-600">/</span> {formatTime(duration)}
                </div>
            </div>

            <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-2 group">
                    <button onClick={toggleMute} className="text-zinc-400 hover:text-white transition-colors">
                        {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                    </button>
                    <input 
                        type="range" 
                        min="0" 
                        max="1" 
                        step="0.01"
                        value={isMuted ? 0 : volume}
                        onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setVolume(val);
                            setIsMuted(val === 0);
                            if (gainNodeRef.current) gainNodeRef.current.gain.value = val;
                        }}
                        className="w-24 h-1 bg-zinc-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
                    />
                </div>

                <button 
                    onClick={onDownload}
                    className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all border border-zinc-700"
                >
                    <Download size={16} />
                    <span className="text-xs font-medium uppercase tracking-wider">Export {activeStem === 'original' ? 'Mix' : activeStem}</span>
                </button>
            </div>
        </div>
    </div>
  );
};