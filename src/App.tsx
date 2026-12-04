/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { AndroidStatusBar } from './components/AndroidStatusBar';
import { BottomNavBar } from './components/BottomNavBar';
import { AssistantTab, PendingChatPayload } from './components/AssistantTab';
import { CameraVisionTab } from './components/CameraVisionTab';
import { DeviceCenterTab } from './components/DeviceCenterTab';
import { NotesTab } from './components/NotesTab';
import { SettingsTab } from './components/SettingsTab';
import { AndroidInstallModal } from './components/AndroidInstallModal';
import { LiveVoiceModal } from './components/LiveVoiceModal';
import { QRCodeInstallModal } from './components/QRCodeInstallModal';
import { VideoSparkModal } from './components/VideoSparkModal';
import { PlacesFinderModal } from './components/PlacesFinderModal';
import { MusicSynthesizerModal } from './components/MusicSynthesizerModal';
import { ThoughtStudioModal } from './components/ThoughtStudioModal';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useDeviceDiagnostics } from './hooks/useDeviceDiagnostics';
import { ActiveTab, LilyMood, AppTheme, InteractionDynamicMode, ImaginedItem } from './types';
import {
  Bot,
  Radio,
  Camera,
  Smartphone,
  FileText,
  Settings,
  WifiOff,
  Sparkles,
  QrCode,
  Download,
  Film,
  MapPin,
  Music,
  Mic,
  Globe,
  Wand2,
  ChevronLeft,
  ChevronRight,
  Hand,
  Search,
  Command,
  Moon,
  Sun,
  X,
  ArrowRight,
} from 'lucide-react';

const SWIPEABLE_TABS: ActiveTab[] = ['assistant', 'vision', 'device', 'notes', 'settings'];

const TAB_DISPLAY_NAMES: Record<ActiveTab, string> = {
  assistant: 'Lily Chat',
  live: 'Live Voice',
  vision: 'Vision AI',
  device: 'Device Hub',
  notes: 'Notes & Tasks',
  settings: 'Settings',
};

