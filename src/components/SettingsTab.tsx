import React, { useState } from 'react';
import {
  Settings,
  Volume2,
  Smartphone,
  Search,
  Vibrate,
  Shield,
  Download,
  Trash2,
  CheckCircle2,
  ExternalLink,
  Cpu,
  Radio,
  Globe,
  QrCode,
  Sparkles,
  Moon,
  Sun,
  Palette,
  Play,
  Zap,
  Info,
  Check,
  BatteryCharging,
  Brain,
  Scale,
  ShieldAlert,
  Plus,
  RefreshCw,
  AlertCircle,
  Compass,
  Network,
  Target,
  X,
  Upload,
  Sliders,
} from 'lucide-react';
import { AppTheme, InteractionDynamicMode, MemoryNode } from '../types';

interface SettingsTabProps {
  theme: AppTheme;
  onSelectTheme: (theme: AppTheme) => void;
  voicePersona: string;
  onSelectVoice: (voice: string) => void;
  enableSearch: boolean;
  onToggleSearch: (val: boolean) => void;
  enableHaptics: boolean;
  onToggleHaptics: (val: boolean) => void;
  isInstalled: boolean;
  onOpenInstallModal: () => void;
  onOpenQRModal: () => void;
  triggerHaptic: (pattern?: number | number[]) => void;
  onOpenLiveVoice: () => void;
  interactionMode?: InteractionDynamicMode;
  onSelectInteractionMode?: (mode: InteractionDynamicMode) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  theme,
  onSelectTheme,
  voicePersona,
  onSelectVoice,
  enableSearch,
  onToggleSearch,
  enableHaptics,
  onToggleHaptics,
  isInstalled,
  onOpenInstallModal,
  onOpenQRModal,
  triggerHaptic,
  onOpenLiveVoice,
  interactionMode = 'adaptive',
  onSelectInteractionMode,
}) => {
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearSuccess, setClearSuccess] = useState(false);
  const [previewingVoice, setPreviewingVoice] = useState<string | null>(null);

  // Cognitive Memory Graph state
  const [memoryNodes, setMemoryNodes] = useState<MemoryNode[]>([]);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [showAddMemoryModal, setShowAddMemoryModal] = useState(false);
  const [newMemoryCategory, setNewMemoryCategory] = useState<'user_preference' | 'project_goal' | 'technical_constraint' | 'learned_fact'>('user_preference');
  const [newMemoryContent, setNewMemoryContent] = useState('');
  const [memoryFeedback, setMemoryFeedback] = useState<string | null>(null);
  const [customPersona, setCustomPersona] = useState<string>(() => localStorage.getItem('lily_custom_persona') || '');
  const [personaSaved, setPersonaSaved] = useState(false);
  const [showSwipeBar, setShowSwipeBar] = useState<boolean>(() => localStorage.getItem('lily_show_swipe_bar') !== 'false');
  const [autoSpeakReplies, setAutoSpeakReplies] = useState<boolean>(() => localStorage.getItem('lily_auto_speak') === 'true');
  const [speechRate, setSpeechRate] = useState<number>(() => {
    const parsed = parseFloat(localStorage.getItem('lily_speech_rate') || '1.0');
    return Number.isFinite(parsed) ? parsed : 1.0;
  });
  const [backupStatus, setBackupStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const restoreInputRef = React.useRef<HTMLInputElement>(null);

  const handleToggleSwipeBar = (nextVal: boolean) => {
    setShowSwipeBar(nextVal);
    localStorage.setItem('lily_show_swipe_bar', String(nextVal));
    window.dispatchEvent(new Event('lily-settings-updated'));
    triggerHaptic(12);
  };

  const handleToggleAutoSpeak = (nextVal: boolean) => {
    setAutoSpeakReplies(nextVal);
    localStorage.setItem('lily_auto_speak', String(nextVal));
    window.dispatchEvent(new Event('lily-settings-updated'));
    triggerHaptic(12);
  };

  const handleChangeSpeechRate = (rate: number) => {
    setSpeechRate(rate);
    localStorage.setItem('lily_speech_rate', String(rate));
    window.dispatchEvent(new Event('lily-settings-updated'));
    triggerHaptic(10);
  };

  const handleExportWorkspaceBackup = () => {
    triggerHaptic(15);
    try {
      const payload = {
        app: 'Lily AI Companion',
        version: 'v2.4-hydrogen',
        exportedAt: new Date().toISOString(),
        theme: localStorage.getItem('lily_theme') || theme,
        customPersona: localStorage.getItem('lily_custom_persona') || '',
        interactionMode: localStorage.getItem('lily_interaction_mode') || interactionMode,
        showSwipeBar: localStorage.getItem('lily_show_swipe_bar') !== 'false',
        autoSpeakReplies: localStorage.getItem('lily_auto_speak') === 'true',
        speechRate: parseFloat(localStorage.getItem('lily_speech_rate') || '1.0'),
        tasks: JSON.parse(localStorage.getItem('lily_planner_tasks') || '[]'),
        notes: JSON.parse(localStorage.getItem('lily_notes') || '[]'),
        promptTemplates: JSON.parse(localStorage.getItem('lily_prompt_templates') || '[]'),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lily-workspace-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupStatus({ type: 'ok', text: 'Workspace backup downloaded (.json)!' });
    } catch {
      setBackupStatus({ type: 'err', text: 'Failed to export backup.' });
    }
    setTimeout(() => setBackupStatus(null), 4000);
  };

  const handleRestoreWorkspaceBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed.theme === 'dark' || parsed.theme === 'midnight') {
          onSelectTheme(parsed.theme);
        }
        if (typeof parsed.customPersona === 'string') {
          handleSaveCustomPersona(parsed.customPersona);
        }
        if (typeof parsed.interactionMode === 'string') {
          onSelectInteractionMode?.(parsed.interactionMode as InteractionDynamicMode);
        }
        if (typeof parsed.showSwipeBar === 'boolean') {
          handleToggleSwipeBar(parsed.showSwipeBar);
        }
        if (typeof parsed.autoSpeakReplies === 'boolean') {
          handleToggleAutoSpeak(parsed.autoSpeakReplies);
        }
        if (typeof parsed.speechRate === 'number' && parsed.speechRate >= 0.7 && parsed.speechRate <= 1.6) {
          handleChangeSpeechRate(parsed.speechRate);
        }
        if (Array.isArray(parsed.tasks)) {
          localStorage.setItem('lily_planner_tasks', JSON.stringify(parsed.tasks));
        }
        if (Array.isArray(parsed.notes)) {
          localStorage.setItem('lily_notes', JSON.stringify(parsed.notes));
        }
        if (Array.isArray(parsed.promptTemplates)) {
          localStorage.setItem('lily_prompt_templates', JSON.stringify(parsed.promptTemplates));
        }
        triggerHaptic([15, 30]);
        setBackupStatus({ type: 'ok', text: 'Workspace restored! Tasks, notes, persona, and templates updated.' });
      } catch {
        setBackupStatus({ type: 'err', text: 'Invalid backup JSON file.' });
      }
      setTimeout(() => setBackupStatus(null), 4500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSaveCustomPersona = (val: string) => {
    setCustomPersona(val);
    localStorage.setItem('lily_custom_persona', val);
    setPersonaSaved(true);
    triggerHaptic(12);
    setTimeout(() => setPersonaSaved(false), 2000);
  };

  // Load server memory graph on mount
  React.useEffect(() => {
    fetch('/api/memory')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.nodes)) setMemoryNodes(data.nodes);
      })
      .catch(() => {});
  }, []);

  const handleSynthesizeMemory = async () => {
    triggerHaptic(15);
    setIsSynthesizing(true);
    setMemoryFeedback(null);
    try {
      const res = await fetch('/api/memory/synthesize', { method: 'POST' });
      const data = await res.json();
      if (Array.isArray(data.nodes)) {
        setMemoryNodes(data.nodes);
        setMemoryFeedback(`Memory graph synthesized! ${data.nodes.length} persistent nodes active.`);
      }
    } catch (e) {
      setMemoryFeedback('Memory synthesis failed.');
    } finally {
      setIsSynthesizing(false);
      setTimeout(() => setMemoryFeedback(null), 4000);
    }
  };

  const handleAddMemoryNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoryContent.trim()) return;
    triggerHaptic(15);
    try {
      const res = await fetch('/api/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          node: {
            category: newMemoryCategory,
            content: newMemoryContent.trim(),
            confidence: 95,
          },
        }),
      });
      const data = await res.json();
      if (data.node) {
        setMemoryNodes((prev) => [data.node, ...prev]);
        setNewMemoryContent('');
        setShowAddMemoryModal(false);
        triggerHaptic([15, 30]);
      }
    } catch (e) {}
  };

  const handleDeleteMemoryNode = async (id: string) => {
    triggerHaptic(15);
    try {
      await fetch(`/api/memory?id=${id}`, { method: 'DELETE' });
      setMemoryNodes((prev) => prev.filter((n) => n.id !== id));
    } catch (e) {}
  };


  const voices = [
    {
      id: 'Aoede',
      label: 'Aoede',
      desc: 'Warm, lively & natural (Lily’s signature voice)',
      tag: 'Recommended',
    },
    {
      id: 'Kore',
      label: 'Kore',
      desc: 'Calm, balanced & articulate',
      tag: 'Studio',
    },
    {
      id: 'Puck',
      label: 'Puck',
      desc: 'Energetic, upbeat & brisk',
      tag: 'Fast',
    },
    {
      id: 'Zephyr',
      label: 'Zephyr',
      desc: 'Soft, conversational & focused',
      tag: 'Gentle',
    },
    {
      id: 'Fenrir',
      label: 'Fenrir',
      desc: 'Deep, resonant & measured',
      tag: 'Authoritative',
    },
  ];

  const handleTestVoice = (voiceId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHaptic(10);
    setPreviewingVoice(voiceId);

    // Speak a quick test greeting using Web Speech API fallback for immediate preview
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(`Hello! I'm Lily speaking in ${voiceId}.`);
      utterance.pitch = voiceId === 'Fenrir' ? 0.8 : voiceId === 'Puck' ? 1.2 : 1.05;
      utterance.rate = speechRate;
      utterance.onend = () => setPreviewingVoice(null);
      utterance.onerror = () => setPreviewingVoice(null);
      window.speechSynthesis.speak(utterance);
    } else {
      setTimeout(() => setPreviewingVoice(null), 1200);
    }
  };

  const handleConfirmClearCache = () => {
    triggerHaptic(25);
    localStorage.removeItem('lily_messages');
    localStorage.removeItem('lily_notes');
    setShowClearConfirm(false);
    setClearSuccess(true);
    setTimeout(() => {
      window.location.reload();
    }, 900);
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 w-full overflow-y-auto px-3.5 sm:px-6 py-4 space-y-4 pb-safe select-none">
      <div className="w-full max-w-xl mx-auto space-y-4">
        {/* Phone Header Card */}
        <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="relative">
              <img
                src="/lily-avatar.jpg"
                alt="Lily"
                className="w-12 h-12 rounded-xl object-cover border-2 border-[var(--accent)] shadow-md"
              />
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[var(--bg)]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-syne font-extrabold text-base text-[var(--ink)] tracking-tight">
                  Lily Settings
                </h2>
                <span className="font-space text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
                  v2.2
                </span>
              </div>
              <p className="font-inter text-xs text-[var(--ink-dim)]">
                Voice, Vision & Android PWA System
              </p>
            </div>
          </div>
          <div className="text-right hidden sm:block">
            <span className="font-jetbrains text-[10px] text-[var(--ink-dim)]">
              {theme === 'midnight' ? 'OLED MIDNIGHT' : 'DARK CYBERPUNK'}
            </span>
          </div>
        </div>

        {/* ================================================================ */}
        {/* THEME SELECTOR: Dark Mode vs Midnight High-Contrast              */}
        {/* ================================================================ */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[var(--accent)]" />
              <h3 className="font-syne font-extrabold text-xs uppercase tracking-wider text-[var(--ink)]">
                Display Theme
              </h3>
            </div>
            <span className="font-space text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[var(--ink-faint)] text-[var(--ink-dim)] border border-[var(--border)]">
              {theme === 'midnight' ? 'High Contrast' : 'Standard Dark'}
            </span>
          </div>

          <p className="font-inter text-xs text-[var(--ink-dim)] leading-relaxed">
            Select your preferred display mode. Switch to{' '}
            <strong className="text-[var(--ink)] font-semibold">Midnight Mode</strong> for true pure
            AMOLED black pixels, zero black-pixel battery drain, and higher outdoor contrast.
          </p>

          {/* Theme Card Options (Touch Friendly Grid) */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            {/* Dark Mode Card */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(12);
                onSelectTheme('dark');
              }}
              className={`relative flex flex-col p-3.5 rounded-xl border text-left cursor-pointer transition-all active:scale-[0.98] ${
                theme === 'dark'
                  ? 'bg-[#16161a] border-[#ff4d94] shadow-md shadow-[#ff4d94]/15 ring-1 ring-[#ff4d94]'
                  : 'bg-[#121216] border-[var(--border)] hover:border-[var(--ink-dim)] opacity-70 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-[#ff4d94] flex items-center justify-center">
                    <Moon className="w-2.5 h-2.5 text-[#0c0c0e]" />
                  </div>
                  <span className="font-syne font-bold text-xs text-[#f0f0f2]">Dark Mode</span>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    theme === 'dark'
                      ? 'border-[#ff4d94] bg-[#ff4d94]'
                      : 'border-[rgba(240,240,250,0.3)]'
                  }`}
                >
                  {theme === 'dark' && <Check className="w-2.5 h-2.5 text-[#0c0c0e] stroke-[3]" />}
                </div>
              </div>

              {/* Visual preview strip */}
              <div className="w-full h-8 rounded-lg bg-[#0c0c0e] border border-[rgba(240,240,250,0.15)] p-1.5 flex items-center gap-1.5 mb-2">
                <div className="w-2.5 h-2.5 rounded-sm bg-[#ff4d94]" />
                <div className="flex-1 h-2 rounded bg-[rgba(240,240,250,0.12)]" />
                <div className="w-3.5 h-2 rounded bg-[#833ab4]/50" />
              </div>

              <div className="font-space text-[10px] text-[rgba(240,240,250,0.6)]">
                Cyberpunk • Ambient glow
              </div>
            </button>

            {/* Midnight Mode Card */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(15);
                onSelectTheme('midnight');
              }}
              className={`relative flex flex-col p-3.5 rounded-xl border text-left cursor-pointer transition-all active:scale-[0.98] ${
                theme === 'midnight'
                  ? 'bg-[#000000] border-[#ff2d87] shadow-md shadow-[#ff2d87]/20 ring-1 ring-[#ff2d87]'
                  : 'bg-[#050507] border-[var(--border)] hover:border-[var(--ink-dim)] opacity-70 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-[#ff2d87] flex items-center justify-center">
                    <Zap className="w-2.5 h-2.5 text-black" />
                  </div>
                  <span className="font-syne font-bold text-xs text-white">Midnight</span>
                </div>
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    theme === 'midnight'
                      ? 'border-[#ff2d87] bg-[#ff2d87]'
                      : 'border-[rgba(255,255,255,0.3)]'
                  }`}
                >
                  {theme === 'midnight' && <Check className="w-2.5 h-2.5 text-black stroke-[3]" />}
                </div>
              </div>

              {/* Visual preview strip */}
              <div className="w-full h-8 rounded-lg bg-[#000000] border border-[rgba(255,255,255,0.3)] p-1.5 flex items-center gap-1.5 mb-2">
                <div className="w-2.5 h-2.5 rounded-sm bg-[#ff2d87]" />
                <div className="flex-1 h-2 rounded bg-white/30" />
                <div className="w-3.5 h-2 rounded bg-white/70" />
              </div>

              <div className="flex items-center justify-between">
                <span className="font-space text-[10px] text-white/90 font-semibold">
                  OLED Black • High Contrast
                </span>
              </div>
            </button>
          </div>

          {/* Mode Highlights Banner */}
          <div className="p-2.5 rounded-xl bg-[var(--ink-faint)] border border-[var(--border)] flex items-center gap-2.5">
            <Info className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <div className="font-inter text-[11px] text-[var(--ink-dim)]">
              {theme === 'midnight' ? (
                <span>
                  <strong className="text-[var(--ink)] font-semibold">
                    Midnight OLED Active:
                  </strong>{' '}
                  Pure #000000 pixels deactivate AMOLED diodes, reducing screen battery consumption
                  by up to 40%.
                </span>
              ) : (
                <span>
                  <strong className="text-[var(--ink)] font-semibold">
                    Dark Cyberpunk Active:
                  </strong>{' '}
                  Subtle ambient purple/pink radial glows with comfortable low-eyestrain surface
                  depth.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* COGNITIVE ARCHITECTURE & 5 FOUNDATIONAL PILLARS                  */}
        {/* ================================================================ */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-[var(--accent)]" />
              <h3 className="font-syne font-extrabold text-xs uppercase tracking-wider text-[var(--ink)]">
                Cognitive Architecture & Dynamics
              </h3>
            </div>
            <span className="font-space text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
              5 Core Pillars
            </span>
          </div>

          <p className="font-inter text-xs text-[var(--ink-dim)] leading-relaxed">
            Lily's engine is structured around five foundational capabilities: verifiable world models, epistemic humility, structured long-term memory, multimodal grounding, and adaptive interaction dynamics.
          </p>

          {/* Interaction Dynamic Stance Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-space text-[11px] font-bold text-[var(--ink)] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-cyan-400" />
                Adaptive Interaction Mode
              </span>
              <span className="font-jetbrains text-[9px] text-[var(--ink-dim)] uppercase">
                {interactionMode.replace('_', ' ')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                {
                  id: 'adaptive' as const,
                  label: 'Adaptive Dynamics',
                  emoji: '✨',
                  badge: 'Balanced',
                  desc: 'Seamlessly balances warmth, wit, and analytical deduction for daily mobile companionship.',
                },
                {
                  id: 'technical_expert' as const,
                  label: 'Technical Expert',
                  emoji: '⚡',
                  badge: 'Zero-Fluff',
                  desc: 'Maximum density, mathematical proofs, time complexity, and formal computational execution.',
                },
                {
                  id: 'constructive_pushback' as const,
                  label: 'Constructive Pushback',
                  emoji: '🛡️',
                  badge: 'Thought Partner',
                  desc: 'Intellectual peer that interrogates flawed premises, probes edge cases, and tests assumptions.',
                },
                {
                  id: 'empathetic_coach' as const,
                  label: 'Empathetic Coach',
                  emoji: '💖',
                  badge: 'Exploratory',
                  desc: 'Supportive, low-cognitive-load guidance for creative and personal problem-solving.',
                },
              ].map((mode) => {
                const isSelected = interactionMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic(12);
                      onSelectInteractionMode?.(mode.id);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all active:scale-[0.98] cursor-pointer flex flex-col justify-between space-y-1.5 ${
                      isSelected
                        ? 'bg-[var(--accent)]/10 border-[var(--accent)] text-[var(--ink)] ring-1 ring-[var(--accent)]/50'
                        : 'bg-[var(--ink-faint)] border-[var(--border)] hover:border-[var(--ink-dim)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-syne font-bold text-xs text-[var(--ink)] flex items-center gap-1.5">
                        <span>{mode.emoji}</span>
                        <span>{mode.label}</span>
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded font-space font-semibold uppercase ${
                        isSelected ? 'bg-[var(--accent)] text-[var(--bg)]' : 'bg-[var(--border)] text-[var(--ink-dim)]'
                      }`}>
                        {mode.badge}
                      </span>
                    </div>
                    <p className="font-inter text-[11px] text-[var(--ink-dim)] leading-relaxed">
                      {mode.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pillar 2: Epistemic Uncertainty & Confidence Metrics */}
          <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/25 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-syne font-bold text-xs text-purple-200 flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-purple-400" />
                Epistemic Humility & Confidence Calibration
              </span>
              <span className="font-space text-[9px] px-1.5 py-0.2 rounded bg-purple-500/30 text-purple-200 font-semibold">
                ACTIVE
              </span>
            </div>
            <p className="font-inter text-[11px] text-purple-300/80 leading-relaxed">
              Lily scores claims across 5 certainty tiers: <span className="text-white font-semibold">Verified Fact</span>, <span className="text-white font-semibold">High Likelihood</span>, <span className="text-white font-semibold">Provisional Model</span>, <span className="text-white font-semibold">Speculative</span>, and <span className="text-white font-semibold">Contested</span>. Outdated or conflicting reports are explicitly flagged rather than stated with flat certainty.
            </p>
          </div>

          {/* Pillar 3: Persistent Structured Memory Graph */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <span className="font-syne font-bold text-xs text-[var(--ink)] flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5 text-pink-400" />
                Persistent Structured Memory Graph
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleSynthesizeMemory}
                  disabled={isSynthesizing}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--ink-faint)] hover:bg-[var(--surface)] border border-[var(--border)] text-[10px] font-space text-[var(--ink)] hover:text-white transition disabled:opacity-40 cursor-pointer"
                  title="Consolidate and index memory from recent chats"
                >
                  <RefreshCw className={`w-3 h-3 text-cyan-400 ${isSynthesizing ? 'animate-spin' : ''}`} />
                  <span>{isSynthesizing ? 'Synthesizing...' : 'Synthesize'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddMemoryModal(true)}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-pink-500/20 hover:bg-pink-500/30 border border-pink-500/40 text-[10px] font-space text-pink-300 font-bold transition cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-pink-400" />
                  <span>Add Node</span>
                </button>
              </div>
            </div>

            {memoryFeedback && (
              <div className="p-2 rounded-lg bg-pink-950/60 border border-pink-500/40 text-[11px] text-pink-200 flex items-center justify-between animate-in fade-in">
                <span>{memoryFeedback}</span>
                <button onClick={() => setMemoryFeedback(null)} className="text-pink-300">
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Memory nodes list */}
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {memoryNodes.length === 0 ? (
                <div className="p-4 rounded-xl bg-[var(--ink-faint)] border border-[var(--border)] text-center text-xs text-[var(--ink-dim)]">
                  No memory nodes stored yet. Click <strong className="text-[var(--ink)]">Synthesize</strong> or <strong className="text-[var(--ink)]">Add Node</strong> to index long-term context.
                </div>
              ) : (
                memoryNodes.map((node) => (
                  <div
                    key={node.id}
                    className="p-2.5 rounded-xl bg-[var(--ink-faint)] border border-[var(--border)] flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[9px] px-1.5 py-0.2 rounded font-space font-bold uppercase tracking-wider ${
                          node.category === 'user_preference'
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            : node.category === 'project_goal'
                            ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            : node.category === 'technical_constraint'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}>
                          {node.category.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] font-space text-[var(--ink-dim)]">
                          {node.confidence}% calibrated
                        </span>
                      </div>
                      <p className="text-[var(--ink)] text-xs leading-relaxed font-inter">
                        {node.content}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteMemoryNode(node.id)}
                      className="p-1 rounded hover:bg-red-950/40 text-[var(--ink-dim)] hover:text-red-400 transition shrink-0 cursor-pointer"
                      title="Prune memory node"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>


        {/* ================================================================ */}
        {/* VOICE ASSISTANT PERSONA                                          */}
        {/* ================================================================ */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-[var(--accent)]" />
              <h3 className="font-syne font-extrabold text-xs uppercase tracking-wider text-[var(--ink)]">
                Voice Persona (TTS)
              </h3>
            </div>
            <span className="font-space text-[10px] text-[var(--ink-dim)]">Gemini Audio</span>
          </div>

          <div className="space-y-2">
            {voices.map((v) => {
              const isSelected = voicePersona === v.id;
              const isPlaying = previewingVoice === v.id;
              return (
                <div
                  key={v.id}
                  onClick={() => {
                    triggerHaptic(10);
                    onSelectVoice(v.id);
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent)]/10 border-[var(--accent)] text-[var(--ink)] ring-1 ring-[var(--accent)]/50'
                      : 'bg-[var(--ink-faint)] border-[var(--border)] text-[var(--ink-dim)] hover:border-[var(--ink-dim)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'border-[var(--accent)] bg-[var(--accent)]'
                          : 'border-[var(--border)]'
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5 text-[var(--bg)] stroke-[3]" />}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-syne font-bold text-xs text-[var(--ink)]">
                          {v.label}
                        </span>
                        <span className="font-space text-[9px] px-1.5 py-0.2 rounded bg-[var(--border)] text-[var(--ink-dim)]">
                          {v.tag}
                        </span>
                      </div>
                      <p className="font-inter text-[11px] text-[var(--ink-dim)] mt-0.5">{v.desc}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => handleTestVoice(v.id, e)}
                    className="p-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink-dim)] hover:text-[var(--accent)] transition shrink-0 active:scale-95"
                    title="Test Voice Sample"
                  >
                    <Play className={`w-3.5 h-3.5 ${isPlaying ? 'text-[var(--accent)] animate-pulse' : ''}`} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Upgrade #48: Voice Playback Speed Selector */}
          <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-semibold text-[var(--ink)]">Voice Playback Speed</span>
              <p className="font-inter text-[11px] text-[var(--ink-dim)]">
                Adjusts spoken TTS cadence across Chat replies
              </p>
            </div>
            <div className="flex items-center gap-1 bg-[var(--bg)] border border-[var(--border)] p-1 rounded-xl">
              {[0.9, 1.0, 1.2, 1.35].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => handleChangeSpeechRate(rate)}
                  className={`px-2.5 py-1 rounded-lg font-space text-[11px] font-bold transition cursor-pointer ${
                    Math.abs(speechRate - rate) < 0.01
                      ? 'bg-[var(--accent)] text-[#0c0c0e]'
                      : 'text-[var(--ink-dim)] hover:text-[var(--ink)]'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* PHONE CAPABILITIES & TOGGLES                                     */}
        {/* ================================================================ */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3.5 shadow-sm">
          <h3 className="font-syne font-extrabold text-xs uppercase tracking-wider text-[var(--ink)]">
            Assistant & Hardware Toggles
          </h3>

          {/* Live Search Grounding Toggle */}
          <div className="flex items-center justify-between py-1">
            <div className="space-y-0.5 pr-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                <Globe className="w-4 h-4 text-cyan-400" />
                <span>Google Search Grounding</span>
              </div>
              <p className="font-inter text-[11px] text-[var(--ink-dim)]">
                Grounds responses with real-time web citations and news
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(12);
                onToggleSearch(!enableSearch);
              }}
              className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer shrink-0 ${
                enableSearch ? 'bg-[var(--accent)]' : 'bg-[var(--ink-faint)] border border-[var(--border)]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-[var(--ink)] shadow transition-transform ${
                  enableSearch ? 'translate-x-5 bg-white' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Android Haptic Vibration Toggle */}
          <div className="flex items-center justify-between py-1 border-t border-[var(--border)] pt-3">
            <div className="space-y-0.5 pr-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                <Vibrate className="w-4 h-4 text-purple-400" />
                <span>Android Touch Haptics</span>
              </div>
              <p className="font-inter text-[11px] text-[var(--ink-dim)]">
                Vibration on button tap, voice stream, and diagnostics
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => triggerHaptic([15, 35, 15])}
                className="px-2 py-1 rounded-lg bg-[var(--ink-faint)] border border-[var(--border)] hover:border-[var(--accent)] text-[10px] font-space text-[var(--ink-dim)] hover:text-[var(--ink)] transition cursor-pointer"
                title="Test tactile pulse pattern"
              >
                Test Pulse
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(15);
                  onToggleHaptics(!enableHaptics);
                }}
                className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer shrink-0 ${
                  enableHaptics ? 'bg-[var(--accent)]' : 'bg-[var(--ink-faint)] border border-[var(--border)]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-[var(--ink)] shadow transition-transform ${
                    enableHaptics ? 'translate-x-5 bg-white' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Mobile Quick-Swipe Hub Bar Toggle */}
          <div className="flex items-center justify-between py-1 border-t border-[var(--border)] pt-3">
            <div className="space-y-0.5 pr-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <span>Mobile Quick-Swipe Tab Bar</span>
              </div>
              <p className="font-inter text-[11px] text-[var(--ink-dim)]">
                Show hub breadcrumb pill bar above chat on mobile screens
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleSwipeBar(!showSwipeBar)}
              className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer shrink-0 ${
                showSwipeBar ? 'bg-[var(--accent)]' : 'bg-[var(--ink-faint)] border border-[var(--border)]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-[var(--ink)] shadow transition-transform ${
                  showSwipeBar ? 'translate-x-5 bg-white' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Upgrade #48: Auto-Speak Chat Replies Toggle */}
          <div className="flex items-center justify-between py-1 border-t border-[var(--border)] pt-3">
            <div className="space-y-0.5 pr-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                <Volume2 className="w-4 h-4 text-[#ff4d94]" />
                <span>Auto-Speak Chat Replies</span>
              </div>
              <p className="font-inter text-[11px] text-[var(--ink-dim)]">
                Automatically reads finished Lily Chat responses aloud at your chosen speed
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleToggleAutoSpeak(!autoSpeakReplies)}
              className={`w-12 h-7 rounded-full transition-colors p-1 cursor-pointer shrink-0 ${
                autoSpeakReplies ? 'bg-[var(--accent)]' : 'bg-[var(--ink-faint)] border border-[var(--border)]'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-[var(--ink)] shadow transition-transform ${
                  autoSpeakReplies ? 'translate-x-5 bg-white' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* ================================================================ */}
        {/* QUICK SHORTCUTS: Live Voice, QR & APK Install                     */}
        {/* ================================================================ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Live Voice Card */}
          <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex flex-col justify-between space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-[var(--accent)] animate-pulse" />
                <h4 className="font-syne font-bold text-xs text-[var(--ink)] uppercase">
                  Gemini Live Voice
                </h4>
              </div>
              <span className="font-space text-[9px] px-1.5 py-0.5 rounded bg-[var(--accent)] text-[var(--bg)] font-extrabold">
                LIVE
              </span>
            </div>
            <p className="font-inter text-xs text-[var(--ink-dim)]">
              Two-way hands-free audio dialogue with animated face and mood aura.
            </p>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(15);
                onOpenLiveVoice();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[var(--accent)] text-[var(--bg)] font-syne font-extrabold text-xs uppercase tracking-wide active:scale-[0.98] transition cursor-pointer"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Launch Live Call</span>
            </button>
          </div>

          {/* Android PWA / QR Code Card */}
          <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex flex-col justify-between space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <h4 className="font-syne font-bold text-xs text-[var(--ink)] uppercase">
                  Android APK & QR
                </h4>
              </div>
              {isInstalled ? (
                <span className="font-space text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  INSTALLED
                </span>
              ) : (
                <span className="font-space text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  WEB APP
                </span>
              )}
            </div>
            <p className="font-inter text-xs text-[var(--ink-dim)]">
              Scan QR code on your phone or install directly to your home screen.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  onOpenQRModal();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-[var(--ink-faint)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink)] font-syne font-bold text-xs active:scale-[0.98] transition cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-cyan-400" />
                <span>QR Scan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  onOpenInstallModal();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl bg-[var(--ink-faint)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--ink)] font-syne font-bold text-xs active:scale-[0.98] transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>APK Guide</span>
              </button>
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* CUSTOM AI PERSONA / GLOBAL SYSTEM RULE                           */}
        {/* ================================================================ */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              <h3 className="font-syne font-extrabold text-xs uppercase tracking-wider text-[var(--ink)]">
                Custom AI Persona Rule
              </h3>
            </div>
            {personaSaved && (
              <span className="font-space text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                <Check className="w-3 h-3" /> Saved
              </span>
            )}
          </div>
          <p className="font-inter text-xs text-[var(--ink-dim)]">
            Customize how Gemini 4 Hydrogen addresses you across every chat turn.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Android Senior Dev', text: 'Act as a Staff Android & TypeScript Engineer. Favor Kotlin/TS code, benchmark numbers, and zero fluff.' },
              { label: 'Chief of Staff', text: 'Act as an executive Chief of Staff. Keep answers structured with deadlines, owners, and bold next actions.' },
              { label: 'Socratic Tutor', text: 'Teach patiently step-by-step using intuitive analogies and ask one sharp check-for-understanding question.' },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleSaveCustomPersona(preset.text)}
                className="px-2.5 py-1 rounded-lg bg-[var(--ink-faint)] hover:border-[var(--accent)] border border-[var(--border)] text-[11px] text-[var(--ink-dim)] hover:text-[var(--ink)] transition cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <textarea
            value={customPersona}
            onChange={(e) => setCustomPersona(e.target.value)}
            onBlur={(e) => handleSaveCustomPersona(e.target.value)}
            rows={2}
            placeholder="e.g., Always explain trade-offs concisely and use metric units..."
            className="w-full rounded-xl bg-[var(--bg)] border border-[var(--border)] p-2.5 text-xs text-[var(--ink)] placeholder-[var(--ink-dim)] focus:outline-none focus:border-[var(--accent)]"
          />
          <div className="flex justify-end gap-2">
            {customPersona && (
              <button
                type="button"
                onClick={() => handleSaveCustomPersona('')}
                className="px-3 py-1 rounded-lg bg-[var(--ink-faint)] text-[11px] font-space text-[var(--ink-dim)] hover:text-[var(--ink)] cursor-pointer"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSaveCustomPersona(customPersona)}
              className="px-3 py-1 rounded-lg bg-[var(--accent)] text-[#0c0c0e] font-syne font-bold text-[11px] cursor-pointer"
            >
              Apply Persona
            </button>
          </div>
        </div>

        {/* ================================================================ */}
        {/* STORAGE & DATA (Inline touch confirmation, no window.alert)      */}
        {/* ================================================================ */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-syne font-extrabold text-xs uppercase tracking-wider text-[var(--ink)]">
              On-Device Storage
            </h3>
            <span className="font-jetbrains text-[10px] text-[var(--ink-dim)]">SANDBOX STORAGE</span>
          </div>
          <p className="font-inter text-xs text-[var(--ink-dim)]">
            Chats, tasks, templates, and memos are stored cleanly on-device. Back up or restore your workspace anytime.
          </p>

          {/* Workspace Backup & Restore (.json) */}
          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreWorkspaceBackup}
            className="hidden"
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportWorkspaceBackup}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 font-syne font-bold text-xs active:scale-[0.98] transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Backup</span>
            </button>
            <button
              type="button"
              onClick={() => restoreInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 font-syne font-bold text-xs active:scale-[0.98] transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Restore JSON</span>
            </button>
          </div>

          {backupStatus && (
            <div
              className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                backupStatus.type === 'ok'
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{backupStatus.text}</span>
            </div>
          )}

          {clearSuccess && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-inter text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Storage cleared successfully. Refreshing session...</span>
            </div>
          )}

          {!showClearConfirm ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(10);
                setShowClearConfirm(true);
              }}
              className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-red-950/30 hover:bg-red-950/60 border border-red-500/30 text-red-300 font-syne font-bold text-xs active:scale-[0.98] transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Chat History & Memos</span>
            </button>
          ) : (
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/40 space-y-2.5">
              <p className="font-inter text-xs text-red-200 font-medium">
                Are you sure? This will delete all local chat history and saved notes on this device.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleConfirmClearCache}
                  className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-syne font-bold text-xs active:scale-95 transition cursor-pointer"
                >
                  Yes, Clear Cache
                </button>
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--ink-dim)] font-syne font-bold text-xs active:scale-95 transition cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Add Memory Node Modal */}
        {showAddMemoryModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
            <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-slate-800 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-syne">
                  <Brain className="w-4 h-4 text-pink-400" />
                  <span>Index Memory Node</span>
                </h3>
                <button
                  onClick={() => setShowAddMemoryModal(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddMemoryNode} className="space-y-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1 font-space">
                    Node Category
                  </label>
                  <select
                    value={newMemoryCategory}
                    onChange={(e: any) => setNewMemoryCategory(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none focus:border-pink-500 font-inter"
                  >
                    <option value="user_preference">User Preference</option>
                    <option value="project_goal">Project Goal</option>
                    <option value="technical_constraint">Technical Constraint</option>
                    <option value="learned_fact">Learned Fact</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1 font-space">
                    Memory Content *
                  </label>
                  <textarea
                    required
                    value={newMemoryContent}
                    onChange={(e) => setNewMemoryContent(e.target.value)}
                    rows={4}
                    placeholder="e.g., Prefers explicit mathematical deduction and constraint proofs over plausible approximations."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-500 font-inter"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddMemoryModal(false)}
                    className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold font-syne cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white text-xs font-semibold shadow-md active:scale-95 transition font-syne cursor-pointer"
                  >
                    Save Node
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

