import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Image as ImageIcon, Wand2, Download, Loader2, X, RefreshCw, LayoutGrid, Square } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface GeneratedImage {
  prompt: string;
  url: string;
}

export default function App() {
  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [referenceImages, setReferenceImages] = useState<string[]>([]);
  const [prompts, setPrompts] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      if (referenceImages.length + files.length > 4) {
        setError('Maximum 4 reference images allowed');
        return;
      }

      files.forEach(file => {
        if (file.size > 5 * 1024 * 1024) {
          setError(`Image ${file.name} is too large (max 5MB)`);
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          setReferenceImages(prev => [...prev, reader.result as string]);
          setError(null);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeReference = (index: number) => {
    setReferenceImages(prev => prev.filter((_, i) => i !== index));
  };

  const generate = async () => {
    if (referenceImages.length === 0) {
      setError('Please upload at least one reference image');
      return;
    }
    if (!prompts.trim()) {
      setError('Please enter at least one prompt');
      return;
    }

    setIsGenerating(true);
    setError(null);

    const promptList = mode === 'single' 
      ? [prompts.split('\n')[0]] 
      : prompts.split('\n').filter(p => p.trim() !== '');

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceImages,
          prompts: promptList,
          consistencyStrength: 0.75
        }),
      });

      const data = await response.json();
      if (data.success) {
        setResults(prev => [...data.images, ...prev]);
      } else {
        setError(data.error || 'Generation failed');
      }
    } catch (err) {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadImage = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `character-${filename.slice(0, 20)}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (e) {
      window.open(url, '_blank');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-purple-500/30">
      {/* Background Glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-purple-900/20 blur-[120px] rounded-full" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-blue-900/20 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-12 lg:py-20">
        {/* Header */}
        <header className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm font-medium mb-4"
          >
            <Wand2 size={14} />
            <span>AI Character Consistency</span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl lg:text-7xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-400 mb-6"
          >
            PersonaGen
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-slate-400 text-lg max-w-2xl mx-auto"
          >
            Generate consistent characters across any scenario. Upload once, prompt forever.
          </motion.p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls Panel */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-6 lg:p-8 shadow-2xl">
              {/* Mode Toggle */}
              <div className="flex p-1 bg-slate-800/50 rounded-2xl mb-8">
                <button
                  onClick={() => setMode('single')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                    mode === 'single' ? "bg-white text-slate-950 shadow-lg" : "text-slate-400 hover:text-white"
                  )}
                >
                  <Square size={16} />
                  Single Mode
                </button>
                <button
                  onClick={() => setMode('batch')}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                    mode === 'batch' ? "bg-white text-slate-950 shadow-lg" : "text-slate-400 hover:text-white"
                  )}
                >
                  <LayoutGrid size={16} />
                  Batch Mode
                </button>
              </div>

              {/* Upload Area */}
              <div className="space-y-4 mb-8">
                <div className="flex justify-between items-end ml-1">
                  <label className="block text-sm font-medium text-slate-300">Reference Character Images</label>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider">{referenceImages.length}/4 Images</span>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  {referenceImages.map((img, idx) => (
                    <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden border border-white/10 group">
                      <img src={img} alt={`Ref ${idx}`} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button 
                          onClick={() => removeReference(idx)}
                          className="p-1.5 bg-red-500/80 hover:bg-red-500 rounded-full text-white transition-colors"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                  
                  {referenceImages.length < 4 && (
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className={cn(
                        "group relative aspect-square border-2 border-dashed border-slate-700 hover:border-purple-500/50 rounded-2xl flex flex-col items-center justify-center gap-2 cursor-pointer transition-all duration-300 bg-slate-800/30 hover:bg-slate-800/50",
                        referenceImages.length === 0 && "col-span-2 h-48"
                      )}
                    >
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <Upload size={18} className="text-slate-400 group-hover:text-purple-400" />
                      </div>
                      <div className="text-center">
                        <p className="text-slate-300 text-xs font-medium">Add Image</p>
                      </div>
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleImageUpload} 
                        className="hidden" 
                        accept="image/*"
                        multiple
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Prompt Input */}
              <div className="space-y-4 mb-8">
                <label className="block text-sm font-medium text-slate-300 ml-1">
                  {mode === 'single' ? 'Prompt' : 'Prompts (one per line)'}
                </label>
                <textarea
                  value={prompts}
                  onChange={(e) => setPrompts(e.target.value)}
                  placeholder={mode === 'single' ? "e.g. character running in a neon city..." : "character eating ramen\ncharacter in space suit\ncharacter as a wizard"}
                  className="w-full h-32 bg-slate-800/50 border border-slate-700 rounded-2xl p-4 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all resize-none"
                />
              </div>

              {error && (
                <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-2">
                  <X size={16} />
                  {error}
                </div>
              )}

              <button
                onClick={generate}
                disabled={isGenerating || referenceImages.length === 0 || !prompts.trim()}
                className={cn(
                  "w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-all duration-300",
                  isGenerating 
                    ? "bg-slate-800 text-slate-400 cursor-not-allowed"
                    : "bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white shadow-lg shadow-purple-500/20 active:scale-[0.98]"
                )}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Wand2 size={20} />
                    {mode === 'single' ? 'Generate Single' : 'Generate All'}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between mb-6 px-2">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <ImageIcon size={20} className="text-purple-400" />
                Generated Results
              </h2>
              {results.length > 0 && (
                <button 
                  onClick={() => setResults([])}
                  className="text-sm text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1"
                >
                  <RefreshCw size={14} />
                  Clear Gallery
                </button>
              )}
            </div>

            {results.length === 0 && !isGenerating ? (
              <div className="h-[500px] border-2 border-dashed border-slate-800 rounded-3xl flex flex-col items-center justify-center text-slate-500 gap-4">
                <div className="p-4 bg-slate-900 rounded-full border border-slate-800">
                  <ImageIcon size={32} />
                </div>
                <p>No images generated yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <AnimatePresence>
                  {isGenerating && mode === 'batch' && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="aspect-square bg-slate-900 border border-white/5 rounded-3xl flex flex-col items-center justify-center gap-4"
                    >
                      <Loader2 className="animate-spin text-purple-500" size={32} />
                      <p className="text-slate-400 text-sm animate-pulse">Creating magic...</p>
                    </motion.div>
                  )}
                  {results.map((img, idx) => (
                    <motion.div
                      key={img.url + idx}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      className="group relative aspect-square bg-slate-900 rounded-3xl overflow-hidden border border-white/5"
                    >
                      <img 
                        src={img.url} 
                        alt={img.prompt} 
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                        <p className="text-sm text-white/90 line-clamp-2 mb-4 font-medium">{img.prompt}</p>
                        <button
                          onClick={() => downloadImage(img.url, img.prompt)}
                          className="w-full py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all"
                        >
                          <Download size={16} />
                          Download
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
