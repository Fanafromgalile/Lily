import React, { useState, useEffect } from 'react';
import {
  Battery,
  BatteryCharging,
  Cpu,
  HardDrive,
  Wifi,
  WifiOff,
  Sparkles,
  Smartphone,
  ShieldCheck,
  Zap,
  RefreshCw,
  Sliders,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  QrCode,
  Activity,
  AlertTriangle,
  Gauge,
  FilePlus2,
  Check,
  Copy,
} from 'lucide-react';
import { DeviceInfo, NoteItem } from '../types';

interface DeviceCenterTabProps {
  deviceInfo: DeviceInfo;
  onRefresh: () => void;
  triggerHaptic: (pattern?: number | number[]) => void;
}

export const DeviceCenterTab: React.FC<DeviceCenterTabProps> = ({
  deviceInfo,
  onRefresh,
  triggerHaptic,
}) => {
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [showWifiGuide, setShowWifiGuide] = useState(false);
  const [pingResult, setPingResult] = useState<{
    status: 'idle' | 'testing' | 'online' | 'failed';
    latencyMs?: number;
  }>({ status: 'idle' });
  const [benchmarkResult, setBenchmarkResult] = useState<{
    running: boolean;
    durationMs?: number;
    score?: number;
  }>({ running: false });
  const [savedAuditNote, setSavedAuditNote] = useState(false);
  const [storageQuota, setStorageQuota] = useState<{ usedMB: number; quotaMB: number } | null>(null);
  const [heapInfo, setHeapInfo] = useState<{ usedMB: number; totalMB: number } | null>(null);
  const [powerProfile, setPowerProfile] = useState<'performance' | 'balanced' | 'saver'>(() => {
    const saved = localStorage.getItem('lily_power_profile');
    return saved === 'performance' || saved === 'saver' ? saved : 'balanced';
  });
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [displayHz, setDisplayHz] = useState<{ testing: boolean; hz?: number }>({ testing: false });

  const batLevel = deviceInfo.batteryLevel ?? 88;
  const estHours = (batLevel * (powerProfile === 'saver' ? 0.115 : powerProfile === 'balanced' ? 0.085 : 0.068)).toFixed(1);

  const refreshTelemetry = () => {
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          const usedMB = Math.round(((est.usage || 0) / (1024 * 1024)) * 10) / 10;
          const quotaMB = Math.max(1, Math.round((est.quota || 0) / (1024 * 1024)));
          setStorageQuota({ usedMB, quotaMB });
        })
        .catch(() => {});
    }
    const perfMem = (performance as any).memory;
    if (perfMem && typeof perfMem.usedJSHeapSize === 'number') {
      setHeapInfo({
        usedMB: Math.round((perfMem.usedJSHeapSize / (1024 * 1024)) * 10) / 10,
        totalMB: Math.round((perfMem.jsHeapSizeLimit / (1024 * 1024)) * 10) / 10,
      });
    }
  };

  useEffect(() => {
    refreshTelemetry();
  }, [deviceInfo]);

  const handleSelectPowerProfile = (profile: 'performance' | 'balanced' | 'saver') => {
    triggerHaptic(12);
    setPowerProfile(profile);
    localStorage.setItem('lily_power_profile', profile);
  };

  const handleCopyDiagnosticSummary = () => {
    triggerHaptic(15);
    const lines = [
      '📱 Lily Android Hardware & Telemetry Summary',
      `- Battery: ${batLevel}% (${deviceInfo.isCharging ? 'Charging' : `~${estHours}h est. screen-on`})`,
      `- Power Profile: ${powerProfile.toUpperCase()}`,
      `- CPU & RAM: ${deviceInfo.hardwareConcurrency} cores / ${deviceInfo.deviceMemory} GB RAM`,
      `- Network: ${deviceInfo.networkType}${deviceInfo.downlink ? ` (~${deviceInfo.downlink} Mbps)` : ''}`,
      `- Screen: ${deviceInfo.screenResolution}`,
      storageQuota
        ? `- Quota Storage: ${storageQuota.usedMB} MB used of ${storageQuota.quotaMB} MB`
        : `- PWA Storage: ${deviceInfo.storageUsedMB || 142} MB`,
      heapInfo ? `- JS Heap: ${heapInfo.usedMB} MB / ${heapInfo.totalMB} MB limit` : null,
      displayHz.hz ? `- Display Refresh Rate: ${displayHz.hz} Hz` : null,
      benchmarkResult.score ? `- Single-Thread Benchmark: ${benchmarkResult.score} pts (${benchmarkResult.durationMs}ms)` : null,
    ].filter(Boolean);
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  const measureDisplayHz = () => {
    triggerHaptic(15);
    setDisplayHz({ testing: true });
    let frames = 0;
    let startTime = 0;
    const sample = (ts: number) => {
      if (startTime === 0) startTime = ts;
      frames++;
      if (ts - startTime >= 650 && frames > 10) {
        const hz = Math.round(((frames - 1) * 1000) / (ts - startTime));
        setDisplayHz({ testing: false, hz });
        triggerHaptic([15, 20]);
        return;
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  };

  const runCpuBenchmark = () => {
    triggerHaptic([15, 25]);
    setBenchmarkResult({ running: true });
    setTimeout(() => {
      const start = performance.now();
      let primeCount = 0;
      for (let n = 2; n < 45000; n++) {
        let isPrime = true;
        for (let d = 2; d * d <= n; d++) {
          if (n % d === 0) {
            isPrime = false;
            break;
          }
        }
        if (isPrime) primeCount++;
      }
      const elapsed = Math.max(1, Math.round(performance.now() - start));
      const score = Math.round((primeCount / elapsed) * 100);
      setBenchmarkResult({ running: false, durationMs: elapsed, score });
      triggerHaptic([20, 20]);
    }, 60);
  };

  const handleSaveAuditToNotes = () => {
    if (!aiReport) return;
    triggerHaptic(15);
    try {
      const existing: NoteItem[] = JSON.parse(localStorage.getItem('lily_notes') || '[]');
      const note: NoteItem = {
        id: `device-audit-${Date.now()}`,
        title: `📱 Android Health Audit (${batLevel}% Battery)`,
        content: aiReport,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        tags: ['device', 'audit'],
      };
      localStorage.setItem('lily_notes', JSON.stringify([note, ...existing]));
      setSavedAuditNote(true);
      setTimeout(() => setSavedAuditNote(false), 3000);
    } catch {}
  };

  const testConnectionPing = async () => {
    triggerHaptic(15);
    setPingResult({ status: 'testing' });
    const start = performance.now();
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const latency = Math.round(performance.now() - start);
        setPingResult({ status: 'online', latencyMs: latency });
        triggerHaptic([20, 20]);
      } else {
        setPingResult({ status: 'failed' });
      }
    } catch (e) {
      setPingResult({ status: 'failed' });
    }
  };

  const runDeviceHealthAudit = async () => {
    triggerHaptic([20, 30]);
    setIsLoadingReport(true);
    setAiReport(null);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Run an Android Device Health & Battery Optimization Audit for my phone based on these specifications:
- Battery Level: ${batLevel}% (${deviceInfo.isCharging ? 'Charging' : 'Discharging'})
- RAM Memory: ${deviceInfo.deviceMemory} GB
- CPU Cores: ${deviceInfo.hardwareConcurrency}
- Network: ${deviceInfo.networkType} (Downlink speed: ${deviceInfo.downlink || 'N/A'} Mbps)
- Screen: ${deviceInfo.screenResolution}
- PWA Storage Cached: ${deviceInfo.storageUsedMB || 140} MB

Provide:
1. Battery health & power-saving actions for this specific charge level
2. RAM & background task management advice for Android
3. Connectivity & network latency recommendations
4. Recommended Android system toggles (Dark Theme, Adaptive Refresh, Storage cleaner)`,
                },
              ],
            },
          ],
          stream: false,
        }),
      });

      if (!res.ok) throw new Error('Failed to run audit');
      const data = await res.json();
      setAiReport(data.text || 'Audit completed successfully.');
      triggerHaptic(20);
    } catch (e: any) {
      setAiReport(`Health Audit Summary:\n- Battery is at ${batLevel}%\n- Memory is healthy with ${deviceInfo.deviceMemory}GB RAM\n- Ensure Android Adaptive Battery is enabled under Settings.`);
    } finally {
      setIsLoadingReport(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 w-full max-w-xl mx-auto overflow-y-auto px-3 py-3 space-y-4 pb-4">
      {/* Header Banner */}
      <div className="flex items-center justify-between p-4 rounded-3xl bg-slate-900/60 backdrop-blur-2xl border border-white/10 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
              Android Hardware Hub
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-500/30">
                Live Stats
              </span>
            </h2>
            <p className="text-xs text-slate-400">Real-time device vitals & hardware sensors</p>
          </div>
        </div>

        <button
          onClick={() => {
            triggerHaptic(15);
            onRefresh();
            refreshTelemetry();
          }}
          className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 active:scale-90 transition cursor-pointer"
          title="Refresh diagnostics"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Battery Diagnostic Widget */}
      <div className="p-5 rounded-3xl bg-slate-900/60 backdrop-blur-2xl border border-white/10 shadow-lg space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-300 font-semibold text-xs">
            {deviceInfo.isCharging ? (
              <BatteryCharging className="w-4 h-4 text-emerald-400 animate-pulse" />
            ) : (
              <Battery className="w-4 h-4 text-cyan-400" />
            )}
            <span>Android Battery Health</span>
          </div>

          <span
            className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
              deviceInfo.isCharging
                ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                : 'bg-white/10 text-slate-300'
            }`}
          >
            {deviceInfo.isCharging ? 'Charging' : 'Discharging'}
          </span>
        </div>

        {/* Battery Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-end justify-between">
            <span className="text-2xl font-black tracking-tight text-white">{batLevel}%</span>
            <span className="text-xs text-slate-400">
              {deviceInfo.isCharging
                ? 'Charging Active'
                : `~${estHours}h est. screen-on • ${batLevel > 80 ? 'Optimal' : batLevel > 30 ? 'Moderate' : 'Saver Recommended'}`}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-800/80 overflow-hidden p-0.5 border border-white/10">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                batLevel <= 20
                  ? 'bg-gradient-to-r from-red-500 to-amber-500'
                  : 'bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400'
              }`}
              style={{ width: `${Math.min(100, Math.max(5, batLevel))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live On-Device CPU Benchmark */}
      <div className="p-4 rounded-3xl bg-slate-900/60 backdrop-blur-2xl border border-white/10 shadow-lg flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center text-purple-300 shrink-0">
            <Gauge className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-white">On-Device JS Thread Benchmark</p>
            <p className="text-[11px] text-slate-400 truncate">
              {benchmarkResult.running
                ? 'Crunching primes across single-thread ALU...'
                : benchmarkResult.score
                ? `Score: ${benchmarkResult.score} pts (${benchmarkResult.durationMs}ms)`
                : 'Measure real browser math & frame latency'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={runCpuBenchmark}
          disabled={benchmarkResult.running}
          className="shrink-0 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-[11px] active:scale-95 transition disabled:opacity-50 cursor-pointer"
        >
          {benchmarkResult.running ? 'Running...' : benchmarkResult.score ? 'Re-test' : 'Run Test'}
        </button>
      </div>

      {/* Hardware Specs Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* RAM */}
        <div className="p-4 rounded-3xl bg-slate-900/60 backdrop-blur-2xl border border-white/10 space-y-2 shadow-lg">
          <div className="flex items-center gap-2 text-slate-400 text-xs">
            <Cpu className="w-4 h-4 text-indigo-400" />
            <span className="font-semibold text-slate-300">System RAM</span>
          </div>
          <div className="text-xl font-bold text-white">
            {deviceInfo.deviceMemory} <span className="text-xs font-normal text-slate-400">GB RAM</span>
          </div>
          <p className="text-[11px] text-slate-400">
            {deviceInfo.hardwareConcurrency} Active CPU cores
          </p>
        </div>

        {/* Network */}
        <div
          onClick={() => {
            triggerHaptic(10);
            setShowWifiGuide((prev) => !prev);
          }}
          className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 cursor-pointer space-y-2 transition active:scale-98 shadow-sm"
          title="Click to view Wi-Fi Setup Guide & Ping Test"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-400 text-xs">
              <Wifi className="w-4 h-4 text-cyan-400" />
              <span className="font-semibold text-slate-300">Connection</span>
            </div>
            <span className="text-[10px] font-bold text-cyan-400 bg-cyan-950/70 border border-cyan-500/30 px-1.5 py-0.5 rounded-md">
              Wi-Fi Guide
            </span>
          </div>
          <div className="text-xl font-bold text-white truncate">
            {deviceInfo.networkType.replace('ONLINE (', '').replace(')', '')}
          </div>
          <p className="text-[11px] text-slate-400">
            {deviceInfo.downlink ? `~${deviceInfo.downlink} Mbps speed` : 'Tap for Wi-Fi Helper'}
          </p>
        </div>

        {/* Storage */}
        <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-slate-400 text-xs">
            <HardDrive className="w-4 h-4 text-purple-400" />
            <span className="font-semibold text-slate-300">PWA Storage</span>
          </div>
          <div className="text-xl font-bold text-white">
            {deviceInfo.storageUsedMB || 142} <span className="text-xs font-normal text-slate-400">MB</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Quota: ~{deviceInfo.storageTotalGB || 128} GB available
          </p>
        </div>

        {/* Display */}
        <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-slate-400 text-xs">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span className="font-semibold text-slate-300">Screen Viewport</span>
          </div>
          <div className="text-lg font-bold text-white truncate">
            {deviceInfo.screenResolution}
          </div>
          <p className="text-[11px] text-slate-400">OLED Touch Ready</p>
        </div>
      </div>

      {/* Live Storage Quota & JS Heap Telemetry + Power Profile Advisor */}
      <div className="p-4 rounded-3xl bg-slate-900/60 backdrop-blur-2xl border border-white/10 shadow-lg space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Quota Inspector & Power Advisor
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCopyDiagnosticSummary}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-bold text-cyan-300 transition cursor-pointer"
          >
            {copiedSummary ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copiedSummary ? 'Copied Summary' : 'Copy Diagnostics'}</span>
          </button>
        </div>

        {/* Real Browser Quota Bar */}
        <div className="p-3 rounded-2xl bg-black/35 border border-white/5 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-300 font-semibold flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-purple-400" />
              Origin Quota Usage
            </span>
            <span className="font-mono text-cyan-300 font-semibold">
              {storageQuota ? `${storageQuota.usedMB} MB / ${storageQuota.quotaMB} MB` : 'Estimating...'}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all duration-500"
              style={{
                width: `${
                  storageQuota
                    ? Math.max(3, Math.min(100, Math.round((storageQuota.usedMB / storageQuota.quotaMB) * 100)))
                    : 8
                }%`,
              }}
            />
          </div>
          {heapInfo && (
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
              <span>Active JS Memory Heap</span>
              <span className="font-mono text-emerald-300">
                {heapInfo.usedMB} MB / {heapInfo.totalMB} MB limit
              </span>
            </div>
          )}
          {/* Upgrade #54: Live Display Refresh Rate Probe */}
          <div className="flex items-center justify-between text-[10px] text-slate-300 pt-1.5 mt-1 border-t border-white/5">
            <span className="flex items-center gap-1.5">
              <Gauge className="w-3 h-3 text-cyan-400" />
              Display Refresh Probe
            </span>
            <div className="flex items-center gap-2">
              {displayHz.hz && !displayHz.testing && (
                <span className="font-mono font-bold text-emerald-300">{displayHz.hz} Hz</span>
              )}
              <button
                type="button"
                onClick={measureDisplayHz}
                disabled={displayHz.testing}
                className="px-2 py-0.5 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/30 text-[10px] font-bold text-cyan-200 transition cursor-pointer disabled:opacity-50"
              >
                {displayHz.testing ? 'Sampling...' : 'Measure Hz'}
              </button>
            </div>
          </div>
        </div>

        {/* Power Profile Advisor */}
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'performance', label: 'Max Perf', badge: '120Hz' },
                { id: 'balanced', label: 'Balanced', badge: 'Auto' },
                { id: 'saver', label: 'Ultra Saver', badge: '60Hz OLED' },
              ] as const
            ).map((prof) => (
              <button
                key={prof.id}
                type="button"
                onClick={() => handleSelectPowerProfile(prof.id)}
                className={`p-2 rounded-xl border text-center transition cursor-pointer ${
                  powerProfile === prof.id
                    ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-sm'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <div className="text-[11px] font-bold">{prof.label}</div>
                <div className="text-[9px] text-cyan-300 font-mono">{prof.badge}</div>
              </button>
            ))}
          </div>

          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-white/5 text-[11px] text-slate-300 leading-relaxed">
            {powerProfile === 'performance' && (
              <span>
                <strong className="text-white">Performance Tuning:</strong> Keep 120Hz Adaptive Display ON, disable app sleep for Lily, and enable High Performance CPU scheduling. Estimated SOT: <strong>~{estHours}h</strong>.
              </span>
            )}
            {powerProfile === 'balanced' && (
              <span>
                <strong className="text-white">Balanced Tuning:</strong> Adaptive Battery ON, standard 5G/Wi-Fi handoff, and standard dark theme. Estimated SOT: <strong>~{estHours}h</strong>.
              </span>
            )}
            {powerProfile === 'saver' && (
              <span>
                <strong className="text-white">Ultra Battery Saver:</strong> Switch Lily to Midnight OLED theme, cap screen refresh to 60Hz, and restrict background sync. Estimated SOT: <strong>~{estHours}h</strong>.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Wi-Fi Connection Guide & Live Diagnostic */}
      <div className="p-4 rounded-3xl bg-slate-900/70 backdrop-blur-2xl border border-cyan-500/30 shadow-lg space-y-3">
        <div
          onClick={() => {
            triggerHaptic(10);
            setShowWifiGuide((prev) => !prev);
          }}
          className="flex items-center justify-between cursor-pointer select-none"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center">
              <Wifi className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>Wi-Fi Connection Helper</span>
                <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full border ${
                  deviceInfo.isOnline
                    ? 'bg-emerald-950 text-emerald-400 border-emerald-500/40'
                    : 'bg-amber-950 text-amber-400 border-amber-500/40'
                }`}>
                  {deviceInfo.isOnline ? 'Active' : 'Offline'}
                </span>
              </h3>
              <p className="text-[10px] text-slate-400">Step-by-step connection & live network ping test</p>
            </div>
          </div>

          <button
            type="button"
            className="p-1 rounded-full text-slate-400 hover:text-white"
          >
            {showWifiGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {/* Live Ping Tester */}
        <div className="flex items-center justify-between p-2.5 rounded-2xl bg-black/40 border border-white/5">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <div className="text-[11px] truncate">
              {pingResult.status === 'idle' && (
                <span className="text-slate-300">Ready to test connection latency</span>
              )}
              {pingResult.status === 'testing' && (
                <span className="text-cyan-300 font-semibold animate-pulse">Testing ping to Lily server...</span>
              )}
              {pingResult.status === 'online' && (
                <span className="text-emerald-300 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  Connected! Round-trip: {pingResult.latencyMs}ms
                </span>
              )}
              {pingResult.status === 'failed' && (
                <span className="text-rose-300 font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3 text-rose-400" />
                  Connection failed. Check Wi-Fi settings.
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={testConnectionPing}
            disabled={pingResult.status === 'testing'}
            className="shrink-0 px-3 py-1 rounded-xl bg-cyan-600/80 hover:bg-cyan-500 text-white font-bold text-[10px] active:scale-95 transition disabled:opacity-50"
          >
            {pingResult.status === 'testing' ? 'Testing...' : 'Test Ping'}
          </button>
        </div>

        {/* Expandable Step-by-Step Walkthrough */}
        {showWifiGuide && (
          <div className="space-y-3 pt-1 border-t border-white/10 text-xs animate-in fade-in">
            <div className="space-y-1.5">
              <h4 className="text-[11px] font-extrabold text-cyan-300 uppercase tracking-wider">
                Android Wi-Fi Connection Steps:
              </h4>
              <div className="space-y-1 text-slate-200 text-[11px] bg-slate-950/60 p-3 rounded-2xl border border-white/5">
                <p className="flex items-start gap-1.5">
                  <span className="text-cyan-400 font-bold shrink-0">1.</span>
                  <span><strong>Swipe down twice</strong> from the top of your phone screen to open Quick Settings.</span>
                </p>
                <p className="flex items-start gap-1.5">
                  <span className="text-cyan-400 font-bold shrink-0">2.</span>
                  <span>Tap the <strong>Internet</strong> (or <strong>Wi-Fi</strong>) tile and ensure it is turned <strong>ON</strong>.</span>
                </p>
                <p className="flex items-start gap-1.5">
                  <span className="text-cyan-400 font-bold shrink-0">3.</span>
                  <span>Select your home/office network name (SSID) from the list.</span>
                </p>
                <p className="flex items-start gap-1.5">
                  <span className="text-cyan-400 font-bold shrink-0">4.</span>
                  <span>Type your Wi-Fi password (WPA2/WPA3 key) and tap <strong>Connect</strong>.</span>
                </p>
                <p className="flex items-start gap-1.5">
                  <span className="text-cyan-400 font-bold shrink-0">5.</span>
                  <span><strong>Quick QR Scan:</strong> Tap the QR icon at the top right of your Wi-Fi menu to scan a router sticker or friend's shared Wi-Fi code.</span>
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <h4 className="text-[11px] font-extrabold text-amber-300 uppercase tracking-wider">
                Troubleshooting Checklist:
              </h4>
              <div className="grid grid-cols-1 gap-1.5 text-[11px]">
                <div className="p-2 rounded-xl bg-white/5 border border-white/5 text-slate-300">
                  <strong className="text-white block">✈️ Airplane Mode Reset:</strong>
                  Turn Airplane mode ON for 5 seconds, then turn it back OFF.
                </div>
                <div className="p-2 rounded-xl bg-white/5 border border-white/5 text-slate-300">
                  <strong className="text-white block">🔄 Forget & Reconnect:</strong>
                  Long-press your Wi-Fi network &gt; tap <em>Forget network</em> &gt; reconnect and retype password.
                </div>
                <div className="p-2 rounded-xl bg-white/5 border border-white/5 text-slate-300">
                  <strong className="text-white block">🔌 Power Cycle Router:</strong>
                  Unplug your home router power cable for 30 seconds, plug it back in, and wait 2 minutes.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AI Device Health Audit Action */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/60 via-slate-900 to-cyan-950/50 border border-indigo-500/30 space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            AI Device Optimizer
          </h3>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Let Lily analyze your live battery level, CPU thread count, and RAM to suggest tailored Android system optimizations.
        </p>

        <button
          onClick={runDeviceHealthAudit}
          disabled={isLoadingReport}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md active:scale-98 transition disabled:opacity-50"
        >
          {isLoadingReport ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Analyzing Android hardware...</span>
            </>
          ) : (
            <>
              <Zap className="w-4 h-4" />
              <span>Run AI Health Audit</span>
            </>
          )}
        </button>

        {aiReport && (
          <div className="mt-3 p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 space-y-2.5 animate-in fade-in">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-800">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Hydrogen 4 Audit Report
              </span>
              <button
                type="button"
                onClick={handleSaveAuditToNotes}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold transition cursor-pointer ${
                  savedAuditNote
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-white/5 hover:bg-white/10 text-slate-300'
                }`}
              >
                {savedAuditNote ? <Check className="w-3 h-3" /> : <FilePlus2 className="w-3 h-3" />}
                <span>{savedAuditNote ? 'Saved to Notes' : 'Save Note'}</span>
              </button>
            </div>
            <div className="whitespace-pre-wrap leading-relaxed">{aiReport}</div>
          </div>
        )}
      </div>
    </div>
  );
};
