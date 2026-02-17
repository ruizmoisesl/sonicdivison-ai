import React, { useEffect, useState } from 'react';
import { ProcessingStep } from '../types';
import { Loader2, CheckCircle2, Circle } from 'lucide-react';

interface ProcessingViewProps {
  onComplete: () => void;
}

const STEPS: ProcessingStep[] = [
  { id: 'upload', label: 'Ingesting Audio & Normalization', status: 'pending' },
  { id: 'analysis', label: 'Spectral Analysis & Feature Extraction', status: 'pending' },
  { id: 'separation', label: 'Deep Learning Source Separation (Transformer)', status: 'pending' },
  { id: 'artifact', label: 'Artifact Removal & Phase Reconstruction', status: 'pending' },
  { id: 'mastering', label: 'Stem Mastering & Export', status: 'pending' },
];

export const ProcessingView: React.FC<ProcessingViewProps> = ({ onComplete }) => {
  const [steps, setSteps] = useState<ProcessingStep[]>(STEPS);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Simulate the processing pipeline
    let mounted = true;
    
    const runSteps = async () => {
      for (let i = 0; i < STEPS.length; i++) {
        if (!mounted) return;

        // Set current to active
        setSteps(prev => prev.map((s, idx) => 
          idx === i ? { ...s, status: 'active' } : s
        ));
        setCurrentStepIndex(i);

        // Simulate processing time varies per step
        const duration = 1500 + Math.random() * 1000; 
        
        // Progress bar animation for this step
        const interval = 50;
        const stepsCount = duration / interval;
        
        for(let j = 0; j <= stepsCount; j++) {
           await new Promise(r => setTimeout(r, interval));
           if (!mounted) return;
           setProgress(((i * stepsCount + j) / (STEPS.length * stepsCount)) * 100);
        }

        // Set current to completed
        setSteps(prev => prev.map((s, idx) => 
          idx === i ? { ...s, status: 'completed' } : s
        ));
      }
      
      if (mounted) {
        setTimeout(onComplete, 500);
      }
    };

    runSteps();

    return () => { mounted = false; };
  }, [onComplete]);

  return (
    <div className="w-full max-w-2xl mx-auto p-8 bg-surface rounded-2xl border border-zinc-800 shadow-2xl">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-white mb-2">Processing Audio</h2>
        <p className="text-zinc-400">Our AI is separating your track into high-fidelity stems.</p>
      </div>

      <div className="relative mb-10 h-2 bg-zinc-800 rounded-full overflow-hidden">
        <div 
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary to-accent transition-all duration-100 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="space-y-4">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center gap-4 group">
            <div className="flex-shrink-0">
              {step.status === 'completed' ? (
                <CheckCircle2 className="w-6 h-6 text-success" />
              ) : step.status === 'active' ? (
                <Loader2 className="w-6 h-6 text-primary animate-spin" />
              ) : (
                <Circle className="w-6 h-6 text-zinc-700" />
              )}
            </div>
            <div className={`flex-grow font-mono text-sm ${
              step.status === 'active' ? 'text-white font-semibold' : 
              step.status === 'completed' ? 'text-zinc-300' : 'text-zinc-600'
            }`}>
              {step.label}
            </div>
            {step.status === 'active' && (
              <span className="text-xs text-primary animate-pulse">Processing...</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};