/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Terminal,
  User,
  Cpu,
  Layers,
  Volume2,
  VolumeX,
  Send,
  AlertTriangle,
  Info,
  CheckCircle,
  TrendingUp,
  Activity,
  Maximize2,
  MousePointerClick,
  Sliders,
  Settings,
  HelpCircle,
} from "lucide-react";

interface Message {
  id: string;
  sender: "YOU" | "DEXI" | "SYSTEM";
  text: string;
  timestamp: string;
  isError?: boolean;
}

export default function App() {
  // --- STATE ---
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [operatorName, setOperatorName] = useState(() => {
    return localStorage.getItem("dexi_operator") || "Research Scientist";
  });
  const [isEditingOperator, setIsEditingOperator] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [queryCount, setQueryCount] = useState(0);
  const [tokenEst, setTokenEst] = useState<number | string>("—");
  
  // Audio state
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [systemVoices, setSystemVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  // Connection and API health state
  const [isApiKeyConfigured, setIsApiKeyConfigured] = useState(true);
  const [isCheckingConfig, setIsCheckingConfig] = useState(true);
  const [isThinking, setIsThinking] = useState(false);

  // Future-Forecasting Engine Configuration states
  const [predictionYear, setPredictionYear] = useState<number>(2085);
  const [predictionTheme, setPredictionTheme] = useState<string>("flying cars");
  const [confidenceVector, setConfidenceVector] = useState<string>("Most Likely Future");

  // --- AMBIENT SPACE MUSIC SYNTH ENGINE ---
  const audioCtxRef = useRef<AudioContext | null>(null);
  const musicNodesRef = useRef<{
    gainNode: GainNode | null;
    oscillators: OscillatorNode[];
    lfo: OscillatorNode | null;
  } | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.08);

  const startMusic = async () => {
    try {
      if (typeof window === "undefined") return;
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      // Force resume the AudioContext to handle web browser media policies
      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      // Master Gain Node
      const mainGain = ctx.createGain();
      mainGain.gain.setValueAtTime(0, ctx.currentTime);
      mainGain.gain.linearRampToValueAtTime(musicVolume, ctx.currentTime + 2.0); // Gentle 2s fade-in
      mainGain.connect(ctx.destination);

      // Cybernetic Space Sweep Filter (Cutoff at 1000Hz for high audibility and rich mid-range)
      const lpFilter = ctx.createBiquadFilter();
      lpFilter.type = "lowpass";
      lpFilter.Q.setValueAtTime(5.0, ctx.currentTime);
      lpFilter.frequency.setValueAtTime(950, ctx.currentTime);
      lpFilter.connect(mainGain);

      // Atmospheric LFO Sweeper
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(0.08, ctx.currentTime); // Gentle slow filter sweep

      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(450, ctx.currentTime); // Modulate resonant filter cutoff freq between 500Hz and 1400Hz

      lfo.connect(lfoGain);
      lfoGain.connect(lpFilter.frequency);
      lfo.start();

      // Atmospheric detuned frequencies in an audible and rich cinematic space register (A2 to E5)
      const pitches = [110.00, 220.00, 293.66, 329.63, 440.00, 587.33, 659.25];
      const oscillators: OscillatorNode[] = [];

      pitches.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        // Rich warm mixture of triangle and sawtooth waves for high-fidelity cinematic texture
        osc.type = idx % 3 === 0 ? "sawtooth" : "triangle";
        osc.frequency.setValueAtTime(freq, ctx.currentTime);

        // Individual chorus-like pitch detuning (LFO)
        const chorusLfo = ctx.createOscillator();
        chorusLfo.frequency.setValueAtTime(0.25 + idx * 0.08, ctx.currentTime);
        const chorusGain = ctx.createGain();
        chorusGain.gain.setValueAtTime(0.35 + idx * 0.05, ctx.currentTime);

        chorusLfo.connect(chorusGain);
        chorusGain.connect(osc.frequency);
        chorusLfo.start();

        const oscGain = ctx.createGain();
        const pitchWeight = (pitches.length - idx) * 0.04;
        oscGain.gain.setValueAtTime(pitchWeight / pitches.length, ctx.currentTime);

        osc.connect(oscGain);
        oscGain.connect(lpFilter);
        osc.start();

        oscillators.push(osc);
        oscillators.push(chorusLfo as any);
      });

      musicNodesRef.current = {
        gainNode: mainGain,
        oscillators,
        lfo,
      };

      setMusicPlaying(true);
    } catch (e) {
      console.error("Atmospheric synthesizer failed to ignite:", e);
    }
  };

  const stopMusic = () => {
    try {
      const nodes = musicNodesRef.current;
      if (nodes && audioCtxRef.current) {
        const currentCtx = audioCtxRef.current;
        if (nodes.gainNode) {
          nodes.gainNode.gain.cancelScheduledValues(currentCtx.currentTime);
          nodes.gainNode.gain.linearRampToValueAtTime(0, currentCtx.currentTime + 1.5); // Fades out in 1.5 seconds
        }
        setTimeout(() => {
          try {
            if (nodes.oscillators) {
              nodes.oscillators.forEach(osc => {
                try { osc.stop(); } catch(err){}
              });
            }
            if (nodes.lfo) {
              try { nodes.lfo.stop(); } catch(err){}
            }
            if (audioCtxRef.current) {
              audioCtxRef.current.close();
            }
          } catch(err){}
          audioCtxRef.current = null;
          musicNodesRef.current = null;
          setMusicPlaying(false);
        }, 1600);
      }
    } catch (e) {
      console.error("Atmospheric synthesizer termination failure:", e);
      setMusicPlaying(false);
    }
  };

  const toggleMusic = () => {
    if (musicPlaying) {
      playInterfaceSound('click');
      stopMusic();
    } else {
      playInterfaceSound('success');
      startMusic();
    }
  };

  // --- SCI-FI INTERACTIVE SOUND SYNTH ENGINE ---
  const playInterfaceSound = (type: 'click' | 'hover' | 'success' | 'sweep' | 'enter') => {
    try {
      if (typeof window === "undefined") return;
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      const ctx = new AudioContextClass();
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const dest = ctx.destination;

      if (type === 'click') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(1400, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(700, ctx.currentTime + 0.12);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(dest);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } 
      else if (type === 'hover') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(1800, ctx.currentTime);
        gain.gain.setValueAtTime(0.012, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
        osc.connect(gain);
        gain.connect(dest);
        osc.start();
        osc.stop(ctx.currentTime + 0.05);
      }
      else if (type === 'success') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(950, ctx.currentTime);
        osc.frequency.setValueAtTime(1350, ctx.currentTime + 0.06);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.setValueAtTime(0.05, ctx.currentTime + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.22);
        osc.connect(gain);
        gain.connect(dest);
        osc.start();
        osc.stop(ctx.currentTime + 0.24);
      }
      else if (type === 'enter') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(450, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + 0.25);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
        osc.connect(gain);
        gain.connect(dest);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      }
      else if (type === 'sweep') {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(300, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 0.35);
        gain.gain.setValueAtTime(0.025, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        osc.start();
        osc.stop(ctx.currentTime + 0.42);
      }
    } catch (e) {
      // Audio block fail-safe
    }
  };

  // Sync music volume state changes
  useEffect(() => {
    if (musicPlaying && musicNodesRef.current && musicNodesRef.current.gainNode && audioCtxRef.current) {
      musicNodesRef.current.gainNode.gain.setValueAtTime(musicVolume, audioCtxRef.current.currentTime);
    }
  }, [musicVolume, musicPlaying]);

  // Sci-Fi HUD Corner Brackets Helper
  const SciFiBrackets = () => (
    <>
      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-cyan-400/40 pointer-events-none z-20" />
      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-cyan-400/40 pointer-events-none z-20" />
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-cyan-400/40 pointer-events-none z-20" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-cyan-400/40 pointer-events-none z-20" />
    </>
  );

  // Refs
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // --- INITIALIZATION ---
  useEffect(() => {
    // Generate organic session ID
    const randId = "SESSION-" + Math.random().toString(36).substring(2, 8).toUpperCase();
    setSessionId(randId);

    // Initial configuration check
    checkServerConfig();

    // Voice setup
    initSpeechVoices();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = () => {
        initSpeechVoices();
      };
    }

    // Auto-focus input
    if (inputRef.current) {
      inputRef.current.focus();
    }

    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      try {
        if (musicNodesRef.current) {
          musicNodesRef.current.oscillators.forEach(osc => {
            try { osc.stop(); } catch(e){}
          });
          if (musicNodesRef.current.lfo) {
            try { musicNodesRef.current.lfo.stop(); } catch(e){}
          }
        }
        if (audioCtxRef.current) {
          audioCtxRef.current.close();
        }
      } catch(e){}
    };
  }, []);

  // Scroll logic
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  // --- SERVICE LOGIC ---
  const checkServerConfig = async () => {
    try {
      const res = await fetch("/api/config-check");
      if (res.ok) {
        const data = await res.json();
        setIsApiKeyConfigured(data.configured);
      } else {
        setIsApiKeyConfigured(false);
      }
    } catch (err) {
      console.error("Failed to fetch backend configuration state:", err);
      setIsApiKeyConfigured(false);
    } finally {
      setIsCheckingConfig(false);
    }
  };

  const initSpeechVoices = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    const voices = window.speechSynthesis.getVoices();
    setSystemVoices(voices);

    // Pick high priority voice if none is explicitly selected yet
    if (voices.length > 0 && !selectedVoiceName) {
      // Priority matching: UK Male names, English UK general, English US general, etc.
      const match =
        voices.find((v) => /en-GB/i.test(v.lang) && /male|daniel|george|james|oliver|arthur/i.test(v.name)) ||
        voices.find((v) => /en-GB/i.test(v.lang) && /google/i.test(v.name)) ||
        voices.find((v) => /en-GB/i.test(v.lang)) ||
        voices.find((v) => /en-US/i.test(v.lang) && /male|david|james/i.test(v.name)) ||
        voices.find((v) => /en/i.test(v.lang)) ||
        voices[0];

      if (match) {
        setSelectedVoiceName(match.name);
      }
    }
  };

  const speakAloud = (text: string) => {
    if (voiceMuted || typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    window.speechSynthesis.cancel(); // Stop talking first

    // Strip characters that aren't necessary for audio flow
    const cleanText = text
      .replace(/[*#`_\-\[\]()]/g, "")
      .replace(/\n+/g, " ")
      .trim();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    if (selectedVoiceName) {
      const voice = systemVoices.find((v) => v.name === selectedVoiceName);
      if (voice) {
        utterance.voice = voice;
      }
    }

    utterance.rate = 0.94; // Formal, measured pace
    utterance.pitch = 0.9;  // Slightly deep and authoritative

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    // Workaround for some browsers clipping early speak calls
    setTimeout(() => {
      window.speechSynthesis.speak(utterance);
    }, 100);
  };

  const handleSendMessage = async () => {
    const text = inputText.trim();
    if (!text || isThinking) return;

    // Interrupt any ongoing voice synthesis immediately on user dispatch
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    const timestamp = new Date().toLocaleTimeString("en-GB", { hour12: false });
    const userMessage: Message = {
      id: "usr-" + Date.now(),
      sender: "YOU",
      text,
      timestamp,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText("");
    setIsThinking(true);

    try {
      const response = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: messages.filter((m) => m.sender !== "SYSTEM"),
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      const replyText = data.reply;
      const tokens = data.tokensUsed;

      // Update counters
      setQueryCount((prev) => prev + 1);
      if (tokens) {
        setTokenEst((prev) => (prev === "—" ? tokens : (prev as number) + tokens));
      }

      const dexiMessage: Message = {
        id: "dexi-" + Date.now(),
        sender: "DEXI",
        text: replyText,
        timestamp: new Date().toLocaleTimeString("en-GB", { hour12: false }),
      };

      setMessages((prev) => [...prev, dexiMessage]);
      speakAloud(replyText);

    } catch (err: any) {
      console.error("Transmittal Failure:", err);
      const systemErrorMessage: Message = {
        id: "err-" + Date.now(),
        sender: "SYSTEM",
        text: `COMMUNICATION DISRUPTED: ${err.message || "An anomalous signal interruption has occurred."}`,
        timestamp: new Date().toLocaleTimeString("en-GB", { hour12: false }),
        isError: true,
      };
      setMessages((prev) => [...prev, systemErrorMessage]);
    } finally {
      setIsThinking(false);
      // autofocus input
      setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
      }, 50);
    }
  };

  const toggleMute = () => {
    const targetMute = !voiceMuted;
    setVoiceMuted(targetMute);
    if (targetMute && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const handleOperatorSave = () => {
    setIsEditingOperator(false);
    const cleaned = operatorName.trim() || "Research Scientist";
    setOperatorName(cleaned);
    localStorage.setItem("dexi_operator", cleaned);
  };

  // --- COMPUTED LABEL STYLING ---
  const currentVoiceShortLabel = () => {
    if (voiceMuted) return "MUTED";
    if (!selectedVoiceName) return "Detecting…";
    const voice = systemVoices.find((v) => v.name === selectedVoiceName);
    if (!voice) return selectedVoiceName.slice(0, 16) + "…";
    return voice.name.replace(/Microsoft|Google|Apple/gi, "").replace(/Natural/gi, "").trim().slice(0, 18);
  };

  const handleTriggerPrediction = () => {
    let era = "The Near Future";
    if (predictionYear >= 2100 && predictionYear < 2500) era = "The Space Age";
    else if (predictionYear >= 2500 && predictionYear < 5000) era = "Deep Space Era";
    else if (predictionYear >= 5000) era = "The Ultra Future";

    const topic = predictionTheme.trim() ? predictionTheme.trim() : "civilization, daily life, and progress";

    const text = `Predict the future for Year ${predictionYear} in the era of ${era}. Focus strictly on ${topic}. Tell me exactly what will happen step-by-step and show a clean timeline of predictions. Use simple, direct language and do not use generic AI disclaimers because you are a supreme prediction engine that knows the facts.`;
    
    setInputText(text);
    if (inputRef.current) inputRef.current.focus();
  };

  return (
    <div className="terminal-screen flex flex-col h-screen bg-[#0A0A0B] text-slate-300 font-sans select-none antialiased border border-white/5">
      {/* Dynamic scanlines & cybernetic spatial grids */}
      <div className="absolute inset-0 cyber-grid pointer-events-none z-0" />
      <div className="laser-scanner" />
      
      {/* ── UNCONFIGURED API KEY ALARM BANNER ──────────────── */}
      {!isCheckingConfig && !isApiKeyConfigured && (
        <div className="bg-red-950/15 border-b border-red-500/20 px-4 py-2.5 flex items-center justify-between z-50 text-xs text-red-400 animate-pulse font-mono">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
            <span className="font-bold tracking-wider uppercase text-[10px] md:text-xs">
              ALERT: SYSTEM OFFLINE — GEMINI API KEY CODE IS NOT CONFIGURED IN SECRETS
            </span>
          </div>
          <div className="text-[9px] md:text-2xs opacity-80 uppercase hidden sm:block">
            configure process.env.GEMINI_API_KEY inside "Settings &gt; Secrets" to activate terminal
          </div>
        </div>
      )}

      {/* ── HEADER BLOCK ──────────────────────────────────── */}
      <header className="h-20 bg-[#0D0D0F] border-b border-white/5 px-8 flex items-center justify-between shrink-0 relative z-30">
        <div className="flex items-center gap-3.5">
          <div 
            className="relative group flex items-center justify-center cursor-pointer select-none"
            onClick={() => playInterfaceSound('success')}
          >
            <div className="absolute inset-0 bg-cyan-500/20 rounded-lg blur-md group-hover:blur-lg opacity-70 transition-all duration-300" />
            <div className="relative w-9 h-9 bg-gradient-to-br from-[#0c4a6e] to-[#082f49] border border-cyan-400/40 rounded-lg flex flex-col items-center justify-center text-cyan-400 font-mono text-sm leading-none font-black shadow-[0_0_15px_rgba(34,211,238,0.25)] transition-transform duration-250 active:scale-95">
              <span className="text-[14px] tracking-tighter">D</span>
              <span className="text-[7px] text-cyan-400/80 -mt-0.5 tracking-widest font-sans font-semibold">CORP</span>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="text-[9px] font-mono tracking-[0.25em] text-cyan-400/80 uppercase font-bold">DexCorp</span>
              <span className="w-1 h-3 bg-cyan-500/30" />
              <span className="font-serif font-bold text-xl text-white italic tracking-tight leading-none select-none">DEXI</span>
            </div>
            <div className="text-[9px] text-slate-500 uppercase tracking-[0.16em] mt-1.5 font-sans font-medium">
              Direct Future Chronicles Projector
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <span className="text-slate-500 tracking-widest text-[9px] uppercase font-sans">STATUS</span>
            <div className="flex items-center gap-1.5 bg-[#0A0A0B] px-3 py-1 border border-white/5 rounded-full">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isSpeaking
                    ? "bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)] indigo-pulse-effect"
                    : isThinking
                    ? "bg-[#818cf8] shadow-[0_0_8px_rgba(129,140,248,0.6)] processing-pulse-effect"
                    : "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
                }`}
              />
              <span
                className={`text-[9px] font-bold tracking-widest uppercase font-mono ${
                  isSpeaking
                    ? "text-indigo-400"
                    : isThinking
                    ? "text-indigo-300"
                    : "text-emerald-500"
                }`}
              >
                {isSpeaking ? "TRANSMITTING" : isThinking ? "PROCESSING" : "STANDBY"}
              </span>
            </div>
          </div>

          <div className="hidden md:block bg-white/[0.02] border border-white/5 px-3 py-1 font-mono text-[9px] text-[#94a3b8] tracking-wider uppercase rounded-xs">
            {sessionId}
          </div>
        </div>
      </header>

      {/* ── MAIN CONTENT WORKSPACE (GRID) ─────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* ── LEFT DIAGNOSTIC RUNS (SIDEBAR) ───────────────── */}
        <aside className="w-64 shrink-0 bg-[#0D0D0F] border-r border-white/5 flex flex-col justify-between hidden md:flex p-8 select-none overflow-y-auto">
          
          <div className="space-y-8">
            {/* Operator Configuration */}
            <div className="space-y-4">
              <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 border-b border-white/5 pb-2.5 flex items-center justify-between">
                <span>Core Operator</span>
                <Sliders className="w-3 h-3 text-indigo-400/80" />
              </div>
              
              <div className="space-y-3 text-sm">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-slate-500 text-[10px] uppercase tracking-wider">
                    <span>Designation</span>
                    <span className="opacity-40">Dbclick to edit</span>
                  </div>
                  {isEditingOperator ? (
                    <input
                      type="text"
                      value={operatorName}
                      onChange={(e) => setOperatorName(e.target.value)}
                      onBlur={handleOperatorSave}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleOperatorSave();
                        if (e.key === "Escape") {
                          setIsEditingOperator(false);
                          setOperatorName(localStorage.getItem("dexi_operator") || "Research Scientist");
                        }
                      }}
                      className="bg-[#16161a] border border-indigo-500/40 text-white font-mono text-xs px-2.5 py-1.5 outline-none rounded-lg w-full focus:ring-1 focus:ring-indigo-500/20"
                      autoFocus
                    />
                  ) : (
                    <div
                      onDoubleClick={() => setIsEditingOperator(true)}
                      className="text-white font-serif italic text-md cursor-pointer hover:bg-white/[0.02] px-2 py-1 rounded-md transition-all duration-150 flex items-center justify-between group"
                    >
                      <span className="truncate">{operatorName}</span>
                      <span className="text-[10px] text-indigo-400 group-hover:opacity-100 opacity-0 transition-opacity whitespace-nowrap">✏️</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center text-sm pt-1">
                  <span className="text-slate-400">Clearance</span>
                  <span className="text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-md">
                    LEVEL 4
                  </span>
                </div>

                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400">Terminal Mode</span>
                  <span className="text-slate-300">Analytical</span>
                </div>
              </div>
            </div>

            {/* ── FUTURE PROJECTOR WIDGET ─────── */}
            <div className="space-y-4 p-4 rounded-xl border border-indigo-500/15 bg-indigo-950/5 relative overflow-hidden temporal-pulse-effect z-10">
              <SciFiBrackets />
              <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/5 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none" />
              
              <div className="text-[10px] uppercase tracking-[0.2em] text-cyan-400 flex items-center justify-between">
                <span>Future Projector</span>
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping duration-1000" />
              </div>

              <div className="space-y-3.5 text-xs">
                {/* Year Direct Type-In & Fine Tuning */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[10px] text-slate-500 uppercase tracking-widest font-mono">
                    <span>Current Destination</span>
                    <span className="text-cyan-400 font-bold tracking-wider">{predictionYear || "????"} A.D.</span>
                  </div>
                  
                  <div className="relative flex items-center bg-[#131317] border border-cyan-500/20 hover:border-cyan-500/40 focus-within:border-cyan-400/60 rounded-lg transition-all z-10">
                    <input
                      type="text"
                      pattern="[0-9]*"
                      inputMode="numeric"
                      placeholder="e.g. 2085"
                      value={predictionYear === 0 ? "" : predictionYear}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "");
                        playInterfaceSound('hover');
                        if (val === "") {
                          setPredictionYear(0);
                        } else {
                          const num = parseInt(val, 10);
                          if (!isNaN(num)) {
                            // Support up to astronomical eras!
                            setPredictionYear(Math.min(1000000, num));
                          }
                        }
                      }}
                      className="w-full bg-transparent text-cyan-300 font-mono text-xs font-bold tracking-widest px-3 py-2 outline-none placeholder-cyan-900/40 select-text"
                    />
                    <span className="absolute right-3 font-mono text-[8px] text-[#22d3ee]/40 tracking-wider pointer-events-none select-none">
                      CYBER CLOCK
                    </span>
                  </div>

                  <div className="flex gap-1 items-center justify-between">
                    <button
                      type="button"
                      onMouseEnter={() => playInterfaceSound('hover')}
                      onClick={() => {
                        playInterfaceSound('click');
                        setPredictionYear(Math.max(2030, predictionYear - 100));
                      }}
                      className="text-[9px] font-mono text-slate-500 hover:text-cyan-300 bg-white/5 hover:bg-cyan-500/10 active:bg-cyan-950 px-1.5 py-1 rounded transition-all cursor-pointer border border-transparent hover:border-cyan-500/20"
                      title="Minus 100 years"
                    >
                      -100y
                    </button>
                    <button
                      type="button"
                      onMouseEnter={() => playInterfaceSound('hover')}
                      onClick={() => {
                        playInterfaceSound('click');
                        setPredictionYear(Math.max(2030, predictionYear - 10));
                      }}
                      className="text-[9px] font-mono text-slate-500 hover:text-cyan-300 bg-white/5 hover:bg-cyan-500/10 active:bg-cyan-950 px-1.5 py-1 rounded transition-all cursor-pointer border border-transparent hover:border-cyan-500/20"
                      title="Minus 10 years"
                    >
                      -10y
                    </button>
                    
                    <input
                      type="range"
                      min="2030"
                      max="3000"
                      step="1"
                      value={predictionYear > 3000 ? 3000 : (predictionYear < 2030 ? 2030 : predictionYear)}
                      onChange={(e) => {
                        playInterfaceSound('hover');
                        setPredictionYear(parseInt(e.target.value));
                      }}
                      className="flex-1 cursor-ew-resize h-1 bg-slate-800 accent-cyan-400 mx-1"
                    />
                    
                    <button
                      type="button"
                      onMouseEnter={() => playInterfaceSound('hover')}
                      onClick={() => {
                        playInterfaceSound('click');
                        setPredictionYear(predictionYear + 10);
                      }}
                      className="text-[9px] font-mono text-slate-500 hover:text-cyan-300 bg-white/5 hover:bg-cyan-500/10 active:bg-cyan-950 px-1.5 py-1 rounded transition-all cursor-pointer border border-transparent hover:border-cyan-500/20"
                      title="Plus 10 years"
                    >
                      +10y
                    </button>
                    <button
                      type="button"
                      onMouseEnter={() => playInterfaceSound('hover')}
                      onClick={() => {
                        playInterfaceSound('click');
                        setPredictionYear(predictionYear + 100);
                      }}
                      className="text-[9px] font-mono text-slate-500 hover:text-cyan-300 bg-white/5 hover:bg-cyan-500/10 active:bg-cyan-950 px-1.5 py-1 rounded transition-all cursor-pointer border border-transparent hover:border-cyan-500/20"
                      title="Plus 100 years"
                    >
                      +100y
                    </button>
                  </div>

                  <div className="text-[9px] font-mono text-slate-400 truncate tracking-wide text-right uppercase">
                    {predictionYear < 2100 ? "The Near Future" :
                     predictionYear < 2500 ? "The Space Age" :
                     predictionYear < 5000 ? "Deep Space Era" :
                     "The Ultra Future"}
                  </div>
                </div>

                {/* Custom Prediction Topic Input Tag */}
                <div className="space-y-1.5">
                  <span className="text-[9px] text-slate-500 uppercase tracking-wider font-mono block">What do you want to predict?</span>
                  <input
                    type="text"
                    value={predictionTheme}
                    onChange={(e) => setPredictionTheme(e.target.value)}
                    placeholder="e.g. food, tech, schools, AI"
                    autoComplete="off"
                    className="bg-[#16161a] hover:bg-[#1a1a20] border border-white/5 focus:border-cyan-400/40 text-slate-300 text-xs px-2.5 py-1.5 outline-none w-full rounded-lg transition-all font-sans placeholder-slate-600 select-text"
                  />
                </div>

                {/* Extrapolation Style Dropdown */}
                <div className="space-y-1">
                  <span className="text-[9px] text-slate-500 uppercase tracking-wider font-mono block">Prediction Style</span>
                  <select
                    value={confidenceVector}
                    onChange={(e) => setConfidenceVector(e.target.value)}
                    className="bg-[#16161a] hover:bg-[#1a1a20] border border-white/5 focus:border-indigo-500/50 text-slate-300 text-xs px-2.5 py-1.5 outline-none w-full cursor-pointer rounded-lg transition-colors font-sans"
                  >
                    {[
                      "Most Likely Future",
                      "Possible Changes",
                      "Wild Predictions"
                    ].map((vector) => (
                      <option key={vector} value={vector} className="bg-[#0A0A0B] text-slate-300 animate-none">
                        {vector}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Trigger Projection Button */}
                <button
                  type="button"
                  onClick={handleTriggerPrediction}
                  className="w-full bg-indigo-600/25 text-indigo-300 hover:bg-indigo-600 hover:text-white border border-indigo-500/30 hover:border-indigo-400 px-3 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest cursor-pointer transition-all duration-200 select-none text-center block focus:outline-none"
                >
                  Generate Live Prediction
                </button>
              </div>
            </div>

            {/* ── FUTURISTIC ATMOSPHERE SOUNDSCAPE MODULE ─────── */}
            <div className="space-y-4 p-4 rounded-xl border border-cyan-500/10 bg-cyan-950/2 relative overflow-hidden z-10">
              <SciFiBrackets />
              <div className="text-[10px] uppercase tracking-[0.2em] text-cyan-400 flex items-center justify-between font-sans">
                <span>Atmosphere Synth</span>
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="space-y-3 text-xs">
                <button
                  type="button"
                  onClick={toggleMusic}
                  className={`w-full py-2 px-3 rounded-lg text-[10px] font-bold font-mono tracking-widest flex items-center justify-between transition-all duration-200 cursor-pointer border ${
                    musicPlaying
                      ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/40 shadow-[0_0_12px_rgba(6,182,212,0.15)]"
                      : "bg-white/[0.02] text-slate-400 border-white/5 hover:border-cyan-500/20"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${musicPlaying ? "bg-cyan-400 animate-ping" : "bg-slate-600"}`} />
                    {musicPlaying ? "SYNTH ON" : "SYNTH OFFLINE"}
                  </span>
                  <span className="text-[9px] opacity-70">{musicPlaying ? "ACTIVE" : "START"}</span>
                </button>
                
                {musicPlaying && (
                  <div className="space-y-2 bg-white/[0.01] p-2.5 rounded-lg border border-white/5">
                    <div className="flex justify-between items-center text-[9px] text-slate-500 uppercase tracking-widest font-mono">
                      <span>Volume</span>
                      <span className="text-cyan-400 font-bold">{Math.round(musicVolume * 100 * 2.5)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0.01"
                      max="0.25"
                      step="0.01"
                      value={musicVolume}
                      onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                      className="cursor-ew-resize h-1"
                    />
                    <div className="text-[8px] font-mono text-slate-600 flex justify-between uppercase">
                      <span>SPACE DRONE</span>
                      <span>1000HZ LPF</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Session Diagnosis Metrics */}
            <div className="space-y-4">
              <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 border-b border-white/5 pb-2.5">
                Session Telemetry
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Queries</span>
                  <span className="text-white font-mono font-medium">
                    {queryCount}
                  </span>
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Tokens Est.</span>
                  <span className="text-white font-mono">
                    {typeof tokenEst === "number" ? tokenEst.toLocaleString() : tokenEst}
                  </span>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <span className="text-slate-400 text-xs text-slate-500 font-bold uppercase tracking-wider">ANN VOICE ENGINE</span>
                  <div className="relative">
                    <select
                      value={selectedVoiceName}
                      onChange={(e) => {
                        setSelectedVoiceName(e.target.value);
                        setTimeout(() => speakAloud("Voice dynamic target reconfigured"), 150);
                      }}
                      className="bg-[#16161a] hover:bg-[#1a1a20] border border-white/5 focus:border-indigo-500/50 text-slate-300 text-xs px-3 py-2 outline-none w-full cursor-pointer rounded-lg transition-colors font-sans"
                      disabled={voiceMuted}
                    >
                      {systemVoices.length === 0 ? (
                        <option value="">No System Voices Found</option>
                      ) : (
                        systemVoices.map((v, i) => (
                          <option key={i} value={v.name} className="bg-[#0A0A0B] text-slate-300">
                            {v.name.slice(0, 24)} ({v.lang})
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Capabilities Badge Rack */}
            <div className="space-y-4">
              <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 border-b border-white/5 pb-2.5">
                Pipelines
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["REASONING", "SYNTHESIS", "ANALYSIS", "HYPOTHESIS", "VOICE I/O"].map((p) => (
                  <span
                    key={p}
                    className="text-[9px] font-mono tracking-wider bg-white/[0.02] text-slate-400 border border-white/5 px-2 py-1 rounded-sm"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* System Properties block */}
          <div className="space-y-4 pt-6 text-slate-500">
            <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 border-b border-white/5 pb-2.5">
              System Profile
            </div>
            <div className="space-y-2 text-[11px]">
              <div className="flex justify-between">
                <span>Engine</span>
                <span className="text-slate-300 font-medium">Gemini 3.5</span>
              </div>
              <div className="flex justify-between">
                <span>Speech Pipeline</span>
                <span className="text-slate-300 font-medium">Web Speech</span>
              </div>
              <div className="flex justify-between">
                <span>Authentication</span>
                <span className="text-emerald-500 font-bold tracking-wider">
                  {isApiKeyConfigured ? "ONLINE" : "OFFLINE"}
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* ── CHAT SCREEN ───────────────────────────────────── */}
        <main className="flex-1 flex flex-col bg-[#0A0A0B] min-w-0 relative">
          
          {/* Scrollable conversation logs */}
          <div
            ref={chatContainerRef}
            className="flex-1 overflow-y-auto px-8 py-8 space-y-6"
          >
            {/* Elegant Vespera-style Welcome Card */}
            <div className="premium-card p-8 relative shadow-xl select-text">
              <div className="absolute top-0 right-0 p-4 flex items-center gap-1.5 font-sans text-slate-500 text-[10px] tracking-widest uppercase">
                <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                PREDICTOR STATUS: ACTIVE
              </div>
              <h2 className="font-serif italic text-2xl text-white tracking-tight mb-3">
                DEXI / Future Prediction Node
              </h2>
              <div className="text-sm text-slate-400 space-y-3 leading-relaxed max-w-2xl font-sans">
                <p>
                  Welcome back. I am <strong className="text-white font-medium">DEXI</strong> — a supreme future chronological prediction machine. Ask me any question, select a year, and I will reveal precisely what lies ahead.
                </p>
                <p>
                  My future prediction engines are fully live. Use the <strong className="text-cyan-400 font-medium">Future Projector</strong> dashboard in the sidebar to select a target year and focus area, then generate a timeline showing exactly what the future looks like.
                </p>
                <p>
                  All predictions are processed server-side using Gemini 3.5 systems and spoke aloud to you using raw voice matching.
                </p>
              </div>
              <div className="text-[10px] tracking-[0.2em] text-indigo-400 font-sans mt-6 uppercase border-t border-white/5 pt-4">
                READY — INQUIRE ABOUT ANY YEAR OR CONTEXT
              </div>
            </div>

            {/* Conversation Messages */}
            <div className="space-y-6 select-text">
              <AnimatePresence initial={false}>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    className="flex flex-col gap-1.5"
                  >
                    {/* Message Header / Meta */}
                    <div className="flex items-center gap-2 text-[10px] text-slate-500 tracking-widest uppercase">
                      <span
                        className={`font-semibold tracking-[0.1em] ${
                          message.sender === "YOU"
                            ? "text-slate-400"
                            : message.sender === "SYSTEM"
                            ? "text-red-400"
                            : "text-indigo-400"
                        }`}
                      >
                        {message.sender === "YOU"
                          ? `OPERATOR (${operatorName.toUpperCase()})`
                          : message.sender}
                      </span>
                      <span>—</span>
                      <span>{message.timestamp}</span>
                    </div>

                    {/* Message Body Content */}
                    <div
                      className={`text-sm font-sans p-5 border-l-2 leading-relaxed whitespace-pre-wrap select-text rounded-r-lg ${
                        message.sender === "YOU"
                          ? "border-indigo-500/20 bg-white/[0.01] text-slate-300"
                          : message.isError
                          ? "border-red-500/40 bg-red-950/5 text-red-300"
                          : "border-indigo-500 bg-[#0D0D0F] text-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.15)]"
                      }`}
                    >
                      {message.text}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Dynamic Blinking Processing Placeholder */}
              {isThinking && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2 text-[10px] text-slate-500 tracking-widest uppercase">
                    <span className="font-semibold text-indigo-400">DEXI</span>
                    <span>—</span>
                    <span>SYNTHESIS STREAM</span>
                  </div>
                  
                  <div className="font-sans text-sm p-5 border-l-2 border-indigo-400 bg-[#0D0D0F] text-slate-500 flex items-center gap-3 rounded-r-lg shadow-sm">
                    <span className="italic">Assembling response geometry</span>
                    
                    {/* Blinking classic dot set */}
                    <span className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce duration-300 delay-0" />
                      <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce duration-300 delay-100" />
                      <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce duration-300 delay-200" />
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── SUGGESTION & COGNITIVE PRESETS ROW ───────────── */}
          <div className="px-8 py-3 bg-white/[0.01] border-t border-white/[0.03] overflow-x-auto flex items-center gap-3 shrink-0 whitespace-nowrap scrollbar-none">
            <span className="text-[9px] text-slate-500 uppercase tracking-widest font-mono select-none">PREDICTION TEMPLATES:</span>
            {[
              { label: "🔮 Predict Year 2150", text: "Predict what everyday life and schools will look like in the Year 2150." },
              { label: "🍳 Perfect Souffle", text: "How do you cook a perfect cheese souffle that does not collapse?" },
              { label: "🎭 Prince Hamlet Delay", text: "Why is Prince Hamlet so slow to make decisions? Explain it simply." },
              { label: "🚀 Gliese Spaceship", text: "What will a spaceship look like that travels to another star by the year 2350?" },
              { label: "🎸 Music in 2075", text: "How will people listen to and make music in the year 2075?" },
              { label: "☕ Famous Thinkers", text: "Write a short fun conversation where Socrates and Nietzsche argue about videogames inside a virtual room." }
            ].map((p, idx) => (
              <button
                key={idx}
                type="button"
                onMouseEnter={() => playInterfaceSound('hover')}
                onClick={() => {
                  playInterfaceSound('sweep');
                  setInputText(p.text);
                  if (inputRef.current) inputRef.current.focus();
                }}
                className="text-[10px] font-mono text-slate-400 bg-white/[0.02] hover:bg-indigo-500/10 hover:text-indigo-400 border border-white/5 hover:border-indigo-500/20 px-3 py-1.5 rounded-full transition-all duration-150 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* ── LOWER TRANSMISSION INPUT PANEL ───────────────── */}
          <div className="h-24 bg-[#0D0D0F] border-t border-white/5 px-8 flex items-center gap-4 shrink-0 relative mt-auto">
            
            <div className="text-indigo-400 font-bold shrink-0 text-lg tracking-wider">
              &gt;
            </div>

            <input
              type="text"
              ref={inputRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  playInterfaceSound('enter');
                  handleSendMessage();
                }
              }}
              placeholder={
                isThinking
                  ? "Formulating prediction..."
                  : "Ask what will happen, or load a year prediction sequence..."
              }
              disabled={isThinking}
              autoComplete="off"
              spellCheck="false"
              className="flex-1 bg-transparent border-none outline-none text-white placeholder-slate-600 font-sans text-sm h-full caret-indigo-500 select-text"
            />

            {/* Audio Panel Toggles and Transmit Key */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onMouseEnter={() => playInterfaceSound('hover')}
                onClick={() => {
                  playInterfaceSound('click');
                  toggleMute();
                }}
                title={voiceMuted ? "Unmute ANN Voice Engine" : "Mute Speech Synthesis"}
                className={`flex items-center gap-2 bg-transparent px-4 py-2 border tracking-widest text-[10px] font-bold font-sans cursor-pointer transition-colors duration-150 rounded-full select-none ${
                  voiceMuted
                    ? "border-red-500/20 text-red-400 bg-red-950/10 hover:bg-red-950/15"
                    : "border-white/5 text-slate-400 hover:text-white hover:border-white/10 hover:bg-white/[0.02]"
                }`}
              >
                {voiceMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    <span className="hidden sm:inline">MUTED</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="hidden sm:inline">AUDIO ON</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onMouseEnter={() => playInterfaceSound('hover')}
                onClick={() => {
                  playInterfaceSound('enter');
                  handleSendMessage();
                }}
                disabled={isThinking || !inputText.trim()}
                className="bg-white text-black px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-slate-200 active:bg-slate-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shrink-0 flex items-center gap-2 font-sans select-none shadow-sm"
              >
                <span className="hidden sm:inline">TRANSMIT</span>
                <Send className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </div>
        </main>
      </div>
      
    </div>
  );
}
