import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Send,
  Square,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Share2,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Search,
  Image as ImageIcon,
  X,
  Cpu,
  ExternalLink,
  Globe,
  Film,
  Loader2,
  Scale,
  Brain,
  Zap,
  Download,
  Wand2,
  Pin,
  CalendarPlus,
  FilePlus2,
  RefreshCw,
  ShieldCheck,
  ArrowRight,
  Layers,
  CheckCircle2,
  Terminal,
  SlidersHorizontal,
  ListChecks,
  Paperclip,
  FileCode2,
  Bookmark,
  Languages,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ActiveTab,
  ChatMessage,
  DeviceInfo,
  GroundingMetadata,
  LilyMood,
  InteractionDynamicMode,
  ResponseVerbosity,
  PlannerTask,
  NoteItem,
} from '../types';
import { processOfflinePrompt } from '../utils/offlineEngine';

const MOOD_MAP: Record<LilyMood, { emoji: string; label: string; color: string }> = {
  cheerful: { emoji: '🌸', label: 'Cheerful', color: 'text-[#ff4d94] bg-[#ff4d94]/10 border-[#ff4d94]/30' },
  thoughtful: { emoji: '💡', label: 'Thoughtful', color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' },
  empathetic: { emoji: '💖', label: 'Empathetic', color: 'text-rose-400 bg-rose-500/10 border-rose-500/30' },
  playful: { emoji: '✨', label: 'Playful', color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  curious: { emoji: '🔮', label: 'Curious', color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30' },
};

interface AIUpgradeItem {
  id: number;
  title: string;
  category:
    | 'Speed & Control'
    | 'Reasoning & Logic'
    | 'Memory & Context'
    | 'Productivity & Action'
    | 'Multimodal & Creative'
    | 'Vision & Voice'
    | 'System & Tools';
  status: 'Active' | 'Auto' | 'On-Demand';
  summary: string;
  demoPrompt?: string;
  actionType?:
    | 'live'
    | 'dream'
    | 'concise'
    | 'deep'
    | 'search'
    | 'enhance'
    | 'pin_filter'
    | 'export'
    | 'vision'
    | 'notes'
    | 'device'
    | 'settings'
    | 'verify_plus'
    | 'templates'
    | 'slash'
    | 'attach_doc'
    | 'places';
}

const ONE_HUNDRED_AI_UPGRADES: AIUpgradeItem[] = [
  {
    id: 1,
    title: 'Gemini 4 Hydrogen + Dynamic Thinking',
    category: 'Speed & Control',
    status: 'Auto',
    summary: 'Powered by Gemini 4 Hydrogen with adaptive ThinkingLevel (LOW for quick chat, HIGH for code, math & pushback).',
    demoPrompt: 'Compare Red-Black Trees vs B-Trees for flash storage indexing with time and space complexity.',
  },
  {
    id: 2,
    title: 'Adaptive Verbosity Depth Toggle',
    category: 'Speed & Control',
    status: 'Active',
    summary: 'Switch between Concise (2-4 lines), Balanced, and Deep breakdowns directly in the chat header.',
    actionType: 'deep',
  },
  {
    id: 3,
    title: 'One-Tap Prompt Enhancer ("Polish")',
    category: 'Speed & Control',
    status: 'On-Demand',
    summary: 'Rewrites rough thoughts in the input box into sharp, constraint-rich prompts before sending.',
    actionType: 'enhance',
  },
  {
    id: 4,
    title: 'Live Stream Abort / Stop Control',
    category: 'Speed & Control',
    status: 'Active',
    summary: 'Instant AbortController stops streaming generation mid-flight if you want to steer Lily sooner.',
  },
  {
    id: 5,
    title: 'Proactive Auto-Memory Graph',
    category: 'Memory & Context',
    status: 'Auto',
    summary: 'Detects stated goals, preferences, and constraints in dialogue and saves them to persistent memory automatically.',
    demoPrompt: 'Remember that I prefer Kotlin Coroutines with Jetpack Compose and true-black OLED themes.',
  },
  {
    id: 6,
    title: 'Cross-Tab Planner & Battery Awareness',
    category: 'Memory & Context',
    status: 'Auto',
    summary: 'Injects your pending today agenda and Android battery state into chat context so answers fit your day.',
    demoPrompt: 'Based on my pending tasks today and current device battery, what should I tackle first?',
  },
  {
    id: 7,
    title: 'Semantic Chat Search & Pin Bookmarks',
    category: 'Memory & Context',
    status: 'Active',
    summary: 'Search across the conversation or filter by pinned bookmark answers with one tap.',
    actionType: 'pin_filter',
  },
  {
    id: 8,
    title: '1-Tap Verify & Stress-Test Claims',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Audits any Lily answer in Constructive Pushback mode to surface blind spots and verification checks.',
    demoPrompt: 'Stress-test this claim: Microservices always outperform modular monoliths for a 4-person startup.',
  },
  {
    id: 9,
    title: '1-Tap Answer Regeneration',
    category: 'Speed & Control',
    status: 'On-Demand',
    summary: 'Instantly regenerates a fresh perspective or cleaner structure for any assistant response.',
  },
  {
    id: 10,
    title: 'Smart Contextual Follow-Up Chips',
    category: 'Reasoning & Logic',
    status: 'Auto',
    summary: 'Generates 3 tailored next-step prompts below each reply based on topic (code, planning, Android, logic).',
  },
  {
    id: 11,
    title: 'Syntax Code Blocks & 1-Click Copy',
    category: 'Reasoning & Logic',
    status: 'Active',
    summary: 'Renders fenced code snippets with language headers, terminal styling, numbered lists, and 1-click copy.',
    demoPrompt: 'Write a clean TypeScript debounce hook with cleanup and show an example.',
  },
  {
    id: 12,
    title: 'Chat-to-Planner 1-Tap Task Extractor',
    category: 'Productivity & Action',
    status: 'On-Demand',
    summary: 'Extracts timed action items from any reply directly into your Smart Daily Planner.',
    demoPrompt: 'Create a 4-step launch checklist for today at 10am, 1pm, 4pm, and 6pm.',
  },
  {
    id: 13,
    title: 'Chat-to-Notes Bookmark Saver',
    category: 'Productivity & Action',
    status: 'On-Demand',
    summary: 'Saves important insights or research snippets from chat straight into Memos & Notes.',
  },
  {
    id: 14,
    title: 'Thought-to-Visual Dream Studio Link',
    category: 'Multimodal & Creative',
    status: 'Auto',
    summary: 'Detects visual/video ideas in your message and offers a 1-tap launch card into Dream Studio.',
    demoPrompt: 'Visualize a bioluminescent glass conservatory floating above Kyoto in heavy midnight rain.',
  },
  {
    id: 15,
    title: 'Live Voice Context Continuity',
    category: 'Multimodal & Creative',
    status: 'Auto',
    summary: 'Shares recent chat topics & memory nodes with Gemini 4 Hydrogen Live Voice so voice calls pick up seamlessly.',
    actionType: 'live',
  },
  {
    id: 16,
    title: 'Vision Q&A + Direct Chat Handoff',
    category: 'Vision & Voice',
    status: 'Active',
    summary: 'Ask custom follow-up questions on any Vision photo and send the captured image + breakdown straight into Chat.',
    actionType: 'vision',
  },
  {
    id: 17,
    title: '1-Tap Vision Scan-to-Notes Saver',
    category: 'Vision & Voice',
    status: 'On-Demand',
    summary: 'Saves scanned OCR receipts, translated signs, or object breakdowns directly into Notes & Memos in one tap.',
    actionType: 'vision',
  },
  {
    id: 18,
    title: 'Live Call Transcript-to-Chat Saver',
    category: 'Vision & Voice',
    status: 'On-Demand',
    summary: 'Captures spoken Live Voice turns during a call and sends the full conversation summary into Chat on demand.',
    actionType: 'live',
  },
  {
    id: 19,
    title: 'Pomodoro Focus Timer & Auto-Prioritize',
    category: 'Productivity & Action',
    status: 'Active',
    summary: '25-min Focus / 5-min Break Pomodoro timer built into Daily Planner plus 1-tap Priority & Urgent task sorting.',
    actionType: 'notes',
  },
  {
    id: 20,
    title: 'Places Finder Maps Links & Chat Sync',
    category: 'System & Tools',
    status: 'Active',
    summary: 'Clean markdown venue cards with safe Google Maps links and 1-tap itinerary handoff to Lily Chat.',
  },
  {
    id: 21,
    title: '1-Tap Reply Simplify & Checklist',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Instant message actions to distill dense explanations into ELI5 plain English or actionable step checklists.',
  },
  {
    id: 22,
    title: '1-Click Markdown Chat Export (.md)',
    category: 'Productivity & Action',
    status: 'On-Demand',
    summary: 'Downloads the full conversation log cleanly formatted as a portable Markdown (.md) document.',
    actionType: 'export',
  },
  {
    id: 23,
    title: 'Screen-On Estimator & Thread Benchmark',
    category: 'System & Tools',
    status: 'Active',
    summary: 'Live battery screen-on time estimate, on-device JS compute benchmark, and 1-tap AI Audit note saving in Device Hub.',
    actionType: 'device',
  },
  {
    id: 24,
    title: 'Custom Global AI Persona Rule',
    category: 'System & Tools',
    status: 'Auto',
    summary: 'Configure persistent persona rules & 1-tap role presets in Settings synced across Chat and Live Voice.',
    actionType: 'settings',
  },
  {
    id: 25,
    title: 'Global Quick Command Palette (Ctrl/⌘+K)',
    category: 'System & Tools',
    status: 'Active',
    summary: 'Press Ctrl+K / ⌘K anywhere or tap the header Command chip to jump hubs, launch studios, or toggle themes.',
  },
  {
    id: 26,
    title: 'Composer Slash Commands (/)',
    category: 'Speed & Control',
    status: 'Active',
    summary: 'Type "/" in chat to invoke instant workflow commands like /plan, /debug, /translate, /verify, /dream, or /export.',
    actionType: 'slash',
  },
  {
    id: 27,
    title: 'Code & Document File Analysis Upload',
    category: 'Multimodal & Creative',
    status: 'On-Demand',
    summary: 'Attach .ts, .py, .json, .md, .csv, or .txt files directly into Lily Chat for instant architectural review & debugging.',
    actionType: 'attach_doc',
  },
  {
    id: 28,
    title: 'Native Markdown Tables & Callout Blocks',
    category: 'Reasoning & Logic',
    status: 'Auto',
    summary: 'Renders structured comparison tables and > blockquote callouts cleanly inside every chat response.',
    demoPrompt: 'Compare SQLite vs IndexedDB vs Firestore for Android PWAs in a clean Markdown table with a key takeaway blockquote.',
  },
  {
    id: 29,
    title: '1-Tap Multi-Language Translate Lens',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Translate any Lily response instantaneously into Spanish, French, Japanese, isiZulu, or German in one tap.',
  },
  {
    id: 30,
    title: 'Inline Edit & Conversation Branching',
    category: 'Speed & Control',
    status: 'On-Demand',
    summary: 'Edit any previous prompt inline and branch-resend the conversation cleanly from that turn forward.',
  },
  {
    id: 31,
    title: 'Saved Prompt Templates Drawer',
    category: 'Productivity & Action',
    status: 'Active',
    summary: 'Store reusable system/work prompts locally and insert or save drafts in a single tap from the chat composer.',
    actionType: 'templates',
  },
  {
    id: 32,
    title: 'Chain-of-Verification (Verify+) Mode',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Header toggle activating 3-stage Hydrogen verification (Draft -> Challenge Assumptions -> Verify+ Audit block).',
    actionType: 'verify_plus',
  },
  {
    id: 33,
    title: 'Dream Studio Lighting Boosters & Zoom Lightbox',
    category: 'Multimodal & Creative',
    status: 'Active',
    summary: 'Append Golden Hour, Anamorphic Bokeh, Bioluminescent, or Rim Light boosters + fullscreen zoom & gallery remix.',
    actionType: 'dream',
  },
  {
    id: 34,
    title: 'Live Voice Whisper Silent Text Input',
    category: 'Vision & Voice',
    status: 'Active',
    summary: 'Send silent typed prompts directly to Lily while muted during a live Gemini 4 Hydrogen audio call.',
    actionType: 'live',
  },
  {
    id: 35,
    title: 'Live Call Transcript Drawer & 1-Tap Copy',
    category: 'Vision & Voice',
    status: 'Active',
    summary: 'Expand an interactive real-time transcript drawer mid-call and copy or export the conversation effortlessly.',
    actionType: 'live',
  },
  {
    id: 36,
    title: 'Vision Scan History & Quick Lens Bar',
    category: 'Vision & Voice',
    status: 'Active',
    summary: 'Browse your last 6 Vision scans instantly and trigger 1-tap Translate, Extract Bullets, or Explain Simply.',
    actionType: 'vision',
  },
  {
    id: 37,
    title: 'Music Studio Groove Feels, Chords & Surprise Mix',
    category: 'Multimodal & Creative',
    status: 'Active',
    summary: 'Dial in Chill, Tight, or Dreamy groove feel, copy clean chord sheets, or spin a Surprise Mix instantly.',
  },
  {
    id: 38,
    title: 'Planner Streak Tracker & Expandable Notes',
    category: 'Productivity & Action',
    status: 'Active',
    summary: 'Tracks daily completion streaks in Smart Daily Planner and reveals inline expandable task notes safely.',
    actionType: 'notes',
  },
  {
    id: 39,
    title: 'Notes Tag Filters & 1-Tap -> Planner Sync',
    category: 'Productivity & Action',
    status: 'Active',
    summary: 'Filter memos by #vision, #device, or #lily-ai tags and extract action items straight into Today’s Planner.',
    actionType: 'notes',
  },
  {
    id: 40,
    title: 'Expanded Offline Engine Utilities',
    category: 'System & Tools',
    status: 'Auto',
    summary: 'Works offline for Password & UUID v4 generation, Tip/Split calculators, HEX<->RGB colors, and unit conversions.',
    demoPrompt: 'offline: password 16, uuid, #ff4d94, 72 kg to lbs, 450 tip 15%',
  },
  {
    id: 41,
    title: 'Device Hub Storage Quota & Power Advisor',
    category: 'System & Tools',
    status: 'Active',
    summary: 'Live origin storage quota progress bar, JS heap telemetry, Android Power Profiles, and 1-tap Diagnostic Copy.',
    actionType: 'device',
  },
  {
    id: 42,
    title: 'Video Spark -> Music Studio & Script Export',
    category: 'Multimodal & Creative',
    status: 'On-Demand',
    summary: 'Download Director storyboards as Markdown (.md) or launch Music Studio directly pre-loaded with the soundtrack cue.',
  },
  {
    id: 43,
    title: '1-Tap + Memorize Node from Chat',
    category: 'Memory & Context',
    status: 'On-Demand',
    summary: 'Pin any key answer snippet straight into Lily’s backend Persistent Memory Graph with a single tap.',
  },
  {
    id: 44,
    title: 'Workspace JSON Full Backup & Restore',
    category: 'System & Tools',
    status: 'On-Demand',
    summary: 'Export and restore your entire Lily workspace (tasks, notes, persona, theme & templates) as a portable JSON file.',
    actionType: 'settings',
  },
  {
    id: 45,
    title: 'Quick-Swipe Hub Bar Toggle & Haptic Tester',
    category: 'System & Tools',
    status: 'Active',
    summary: 'Toggle the mobile quick-swipe pill bar, test multi-pulse haptic patterns, and inspect expanded ⌘K shortcuts.',
    actionType: 'settings',
  },
  {
    id: 46,
    title: '1-Tap Response Tone & Length Refiner',
    category: 'Speed & Control',
    status: 'On-Demand',
    summary: 'Instantly reshape any Lily response into Shorter, Detailed, or Bullets format straight from the message action bar.',
  },
  {
    id: 47,
    title: 'Persistent Draft Auto-Save & Token Counter',
    category: 'Memory & Context',
    status: 'Auto',
    summary: 'Continuously preserves unsent composer drafts across hub switches and reloads, plus displays an estimated token counter.',
    actionType: 'enhance',
  },
  {
    id: 48,
    title: 'Voice Speed (0.9x–1.35x) & Auto-Speak Mode',
    category: 'Vision & Voice',
    status: 'Active',
    summary: 'Customize TTS playback cadence in Settings and enable hands-free Auto-Speak whenever Lily finishes replying.',
    actionType: 'settings',
  },
  {
    id: 49,
    title: 'Daily Habit Rings & Quick Snapshot Saver',
    category: 'Productivity & Action',
    status: 'Active',
    summary: 'Track daily Hydrate, Move, Deep Focus & Sleep check-in rings in Planner and save a formatted snapshot to Notes.',
    actionType: 'notes',
  },
  {
    id: 50,
    title: 'Places Finder Smart Filters & Bookmarks',
    category: 'System & Tools',
    status: 'Active',
    summary: 'Apply Open Now, Budget Friendly & Top Rated 4.5+ filters in Places & Maps, bookmark favorite queries, and copy results.',
    actionType: 'places',
  },
  {
    id: 51,
    title: 'Offline Base64 Encoder & UTF-8 Decoder',
    category: 'System & Tools',
    status: 'Auto',
    summary: 'Encode or decode Base64 strings 100% on-device even without internet access.',
    demoPrompt: 'offline: encode base64 Lily Gemini 4 Hydrogen',
  },
  {
    id: 52,
    title: 'Offline Unix Epoch Timestamp Converter',
    category: 'System & Tools',
    status: 'Auto',
    summary: 'Instantly view current Unix seconds/milliseconds or convert epoch timestamps to ISO & local time offline.',
    demoPrompt: 'offline: timestamp 1763560800',
  },
  {
    id: 53,
    title: 'Offline Word, Char & Read-Time Counter',
    category: 'System & Tools',
    status: 'Auto',
    summary: 'Count exact words, characters, sentences, and estimated reading speed directly on-device.',
    demoPrompt: 'offline: count words Lily is your lightning-fast Android voice and vision AI companion.',
  },
  {
    id: 54,
    title: 'Live Display Refresh Rate (Hz) Probe',
    category: 'System & Tools',
    status: 'Active',
    summary: 'Measure real display frame cadence (60Hz/90Hz/120Hz) in Device Hub and include it in copied telemetry.',
    actionType: 'device',
  },
  {
    id: 55,
    title: '1-Click All-Notes Markdown Archive (.md)',
    category: 'Productivity & Action',
    status: 'Active',
    summary: 'Export every memo, Vision OCR scan, habit snapshot, and Device audit into one Markdown archive.',
    actionType: 'notes',
  },
  {
    id: 56,
    title: 'Upgrades Directory Instant Keyword Search',
    category: 'Speed & Control',
    status: 'Active',
    summary: 'Filter all 100 Lily intelligence upgrades live by keyword or category inside the modal.',
    actionType: 'slash',
  },
  {
    id: 57,
    title: '1-Tap Clear Draft Control in Composer',
    category: 'Speed & Control',
    status: 'Active',
    summary: 'Wipe long multi-line drafts or pasted templates with a single composer clear icon.',
    actionType: 'enhance',
  },
  {
    id: 58,
    title: 'Developer & Study Slash Commands',
    category: 'Speed & Control',
    status: 'Active',
    summary: 'Use /sql, /regex, /audit, and /study in chat to invoke structured engineering and study workflows.',
    actionType: 'slash',
  },
  {
    id: 59,
    title: 'Ultra-Brief Executive TL;DR Mode',
    category: 'Speed & Control',
    status: 'On-Demand',
    summary: 'Distill complex status updates or technical threads into a 3-bullet executive brief.',
    demoPrompt: 'Give me a 3-bullet executive TL;DR of key risks when migrating a mobile web app to offline-first PWA.',
  },
  {
    id: 60,
    title: 'Strict JSON Schema Output Generator',
    category: 'Speed & Control',
    status: 'On-Demand',
    summary: 'Generate typed API payloads, OpenAPI stubs, and validated JSON fixtures cleanly in fenced code blocks.',
    demoPrompt: 'Generate a strict JSON schema and valid sample payload for an Android device telemetry event.',
  },
  {
    id: 61,
    title: 'Minimal Code Diff & Patch Crafter',
    category: 'Speed & Control',
    status: 'On-Demand',
    summary: 'Produce focused unified diffs without rewriting surrounding working files.',
    demoPrompt: 'Show a minimal TypeScript unified diff that adds exponential backoff with jitter to a fetch retry helper.',
  },
  {
    id: 62,
    title: 'API cURL & Fetch Client Builder',
    category: 'Speed & Control',
    status: 'On-Demand',
    summary: 'Turn endpoint requirements into copyable cURL commands and typed TypeScript fetch wrappers.',
    demoPrompt: 'Write both a cURL command and typed fetch wrapper with AbortController timeout for a REST POST endpoint.',
  },
  {
    id: 63,
    title: 'Conventional Commit Message Generator',
    category: 'Speed & Control',
    status: 'On-Demand',
    summary: 'Format crisp feat/fix/perf commit messages with scope and concise impact bullets.',
    demoPrompt: 'Draft 3 Conventional Commit options for adding swipe-to-switch tabs and Web Audio soundscapes.',
  },
  {
    id: 64,
    title: 'Regex Builder with Edge Test Cases',
    category: 'Speed & Control',
    status: 'On-Demand',
    summary: 'Construct annotated regular expressions plus passing and failing edge-case strings.',
    demoPrompt: 'Build a safe regex for semantic version tags (SemVer) with 4 valid and 4 invalid test cases.',
  },
  {
    id: 65,
    title: 'Root-Cause 5-Whys Problem Drill',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Trace recurring bugs or workflow bottlenecks down to fundamental root causes.',
    demoPrompt: 'Apply a 5-Whys root-cause analysis to why a mobile PWA drops SSE streams when switching background apps.',
  },
  {
    id: 66,
    title: 'Architecture Trade-Off Decision Matrix',
    category: 'Reasoning & Logic',
    status: 'Auto',
    summary: 'Score competing tech choices across latency, offline resilience, cost, and developer ergonomics.',
    demoPrompt: 'Build a decision matrix comparing WebSockets vs Server-Sent Events vs Long Polling for mobile AI streaming.',
  },
  {
    id: 67,
    title: 'Big-O Time & Space Complexity Auditor',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Audit bottlenecks in loops, tree traversals, and state selectors with O(n) improvements.',
    demoPrompt: 'Analyze and optimize an O(n^2) duplicate-finding function in TypeScript down to O(n) time.',
  },
  {
    id: 68,
    title: 'Pre-Mortem Risk & Failure Simulation',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Imagine a feature already failed in production and work backward to prevent every trigger.',
    demoPrompt: 'Run a pre-mortem risk analysis for launching an offline-first voice assistant on low-RAM Android devices.',
  },
  {
    id: 69,
    title: 'Red-Team Devil’s Advocate Debate',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Challenge any strategic thesis with its strongest counterarguments and evidence gaps.',
    demoPrompt: 'Act as a sharp devil’s advocate challenging the idea that single-model routing beats multi-tier routing.',
  },
  {
    id: 70,
    title: 'Socratic Guided Coding Mentor',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Teach concepts through targeted leading questions before revealing final code.',
    demoPrompt: 'Teach me React stale closures using 3 Socratic questions first, then a short visual example.',
  },
  {
    id: 71,
    title: 'Unit & Edge-Case Test Case Generator',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Generate Vitest/Jest suites targeting nullish inputs, boundaries, and concurrency races.',
    demoPrompt: 'Write edge-case unit tests for a date parser handling leap years, timezones, and malformed inputs.',
  },
  {
    id: 72,
    title: 'Plain-English Policy & Clause Decoder',
    category: 'Reasoning & Logic',
    status: 'On-Demand',
    summary: 'Translate dense terms, permissions, or specs into plain-spoken obligations and red flags.',
    demoPrompt: 'Explain what permissions android.permission.RECORD_AUDIO and WAKE_LOCK mean in plain language for users.',
  },
  {
    id: 73,
    title: 'Stack Preference & Library Memory Calibration',
    category: 'Memory & Context',
    status: 'Auto',
    summary: 'Calibrate Lily to default automatically to your preferred languages, frameworks, and UI conventions.',
    demoPrompt: 'Remember that my default stack is React + TypeScript + Tailwind CSS with functional hooks and clean modularity.',
  },
  {
    id: 74,
    title: 'Work vs Personal Context Boundary Rule',
    category: 'Memory & Context',
    status: 'Auto',
    summary: 'Separate work engineering specs from personal wellness routines across chat and planner.',
    demoPrompt: 'Remember to tag engineering and launch tasks as work priority and gym or sleep goals as health.',
  },
  {
    id: 75,
    title: 'Long-Term Sprint Goal Pinning',
    category: 'Memory & Context',
    status: 'On-Demand',
    summary: 'Anchor active weekly milestones in Persistent Memory so answers align with your sprint target.',
    demoPrompt: 'Remember my current sprint goal: ship a rock-solid, zero-lag Android PWA experience under 120ms responsiveness.',
  },
  {
    id: 76,
    title: 'Battery-Aware Heavy Task Scheduling',
    category: 'Memory & Context',
    status: 'Auto',
    summary: 'Weigh current Android charge and charging state when recommending intensive builds or travel errands.',
    demoPrompt: 'Check my battery status right now and suggest whether to run heavy local tasks or defer until plugged in.',
  },
  {
    id: 77,
    title: 'Audience Reading-Level Adapter',
    category: 'Memory & Context',
    status: 'On-Demand',
    summary: 'Instantaneously shift explanations from beginner-friendly clarity to kernel-level senior engineering depth.',
    demoPrompt: 'Explain how Web Audio API GainNodes and BiquadFilters work first for a beginner, then for an audio DSP engineer.',
  },
  {
    id: 78,
    title: 'Multi-Turn Code + Screenshot Reasoning',
    category: 'Memory & Context',
    status: 'Active',
    summary: 'Combine uploaded source files with camera/gallery screenshots for joint visual + code debugging.',
    actionType: 'attach_doc',
  },
  {
    id: 79,
    title: 'Friday Weekly Retrospective Builder',
    category: 'Productivity & Action',
    status: 'On-Demand',
    summary: 'Turn messy wins, blockers, and unfinished tasks into a crisp retrospective with next-week focus goals.',
    demoPrompt: 'Help me structure a concise Weekly Retrospective template: Top 3 Wins, Key Blockers, Lessons, Next Monday Focus.',
  },
  {
    id: 80,
    title: 'Crisp Outreach & Follow-Up Email Writer',
    category: 'Productivity & Action',
    status: 'On-Demand',
    summary: 'Draft zero-fluff follow-up messages tailored with clear asks and respectful scheduling slots.',
    demoPrompt: 'Write 2 crisp follow-up email drafts (warm vs ultra-direct) for checking in on a mobile app beta test.',
  },
  {
    id: 81,
    title: 'Timeboxed 30-Min Meeting Agenda Crafter',
    category: 'Productivity & Action',
    status: 'On-Demand',
    summary: 'Generate minute-by-minute meeting agendas with decision owners and pre-read bullets.',
    demoPrompt: 'Create a tight 30-minute sprint triage agenda split into exact minute blocks with clear decision outcomes.',
  },
  {
    id: 82,
    title: 'Active-Recall Flashcard & Quiz Builder',
    category: 'Productivity & Action',
    status: 'On-Demand',
    summary: 'Convert any technical topic into spaced-repetition flashcards with hidden answer drills.',
    demoPrompt: 'Quiz me with 5 active-recall flashcards on HTTP caching headers (ETag, Cache-Control, Stale-While-Revalidate).',
  },
  {
    id: 83,
    title: 'Reproducible Bug Report Triage Template',
    category: 'Productivity & Action',
    status: 'On-Demand',
    summary: 'Structure chaotic error descriptions into clean Repro Steps, Expected vs Actual, and Environment specs.',
    demoPrompt: 'Turn this issue into a clean bug report: mobile audio cuts out after 30s when screen locks on Android.',
  },
  {
    id: 84,
    title: 'User-Friendly Changelog & Release Notes',
    category: 'Productivity & Action',
    status: 'On-Demand',
    summary: 'Group raw feature lists into polished Added / Improved / Fixed changelog highlights.',
    demoPrompt: 'Format polished release notes showcasing Lily v2.5 with 100 AI Upgrades, Live Voice, and Habit Rings.',
  },
  {
    id: 85,
    title: 'Dream Studio 9:16 OLED Wallpaper Forge',
    category: 'Multimodal & Creative',
    status: 'Active',
    summary: 'Jump into Dream Studio prepped for crisp vertical 9:16 cyberpunk & true-black AMOLED wallpapers.',
    actionType: 'dream',
  },
  {
    id: 86,
    title: 'Dream Studio Kinetic Video Concept Loop',
    category: 'Multimodal & Creative',
    status: 'Active',
    summary: 'Generate AI poster stills paired with smooth ambient synth scoring and canvas motion playback.',
    actionType: 'dream',
  },
  {
    id: 87,
    title: 'Creative Prompt Mood & Palette Mixer',
    category: 'Multimodal & Creative',
    status: 'On-Demand',
    summary: 'Craft layered visual prompts with camera lens, color grading, and atmospheric lighting notes.',
    demoPrompt: 'Design 3 ultra-vivid visual scene prompts pairing true-black OLED contrast with pink neon (#ff4d94) and rain reflections.',
  },
  {
    id: 88,
    title: 'Video Spark 30s Reel & Pacing Blueprint',
    category: 'Multimodal & Creative',
    status: 'On-Demand',
    summary: 'Break short-form reels into hook, mid-build shot transitions, camera moves, and soundtrack cues.',
    demoPrompt: 'Outline a 30-second cyberpunk product teaser reel broken into 5 shots with camera motion and audio cues.',
  },
  {
    id: 89,
    title: 'Focus Lo-Fi & Ambient Study Scoring',
    category: 'Multimodal & Creative',
    status: 'On-Demand',
    summary: 'Design chord progressions, BPM targets, and instrumentation prompts for deep coding sessions.',
    demoPrompt: 'Compose a 78 BPM warm lo-fi chill chord progression in Fmaj7 with vinyl texture notes for deep coding focus.',
  },
  {
    id: 90,
    title: 'High-Energy Cyberpunk Synth Bass Prompt',
    category: 'Multimodal & Creative',
    status: 'On-Demand',
    summary: 'Craft arpeggiated analog synthwave and pulsing bassline arrangements for creative sprints.',
    demoPrompt: 'Create a 118 BPM D-minor cyberpunk synthwave arrangement cue with gated snare and arpeggio voicings.',
  },
  {
    id: 91,
    title: 'World-Building & Character Lore Architect',
    category: 'Multimodal & Creative',
    status: 'On-Demand',
    summary: 'Develop atmospheric cyberpunk cities, factions, sensory details, and character arcs rapidly.',
    demoPrompt: 'Invent an atmospheric orbital rain-district setting with 3 distinct factions and a sensory scene hook.',
  },
  {
    id: 92,
    title: 'Live Voice Gentle Empathy Aura Mode',
    category: 'Vision & Voice',
    status: 'Active',
    summary: 'Open Gemini 4 Hydrogen Live Voice with warm ambient pads tuned for calm reflection and decompression.',
    actionType: 'live',
  },
  {
    id: 93,
    title: 'Live Voice Curious Brainstorm Co-Pilot',
    category: 'Vision & Voice',
    status: 'Active',
    summary: 'Launch real-time two-way audio brainstorming while keeping whispered text cues ready if muted.',
    actionType: 'live',
  },
  {
    id: 94,
    title: 'Vision OCR Receipt & Expense Breakdown',
    category: 'Vision & Voice',
    status: 'Active',
    summary: 'Point Android camera at receipts or invoices, extract totals with Vision AI, and save to Notes.',
    actionType: 'vision',
  },
  {
    id: 95,
    title: 'Vision Whiteboard Diagram-to-Specs',
    category: 'Vision & Voice',
    status: 'Active',
    summary: 'Snap handwritten flowcharts or system sketches and convert them into structured chat specs.',
    actionType: 'vision',
  },
  {
    id: 96,
    title: 'Vision Hardware & Error Code Inspector',
    category: 'Vision & Voice',
    status: 'Active',
    summary: 'Scan router LEDs, BIOS errors, or Android crash dialogs with targeted troubleshooting steps.',
    actionType: 'vision',
  },
  {
    id: 97,
    title: 'Android Memory & Background Drain Advisor',
    category: 'System & Tools',
    status: 'Active',
    summary: 'Inspect active JS heap, origin quota, and battery screen-on time estimates in Device Hub.',
    actionType: 'device',
  },
  {
    id: 98,
    title: 'OWASP Mobile & Web Security Pre-Flight',
    category: 'System & Tools',
    status: 'On-Demand',
    summary: 'Audit API endpoints, storage hygiene, CORS, and XSS/CSRF posture before deployment.',
    demoPrompt: 'Run a practical 8-point security hardening checklist for an Express + React PWA API server.',
  },
  {
    id: 99,
    title: 'Kotlin & Jetpack Compose Architecture Helper',
    category: 'System & Tools',
    status: 'On-Demand',
    summary: 'Design clean Android ViewModel, StateFlow, and Compose Material 3 patterns cleanly.',
    demoPrompt: 'Show a concise Android Jetpack Compose + StateFlow pattern for debounced search with UiState sealing.',
  },
  {
    id: 100,
    title: 'PWA Offline Cache & Manifest Inspector',
    category: 'System & Tools',
    status: 'On-Demand',
    summary: 'Troubleshoot Android installability, Service Worker stale cache issues, and display: standalone.',
    demoPrompt: 'Diagnose the top 5 reasons an Android PWA fails installability checks or serves stale Service Worker assets.',
  },
];

interface PromptTemplateItem {
  id: string;
  title: string;
  prompt: string;
  isCustom?: boolean;
}

const DEFAULT_PROMPT_TEMPLATES: PromptTemplateItem[] = [
  {
    id: 'tpl-arch',
    title: 'Architecture Audit',
    prompt: 'Review this design for scalability bottlenecks, failure modes, and concrete refactoring steps:\n\n',
  },
  {
    id: 'tpl-debug',
    title: 'Root Cause Debug',
    prompt: 'Trace the exact root cause of this bug step-by-step and provide the minimal verified fix:\n\n',
  },
  {
    id: 'tpl-exec',
    title: 'Executive Summary',
    prompt: 'Summarize the following into 3 crisp bullets, key risks, and bold next actions:\n\n',
  },
  {
    id: 'tpl-eli5',
    title: 'Analogy Explainer',
    prompt: 'Explain this concept using an intuitive real-world analogy plus a technical precision takeaway:\n\n',
  },
];

interface SlashCommandItem {
  cmd: string;
  desc: string;
  insertText?: string;
  action?: 'dream' | 'export' | 'offline' | 'verify_plus' | 'plan';
}

const SLASH_COMMANDS: SlashCommandItem[] = [
  { cmd: '/plan', desc: 'Build a timed priority agenda for today', insertText: 'Help me build a realistic timed plan for today based on: ' },
  { cmd: '/summarize', desc: 'Summarize text into crisp key bullets', insertText: 'Summarize the following into concise bullet points:\n' },
  { cmd: '/debug', desc: 'Diagnose code or Android system errors', insertText: 'Debug this issue step-by-step and give the exact fix:\n' },
  { cmd: '/sql', desc: 'Optimize SQL query & add safe indexing tips', insertText: 'Optimize this SQL query, explain index strategy, and prevent N+1 issues:\n' },
  { cmd: '/regex', desc: 'Craft a clean Regex pattern with edge test cases', insertText: 'Build a well-explained regular expression with 4 valid and 4 invalid test cases for: ' },
  { cmd: '/audit', desc: 'Run security & reliability code review', insertText: 'Audit this code or architecture for security risks, race conditions, and edge cases:\n' },
  { cmd: '/study', desc: 'Create 5 active-recall study flashcards', insertText: 'Create 5 active-recall flashcards (Question -> Hint -> Concise Answer) to master: ' },
  { cmd: '/translate', desc: 'Translate text cleanly to another language', insertText: 'Translate the following to English/Spanish cleanly:\n' },
  { cmd: '/verify', desc: 'Toggle Verify+ Chain-of-Verification mode', action: 'verify_plus' },
  { cmd: '/dream', desc: 'Open Dream Studio picture/video generator', action: 'dream' },
  { cmd: '/export', desc: 'Download chat transcript as Markdown (.md)', action: 'export' },
  { cmd: '/offline', desc: 'Run local Password / UUID / Base64 / Epoch / Math utilities', insertText: 'password 16, uuid, encode base64 Lily' },
];

function detectMood(text: string): LilyMood {
  const lower = text.toLowerCase();
  if (lower.includes('why') || lower.includes('how') || lower.includes('analyze') || lower.includes('code') || lower.includes('solve')) {
    return 'thoughtful';
  }
  if (lower.includes('feel') || lower.includes('sorry') || lower.includes('thank') || lower.includes('love') || lower.includes('care')) {
    return 'empathetic';
  }
  if (lower.includes('joke') || lower.includes('fun') || lower.includes('game') || lower.includes('haha') || lower.includes('story')) {
    return 'playful';
  }
  if (lower.includes('search') || lower.includes('news') || lower.includes('latest') || lower.includes('who') || lower.includes('what')) {
    return 'curious';
  }
  return 'cheerful';
}

function formatInlineSegments(text: string): React.ReactNode[] {
  // Split inline code `...` and bold **...**
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('`') && token.endsWith('`') && token.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-black/50 border border-white/10 font-jetbrains text-[12px] text-cyan-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('**') && token.endsWith('**') && token.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function FormattedMessage({
  text,
  messageId,
  copiedCodeKey,
  onCopyCode,
}: {
  text: string;
  messageId: string;
  copiedCodeKey: string | null;
  onCopyCode: (key: string, code: string) => void;
}) {
  if (!text) return null;

  // Split by fenced code blocks ```lang ... ```
  const blocks = text.split(/(```[\w-]*\n[\s\S]*?```)/g);

  return (
    <div className="space-y-1">
      {blocks.map((block, bIdx) => {
        if (block.startsWith('```') && block.endsWith('```')) {
          const firstNewline = block.indexOf('\n');
          const lang = firstNewline > 3 ? block.slice(3, firstNewline).trim() : 'code';
          const codeBody = (firstNewline !== -1 ? block.slice(firstNewline + 1, -3) : block.slice(3, -3)).replace(/\n$/, '');
          const codeKey = `${messageId}-code-${bIdx}`;
          const isCopied = copiedCodeKey === codeKey;

          return (
            <div
              key={bIdx}
              className="my-2.5 rounded-xl overflow-hidden border border-white/15 bg-[#09090d] shadow-md no-swipe"
              data-no-swipe="true"
            >
              <div className="flex items-center justify-between px-3 py-1.5 bg-white/5 border-b border-white/10">
                <div className="flex items-center gap-1.5 font-jetbrains text-[10px] uppercase tracking-wider text-cyan-300">
                  <Terminal className="w-3 h-3" />
                  <span>{lang || 'snippet'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onCopyCode(codeKey, codeBody)}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-[10px] font-space text-white/75 hover:text-white transition cursor-pointer"
                >
                  {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="p-3 overflow-x-auto text-[12px] leading-relaxed font-jetbrains text-emerald-200/95">
                <code>{codeBody}</code>
              </pre>
            </div>
          );
        }

        const lines = block.split('\n');
        const nodes: React.ReactNode[] = [];
        let idx = 0;

        while (idx < lines.length) {
          const line = lines[idx];
          const trimmed = line.trim();

          // Markdown Table Grouping (Upgrade #28)
          if (trimmed.startsWith('|') && trimmed.endsWith('|') && trimmed.length > 2) {
            const tableLines: string[] = [];
            while (idx < lines.length && lines[idx].trim().startsWith('|') && lines[idx].trim().endsWith('|')) {
              tableLines.push(lines[idx].trim());
              idx++;
            }
            const parsedRows = tableLines
              .filter((row) => !/^\|[\s:-]+\|$/.test(row.replace(/\|[\s:-]+/g, '|---').replace(/\s+/g, '')))
              .map((row) =>
                row
                  .slice(1, -1)
                  .split('|')
                  .map((cell) => cell.trim())
              );

            if (parsedRows.length > 0) {
              const header = parsedRows[0];
              const bodyRows = parsedRows.slice(1);
              nodes.push(
                <div key={`tbl-${bIdx}-${idx}`} className="my-2.5 overflow-x-auto rounded-xl border border-white/15 bg-[#09090d]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-white/5 border-b border-white/10">
                        {header.map((col, cIdx) => (
                          <th key={cIdx} className="px-3 py-2 font-syne font-bold text-cyan-300 whitespace-nowrap">
                            {formatInlineSegments(col)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {bodyRows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-b border-white/5 last:border-b-0 hover:bg-white/[0.02]">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 text-[rgba(240,240,250,0.88)] align-top">
                              {formatInlineSegments(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
              continue;
            }
          }

          // Blockquote callouts (Upgrade #28)
          if (trimmed.startsWith('> ')) {
            const quoteLines: string[] = [];
            while (idx < lines.length && lines[idx].trim().startsWith('> ')) {
              quoteLines.push(lines[idx].trim().slice(2));
              idx++;
            }
            nodes.push(
              <blockquote
                key={`bq-${bIdx}-${idx}`}
                className="my-2 pl-3 pr-2.5 py-2 border-l-2 border-cyan-400 bg-cyan-500/5 rounded-r-lg text-xs text-cyan-100/90 space-y-1"
              >
                {quoteLines.map((ql, qIdx) => (
                  <p key={qIdx} className="leading-relaxed">
                    {formatInlineSegments(ql)}
                  </p>
                ))}
              </blockquote>
            );
            continue;
          }

          if (line.startsWith('### ')) {
            nodes.push(
              <h4 key={idx} className="font-syne text-sm font-bold text-[#ff4d94] mt-2.5 mb-1">
                {formatInlineSegments(line.replace(/^###\s+/, ''))}
              </h4>
            );
          } else if (line.startsWith('## ')) {
            nodes.push(
              <h3 key={idx} className="font-syne text-base font-bold text-[#f0f0f2] mt-3 mb-1">
                {formatInlineSegments(line.replace(/^##\s+/, ''))}
              </h3>
            );
          } else if (line.startsWith('# ')) {
            nodes.push(
              <h2 key={idx} className="font-syne text-lg font-extrabold text-[#f0f0f2] mt-3.5 mb-1.5">
                {formatInlineSegments(line.replace(/^#\s+/, ''))}
              </h2>
            );
          } else if (trimmed.startsWith('*(') && trimmed.endsWith(')*')) {
            nodes.push(
              <p key={idx} className="font-space text-[11px] text-amber-300 font-medium italic mb-1.5">
                {trimmed.slice(2, -2)}
              </p>
            );
          } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            nodes.push(
              <div key={idx} className="flex items-start gap-2 my-1 pl-1 text-[rgba(240,240,250,0.88)] font-inter text-sm">
                <span className="text-[#ff4d94] font-bold shrink-0 mt-0.5">•</span>
                <span>{formatInlineSegments(trimmed.slice(2))}</span>
              </div>
            );
          } else {
            const numberedMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
            if (numberedMatch) {
              nodes.push(
                <div key={idx} className="flex items-start gap-2 my-1 pl-1 text-[rgba(240,240,250,0.88)] font-inter text-sm">
                  <span className="font-jetbrains text-[11px] font-bold text-cyan-400 shrink-0 mt-0.5">
                    {numberedMatch[1]}.
                  </span>
                  <span>{formatInlineSegments(numberedMatch[2])}</span>
                </div>
              );
            } else if (!trimmed) {
              nodes.push(<div key={idx} className="h-1.5" />);
            } else {
              nodes.push(
                <p key={idx} className="my-1 leading-relaxed text-[rgba(240,240,250,0.9)] font-inter text-sm">
                  {formatInlineSegments(line)}
                </p>
              );
            }
          }
          idx++;
        }

        return <React.Fragment key={bIdx}>{nodes}</React.Fragment>;
      })}
    </div>
  );
}

export interface PendingChatPayload {
  id: string;
  text: string;
  imageDataUrl?: string;
  generatedMedia?: ChatMessage['generatedMedia'];
}

interface AssistantTabProps {
  deviceInfo: DeviceInfo;
  voicePersona: string;
  enableSearch: boolean;
  onToggleSearch: (val: boolean) => void;
  triggerHaptic: (pattern?: number | number[]) => void;
  shareContent: (data: { title: string; text: string }) => Promise<any>;
  onOpenLiveVoice: () => void;
  onOpenQRModal?: () => void;
  currentMood?: LilyMood;
  onMoodChange?: (mood: LilyMood) => void;
  interactionMode?: InteractionDynamicMode;
  onSelectInteractionMode?: (mode: InteractionDynamicMode) => void;
  onOpenThoughtStudio?: (thought?: string, type?: 'picture' | 'video') => void;
  onOpenPlacesModal?: () => void;
  onNavigateTab?: (tab: ActiveTab) => void;
  pendingChatPayload?: PendingChatPayload | null;
  onConsumePendingChat?: () => void;
}

export const AssistantTab: React.FC<AssistantTabProps> = ({
  deviceInfo,
  voicePersona,
  enableSearch,
  onToggleSearch,
  triggerHaptic,
  shareContent,
  onOpenLiveVoice,
  currentMood = 'cheerful',
  onMoodChange,
  interactionMode = 'adaptive',
  onSelectInteractionMode,
  onOpenThoughtStudio,
  onOpenPlacesModal,
  onNavigateTab,
  pendingChatPayload,
  onConsumePendingChat,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'model',
      mood: 'cheerful',
      text: `Hello! I'm **Lily**, your upgraded Android AI companion.\n\nI now run **100 AI upgrades** across Chat, Verify+ reasoning, Document & Code uploads, Slash Commands, Prompt Templates, Response Refiner, Voice Cadence, Habit Rings, Places Filters, Offline Utilities, and Hardware Telemetry.\n\nTap **✨ 100 AI Upgrades** below to search, inspect, or test them all!`,
      followUps: [
        'Show me what the 100 AI upgrades can do',
        'Help me plan my top 3 priorities today',
        'Visualize a futuristic midnight Tokyo rooftop',
      ],
      timestamp: Date.now(),
    },
  ]);

  const [input, setInput] = useState<string>(() => localStorage.getItem('lily_chat_draft') || '');
  const [isLoading, setIsLoading] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [attachedFile, setAttachedFile] = useState<ChatMessage['attachedFile'] | null>(null);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedCodeKey, setCopiedCodeKey] = useState<string | null>(null);

  // 100 Upgrades Controls & Action States
  const [verbosity, setVerbosity] = useState<ResponseVerbosity>(() => {
    const saved = localStorage.getItem('lily_verbosity');
    return saved === 'concise' || saved === 'deep' ? saved : 'balanced';
  });
  const [deepVerify, setDeepVerify] = useState<boolean>(false);
  const [showSearchBar, setShowSearchBar] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [pinnedOnlyFilter, setPinnedOnlyFilter] = useState(false);
  const [showUpgradesModal, setShowUpgradesModal] = useState(false);
  const [selectedUpgradeCategory, setSelectedUpgradeCategory] = useState<string>('All');
  const [upgradeSearchQuery, setUpgradeSearchQuery] = useState('');
  const [actionToast, setActionToast] = useState<{ text: string; targetTab?: ActiveTab } | null>(null);
  const [extractingTaskMsgId, setExtractingTaskMsgId] = useState<string | null>(null);
  const [translateOpenMsgId, setTranslateOpenMsgId] = useState<string | null>(null);
  const [refineOpenMsgId, setRefineOpenMsgId] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => localStorage.getItem('lily_auto_speak') === 'true');
  const [speechRate, setSpeechRate] = useState<number>(() => {
    const parsed = parseFloat(localStorage.getItem('lily_speech_rate') || '1.0');
    return Number.isFinite(parsed) ? parsed : 1.0;
  });
  const [editingUserMsgId, setEditingUserMsgId] = useState<string | null>(null);
  const [editingUserText, setEditingUserText] = useState('');
  const [showTemplatesDrawer, setShowTemplatesDrawer] = useState(false);
  const [newTemplateTitle, setNewTemplateTitle] = useState('');
  const [promptTemplates, setPromptTemplates] = useState<PromptTemplateItem[]>(() => {
    try {
      const saved = localStorage.getItem('lily_prompt_templates');
      const custom: PromptTemplateItem[] = saved ? JSON.parse(saved) : [];
      return [...custom, ...DEFAULT_PROMPT_TEMPLATES];
    } catch {
      return DEFAULT_PROMPT_TEMPLATES;
    }
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docFileInputRef = useRef<HTMLInputElement>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const showToast = (text: string, targetTab?: ActiveTab) => {
    setActionToast({ text, targetTab });
    setTimeout(() => setActionToast(null), 4000);
  };

  useEffect(() => {
    localStorage.setItem('lily_verbosity', verbosity);
  }, [verbosity]);

  // Upgrade #47: Persistent Composer Draft Auto-Save
  useEffect(() => {
    localStorage.setItem('lily_chat_draft', input);
  }, [input]);

  // Upgrade #48: Sync Voice Cadence & Auto-Speak settings live
  useEffect(() => {
    const syncVoiceSettings = () => {
      setAutoSpeak(localStorage.getItem('lily_auto_speak') === 'true');
      const parsed = parseFloat(localStorage.getItem('lily_speech_rate') || '1.0');
      setSpeechRate(Number.isFinite(parsed) ? parsed : 1.0);
    };
    window.addEventListener('lily-settings-updated', syncVoiceSettings);
    window.addEventListener('storage', syncVoiceSettings);
    return () => {
      window.removeEventListener('lily-settings-updated', syncVoiceSettings);
      window.removeEventListener('storage', syncVoiceSettings);
    };
  }, []);

  // Auto-scroll to bottom when messages change (unless filtering/searching)
  useEffect(() => {
    if (!chatSearchQuery && !pinnedOnlyFilter) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, chatSearchQuery, pinnedOnlyFilter]);

  // Load server chat history on mount
  useEffect(() => {
    fetch('/api/chats')
      .then((res) => res.json())
      .then((data) => {
        if (data.messages && Array.isArray(data.messages) && data.messages.length > 0) {
          setMessages((prev) => {
            const welcome = prev.find((m) => m.id === 'welcome');
            const serverMsgs: ChatMessage[] = data.messages.map((m: any) => ({
              id: m.id || `msg-${Date.now()}-${Math.random()}`,
              role: m.role || 'user',
              text: m.text || '',
              timestamp: m.timestamp || Date.now(),
              groundingMetadata: m.groundingMetadata,
              image: m.image,
              mood: m.mood || 'cheerful',
            }));
            return welcome ? [welcome, ...serverMsgs] : serverMsgs;
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleClearServerChat = async () => {
    triggerHaptic(20);
    abortControllerRef.current?.abort();
    try {
      await fetch('/api/chats', { method: 'DELETE' });
    } catch (e) {}
    setMessages([
      {
        id: 'welcome',
        role: 'model',
        mood: 'cheerful',
        text: `Hello! I'm **Lily**, your Android companion.\n\nSession refreshed with all **100 AI Upgrades** ready. How can I help you today?`,
        followUps: [
          'Show me what the 100 AI upgrades can do',
          'Summarize my today planner tasks',
        ],
        timestamp: Date.now(),
      },
    ]);
  };

  const getPendingPlannerSummary = (): string => {
    try {
      const raw = localStorage.getItem('lily_planner_tasks');
      if (!raw) return '';
      const today = new Date().toISOString().split('T')[0];
      const all: PlannerTask[] = JSON.parse(raw);
      const pending = all
        .filter((t) => !t.completed && t.date === today)
        .slice(0, 5)
        .map((t) => `${t.time ? t.time + ' ' : ''}${t.title} [${t.priority}]`);
      return pending.join('; ');
    } catch {
      return '';
    }
  };

  const handleStopStreaming = () => {
    triggerHaptic(15);
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsLoading(false);
    setMessages((prev) =>
      prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false, text: m.text || '*(Stopped generation)*' } : m))
    );
  };

  const handleSendMessage = async (
    textToSend?: string,
    overrideMode?: InteractionDynamicMode,
    attachedMedia?: ChatMessage['generatedMedia'],
    overrideImageDataUrl?: string,
    overrideBaseMessages?: ChatMessage[]
  ) => {
    const promptText = (textToSend !== undefined ? textToSend : input).trim();
    const effectiveAttachment = overrideImageDataUrl || attachedImage;
    const effectiveDoc = textToSend === undefined ? attachedFile : null;
    if (!promptText && !effectiveAttachment && !attachedMedia && !effectiveDoc) return;
    if (isLoading) return;

    triggerHaptic(15);
    const activeMode = overrideMode || interactionMode;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: promptText || (effectiveDoc ? `Analyze attached file: ${effectiveDoc.name}` : ''),
      timestamp: Date.now(),
      image: effectiveAttachment
        ? {
            dataUrl: effectiveAttachment,
            mimeType: 'image/jpeg',
          }
        : undefined,
      attachedFile: effectiveDoc || undefined,
      generatedMedia: attachedMedia,
    };

    const baseList = overrideBaseMessages || messages;
    setMessages([...baseList, userMessage]);
    if (textToSend === undefined) setInput('');
    const currentAttachment = effectiveAttachment;
    if (!overrideImageDataUrl) setAttachedImage(null);
    if (textToSend === undefined) setAttachedFile(null);
    setShowTemplatesDrawer(false);
    setIsLoading(true);

    const expectedMood = detectMood(promptText);
    onMoodChange?.(expectedMood);

    if (!deviceInfo.isOnline) {
      setTimeout(() => {
        const offlineRes = processOfflinePrompt(promptText, deviceInfo);
        const botMessage: ChatMessage = {
          id: `bot-${Date.now()}`,
          role: 'model',
          mood: expectedMood,
          text: offlineRes.text,
          timestamp: Date.now(),
          isOfflineResponse: true,
        };
        setMessages((prev) => [...prev, botMessage]);
        setIsLoading(false);
        triggerHaptic([15, 30]);
      }, 250);
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    const botMessageId = `bot-${Date.now()}`;

    try {
      setMessages((prev) => [
        ...prev,
        {
          id: botMessageId,
          role: 'model',
          mood: expectedMood,
          dynamicMode: activeMode,
          text: '',
          timestamp: Date.now(),
          isStreaming: true,
          searchGrounded: enableSearch,
        },
      ]);

      const conversationContents = baseList
        .filter((m) => m.id !== 'welcome' && m.text && m.text.trim().length > 0)
        .slice(-6)
        .map((m) => ({
          role: m.role === 'model' ? 'model' : 'user',
          parts: [{ text: m.text.trim() }],
        }));

      const currentParts: any[] = [];
      if (currentAttachment) {
        const base64Data = currentAttachment.includes(';base64,')
          ? currentAttachment.split(';base64,')[1]
          : currentAttachment;
        currentParts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Data,
          },
        });
      }
      const composedPromptText = effectiveDoc
        ? `${promptText || 'Review and analyze this file cleanly.'}\n\n[Attached File: ${effectiveDoc.name}]\n\`\`\`${effectiveDoc.language || 'text'}\n${effectiveDoc.content}\n\`\`\``
        : promptText;

      if (composedPromptText) {
        currentParts.push({ text: composedPromptText });
      }

      conversationContents.push({
        role: 'user',
        parts: currentParts,
      });

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: conversationContents,
          stream: true,
          enableSearch,
          deepVerify,
          dynamicMode: activeMode,
          verbosity,
          plannerSummary: getPendingPlannerSummary(),
          customPersona: localStorage.getItem('lily_custom_persona') || '',
          deviceContext: {
            batteryLevel: deviceInfo.batteryLevel,
            isCharging: deviceInfo.isCharging,
            networkType: deviceInfo.networkType,
            memory: `${deviceInfo.deviceMemory}GB`,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Server responded with ${response.status}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let accumulatedText = '';
      let extractedGrounding: GroundingMetadata | undefined = undefined;
      let initRoutedModel: string | undefined = undefined;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.init && data.routedModel) {
                  initRoutedModel = data.routedModel;
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === botMessageId ? { ...msg, routedModel: data.routedModel } : msg
                    )
                  );
                }
                if (data.text) {
                  accumulatedText += data.text;
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === botMessageId
                        ? { ...msg, text: accumulatedText, isStreaming: true }
                        : msg
                    )
                  );
                }
                if (data.done) {
                  if (data.grounding) extractedGrounding = data.grounding;
                  setMessages((prev) =>
                    prev.map((msg) =>
                      msg.id === botMessageId
                        ? {
                            ...msg,
                            isStreaming: false,
                            routedModel: data.routedModel || initRoutedModel || msg.routedModel,
                            followUps: data.followUps,
                            memoryLearned: data.memoryLearned,
                            visualIntentThought: data.visualIntentThought,
                            groundingMetadata: extractedGrounding,
                            calibration: data.calibration,
                          }
                        : msg
                    )
                  );
                }
              } catch (e) {}
            }
          }
        }
      }

      triggerHaptic(20);
      if (autoSpeak && accumulatedText.trim()) {
        playTTS(botMessageId, accumulatedText);
      }
    } catch (error: any) {
      if (error?.name === 'AbortError') {
        setIsLoading(false);
        abortControllerRef.current = null;
        return;
      }

      console.warn('Chat streaming error, attempting server fallback:', error);
      try {
        const retryRes = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: promptText }] }],
            stream: false,
            enableSearch: false,
            dynamicMode: activeMode,
            verbosity,
            customPersona: localStorage.getItem('lily_custom_persona') || '',
          }),
        });
        if (retryRes.ok) {
          const retryData = await retryRes.json();
          if (retryData.text) {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === botMessageId
                  ? {
                      ...msg,
                      text: retryData.text,
                      isStreaming: false,
                      routedModel: retryData.routedModel,
                      followUps: retryData.followUps,
                      memoryLearned: retryData.memoryLearned,
                      visualIntentThought: retryData.visualIntentThought,
                      calibration: retryData.calibration,
                    }
                  : msg
              )
            );
            setIsLoading(false);
            abortControllerRef.current = null;
            if (autoSpeak) {
              playTTS(botMessageId, retryData.text);
            }
            return;
          }
        }
      } catch (retryErr) {}

      const offlineFallback = processOfflinePrompt(promptText, deviceInfo);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === botMessageId
            ? {
                ...msg,
                text: offlineFallback.text,
                isStreaming: false,
                isOfflineResponse: true,
              }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  // Consume queued messages coming from Dream Studio, Video Spark, Music Studio, Vision AI, Places, or Live Voice
  useEffect(() => {
    if (!pendingChatPayload || isLoading) return;
    const payload = pendingChatPayload;
    onConsumePendingChat?.();
    handleSendMessage(payload.text, undefined, payload.generatedMedia, payload.imageDataUrl);
  }, [pendingChatPayload, isLoading]);

  // Upgrade #3: One-Tap Prompt Enhancer
  const handleEnhancePrompt = async () => {
    const draft = input.trim();
    if (!draft || isEnhancing) return;
    triggerHaptic(15);
    setIsEnhancing(true);
    try {
      const res = await fetch('/api/prompt/enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: draft, dynamicMode: interactionMode }),
      });
      const data = await res.json();
      if (data.enhancedPrompt) {
        setInput(data.enhancedPrompt);
        triggerHaptic([10, 20]);
        showToast('✨ Prompt polished for deeper AI precision');
      }
    } catch {
      showToast('Prompt polish completed locally');
    } finally {
      setIsEnhancing(false);
    }
  };

  // Upgrade #7: Pin / Bookmark Answer
  const handleTogglePin = (messageId: string) => {
    triggerHaptic(10);
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, isPinned: !m.isPinned } : m))
    );
  };

  // Upgrade #8: Stress-Test & Verify Answer
  const handleVerifyAnswer = (message: ChatMessage) => {
    triggerHaptic(15);
    const snippet = message.text.slice(0, 700);
    handleSendMessage(
      `Critically audit and stress-test this answer. Point out any hidden assumptions, edge cases, potential flaws, and provide concrete verification checks:\n\n"${snippet}"`,
      'constructive_pushback'
    );
  };

  // Upgrade #9: Regenerate Response
  const handleRegenerate = (messageIndex: number) => {
    for (let i = messageIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user' && messages[i].text) {
        handleSendMessage(messages[i].text);
        return;
      }
    }
  };

  // Upgrade #21: 1-Tap Simplify or Checklist Transform
  const handleTransformMessage = (message: ChatMessage, mode: 'simplify' | 'checklist') => {
    triggerHaptic(12);
    const snippet = message.text.slice(0, 1200);
    if (mode === 'simplify') {
      handleSendMessage(
        `Rewrite the following explanation in crystal-clear, jargon-free plain English (ELI5 style) in under 5 concise sentences:\n\n"${snippet}"`
      );
    } else {
      handleSendMessage(
        `Convert the following information into a clean, prioritized Markdown checklist with concrete action steps:\n\n"${snippet}"`
      );
    }
  };

  // Upgrade #22: 1-Click Markdown Chat Export (.md)
  const handleExportChatMarkdown = () => {
    triggerHaptic(12);
    const exportLines = messages.map((m) => {
      const roleHeader = m.role === 'user' ? '### You' : '### Lily (Gemini 4 Hydrogen)';
      const timeStr = new Date(m.timestamp).toLocaleString();
      return `${roleHeader} _(${timeStr})_\n\n${m.text}\n`;
    });
    const mdContent = `# Lily AI Companion — Chat Export\nExported: ${new Date().toLocaleString()}\n\n---\n\n${exportLines.join('\n---\n\n')}`;
    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lily-chat-${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('📄 Exported chat transcript (.md)');
  };

  // Upgrade #12: Save Extracted Tasks directly to Smart Daily Planner
  const handleSendToPlanner = async (message: ChatMessage) => {
    triggerHaptic(15);
    setExtractingTaskMsgId(message.id);
    const todayStr = new Date().toISOString().split('T')[0];

    try {
      const res = await fetch('/api/planner/parse-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: message.text.slice(0, 1500), date: todayStr }),
      });
      const data = await res.json();
      const extracted: PlannerTask[] =
        Array.isArray(data.tasks) && data.tasks.length > 0
          ? data.tasks
          : [
              {
                id: `task-${Date.now()}`,
                title: message.text.split('\n')[0].replace(/[*#`-]/g, '').trim().slice(0, 80) || 'Follow up from Lily Chat',
                date: todayStr,
                category: 'work',
                priority: 'medium',
                completed: false,
                source: 'ai',
              },
            ];

      const existingRaw = localStorage.getItem('lily_planner_tasks');
      const existing: PlannerTask[] = existingRaw ? JSON.parse(existingRaw) : [];
      const merged = [...extracted, ...existing];
      localStorage.setItem('lily_planner_tasks', JSON.stringify(merged));

      await fetch('/api/planner/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: todayStr,
          tasks: merged.filter((t) => t.date === todayStr),
        }),
      }).catch(() => {});

      triggerHaptic([15, 25]);
      showToast(`📅 Added ${extracted.length} task${extracted.length > 1 ? 's' : ''} to Today's Planner`, 'notes');
    } catch {
      showToast('Could not extract tasks cleanly');
    } finally {
      setExtractingTaskMsgId(null);
    }
  };

  // Upgrade #13: Save Message to Memos & Notes
  const handleSaveToNotes = (message: ChatMessage) => {
    triggerHaptic(15);
    try {
      const existingRaw = localStorage.getItem('lily_notes');
      const existing: NoteItem[] = existingRaw ? JSON.parse(existingRaw) : [];
      const firstLine = message.text
        .split('\n')
        .find((l) => l.trim().length > 0)
        ?.replace(/[*#`]/g, '')
        .trim()
        .slice(0, 48);

      const newNote: NoteItem = {
        id: `note-${Date.now()}`,
        title: firstLine || 'Lily AI Insight',
        content: message.text,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        tags: ['lily-ai'],
      };
      localStorage.setItem('lily_notes', JSON.stringify([newNote, ...existing]));
      showToast('📝 Saved to Memos & Notes', 'notes');
    } catch {
      showToast('Failed to save note locally');
    }
  };

  // Upgrade #43: Save snippet directly to Long-Term Memory Graph
  const handleMemorizeMessage = async (message: ChatMessage) => {
    triggerHaptic(15);
    const snippet = message.text.replace(/```[\s\S]*?```/g, '').replace(/\s+/g, ' ').trim().slice(0, 220);
    if (!snippet) return;
    try {
      const res = await fetch('/api/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          node: {
            category: 'learned_fact',
            content: snippet,
            confidence: 95,
          },
        }),
      });
      if (res.ok) {
        showToast('🧠 Saved to Long-Term Memory Graph', 'settings');
      } else {
        showToast('Failed to index memory node');
      }
    } catch {
      showToast('Failed to index memory node');
    }
  };

  // Upgrade #29: 1-Tap Translate Lens
  const handleTranslateMessage = (message: ChatMessage, targetLang: string) => {
    triggerHaptic(12);
    setTranslateOpenMsgId(null);
    handleSendMessage(
      `Translate the following response accurately into natural ${targetLang}, preserving formatting and code:\n\n"${message.text.slice(0, 1500)}"`
    );
  };

  // Upgrade #46: 1-Tap Response Tone & Length Refiner
  const handleRefineMessage = (message: ChatMessage, mode: 'shorter' | 'detailed' | 'bullets') => {
    triggerHaptic(12);
    setRefineOpenMsgId(null);
    const snippet = message.text.slice(0, 1600);
    if (mode === 'shorter') {
      handleSendMessage(`Condense this response into a crisp 2-3 sentence TL;DR preserving key facts:\n\n"${snippet}"`);
    } else if (mode === 'detailed') {
      handleSendMessage(`Expand on this response with deeper technical nuance, concrete examples, and caveats:\n\n"${snippet}"`);
    } else {
      handleSendMessage(`Reformat this response into crisp, scannable bullet points with bold lead-ins:\n\n"${snippet}"`);
    }
  };

  // Upgrade #30: Inline Edit & Branch-Resend on User Messages
  const handleConfirmBranchEdit = (msgIndex: number) => {
    const edited = editingUserText.trim();
    if (!edited || isLoading) return;
    triggerHaptic(15);
    const priorMessages = messages.slice(0, msgIndex);
    setEditingUserMsgId(null);
    setEditingUserText('');
    handleSendMessage(edited, undefined, undefined, undefined, priorMessages);
  };

  // Upgrade #27: Code / Doc File Upload
  const handleDocPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    triggerHaptic(12);
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const ext = file.name.split('.').pop()?.toLowerCase() || 'txt';
      setAttachedFile({
        name: file.name,
        size: file.size,
        content: raw.slice(0, 35000),
        language: ext,
      });
      showToast(`📄 Attached ${file.name}`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Upgrade #31: Prompt Templates Save / Delete
  const handleSaveCustomTemplate = () => {
    const body = input.trim();
    if (!body) return;
    triggerHaptic(12);
    const title = newTemplateTitle.trim() || `Template (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
    const customItem: PromptTemplateItem = {
      id: `tpl-custom-${Date.now()}`,
      title,
      prompt: body,
      isCustom: true,
    };
    setPromptTemplates((prev) => {
      const updated = [customItem, ...prev];
      const customOnly = updated.filter((t) => t.isCustom);
      localStorage.setItem('lily_prompt_templates', JSON.stringify(customOnly));
      return updated;
    });
    setNewTemplateTitle('');
    showToast(`🔖 Saved prompt template "${title}"`);
  };

  const handleDeleteCustomTemplate = (id: string) => {
    triggerHaptic(10);
    setPromptTemplates((prev) => {
      const updated = prev.filter((t) => t.id !== id);
      const customOnly = updated.filter((t) => t.isCustom);
      localStorage.setItem('lily_prompt_templates', JSON.stringify(customOnly));
      return updated;
    });
  };

  // Speech-to-Text
  const startRecording = async () => {
    triggerHaptic(20);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioChunksRef.current = [];
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };

        mediaRecorder.onstop = async () => {
          stream.getTracks().forEach((track) => track.stop());
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          if (audioBlob.size > 500) {
            setIsTranscribing(true);
            const reader = new FileReader();
            reader.onloadend = async () => {
              const base64Audio = reader.result as string;
              try {
                const res = await fetch('/api/transcribe', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ audioBase64: base64Audio, mimeType: 'audio/webm' }),
                });
                const data = await res.json();
                if (data.text) {
                  setInput((prev) => (prev ? `${prev} ${data.text}` : data.text));
                  triggerHaptic(15);
                }
              } catch (e) {
                console.error('Transcription failed:', e);
              } finally {
                setIsTranscribing(false);
              }
            };
            reader.readAsDataURL(audioBlob);
          }
        };

        mediaRecorder.start();
        setIsRecording(true);
        return;
      }
    } catch (err) {
      console.warn('MediaRecorder permission error, falling back to Web Speech API', err);
    }

    const SpeechRec = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (SpeechRec) {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = navigator.language || 'en-US';

      recognition.onstart = () => setIsRecording(true);
      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join('');
        setInput(transcript);
      };
      recognition.onerror = () => setIsRecording(false);
      recognition.onend = () => setIsRecording(false);

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch (e) {
        setIsRecording(false);
      }
    }
  };

  const stopRecording = () => {
    triggerHaptic(15);
    setIsRecording(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
  };

  const toggleRecording = () => {
    if (isRecording) stopRecording();
    else startRecording();
  };

  const playTTS = async (messageId: string, text: string) => {
    triggerHaptic(15);
    if (playingAudioId === messageId) {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
      }
      setPlayingAudioId(null);
      return;
    }

    if (currentAudioRef.current) currentAudioRef.current.pause();
    setPlayingAudioId(messageId);

    try {
      const speechText = text
        .replace(/```[\s\S]*?```/g, 'Code snippet provided.')
        .replace(/#+\s+/g, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .slice(0, 1000);

      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: speechText, voice: voicePersona }),
      });

      if (!res.ok) throw new Error('TTS synthesis failed');
      const data = await res.json();
      if (!data.audio) throw new Error('No audio returned');

      const audioSrc = `data:${data.mimeType || 'audio/wav'};base64,${data.audio}`;
      const audio = new Audio(audioSrc);
      audio.playbackRate = speechRate;
      currentAudioRef.current = audio;
      audio.onended = () => {
        setPlayingAudioId(null);
        currentAudioRef.current = null;
      };
      audio.onerror = () => {
        setPlayingAudioId(null);
        currentAudioRef.current = null;
      };
      await audio.play();
    } catch {
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text.slice(0, 300));
        utterance.rate = speechRate;
        utterance.pitch = 1.1;
        utterance.onend = () => setPlayingAudioId(null);
        utterance.onerror = () => setPlayingAudioId(null);
        window.speechSynthesis.speak(utterance);
      } else {
        setPlayingAudioId(null);
      }
    }
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    triggerHaptic(10);
    const reader = new FileReader();
    reader.onload = () => setAttachedImage(reader.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleCopy = (id: string, text: string) => {
    triggerHaptic(10);
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyCode = (codeKey: string, code: string) => {
    triggerHaptic(10);
    navigator.clipboard.writeText(code);
    setCopiedCodeKey(codeKey);
    setTimeout(() => setCopiedCodeKey(null), 1800);
  };

  const pinnedCount = useMemo(() => messages.filter((m) => m.isPinned).length, [messages]);

  const visibleMessages = useMemo(() => {
    return messages.filter((m) => {
      if (pinnedOnlyFilter && !m.isPinned) return false;
      if (chatSearchQuery.trim()) {
        return m.text.toLowerCase().includes(chatSearchQuery.trim().toLowerCase());
      }
      return true;
    });
  }, [messages, pinnedOnlyFilter, chatSearchQuery]);

  const suggestions = [
    { label: '✨ 100 AI Upgrades', action: 'upgrades' },
    { label: '🎙️ Live Voice (Context Sync)', action: 'live' },
    { label: '🛡️ Stress-Test Plan', prompt: 'Act as a critical thought partner and senior systems architect: Interrogate flawed assumptions, unvalidated premises, and edge-case risks in my mobile app plan.' },
    { label: '📅 Agenda-Aware Priority', prompt: 'Check my pending tasks today and device battery level, then build an optimal priority order.' },
    { label: '🧠 Teach Lily Memory', prompt: 'Remember that I prefer concise TypeScript examples with strong edge-case handling and zero boilerplate.' },
    { label: '📐 Formal Logic Proof', prompt: 'Analyze this problem using formal deductive logic and explicit constraint solving: If all X are Y, and some Y are Z, prove whether all X are Z.' },
    { label: '🎨 Visualize Thought', prompt: 'Visualize an ancient botanical conservatory suspended inside an orbital ring at golden hour.' },
    { label: '🌐 Live Web Intel', prompt: 'Search Google live: What are the biggest breaking AI and mobile tech developments this week?' },
  ];

  const upgradeCategories = [
    'All',
    'Speed & Control',
    'Reasoning & Logic',
    'Memory & Context',
    'Productivity & Action',
    'Multimodal & Creative',
    'Vision & Voice',
    'System & Tools',
  ];

  const filteredUpgrades = useMemo(() => {
    const q = upgradeSearchQuery.trim().toLowerCase();
    return ONE_HUNDRED_AI_UPGRADES.filter((u) => {
      const catMatch = selectedUpgradeCategory === 'All' || u.category === selectedUpgradeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        u.title.toLowerCase().includes(q) ||
        u.summary.toLowerCase().includes(q) ||
        u.category.toLowerCase().includes(q) ||
        `#${u.id}`.includes(q) ||
        String(u.id) === q
      );
    });
  }, [selectedUpgradeCategory, upgradeSearchQuery]);

  const matchingSlashCommands = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed.startsWith('/') || trimmed.includes('\n') || trimmed.length > 22) return [];
    const q = trimmed.toLowerCase();
    return SLASH_COMMANDS.filter((c) => c.cmd.startsWith(q));
  }, [input]);

  const handleSelectSlashCommand = (cmd: SlashCommandItem) => {
    triggerHaptic(12);
    if (cmd.action === 'dream') {
      setInput('');
      onOpenThoughtStudio?.('', 'picture');
    } else if (cmd.action === 'export') {
      setInput('');
      handleExportChatMarkdown();
    } else if (cmd.action === 'verify_plus') {
      setInput('');
      setDeepVerify((prev) => !prev);
      showToast('🛡️ Verify+ Chain-of-Verification toggled');
    } else if (cmd.insertText) {
      setInput(cmd.insertText);
    }
  };

  const handleTriggerUpgrade = (item: AIUpgradeItem) => {
    triggerHaptic(15);
    setShowUpgradesModal(false);
    if (item.actionType === 'live') {
      onOpenLiveVoice();
    } else if (item.actionType === 'dream') {
      onOpenThoughtStudio?.('', 'picture');
    } else if (item.actionType === 'vision') {
      onNavigateTab?.('vision');
    } else if (item.actionType === 'notes') {
      onNavigateTab?.('notes');
    } else if (item.actionType === 'device') {
      onNavigateTab?.('device');
    } else if (item.actionType === 'settings') {
      onNavigateTab?.('settings');
    } else if (item.actionType === 'places') {
      onOpenPlacesModal?.();
    } else if (item.actionType === 'export') {
      handleExportChatMarkdown();
    } else if (item.actionType === 'deep') {
      setVerbosity('deep');
      showToast('📐 Verbosity set to DEEP analysis mode');
    } else if (item.actionType === 'search') {
      onToggleSearch(true);
      showToast('🌐 Live Web Search Grounding enabled');
    } else if (item.actionType === 'verify_plus') {
      setDeepVerify(true);
      showToast('🛡️ Verify+ Chain-of-Verification Mode ACTIVE');
    } else if (item.actionType === 'templates') {
      setShowTemplatesDrawer(true);
    } else if (item.actionType === 'slash') {
      setInput('/');
    } else if (item.actionType === 'attach_doc') {
      docFileInputRef.current?.click();
    } else if (item.actionType === 'pin_filter') {
      setShowSearchBar(true);
      setPinnedOnlyFilter(true);
    } else if (item.actionType === 'enhance') {
      setInput('build a fast android battery monitor widget');
      showToast('✨ Draft placed in box — tap the Wand icon next to input to polish it!');
    } else if (item.demoPrompt) {
      handleSendMessage(item.demoPrompt);
    }
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col h-full overflow-hidden relative bg-[var(--bg)]">
      {/* Sub-header toolbar */}
      <div className="shrink-0 px-3 sm:px-4 py-2 bg-[var(--bg)]/90 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 z-20 backdrop-blur-md">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="font-syne font-bold text-xs text-[var(--accent)]">LILY CHAT</span>
          <span className="font-space text-[10px] text-[var(--ink-dim)] hidden sm:inline">//</span>
          <span className="font-space text-[10px] text-[var(--ink-dim)] hidden sm:inline">
            {MOOD_MAP[currentMood]?.emoji} {MOOD_MAP[currentMood]?.label}
          </span>
          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              setShowUpgradesModal(true);
            }}
            className="ml-1 flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-[#ff4d94]/20 to-cyan-500/20 border border-[#ff4d94]/40 text-[10px] font-space font-bold text-[#f0f0f2] hover:border-[#ff4d94] transition cursor-pointer"
            title="View & test all 100 AI upgrades"
          >
            <Layers className="w-3 h-3 text-[#ff4d94]" />
            <span>100 AI UPGRADES</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Verbosity Toggle */}
          <div
            className="flex items-center gap-0.5 bg-[rgba(240,240,250,0.06)] border border-[rgba(240,240,250,0.12)] p-0.5 rounded-lg"
            title="Response Verbosity Depth"
          >
            {(
              [
                { id: 'concise', label: 'Brief' },
                { id: 'balanced', label: 'Bal' },
                { id: 'deep', label: 'Deep' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setVerbosity(v.id);
                }}
                className={`px-1.5 py-0.5 rounded text-[10px] font-space transition cursor-pointer ${
                  verbosity === v.id
                    ? 'bg-cyan-400 text-[#0c0c0e] font-bold'
                    : 'text-[rgba(240,240,250,0.5)] hover:text-[#f0f0f2]'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          {/* Cognitive Stance Selector */}
          {onSelectInteractionMode && (
            <div className="flex items-center gap-0.5 bg-[rgba(240,240,250,0.06)] border border-[rgba(240,240,250,0.12)] p-0.5 rounded-lg">
              {(
                [
                  { id: 'adaptive', label: 'Adaptive', emoji: '✨' },
                  { id: 'technical_expert', label: 'Expert', emoji: '⚡' },
                  { id: 'constructive_pushback', label: 'Pushback', emoji: '🛡️' },
                  { id: 'empathetic_coach', label: 'Coach', emoji: '💖' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    onSelectInteractionMode(m.id);
                  }}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-space font-medium transition cursor-pointer ${
                    interactionMode === m.id
                      ? 'bg-[#ff4d94] text-[#0c0c0e] font-bold shadow-xs'
                      : 'text-[rgba(240,240,250,0.5)] hover:text-[#f0f0f2]'
                  }`}
                  title={`Cognitive Stance: ${m.label}`}
                >
                  <span>{m.emoji}</span>
                  <span className="hidden lg:inline ml-1">{m.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* Google Search Grounding toggle */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              onToggleSearch(!enableSearch);
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-space border transition cursor-pointer ${
              enableSearch
                ? 'bg-[#ff4d94]/15 border-[#ff4d94]/40 text-[#ff4d94]'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/15'
            }`}
            title={enableSearch ? 'Google Search Grounding (Live Web Intel)' : 'Fast Mode Active (Sub-second response)'}
          >
            {enableSearch ? (
              <>
                <Globe className="w-3 h-3 text-[#ff4d94]" />
                <span className="font-semibold hidden sm:inline">Web ON</span>
              </>
            ) : (
              <>
                <Zap className="w-3 h-3 text-emerald-400" />
                <span className="font-semibold hidden sm:inline">Fast</span>
              </>
            )}
          </button>

          {/* Chain-of-Verification (Verify+) Mode Toggle (Upgrade #32) */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic(12);
              setDeepVerify((prev) => {
                const next = !prev;
                showToast(
                  next
                    ? '🛡️ Verify+ Chain-of-Verification ACTIVE (HIGH thinking)'
                    : 'Verify+ switched back to standard Hydrogen routing'
                );
                return next;
              });
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-space border transition cursor-pointer ${
              deepVerify
                ? 'bg-purple-500/20 border-purple-400 text-purple-200 font-bold shadow-sm'
                : 'bg-[rgba(240,240,250,0.06)] border-[rgba(240,240,250,0.12)] text-[rgba(240,240,250,0.6)] hover:text-white'
            }`}
            title="Toggle 3-Stage Chain-of-Verification (Draft -> Challenge -> Verify+ Audit)"
          >
            <ShieldCheck className={`w-3 h-3 ${deepVerify ? 'text-purple-300' : ''}`} />
            <span className="hidden sm:inline">Verify+</span>
          </button>

          {/* Search & Filter Toggle */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              setShowSearchBar((prev) => !prev);
            }}
            className={`p-1 rounded-md transition cursor-pointer ${
              showSearchBar || pinnedOnlyFilter || chatSearchQuery
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-[rgba(240,240,250,0.5)] hover:text-[#f0f0f2] hover:bg-[rgba(240,240,250,0.08)]'
            }`}
            title="Search chat & filter pinned answers"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          {/* Export Chat Markdown button */}
          <button
            type="button"
            onClick={handleExportChatMarkdown}
            className="p-1 rounded-md text-[rgba(240,240,250,0.5)] hover:text-cyan-300 hover:bg-cyan-500/10 transition cursor-pointer"
            title="Export chat transcript (.md)"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          {/* Clear button */}
          <button
            type="button"
            onClick={handleClearServerChat}
            className="p-1 rounded-md text-[rgba(240,240,250,0.5)] hover:text-[#f0f0f2] hover:bg-[rgba(240,240,250,0.08)] transition cursor-pointer"
            title="Clear Chat"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Semantic Search & Pinned Bookmarks Filter Bar */}
      {showSearchBar && (
        <div className="shrink-0 px-4 py-2 bg-[var(--surface)]/95 border-b border-[var(--border)] flex items-center gap-2 z-20 animate-in fade-in duration-150">
          <Search className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <input
            type="text"
            value={chatSearchQuery}
            onChange={(e) => setChatSearchQuery(e.target.value)}
            placeholder="Filter conversation by keyword..."
            className="flex-1 bg-transparent text-xs text-[var(--ink)] placeholder-[var(--ink-dim)] focus:outline-none font-inter"
          />
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setPinnedOnlyFilter((prev) => !prev);
            }}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-space border transition cursor-pointer ${
              pinnedOnlyFilter
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                : 'bg-white/5 border-white/10 text-[var(--ink-dim)] hover:text-[var(--ink)]'
            }`}
          >
            <Pin className="w-2.5 h-2.5" />
            <span>Pinned ({pinnedCount})</span>
          </button>
          {(chatSearchQuery || pinnedOnlyFilter) && (
            <button
              type="button"
              onClick={() => {
                setChatSearchQuery('');
                setPinnedOnlyFilter(false);
              }}
              className="text-[10px] font-space text-[#ff4d94] hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      )}

      {/* Action Confirmation Toast */}
      {actionToast && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-40 bg-[#14141b]/95 border border-cyan-400/40 px-3.5 py-2 rounded-xl shadow-2xl backdrop-blur-md flex items-center gap-2.5 text-xs text-white animate-in fade-in duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-medium">{actionToast.text}</span>
          {actionToast.targetTab && onNavigateTab && (
            <button
              type="button"
              onClick={() => {
                onNavigateTab(actionToast.targetTab!);
                setActionToast(null);
              }}
              className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-space text-[10px] font-bold hover:bg-cyan-500/30 cursor-pointer flex items-center gap-1"
            >
              <span>Open</span>
              <ArrowRight className="w-2.5 h-2.5" />
            </button>
          )}
        </div>
      )}

      {/* Messages container */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 z-10">
        {visibleMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12 text-[var(--ink-dim)] space-y-2">
            <Search className="w-7 h-7 opacity-40" />
            <p className="text-sm font-medium">No matching messages found</p>
            <button
              type="button"
              onClick={() => {
                setChatSearchQuery('');
                setPinnedOnlyFilter(false);
              }}
              className="text-xs text-[#ff4d94] hover:underline cursor-pointer"
            >
              Clear search & filters
            </button>
          </div>
        ) : (
          visibleMessages.map((message, idx) => {
            const isUser = message.role === 'user';
            const hasGrounding = message.groundingMetadata;
            const isLatestBot = !isUser && idx === visibleMessages.length - 1;

            return (
              <div
                key={message.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} animate-in fade-in duration-200`}
              >
                <div
                  className={`flex items-start gap-3 max-w-[94%] sm:max-w-[85%] ${
                    isUser ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  {!isUser && (
                    <div className="w-9 h-9 rounded-md bg-[#16161a] border border-[rgba(240,240,250,0.12)] flex items-center justify-center shrink-0 overflow-hidden mt-0.5">
                      <img src="/lily-avatar.jpg" alt="Lily" className="w-full h-full object-cover" />
                    </div>
                  )}

                  <div
                    className={`p-4 leading-relaxed text-sm ${
                      isUser
                        ? 'bg-[var(--accent)] text-[var(--bg)] font-medium rounded-l-xl rounded-br-xl'
                        : `bg-[var(--surface)] text-[var(--ink)] border ${
                            message.isPinned ? 'border-amber-400/50 shadow-amber-500/10' : 'border-[var(--border)]'
                          } rounded-r-xl rounded-bl-xl shadow-sm`
                    }`}
                  >
                    {/* Metadata badges row */}
                    {!isUser && (
                      <div className="flex flex-wrap items-center gap-1.5 mb-2 empty:hidden">
                        {message.isOfflineResponse && (
                          <div className="bg-[#ffaa0015] text-[#ffaa00] border border-[#ffaa0030] px-2 py-0.5 rounded font-space text-[10px] inline-flex items-center gap-1">
                            <Cpu className="w-3 h-3" />
                            <span>ON-DEVICE OFFLINE</span>
                          </div>
                        )}

                        {hasGrounding && hasGrounding.sources && hasGrounding.sources.length > 0 && (
                          <div className="bg-[#ff4d94]/10 text-[#ff4d94] border border-[#ff4d94]/25 px-2 py-0.5 rounded font-space text-[10px] inline-flex items-center gap-1">
                            <Globe className="w-3 h-3" />
                            <span>WEB GROUNDED</span>
                          </div>
                        )}

                        {message.routedModel && message.routedModel !== 'local-contextual' && (
                          <div className="bg-cyan-950/50 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded font-space text-[10px] inline-flex items-center gap-1">
                            <Zap className="w-2.5 h-2.5" />
                            <span>
                              {message.routedModel.includes('hydrogen')
                                ? 'GEMINI 4 HYDROGEN'
                                : message.routedModel.includes('3.8')
                                ? '3.8-FLASH REASONING'
                                : '3.1-LITE FALLBACK'}
                            </span>
                          </div>
                        )}

                        {message.calibration && (
                          <div className="bg-purple-950/40 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded font-space text-[10px] inline-flex items-center gap-1">
                            <Scale className="w-3 h-3 text-purple-400" />
                            <span className="uppercase font-semibold tracking-wider">
                              {message.calibration.confidenceScore}% {message.calibration.certaintyLevel}
                            </span>
                          </div>
                        )}

                        {message.isPinned && (
                          <div className="bg-amber-500/15 text-amber-300 border border-amber-400/30 px-2 py-0.5 rounded font-space text-[10px] inline-flex items-center gap-1">
                            <Pin className="w-2.5 h-2.5" />
                            <span>PINNED</span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Proactive Memory Learned Banner */}
                    {message.memoryLearned && (
                      <div className="mb-2.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-[11px] text-emerald-300 flex items-center gap-2">
                        <Brain className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                        <span>
                          <strong>Memory Learned:</strong> {message.memoryLearned}
                        </span>
                      </div>
                    )}

                    {/* Attached Image */}
                    {message.image && (
                      <div className="mb-2.5 rounded-lg overflow-hidden border border-[rgba(240,240,250,0.2)]">
                        <img src={message.image.dataUrl} alt="Attachment" className="w-full max-h-56 object-cover" />
                      </div>
                    )}

                    {/* Attached Code / Document Pill (Upgrade #27) */}
                    {message.attachedFile && (
                      <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-black/25 border border-black/15 flex items-center gap-2 text-xs">
                        <FileCode2 className="w-4 h-4 shrink-0" />
                        <span className="font-jetbrains font-semibold truncate">{message.attachedFile.name}</span>
                        <span className="text-[10px] opacity-75">
                          ({Math.max(1, Math.round(message.attachedFile.size / 1024))} KB)
                        </span>
                      </div>
                    )}

                    {/* Generated Media */}
                    {message.generatedMedia && (
                      <div className="mb-3 rounded-2xl overflow-hidden border border-white/15 bg-black/60 shadow-xl">
                        <div className="flex items-center justify-between px-3.5 py-2 bg-white/5 border-b border-white/10 text-xs">
                          <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                            <span>{message.generatedMedia.type === 'picture' ? '🖼️' : '🎬'}</span>
                            <span>{message.generatedMedia.title || 'Mind-to-Visual'}</span>
                          </span>
                          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-white/10 text-white/70">
                            {message.generatedMedia.type}
                          </span>
                        </div>
                        <div className="relative bg-black flex items-center justify-center max-h-80 overflow-hidden">
                          {message.generatedMedia.type === 'picture' ? (
                            <img src={message.generatedMedia.url} alt={message.generatedMedia.title || 'Visual'} className="w-full max-h-80 object-contain" />
                          ) : message.generatedMedia.url && message.generatedMedia.url.startsWith('data:video') ? (
                            <video src={message.generatedMedia.url} controls autoPlay loop className="w-full max-h-80 object-contain" />
                          ) : message.generatedMedia.url ? (
                            <div className="relative w-full flex items-center justify-center group">
                              <img
                                src={message.generatedMedia.url}
                                alt={message.generatedMedia.title || 'Motion Visual'}
                                className="w-full max-h-80 object-contain"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end justify-between p-3">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-[10px] font-semibold">
                                  <Film className="w-3 h-3 animate-pulse" />
                                  Motion Render {message.generatedMedia.duration ? `(${message.generatedMedia.duration})` : ''}
                                </span>
                                {onOpenThoughtStudio && (
                                  <button
                                    type="button"
                                    onClick={() => onOpenThoughtStudio(message.generatedMedia?.thought || message.generatedMedia?.prompt || '', 'video')}
                                    className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-[10px] cursor-pointer shadow"
                                  >
                                    Play Motion
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="w-full aspect-video bg-gradient-to-tr from-cyan-950/40 via-purple-950/30 to-black flex flex-col items-center justify-center p-4 text-center">
                              <Film className="w-10 h-10 text-cyan-400 mb-2 animate-pulse" />
                              <p className="text-xs font-bold text-white">{message.generatedMedia.title}</p>
                            </div>
                          )}
                        </div>
                        {message.generatedMedia.prompt && (
                          <div className="p-2.5 bg-black/40 border-t border-white/5 text-[11px] text-white/70 font-mono flex items-center justify-between">
                            <span className="truncate mr-2">Prompt: {message.generatedMedia.prompt}</span>
                            {message.generatedMedia.url && (
                              <a
                                href={message.generatedMedia.url}
                                download={`lily-${message.generatedMedia.type}-${Date.now()}.${
                                  message.generatedMedia.url.startsWith('data:video')
                                    ? 'mp4'
                                    : message.generatedMedia.url.startsWith('data:image/svg')
                                    ? 'svg'
                                    : 'png'
                                }`}
                                className="p-1 rounded text-cyan-400 hover:text-cyan-300 hover:bg-white/10 shrink-0"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Formatted Text OR User Inline Edit Mode (Upgrade #30) */}
                    {isUser && editingUserMsgId === message.id ? (
                      <div className="space-y-2 min-w-[220px]">
                        <textarea
                          value={editingUserText}
                          onChange={(e) => setEditingUserText(e.target.value)}
                          rows={3}
                          className="w-full bg-black/30 text-white placeholder-white/50 border border-white/30 rounded-lg p-2 text-xs focus:outline-none"
                        />
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUserMsgId(null);
                              setEditingUserText('');
                            }}
                            className="px-2 py-1 rounded bg-black/25 text-white/90 text-[10px] font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const realIndex = messages.findIndex((m) => m.id === message.id);
                              handleConfirmBranchEdit(realIndex >= 0 ? realIndex : idx);
                            }}
                            className="px-2.5 py-1 rounded bg-[#0c0c0e] text-[#ff4d94] text-[10px] font-bold cursor-pointer"
                          >
                            Save & Branch
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="break-words">
                        {isUser ? (
                          <div className="space-y-1">
                            <p className="whitespace-pre-wrap leading-relaxed">{message.text}</p>
                            {!isLoading && message.text && (
                              <div className="flex justify-end pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    triggerHaptic(10);
                                    setEditingUserMsgId(message.id);
                                    setEditingUserText(message.text);
                                  }}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/15 hover:bg-black/25 text-[10px] font-space font-semibold opacity-80 hover:opacity-100 transition cursor-pointer"
                                  title="Edit prompt and branch conversation"
                                >
                                  <Edit3 className="w-2.5 h-2.5" />
                                  <span>Edit</span>
                                </button>
                              </div>
                            )}
                          </div>
                        ) : message.text ? (
                          <FormattedMessage
                            text={message.text}
                            messageId={message.id}
                            copiedCodeKey={copiedCodeKey}
                            onCopyCode={handleCopyCode}
                          />
                        ) : message.isStreaming ? (
                          <div className="flex items-center gap-2 py-1 text-xs text-[var(--accent)] font-medium animate-pulse">
                            <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-ping inline-block" />
                            <span className="font-space tracking-tight">Lily is thinking & streaming...</span>
                          </div>
                        ) : null}
                      </div>
                    )}

                    {message.isStreaming && message.text && (
                      <span className="inline-block w-2 h-4 ml-1 bg-[#ff4d94] animate-pulse align-middle" />
                    )}

                    {/* Verification Steps inside calibration if present */}
                    {!isUser &&
                      !message.isStreaming &&
                      message.calibration?.verifiableVerificationSteps &&
                      message.calibration.verifiableVerificationSteps.length > 0 && (
                        <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-[11px] text-white/65 space-y-0.5">
                          <span className="font-space text-[9px] uppercase tracking-wider text-purple-300 block">
                            Verification Checks:
                          </span>
                          {message.calibration.verifiableVerificationSteps.map((step, sIdx) => (
                            <div key={sIdx} className="flex items-start gap-1.5">
                              <span className="text-purple-400">✓</span>
                              <span>{step}</span>
                            </div>
                          ))}
                        </div>
                      )}

                    {/* Thought-to-Visual Dream Studio Handoff Card */}
                    {!isUser && !message.isStreaming && message.visualIntentThought && onOpenThoughtStudio && (
                      <div className="mt-3 p-2.5 rounded-xl bg-gradient-to-r from-cyan-500/15 to-purple-500/15 border border-cyan-400/30 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[11px] font-bold text-cyan-200">Dream Studio Ready</p>
                            <p className="text-[10px] text-white/60 truncate">"{message.visualIntentThought}"</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenThoughtStudio(message.visualIntentThought, 'picture')}
                            className="px-2 py-1 rounded-md bg-cyan-400 text-[#0c0c0e] font-space text-[10px] font-bold hover:bg-cyan-300 transition cursor-pointer"
                          >
                            Picture
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenThoughtStudio(message.visualIntentThought, 'video')}
                            className="px-2 py-1 rounded-md bg-purple-500/30 border border-purple-400/40 text-purple-200 font-space text-[10px] font-bold hover:bg-purple-500/40 transition cursor-pointer"
                          >
                            Video
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Grounded sources links */}
                    {hasGrounding?.sources && hasGrounding.sources.length > 0 && (
                      <div className="mt-3 pt-2 border-t border-[rgba(240,240,250,0.1)] space-y-1">
                        <span className="font-space text-[10px] text-[rgba(240,240,250,0.5)] uppercase tracking-wider block">
                          Verified Web Sources:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {hasGrounding.sources.slice(0, 3).map((source, sIdx) => (
                            <a
                              key={sIdx}
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-1 px-2 py-0.5 rounded bg-[rgba(240,240,250,0.06)] hover:bg-[rgba(240,240,250,0.12)] text-[11px] text-[#ff4d94] border border-[rgba(240,240,250,0.1)] transition"
                            >
                              <span className="truncate max-w-[160px]">{source.title || 'Source'}</span>
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Message Action Bar */}
                    {!isUser && message.text && !message.isStreaming && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-2 border-t border-[rgba(240,240,250,0.08)]">
                        <button
                          type="button"
                          onClick={() => playTTS(message.id, message.text)}
                          className={`flex items-center gap-1 px-2 py-1 rounded font-space text-[10px] transition cursor-pointer ${
                            playingAudioId === message.id
                              ? 'bg-[#ff4d94]/20 text-[#ff4d94] border border-[#ff4d94]/40'
                              : 'bg-[rgba(240,240,250,0.05)] text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2] border border-[rgba(240,240,250,0.1)]'
                          }`}
                        >
                          {playingAudioId === message.id ? (
                            <VolumeX className="w-3 h-3 text-[#ff4d94] animate-pulse" />
                          ) : (
                            <Volume2 className="w-3 h-3" />
                          )}
                          <span>{playingAudioId === message.id ? 'Stop' : 'Speak'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(message.id, message.text)}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-[rgba(240,240,250,0.05)] hover:bg-[rgba(240,240,250,0.12)] text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2] border border-[rgba(240,240,250,0.1)] font-space text-[10px] transition cursor-pointer"
                        >
                          {copiedId === message.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedId === message.id ? 'Copied' : 'Copy'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleTogglePin(message.id)}
                          className={`flex items-center gap-1 px-2 py-1 rounded font-space text-[10px] border transition cursor-pointer ${
                            message.isPinned
                              ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                              : 'bg-[rgba(240,240,250,0.05)] border-[rgba(240,240,250,0.1)] text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2]'
                          }`}
                          title="Pin bookmark"
                        >
                          <Pin className="w-3 h-3" />
                          <span>{message.isPinned ? 'Pinned' : 'Pin'}</span>
                        </button>

                        {message.id !== 'welcome' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleVerifyAnswer(message)}
                              disabled={isLoading}
                              className="flex items-center gap-1 px-2 py-1 rounded bg-[rgba(240,240,250,0.05)] hover:bg-purple-500/15 text-[rgba(240,240,250,0.7)] hover:text-purple-300 border border-[rgba(240,240,250,0.1)] font-space text-[10px] transition cursor-pointer disabled:opacity-40"
                              title="Stress-test & audit this response"
                            >
                              <ShieldCheck className="w-3 h-3" />
                              <span>Verify</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRegenerate(idx)}
                              disabled={isLoading}
                              className="flex items-center gap-1 px-2 py-1 rounded bg-[rgba(240,240,250,0.05)] hover:bg-[rgba(240,240,250,0.12)] text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2] border border-[rgba(240,240,250,0.1)] font-space text-[10px] transition cursor-pointer disabled:opacity-40"
                              title="Regenerate response"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>Retry</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleTransformMessage(message, 'simplify')}
                              disabled={isLoading}
                              className="flex items-center gap-1 px-2 py-1 rounded bg-[rgba(240,240,250,0.05)] hover:bg-amber-500/15 text-[rgba(240,240,250,0.7)] hover:text-amber-300 border border-[rgba(240,240,250,0.1)] font-space text-[10px] transition cursor-pointer disabled:opacity-40"
                              title="Simplify into plain ELI5 English"
                            >
                              <Wand2 className="w-3 h-3" />
                              <span>Simplify</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleTransformMessage(message, 'checklist')}
                              disabled={isLoading}
                              className="flex items-center gap-1 px-2 py-1 rounded bg-[rgba(240,240,250,0.05)] hover:bg-indigo-500/15 text-[rgba(240,240,250,0.7)] hover:text-indigo-300 border border-[rgba(240,240,250,0.1)] font-space text-[10px] transition cursor-pointer disabled:opacity-40"
                              title="Convert into actionable checklist"
                            >
                              <ListChecks className="w-3 h-3" />
                              <span>Checklist</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSendToPlanner(message)}
                              disabled={extractingTaskMsgId === message.id}
                              className="flex items-center gap-1 px-2 py-1 rounded bg-[rgba(240,240,250,0.05)] hover:bg-cyan-500/15 text-[rgba(240,240,250,0.7)] hover:text-cyan-300 border border-[rgba(240,240,250,0.1)] font-space text-[10px] transition cursor-pointer"
                              title="Extract tasks to Smart Daily Planner"
                            >
                              {extractingTaskMsgId === message.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <CalendarPlus className="w-3 h-3" />
                              )}
                              <span>+ Planner</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSaveToNotes(message)}
                              className="flex items-center gap-1 px-2 py-1 rounded bg-[rgba(240,240,250,0.05)] hover:bg-emerald-500/15 text-[rgba(240,240,250,0.7)] hover:text-emerald-300 border border-[rgba(240,240,250,0.1)] font-space text-[10px] transition cursor-pointer"
                              title="Save snippet to Notes"
                            >
                              <FilePlus2 className="w-3 h-3" />
                              <span>Save Note</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleMemorizeMessage(message)}
                              className="flex items-center gap-1 px-2 py-1 rounded bg-[rgba(240,240,250,0.05)] hover:bg-pink-500/15 text-[rgba(240,240,250,0.7)] hover:text-pink-300 border border-[rgba(240,240,250,0.1)] font-space text-[10px] transition cursor-pointer"
                              title="Save directly into Persistent Memory Graph"
                            >
                              <Brain className="w-3 h-3" />
                              <span>+ Memory</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setRefineOpenMsgId((prev) => (prev === message.id ? null : message.id))
                              }
                              disabled={isLoading}
                              className={`flex items-center gap-1 px-2 py-1 rounded border font-space text-[10px] transition cursor-pointer disabled:opacity-40 ${
                                refineOpenMsgId === message.id
                                  ? 'bg-[#ff4d94]/20 border-[#ff4d94]/50 text-[#ff4d94]'
                                  : 'bg-[rgba(240,240,250,0.05)] hover:bg-[#ff4d94]/15 text-[rgba(240,240,250,0.7)] hover:text-[#ff4d94] border-[rgba(240,240,250,0.1)]'
                              }`}
                              title="1-Tap Tone & Length Refiner"
                            >
                              <SlidersHorizontal className="w-3 h-3" />
                              <span>Refine</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setTranslateOpenMsgId((prev) => (prev === message.id ? null : message.id))
                              }
                              disabled={isLoading}
                              className={`flex items-center gap-1 px-2 py-1 rounded border font-space text-[10px] transition cursor-pointer disabled:opacity-40 ${
                                translateOpenMsgId === message.id
                                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                                  : 'bg-[rgba(240,240,250,0.05)] hover:bg-cyan-500/15 text-[rgba(240,240,250,0.7)] hover:text-cyan-300 border-[rgba(240,240,250,0.1)]'
                              }`}
                              title="1-Tap Translate Lens"
                            >
                              <Languages className="w-3 h-3" />
                              <span>Translate</span>
                            </button>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => shareContent({ title: 'Lily Android Companion', text: message.text })}
                          className="flex items-center gap-1 px-2 py-1 rounded bg-[rgba(240,240,250,0.05)] hover:bg-[rgba(240,240,250,0.12)] text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2] border border-[rgba(240,240,250,0.1)] font-space text-[10px] transition cursor-pointer"
                        >
                          <Share2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* Compact 1-Tap Response Tone & Length Refiner (Upgrade #46) */}
                    {refineOpenMsgId === message.id && !isUser && !message.isStreaming && (
                      <div className="mt-2 p-2 rounded-lg bg-black/40 border border-[#ff4d94]/30 flex flex-wrap items-center gap-1.5 animate-in fade-in duration-150">
                        <span className="font-space text-[10px] text-[#ff4d94] font-bold uppercase mr-1">
                          Refine:
                        </span>
                        {(
                          [
                            { id: 'shorter', label: 'Shorter (TL;DR)' },
                            { id: 'detailed', label: 'More Detailed' },
                            { id: 'bullets', label: 'Clean Bullets' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleRefineMessage(message, opt.id)}
                            className="px-2 py-0.5 rounded bg-[#ff4d94]/15 hover:bg-[#ff4d94]/30 border border-[#ff4d94]/30 text-[10px] font-space font-bold text-pink-200 transition cursor-pointer"
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Compact 1-Tap Translation Lens Bar (Upgrade #29) */}
                    {translateOpenMsgId === message.id && !isUser && !message.isStreaming && (
                      <div className="mt-2 p-2 rounded-lg bg-black/40 border border-cyan-500/30 flex flex-wrap items-center gap-1.5 animate-in fade-in duration-150">
                        <span className="font-space text-[10px] text-cyan-300 font-bold uppercase mr-1">
                          Translate to:
                        </span>
                        {[
                          { code: 'ES', label: 'Spanish' },
                          { code: 'FR', label: 'French' },
                          { code: 'JA', label: 'Japanese' },
                          { code: 'ZU', label: 'isiZulu' },
                          { code: 'DE', label: 'German' },
                        ].map((lang) => (
                          <button
                            key={lang.code}
                            type="button"
                            onClick={() => handleTranslateMessage(message, lang.label)}
                            className="px-2 py-0.5 rounded bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-400/30 text-[10px] font-space font-bold text-cyan-200 transition cursor-pointer"
                          >
                            {lang.code} ({lang.label})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Smart Contextual Follow-Up Chips (Latest Bot Response) */}
                {isLatestBot && !message.isStreaming && message.followUps && message.followUps.length > 0 && (
                  <div className="mt-2 ml-12 flex flex-wrap gap-1.5 max-w-[85%]">
                    {message.followUps.map((fUp, fIdx) => (
                      <button
                        key={fIdx}
                        type="button"
                        onClick={() => handleSendMessage(fUp)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--surface)]/80 hover:bg-[#ff4d94]/15 border border-[var(--border)] hover:border-[#ff4d94]/50 text-[11px] font-inter text-[var(--ink-dim)] hover:text-[var(--ink)] transition cursor-pointer flex items-center gap-1"
                      >
                        <ArrowRight className="w-2.5 h-2.5 text-[#ff4d94]" />
                        <span>{fUp}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}

        {isLoading && !messages.some((m) => m.isStreaming) && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] w-fit text-xs text-[var(--accent)] font-space animate-pulse ml-12">
            <Sparkles className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
            <span>Lily is routing & thinking...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Advance Suggestion Chips + 25 AI Upgrades Trigger */}
      <div className="shrink-0 px-3 sm:px-6 py-1.5 flex items-center gap-2 overflow-x-auto no-scrollbar z-10 border-t border-[var(--border)]/50">
        <span className="font-space text-[10px] uppercase font-bold text-[var(--accent)] tracking-wider shrink-0 px-2 py-0.5 rounded bg-[var(--accent)]/10 border border-[var(--accent)]/25">
          SUGGESTIONS
        </span>
        {suggestions.map((sug, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              if (sug.action === 'upgrades') {
                triggerHaptic(10);
                setShowUpgradesModal(true);
              } else if (sug.action === 'live') {
                onOpenLiveVoice();
              } else if (sug.prompt) {
                handleSendMessage(sug.prompt);
              }
            }}
            className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs font-inter active:scale-95 transition cursor-pointer ${
              sug.action === 'upgrades'
                ? 'bg-gradient-to-r from-[#ff4d94]/20 to-purple-500/20 border-[#ff4d94]/50 text-[#f0f0f2] font-semibold hover:border-[#ff4d94]'
                : 'bg-[var(--surface)] hover:bg-[var(--ink-faint)] border-[var(--border)] text-[var(--ink-dim)] hover:text-[var(--ink)] hover:border-[var(--accent)]'
            }`}
          >
            {sug.label}
          </button>
        ))}
      </div>

      {/* Attached Image preview */}
      {attachedImage && (
        <div className="shrink-0 px-4 sm:px-6 py-2 bg-[var(--surface)] border-t border-[var(--border)] flex items-center justify-between z-20">
          <div className="flex items-center gap-2.5">
            <img src={attachedImage} alt="Ready to send" className="w-10 h-10 object-cover rounded-lg border border-[var(--accent)]" />
            <span className="text-xs text-[var(--ink)] font-medium font-inter">Image attached</span>
          </div>
          <button
            type="button"
            onClick={() => setAttachedImage(null)}
            className="p-1 rounded-full hover:bg-[var(--ink-faint)] text-[var(--ink-dim)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Attached Document / Code File Preview (Upgrade #27) */}
      {attachedFile && (
        <div className="shrink-0 px-4 sm:px-6 py-2 bg-[var(--surface)] border-t border-[var(--border)] flex items-center justify-between z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
              <FileCode2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[var(--ink)] font-semibold font-jetbrains truncate">
                {attachedFile.name}
              </p>
              <p className="text-[10px] text-[var(--ink-dim)]">
                {Math.max(1, Math.round(attachedFile.size / 1024))} KB • Ready for code/doc review
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAttachedFile(null)}
            className="p-1 rounded-full hover:bg-[var(--ink-faint)] text-[var(--ink-dim)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Composer Prompt Templates Popover Drawer (Upgrade #31) */}
      {showTemplatesDrawer && (
        <div className="shrink-0 mx-3 sm:mx-6 mb-1.5 p-3 rounded-xl bg-[#111116] border border-purple-500/35 shadow-2xl space-y-2.5 z-30 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <span className="font-syne font-bold text-xs text-purple-300 flex items-center gap-1.5">
              <Bookmark className="w-3.5 h-3.5 text-purple-400" />
              Prompt Templates Library
            </span>
            <button
              type="button"
              onClick={() => setShowTemplatesDrawer(false)}
              className="text-white/50 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {input.trim() && (
            <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-white/5 border border-white/10">
              <input
                type="text"
                value={newTemplateTitle}
                onChange={(e) => setNewTemplateTitle(e.target.value)}
                placeholder="Template name (optional)..."
                className="flex-1 bg-transparent px-2 text-xs text-white placeholder-white/40 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveCustomTemplate}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-purple-500 text-white text-[10px] font-bold cursor-pointer shrink-0"
              >
                <Plus className="w-3 h-3" />
                <span>Save Draft</span>
              </button>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
            {promptTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="flex items-center justify-between gap-1.5 p-2 rounded-lg bg-white/[0.03] hover:bg-purple-500/10 border border-white/10 hover:border-purple-400/40 transition"
              >
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(10);
                    setInput(tpl.prompt);
                    setShowTemplatesDrawer(false);
                  }}
                  className="flex-1 text-left min-w-0 cursor-pointer"
                >
                  <div className="text-xs font-bold text-white truncate">{tpl.title}</div>
                  <div className="text-[10px] text-white/50 truncate">{tpl.prompt}</div>
                </button>
                {tpl.isCustom && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomTemplate(tpl.id)}
                    className="p-1 text-white/40 hover:text-rose-400 cursor-pointer shrink-0"
                    title="Delete template"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Composer Slash Commands Autocomplete Dropdown (Upgrade #26) */}
      {matchingSlashCommands.length > 0 && (
        <div className="shrink-0 mx-3 sm:mx-6 mb-1.5 p-1.5 rounded-xl bg-[#111116] border border-cyan-500/40 shadow-2xl space-y-1 z-30 animate-in fade-in duration-100">
          {matchingSlashCommands.map((sc) => (
            <button
              key={sc.cmd}
              type="button"
              onClick={() => handleSelectSlashCommand(sc)}
              className="w-full px-2.5 py-1.5 rounded-lg hover:bg-cyan-500/15 flex items-center justify-between text-left transition cursor-pointer"
            >
              <span className="font-jetbrains text-xs font-bold text-cyan-300">{sc.cmd}</span>
              <span className="text-[11px] text-white/65 truncate ml-3">{sc.desc}</span>
            </button>
          ))}
        </div>
      )}

      {/* Composer Input Bar */}
      <div className="shrink-0 px-3 sm:px-6 py-2.5 bg-[var(--bg)] border-t border-[var(--border)] z-20">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isLoading) handleStopStreaming();
            else handleSendMessage();
          }}
          className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-1.5 sm:p-2 flex items-center gap-1 sm:gap-1.5 focus-within:border-[var(--accent)] transition"
        >
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 rounded-lg text-[var(--ink-dim)] hover:text-[var(--accent)] hover:bg-[var(--ink-faint)] active:scale-95 transition shrink-0 cursor-pointer"
            title="Attach image"
          >
            <ImageIcon className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => docFileInputRef.current?.click()}
            className="p-2 rounded-lg text-[var(--ink-dim)] hover:text-cyan-400 hover:bg-cyan-500/10 active:scale-95 transition shrink-0 cursor-pointer"
            title="Attach Code or Text File (.ts, .py, .json, .md, .txt, .csv)"
          >
            <Paperclip className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(10);
              setShowTemplatesDrawer((prev) => !prev);
            }}
            className={`p-2 rounded-lg active:scale-95 transition shrink-0 cursor-pointer ${
              showTemplatesDrawer
                ? 'text-purple-300 bg-purple-500/20'
                : 'text-[var(--ink-dim)] hover:text-purple-300 hover:bg-purple-500/10'
            }`}
            title="Prompt Templates Library"
          >
            <Bookmark className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onOpenThoughtStudio?.(input.trim() || undefined, 'picture');
            }}
            className="p-2 rounded-lg text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 active:scale-95 transition shrink-0 cursor-pointer"
            title="Dream Studio: Generate Pictures & Videos from a Thought"
          >
            <Sparkles className="w-5 h-5 text-cyan-400" />
          </button>

          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImagePick} />
          <input
            ref={docFileInputRef}
            type="file"
            accept=".txt,.md,.json,.csv,.ts,.tsx,.js,.py,.log,.html,.css"
            className="hidden"
            onChange={handleDocPick}
          />

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isRecording
                ? 'Listening to your voice...'
                : isTranscribing
                ? 'Transcribing audio with Gemini...'
                : deviceInfo.isOnline
                ? enableSearch
                  ? 'Message Lily (Web Search ON, or type /)...'
                  : 'Message Lily (or type / for commands)...'
                : 'Offline: password, uuid, #hex, math, units...'
            }
            className="flex-1 min-w-0 bg-transparent px-2 py-1.5 text-sm text-[#f0f0f2] placeholder-[rgba(240,240,250,0.4)] focus:outline-none font-inter"
          />

          {/* Upgrade #47: Live Token Estimate Pill */}
          {input.trim().length > 40 && (
            <span
              className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-jetbrains text-[10px] text-white/55 shrink-0"
              title="Estimated input tokens (auto-saved draft)"
            >
              ~{Math.max(1, Math.ceil(input.trim().length / 4))} tok
            </span>
          )}

          {/* Upgrade #57: 1-Tap Clear Draft Button */}
          {input.trim().length > 0 && !isLoading && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setInput('');
              }}
              className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition shrink-0 cursor-pointer"
              title="Clear draft"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Prompt Enhancer Wand Button */}
          {input.trim().length >= 3 && !isLoading && (
            <button
              type="button"
              onClick={handleEnhancePrompt}
              disabled={isEnhancing}
              className="p-2 rounded-lg text-purple-300 hover:text-white hover:bg-purple-500/20 active:scale-95 transition shrink-0 cursor-pointer disabled:opacity-40"
              title="Polish Prompt with AI (Enhancer Wand)"
            >
              {isEnhancing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            </button>
          )}

          {/* Voice Dictation Mic Button */}
          <button
            type="button"
            onClick={toggleRecording}
            className={`p-2 rounded-lg transition active:scale-95 shrink-0 cursor-pointer ${
              isRecording
                ? 'bg-red-500 text-white shadow-lg shadow-red-500/30 animate-pulse'
                : isTranscribing
                ? 'bg-[#ff4d94]/20 text-[#ff4d94]'
                : 'text-[rgba(240,240,250,0.6)] hover:text-[#ff4d94] hover:bg-[rgba(240,240,250,0.06)]'
            }`}
            title={isRecording ? 'Stop Recording' : 'Dictate with Voice'}
          >
            {isTranscribing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isRecording ? (
              <MicOff className="w-5 h-5" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </button>

          {/* Send or Stop Generation Button */}
          {isLoading ? (
            <button
              type="button"
              onClick={handleStopStreaming}
              className="bg-red-500 hover:bg-red-600 text-white px-3.5 py-2 rounded-lg font-syne font-extrabold text-xs uppercase tracking-wider active:scale-95 transition shrink-0 cursor-pointer flex items-center gap-1.5 shadow-md shadow-red-500/25"
              title="Stop AI Generation"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">STOP</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() && !attachedImage && !attachedFile}
              className="bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] px-4 py-2 rounded-lg font-syne font-extrabold text-xs uppercase tracking-wider disabled:opacity-40 active:scale-95 transition shrink-0 cursor-pointer shadow-md shadow-[#ff4d94]/20"
            >
              <span className="hidden sm:inline">SEND</span>
              <Send className="w-4 h-4 sm:hidden" />
            </button>
          )}
        </form>
      </div>

      {/* 100 AI Upgrades Directory & Interactive Launcher Modal */}
      {showUpgradesModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-150 no-swipe"
          data-no-swipe="true"
        >
          <div className="w-full max-w-2xl max-h-[88dvh] bg-[#111116] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-[#ff4d94]/10 via-purple-500/10 to-cyan-500/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#ff4d94]/20 border border-[#ff4d94]/40 flex items-center justify-center text-[#ff4d94]">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-syne font-extrabold text-base text-white">Lily AI — 100 Intelligence Upgrades</h2>
                  <p className="text-[11px] text-white/60">
                    All 100 upgrades are wired live across Chat, Vision, Voice, Planner & System. Search or tap any card.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgradesModal(false)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Upgrade #56: Instant Directory Keyword Search */}
            <div className="px-4 py-2 border-b border-white/10 bg-[#0b0b0f] flex items-center gap-2 shrink-0">
              <Search className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <input
                type="text"
                value={upgradeSearchQuery}
                onChange={(e) => setUpgradeSearchQuery(e.target.value)}
                placeholder="Search 100 upgrades (e.g. Base64, Hz, SQL, Pomodoro, Vision, Regex)..."
                className="flex-1 bg-transparent text-xs text-white placeholder-white/40 focus:outline-none font-inter"
              />
              <span className="font-jetbrains text-[10px] text-white/50 shrink-0">
                {filteredUpgrades.length}/100
              </span>
              {upgradeSearchQuery && (
                <button
                  type="button"
                  onClick={() => setUpgradeSearchQuery('')}
                  className="p-1 text-white/50 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Category Filter Strip */}
            <div className="px-4 py-2.5 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 bg-[#0d0d12]">
              {upgradeCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedUpgradeCategory(cat)}
                  className={`shrink-0 px-2.5 py-1 rounded-md text-[11px] font-space transition cursor-pointer ${
                    selectedUpgradeCategory === cat
                      ? 'bg-[#ff4d94] text-[#0c0c0e] font-bold'
                      : 'bg-white/5 text-white/65 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Upgrades List */}
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {filteredUpgrades.length === 0 ? (
                <div className="col-span-full py-12 text-center text-xs text-white/50">
                  No upgrades matching "{upgradeSearchQuery}".
                </div>
              ) : (
                filteredUpgrades.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-white/[0.03] border border-white/10 hover:border-[#ff4d94]/40 transition flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-jetbrains text-[10px] font-bold text-[#ff4d94]">
                        #{String(item.id).padStart(2, '0')} • {item.category.toUpperCase()}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-space font-bold uppercase ${
                          item.status === 'Auto'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : item.status === 'Active'
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                            : 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <h3 className="font-syne font-bold text-xs text-white mb-1">{item.title}</h3>
                    <p className="text-[11px] text-white/65 leading-relaxed">{item.summary}</p>
                  </div>

                  {(item.demoPrompt || item.actionType) && (
                    <button
                      type="button"
                      onClick={() => handleTriggerUpgrade(item)}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-[#ff4d94]/15 hover:bg-[#ff4d94] text-[#ff4d94] hover:text-[#0c0c0e] border border-[#ff4d94]/30 font-space text-[10px] font-bold uppercase tracking-wider transition cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Try Now</span>
                    </button>
                  )}
                </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