export default function App() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('assistant');
  const [currentMood, setCurrentMood] = useState<LilyMood>('cheerful');
  const [theme, setTheme] = useState<AppTheme>(() => {
    const saved = localStorage.getItem('lily_theme');
    return saved === 'midnight' ? 'midnight' : 'dark';
  });
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showLiveVoice, setShowLiveVoice] = useState(false);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showPlacesModal, setShowPlacesModal] = useState(false);
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [showThoughtStudio, setShowThoughtStudio] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');
  const [thoughtStudioInitialThought, setThoughtStudioInitialThought] = useState('');
  const [thoughtStudioInitialType, setThoughtStudioInitialType] = useState<'picture' | 'video'>('picture');
  const [thoughtStudioInitialStyle, setThoughtStudioInitialStyle] = useState<string | undefined>(undefined);
  const [musicInitialCue, setMusicInitialCue] = useState<string | undefined>(undefined);
  const [showSwipeBar, setShowSwipeBar] = useState<boolean>(() => localStorage.getItem('lily_show_swipe_bar') !== 'false');
  const [pendingChatPayload, setPendingChatPayload] = useState<PendingChatPayload | null>(null);
  const [voicePersona, setVoicePersona] = useState('Aoede');
  const [enableSearch, setEnableSearch] = useState(false);
  const [enableHaptics, setEnableHaptics] = useState(true);
  const [interactionMode, setInteractionMode] = useState<InteractionDynamicMode>(() => {
    const saved = localStorage.getItem('lily_interaction_mode');
    return (saved as InteractionDynamicMode) || 'adaptive';
  });

  const handleSelectInteractionMode = (mode: InteractionDynamicMode) => {
    setInteractionMode(mode);
    localStorage.setItem('lily_interaction_mode', mode);
  };

  const handleOpenThoughtStudio = (initialThought?: string, type?: 'picture' | 'video', style?: string) => {
    setThoughtStudioInitialThought(initialThought || '');
    setThoughtStudioInitialType(type || 'picture');
    setThoughtStudioInitialStyle(style);
    setShowThoughtStudio(true);
  };

  // Swipe-to-Switch Tabs Gesture Tracking
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null);
  const [swipeToast, setSwipeToast] = useState<string | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartTimeRef = useRef<number>(0);
  const toastTimeoutRef = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    // Guard against dragging on inputs, interactive elements, or canvas/video controls
    if (target.closest('input, textarea, select, button, [data-no-swipe], pre, code, .no-swipe, video, canvas')) {
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      return;
    }
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
    touchStartTimeRef.current = Date.now();
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const deltaX = touchEndX - touchStartXRef.current;
    const deltaY = touchEndY - touchStartYRef.current;
    const duration = Date.now() - touchStartTimeRef.current;

    touchStartXRef.current = null;
    touchStartYRef.current = null;

    // Minimum 45px horizontal travel, horizontal > 1.35 * vertical, fast enough (<650ms)
    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.35 && duration < 650) {
      const currentIndex = SWIPEABLE_TABS.indexOf(activeTab);
      if (currentIndex === -1) return;

      if (deltaX < 0) {
        // Swiped Left -> Move to Next Tab
        if (currentIndex < SWIPEABLE_TABS.length - 1) {
          const nextTab = SWIPEABLE_TABS[currentIndex + 1];
          setSwipeDirection('left');
          setActiveTab(nextTab);
          handleTriggerHaptic([15]);

          if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
          setSwipeToast(`Swiped to ${TAB_DISPLAY_NAMES[nextTab]}`);
          toastTimeoutRef.current = window.setTimeout(() => setSwipeToast(null), 1200);
        }
      } else {
        // Swiped Right -> Move to Previous Tab
        if (currentIndex > 0) {
          const prevTab = SWIPEABLE_TABS[currentIndex - 1];
          setSwipeDirection('right');
          setActiveTab(prevTab);
          handleTriggerHaptic([15]);

          if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
          setSwipeToast(`Swiped to ${TAB_DISPLAY_NAMES[prevTab]}`);
          toastTimeoutRef.current = window.setTimeout(() => setSwipeToast(null), 1200);
        }
      }
    }
  };

  // Keyboard shortcut navigation (Alt + ArrowLeft / ArrowRight & Ctrl/Cmd + K Command Palette)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette((prev) => !prev);
        setCommandQuery('');
        return;
      }
      if (e.key === 'Escape' && showCommandPalette) {
        setShowCommandPalette(false);
        return;
      }
      if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        const currentIndex = SWIPEABLE_TABS.indexOf(activeTab);
        if (currentIndex === -1) return;
        if (e.key === 'ArrowRight' && currentIndex < SWIPEABLE_TABS.length - 1) {
          e.preventDefault();
          setSwipeDirection('left');
          setActiveTab(SWIPEABLE_TABS[currentIndex + 1]);
          handleTriggerHaptic([15]);
        } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
          e.preventDefault();
          setSwipeDirection('right');
          setActiveTab(SWIPEABLE_TABS[currentIndex - 1]);
          handleTriggerHaptic([15]);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, showCommandPalette]);


  const { isInstallable, isInstalled, install } = usePWAInstall();
  const { deviceInfo, refreshDiagnostics, triggerHaptic, shareContent } = useDeviceDiagnostics();

  // Sync theme to document element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'midnight') {
      document.documentElement.classList.add('theme-midnight');
    } else {
      document.documentElement.classList.remove('theme-midnight');
    }
  }, [theme]);

  const handleSelectTheme = (newTheme: AppTheme) => {
    setTheme(newTheme);
    localStorage.setItem('lily_theme', newTheme);
  };

  // Sync swipe bar visibility setting from SettingsTab
  useEffect(() => {
    const syncSettings = () => {
      setShowSwipeBar(localStorage.getItem('lily_show_swipe_bar') !== 'false');
    };
    window.addEventListener('lily-settings-updated', syncSettings);
    return () => window.removeEventListener('lily-settings-updated', syncSettings);
  }, []);

  // Support Android Home Screen App Shortcuts
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (action === 'live') {
      setShowLiveVoice(true);
    } else if (action === 'qr') {
      setShowQRModal(true);
    } else if (action === 'vision') {
      setActiveTab('vision');
    } else if (action === 'device') {
      setActiveTab('device');
    } else if (action === 'notes') {
      setActiveTab('notes');
    }
  }, []);

  const handleTriggerHaptic = (pattern?: number | number[]) => {
    if (enableHaptics) {
      triggerHaptic(pattern);
    }
  };

  const navItems = [
    { id: 'assistant' as ActiveTab, label: 'Lily Chat', icon: Bot },
    { id: 'vision' as ActiveTab, label: 'Vision AI', icon: Camera },
    { id: 'device' as ActiveTab, label: 'Device Hub', icon: Smartphone },
    { id: 'notes' as ActiveTab, label: 'Notes', icon: FileText },
    { id: 'settings' as ActiveTab, label: 'Settings', icon: Settings },
  ];

  return (
    <div
      data-theme={theme}
      className={`h-screen h-[100dvh] max-h-[100dvh] w-full relative flex flex-col md:grid md:grid-cols-[280px_1fr] bg-[var(--bg)] text-[var(--ink)] font-inter overflow-hidden select-none antialiased ${
        theme === 'midnight' ? 'theme-midnight' : ''
      }`}
    >
      {/* Background radial glow per Variation 2 spec (disabled in pure Midnight OLED mode) */}
      {theme === 'dark' && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            backgroundImage:
              'radial-gradient(circle at 0% 0%, rgba(255, 77, 148, 0.05) 0%, transparent 40%), radial-gradient(circle at 100% 100%, rgba(131, 58, 180, 0.05) 0%, transparent 40%)',
          }}
        />
      )}

      {/* Mobile Drawer Overlay Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 md:hidden"
        />
      )}

      {/* Variation 2 Sidebar Navigation (Static on Desktop, Slide-over on Mobile) */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 md:z-30 w-[280px] h-full border-r border-[var(--border)] p-6 bg-[var(--bg)] flex flex-col shrink-0 select-none overflow-y-auto transition-transform duration-200 ease-in-out ${
          mobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <img
              src="/lily-avatar.jpg"
              alt="Lily"
              className="w-8 h-8 rounded-lg object-cover border border-[#ff4d94] shadow-sm"
            />
            <div>
              <h1 className="font-syne font-extrabold text-2xl tracking-tighter text-[#f0f0f2] leading-none">
                LILY
              </h1>
              <span className="font-space text-[9px] uppercase tracking-wider text-[rgba(240,240,250,0.5)]">
                Android Companion
              </span>
            </div>
          </div>
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="md:hidden p-1 rounded-lg text-[rgba(240,240,250,0.5)] hover:text-[#f0f0f2]"
          >
            ✕
          </button>
        </div>

        {/* Primary Navigation */}
        {/* Primary Navigation */}
        <nav className="flex flex-col gap-1.5 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  handleTriggerHaptic(10);
                  setActiveTab(item.id);
                  setMobileSidebarOpen(false);
                }}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition cursor-pointer text-left ${
                  isActive
                    ? 'bg-[rgba(240,240,250,0.08)] text-[#ff4d94] border-l-3 border-[#ff4d94] font-semibold'
                    : 'text-[rgba(240,240,250,0.6)] hover:bg-[rgba(240,240,250,0.04)] hover:text-[#f0f0f2]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#ff4d94]' : ''}`} />
                <span>{item.label}</span>
              </button>
            );
          })}

          {/* Live Voice Special Call */}
          <button
            onClick={() => {
              handleTriggerHaptic(15);
              setShowLiveVoice(true);
              setMobileSidebarOpen(false);
            }}
            className="flex items-center justify-between px-3.5 py-2.5 mt-2 rounded-lg bg-gradient-to-r from-[#ff4d94]/15 to-[#833ab4]/15 border border-[#ff4d94]/30 text-[#f0f0f2] text-sm font-semibold hover:border-[#ff4d94] active:scale-98 transition cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Radio className="w-4 h-4 text-[#ff4d94] animate-pulse" />
              <span>Live Voice Call</span>
            </div>
            <span className="font-space text-[9px] px-1.5 py-0.5 rounded bg-[#ff4d94] text-[#0c0c0e] font-extrabold">
              LIVE
            </span>
          </button>

          {/* AI Features Section */}
          <div className="font-space text-[10px] uppercase tracking-widest text-[rgba(240,240,250,0.5)] mt-6 mb-2 pl-2">
            AI CAPABILITIES
          </div>

          <div className="flex flex-col gap-1">
            <button
              onClick={() => {
                handleTriggerHaptic(10);
                handleOpenThoughtStudio();
                setMobileSidebarOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 transition text-left cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-semibold">Dream Studio (Pictures & Videos)</span>
            </button>

            <button
              onClick={() => {
                handleTriggerHaptic(10);
                setShowVideoModal(true);
                setMobileSidebarOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2] hover:bg-[rgba(240,240,250,0.04)] transition text-left cursor-pointer"
            >
              <Film className="w-3.5 h-3.5 text-[#ff4d94]" />
              <span>Video Spark (Director)</span>
            </button>

            <button
              onClick={() => {
                handleTriggerHaptic(10);
                setShowPlacesModal(true);
                setMobileSidebarOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2] hover:bg-[rgba(240,240,250,0.04)] transition text-left cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>Google Maps & Places</span>
            </button>

            <button
              onClick={() => {
                handleTriggerHaptic(10);
                setShowMusicModal(true);
                setMobileSidebarOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2] hover:bg-[rgba(240,240,250,0.04)] transition text-left cursor-pointer"
            >
              <Music className="w-3.5 h-3.5 text-purple-400" />
              <span>Music & Soundscapes</span>
            </button>

            <div className="flex items-center justify-between px-3 py-2 rounded-lg text-xs text-[rgba(240,240,250,0.7)]">
              <div className="flex items-center gap-2.5">
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <span>Google Search Grounding</span>
              </div>
              <input
                type="checkbox"
                checked={enableSearch}
                onChange={(e) => setEnableSearch(e.target.checked)}
                className="accent-[#ff4d94] cursor-pointer"
              />
            </div>
          </div>

          {/* Android APK section */}
          <div className="font-space text-[10px] uppercase tracking-widest text-[rgba(240,240,250,0.5)] mt-6 mb-2 pl-2">
            ANDROID INSTALLATION
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => {
                setShowInstallModal(true);
                setMobileSidebarOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[rgba(240,240,250,0.05)] hover:bg-[rgba(240,240,250,0.1)] border border-[rgba(240,240,250,0.1)] text-xs text-[#f0f0f2] transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>Install APK / WebAPK</span>
            </button>
            <button
              onClick={() => {
                setShowQRModal(true);
                setMobileSidebarOpen(false);
              }}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[rgba(240,240,250,0.05)] hover:bg-[rgba(240,240,250,0.1)] border border-[rgba(240,240,250,0.1)] text-xs text-[#f0f0f2] transition cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-[#ff4d94]" />
              <span>Scan Phone QR Code</span>
            </button>
          </div>
        </nav>

        {/* Sidebar Footer Meta */}
        <div className="pt-4 border-t border-[rgba(240,240,250,0.1)] font-jetbrains text-[10px] text-[rgba(240,240,250,0.4)] flex flex-col gap-1">
          <div>GEMINI 4 HYDROGEN // ACTIVE</div>
          <div>CLIENT: MFANAFUTHI@OMN1.CO.ZA</div>
        </div>
      </aside>

      {/* Main View Area (Strictly pinned, never moves up from screen) */}
      <main className="flex-1 min-h-0 h-full flex flex-col relative overflow-hidden bg-[var(--bg)]">
        {/* Status Bar Header */}
        <AndroidStatusBar
          deviceInfo={deviceInfo}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          onOpenInstallModal={() => setShowInstallModal(true)}
          onOpenLiveVoice={() => setShowLiveVoice(true)}
          onOpenQRModal={() => setShowQRModal(true)}
          onToggleSidebar={() => setMobileSidebarOpen((prev) => !prev)}
          onOpenCommandPalette={() => {
            handleTriggerHaptic(10);
            setCommandQuery('');
            setShowCommandPalette(true);
          }}
        />

        {/* Offline notification badge if disconnected */}
        {!deviceInfo.isOnline && (
          <div className="shrink-0 bg-amber-500/10 border-b border-amber-500/20 px-4 py-1.5 flex items-center justify-center gap-2 text-xs text-amber-300 font-space">
            <WifiOff className="w-3.5 h-3.5" />
            <span>OFFLINE_MODE // ON-DEVICE LILY ENGINE ACTIVE</span>
          </div>
        )}

        {/* Mobile Swipe-to-Switch Hub Breadcrumbs & Gesture Guide */}
        {showSwipeBar && (
        <div className="md:hidden shrink-0 flex items-center justify-between px-3 py-1.5 bg-[var(--surface)]/70 backdrop-blur-md border-b border-[var(--border)] text-xs font-space select-none">
          <button
            onClick={() => {
              const idx = SWIPEABLE_TABS.indexOf(activeTab);
              if (idx > 0) {
                setSwipeDirection('right');
                setActiveTab(SWIPEABLE_TABS[idx - 1]);
                handleTriggerHaptic([12]);
              }
            }}
            disabled={SWIPEABLE_TABS.indexOf(activeTab) <= 0}
            className="p-1 rounded text-[var(--ink-dim)] hover:text-[var(--ink)] disabled:opacity-20 active:scale-95 transition cursor-pointer"
            title="Previous Tab"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {/* Quick Hub Navigation Pills */}
          <div className="flex items-center gap-1.5">
            {SWIPEABLE_TABS.slice(0, 3).map((tab) => {
              const isActive = activeTab === tab;
              const label = tab === 'assistant' ? 'Chat' : tab === 'vision' ? 'Vision' : 'Device';
              return (
                <button
                  key={tab}
                  onClick={() => {
                    const fromIdx = SWIPEABLE_TABS.indexOf(activeTab);
                    const toIdx = SWIPEABLE_TABS.indexOf(tab);
                    setSwipeDirection(toIdx > fromIdx ? 'left' : 'right');
                    setActiveTab(tab);
                    handleTriggerHaptic([12]);
                  }}
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-tight transition cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent)] text-[var(--bg)] shadow-xs scale-105'
                      : 'text-[var(--ink-dim)] hover:text-[var(--ink)] bg-[var(--ink-faint)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
            <span className="text-[10px] text-[var(--ink-dim)] opacity-30">•</span>
            {SWIPEABLE_TABS.slice(3).map((tab) => {
              const isActive = activeTab === tab;
              const label = tab === 'notes' ? 'Notes' : 'Settings';
              return (
                <button
                  key={tab}
                  onClick={() => {
                    const fromIdx = SWIPEABLE_TABS.indexOf(activeTab);
                    const toIdx = SWIPEABLE_TABS.indexOf(tab);
                    setSwipeDirection(toIdx > fromIdx ? 'left' : 'right');
                    setActiveTab(tab);
                    handleTriggerHaptic([12]);
                  }}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium transition cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent)] text-[var(--bg)] shadow-xs scale-105'
                      : 'text-[var(--ink-dim)] hover:text-[var(--ink)] bg-[var(--ink-faint)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => {
              const idx = SWIPEABLE_TABS.indexOf(activeTab);
              if (idx < SWIPEABLE_TABS.length - 1) {
                setSwipeDirection('left');
                setActiveTab(SWIPEABLE_TABS[idx + 1]);
                handleTriggerHaptic([12]);
              }
            }}
            disabled={SWIPEABLE_TABS.indexOf(activeTab) >= SWIPEABLE_TABS.length - 1}
            className="p-1 rounded text-[var(--ink-dim)] hover:text-[var(--ink)] disabled:opacity-20 active:scale-95 transition cursor-pointer"
            title="Next Tab"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        )}

        {/* Floating Swipe Feedback Toast */}
        {swipeToast && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-[var(--surface)]/95 border border-[var(--accent)]/50 px-3.5 py-1.5 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-2 text-xs font-semibold text-[var(--ink)] animate-in fade-in slide-in-from-top-2 duration-150 pointer-events-none">
            <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-ping" />
            <span>{swipeToast}</span>
          </div>
        )}

        {/* Active Tab Container with Fluid Touch Swipe Support */}
        <div
          key={activeTab}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`flex-1 min-h-0 w-full overflow-hidden flex flex-col relative ${
            swipeDirection === 'left'
              ? 'animate-tab-slide-right'
              : swipeDirection === 'right'
              ? 'animate-tab-slide-left'
              : ''
          }`}
        >
          {activeTab === 'assistant' && (
            <AssistantTab
              deviceInfo={deviceInfo}
              voicePersona={voicePersona}
              enableSearch={enableSearch}
              onToggleSearch={setEnableSearch}
              triggerHaptic={handleTriggerHaptic}
              shareContent={shareContent}
              onOpenLiveVoice={() => setShowLiveVoice(true)}
              onOpenQRModal={() => setShowQRModal(true)}
              currentMood={currentMood}
              onMoodChange={setCurrentMood}
              interactionMode={interactionMode}
              onSelectInteractionMode={handleSelectInteractionMode}
              onOpenThoughtStudio={handleOpenThoughtStudio}
              onOpenPlacesModal={() => setShowPlacesModal(true)}
              onNavigateTab={(tab) => {
                handleTriggerHaptic(10);
                setActiveTab(tab);
              }}
              pendingChatPayload={pendingChatPayload}
              onConsumePendingChat={() => setPendingChatPayload(null)}
            />
          )}

          {activeTab === 'vision' && (
            <CameraVisionTab
              triggerHaptic={handleTriggerHaptic}
              shareContent={shareContent}
              onSendToChat={(text, imageDataUrl) => {
                setPendingChatPayload({
                  id: `vision-${Date.now()}`,
                  text,
                  imageDataUrl,
                });
                setActiveTab('assistant');
              }}
            />
          )}

          {activeTab === 'device' && (
            <DeviceCenterTab
              deviceInfo={deviceInfo}
              onRefresh={refreshDiagnostics}
              triggerHaptic={handleTriggerHaptic}
            />
          )}

          {activeTab === 'notes' && (
            <NotesTab
              triggerHaptic={handleTriggerHaptic}
              shareContent={shareContent}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              theme={theme}
              onSelectTheme={handleSelectTheme}
              voicePersona={voicePersona}
              onSelectVoice={setVoicePersona}
              enableSearch={enableSearch}
              onToggleSearch={setEnableSearch}
              enableHaptics={enableHaptics}
              onToggleHaptics={setEnableHaptics}
              isInstalled={isInstalled}
              onOpenInstallModal={() => setShowInstallModal(true)}
              onOpenQRModal={() => setShowQRModal(true)}
              triggerHaptic={handleTriggerHaptic}
              onOpenLiveVoice={() => setShowLiveVoice(true)}
              interactionMode={interactionMode}
              onSelectInteractionMode={handleSelectInteractionMode}
            />
          )}

        </div>

        {/* Mobile Navigation Dock (Visible only on mobile screens) */}
        <div className="md:hidden shrink-0">
          <BottomNavBar
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            triggerHaptic={() => handleTriggerHaptic(10)}
            onOpenLiveVoice={() => setShowLiveVoice(true)}
          />
        </div>

        {/* Modals */}
        <AndroidInstallModal
          isOpen={showInstallModal}
          onClose={() => setShowInstallModal(false)}
          isInstallable={isInstallable}
          isInstalled={isInstalled}
          onInstall={install}
          onOpenQRModal={() => setShowQRModal(true)}
        />

        <QRCodeInstallModal
          isOpen={showQRModal}
          onClose={() => setShowQRModal(false)}
          triggerHaptic={handleTriggerHaptic}
        />

        <LiveVoiceModal
          isOpen={showLiveVoice}
          onClose={() => setShowLiveVoice(false)}
          triggerHaptic={handleTriggerHaptic}
          currentMood={currentMood}
          onMoodChange={setCurrentMood}
          voicePersona={voicePersona}
          onSaveTranscriptToChat={(transcriptText) => {
            setPendingChatPayload({
              id: `voice-${Date.now()}`,
              text: transcriptText,
            });
            setShowLiveVoice(false);
            setActiveTab('assistant');
          }}
        />

        <VideoSparkModal
          isOpen={showVideoModal}
          onClose={() => setShowVideoModal(false)}
          triggerHaptic={handleTriggerHaptic}
          onSendToChat={(prompt) => {
            setPendingChatPayload({ id: `spark-${Date.now()}`, text: prompt });
            setActiveTab('assistant');
          }}
          onOpenDreamStudio={(prompt, style) => {
            handleOpenThoughtStudio(prompt, 'video', style);
          }}
          onOpenMusicStudio={(cuePrompt) => {
            setMusicInitialCue(cuePrompt);
            setShowVideoModal(false);
            setShowMusicModal(true);
          }}
        />

        <PlacesFinderModal
          isOpen={showPlacesModal}
          onClose={() => setShowPlacesModal(false)}
          triggerHaptic={handleTriggerHaptic}
          onSendToChat={(text) => {
            setPendingChatPayload({ id: `places-${Date.now()}`, text });
            setShowPlacesModal(false);
            setActiveTab('assistant');
          }}
        />

        <MusicSynthesizerModal
          isOpen={showMusicModal}
          onClose={() => setShowMusicModal(false)}
          triggerHaptic={handleTriggerHaptic}
          initialCue={musicInitialCue}
          onSendToChat={(text) => {
            setPendingChatPayload({ id: `music-${Date.now()}`, text });
            setActiveTab('assistant');
          }}
        />

        <ThoughtStudioModal
          isOpen={showThoughtStudio}
          onClose={() => setShowThoughtStudio(false)}
          triggerHaptic={handleTriggerHaptic}
          initialThought={thoughtStudioInitialThought}
          initialType={thoughtStudioInitialType}
          initialStyle={thoughtStudioInitialStyle}
          onSendToChat={(text, media?: ImaginedItem) => {
            setPendingChatPayload({
              id: `dream-${Date.now()}`,
              text,
              generatedMedia: media
                ? {
                    type: media.type,
                    url: media.mediaUrl || media.posterUrl || '',
                    thought: media.thought,
                    prompt: media.prompt,
                    title: media.title,
                    aspectRatio: media.aspectRatio,
                    duration: media.duration,
                  }
                : undefined,
            });
            setActiveTab('assistant');
          }}
        />

        {/* Upgrade #25: Global Quick Command Palette (Ctrl+K / Cmd+K) */}
        {showCommandPalette && (
          <div
            onClick={() => setShowCommandPalette(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-start justify-center pt-[12vh] p-4 animate-in fade-in duration-150 no-swipe"
            data-no-swipe="true"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-[#111116] border border-white/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center gap-2.5 bg-white/[0.02]">
                <Command className="w-4 h-4 text-cyan-400 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={commandQuery}
                  onChange={(e) => setCommandQuery(e.target.value)}
                  placeholder="Jump to hub, launch Dream Studio, toggle theme..."
                  className="flex-1 bg-transparent text-sm text-white placeholder-white/40 focus:outline-none font-inter"
                />
                <button
                  type="button"
                  onClick={() => setShowCommandPalette(false)}
                  className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
                {[
                  { id: 'tab-chat', label: 'Open Lily Chat', hint: 'Assistant Hub', icon: Bot, action: () => setActiveTab('assistant') },
                  { id: 'tab-vision', label: 'Open Vision AI Scanner', hint: 'Camera, OCR & Q&A', icon: Camera, action: () => setActiveTab('vision') },
                  { id: 'tab-device', label: 'Open Device Hub', hint: 'Battery SOT & Benchmark', icon: Smartphone, action: () => setActiveTab('device') },
                  { id: 'tab-notes', label: 'Open Notes & Pomodoro Planner', hint: 'Focus Timer & Tasks', icon: FileText, action: () => setActiveTab('notes') },
                  { id: 'tab-settings', label: 'Open Settings & Custom Persona', hint: 'AI Rules & Theme', icon: Settings, action: () => setActiveTab('settings') },
                  { id: 'act-live', label: 'Start Gemini 4 Hydrogen Live Voice Call', hint: 'Real-Time Call', icon: Radio, action: () => setShowLiveVoice(true) },
                  { id: 'act-dream', label: 'Launch Dream Studio', hint: 'Pictures & Videos', icon: Sparkles, action: () => handleOpenThoughtStudio() },
                  { id: 'act-video', label: 'Launch Video Spark Director', hint: 'Storyboard & Veo Prompts', icon: Film, action: () => setShowVideoModal(true) },
                  { id: 'act-music', label: 'Launch Music & Soundscapes Studio', hint: 'Synth & AI Song Composer', icon: Music, action: () => setShowMusicModal(true) },
                  { id: 'act-places', label: 'Launch Google Maps & Places Finder', hint: 'Local Venues', icon: MapPin, action: () => setShowPlacesModal(true) },
                  {
                    id: 'act-offline',
                    label: 'Run Offline Engine Demo (Password, UUID & Math)',
                    hint: 'Works 100% On-Device',
                    icon: WifiOff,
                    action: () => {
                      setPendingChatPayload({ id: `offline-${Date.now()}`, text: 'help' });
                      setActiveTab('assistant');
                    },
                  },
                  { id: 'act-pomodoro', label: 'Open Daily Planner & Pomodoro Focus', hint: 'Streak & Tasks', icon: FileText, action: () => setActiveTab('notes') },
                  { id: 'act-diag', label: 'Inspect Device Quota & Power Profiles', hint: 'Hardware Hub', icon: Smartphone, action: () => setActiveTab('device') },
                  { id: 'act-backup', label: 'Workspace Backup & Custom Persona', hint: 'Settings Hub', icon: Settings, action: () => setActiveTab('settings') },
                  {
                    id: 'act-search',
                    label: enableSearch ? 'Disable Live Web Search Grounding' : 'Enable Live Web Search Grounding',
                    hint: enableSearch ? 'Currently ON' : 'Currently OFF',
                    icon: Globe,
                    action: () => setEnableSearch((prev) => !prev),
                  },
                  {
                    id: 'act-theme',
                    label: theme === 'dark' ? 'Switch to OLED Pure Midnight Theme' : 'Switch to Cyberpunk Dark Theme',
                    hint: `Active: ${theme.toUpperCase()}`,
                    icon: theme === 'dark' ? Moon : Sun,
                    action: () => handleSelectTheme(theme === 'dark' ? 'midnight' : 'dark'),
                  },
                ]
                  .filter((cmd) => {
                    const q = commandQuery.trim().toLowerCase();
                    if (!q) return true;
                    return cmd.label.toLowerCase().includes(q) || cmd.hint.toLowerCase().includes(q);
                  })
                  .map((cmd) => {
                    const Icon = cmd.icon;
                    return (
                      <button
                        key={cmd.id}
                        type="button"
                        onClick={() => {
                          handleTriggerHaptic(12);
                          cmd.action();
                          setShowCommandPalette(false);
                        }}
                        className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left hover:bg-[#ff4d94]/15 border border-transparent hover:border-[#ff4d94]/30 transition cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-cyan-400 group-hover:text-[#ff4d94] shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{cmd.label}</div>
                            <div className="text-[10px] font-space text-white/45 truncate">{cmd.hint}</div>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-white/30 group-hover:text-[#ff4d94] shrink-0" />
                      </button>
                    );
                  })}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
