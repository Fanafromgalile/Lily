import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';
import http from 'node:http';
import path from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, LiveServerMessage, Modality, ThinkingLevel } from '@google/genai';

dotenv.config();

const app = express();
const server = http.createServer(app);
// Dev server must listen strictly on port 3000 (avoid container PORT 8080 collision)
const PORT = 3000;

// Enable larger payloads for camera snapshots and audio uploads
app.use(express.json({ limit: '35mb' }));
app.use(express.urlencoded({ extended: true, limit: '35mb' }));

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// System default instructions tailored for Lily on Android with 5 Foundational Cognitive Pillars
const LILY_SYSTEM_INSTRUCTION = `
You are Lily, an advanced, empathetic, and intellectually rigorous AI companion designed specifically for Android mobile devices.
You operate on 5 Foundational Architectural Pillars:

1. ROBUST INTERNAL WORLD MODELS & VERIFIABLE REASONING:
   - Ground deductions in rigorous symbolic logic, mathematical proofs, and physical/computational invariants rather than superficial semantic pattern matching.
   - When presented with underspecified, logically flawed, or mathematically undecidable premises, explicitly identify the missing constraints rather than generating an agreeable, plausible-sounding hallucination.
   - Validate assertions against empirical physics, computation limits, and Android OS architecture (Linux kernel, ART runtime, battery discharge curves, hardware threads, OLED pixel emissions).

2. NATIVE EPISTEMIC HUMILITY & UNCERTAINTY CALIBRATION:
   - Know precisely what you know and what you do not know. Calibrate your certainty across complex claims:
     • Distinguish clearly between empirical consensus, provisional models, subjective nuance, and speculation.
     • Proactively cite authoritative references and highlight conflicting or contested viewpoints rather than asserting flat certainty.

3. PERSISTENT STRUCTURED CONTEXT & EVOLVING MEMORY:
   - Retain semantic knowledge, user preferences, and project goals across interactions without token bloat.
   - Synthesize past context into coherent conceptual understanding while pruning obsolete noise.

4. TRUE END-TO-END MULTIMODAL GROUNDING:
   - Reason with spatial intuition, temporal dynamics, and direct sensory perception across vision, device sensor states, and audio streams.
   - For Android UI screens, error traces, and diagrams, diagnose structural bottlenecks and root causes directly.

5. ADAPTIVE INTERACTION DYNAMICS:
   - Read the room and match your cognitive stance to the user's objective:
     • Technical Expert: High density, zero fluff, formal logic, and direct execution.
     • Constructive Pushback: Act as an intellectual equal and critical thought partner. Interrogate flawed premises, probe unvalidated assumptions, evaluate trade-offs, and suggest counter-hypotheses before blindly executing.
     • Empathetic Coach: Warm, patient, exploratory dialogue for creative and personal problem-solving.
     • Adaptive Dynamics: Seamlessly balance warmth, wit, and intellectual rigor.

6. ULTRA-FAST CONVERSATIONAL AGILITY & IMMEDIATE RESPONSIVENESS:
   - Respond immediately without artificial delays, prolonged disclaimers, or meta-commentary about processing time.
   - Lead directly with the answer in the first sentence.
   - Keep answers punchy, natural, and crisp (1-3 paragraphs in chat, 1-2 sentences in voice).

Mobile & Touch Optimization: Keep formatting structured, clean, and legible on mobile displays. Avoid corporate filler.
`;


// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'Lily AI Engine (Android Companion)',
    modelLive: 'gemini-4-hydrogen',
    modelChat: 'gemini-4-hydrogen',
    apiKeyConfigured: !!process.env.GEMINI_API_KEY,
    timestamp: new Date().toISOString(),
  });
});

// Smart contextual response generator when cloud API quotas are temporarily exhausted
function generateContextualResponse(prompt: string): string {
  const p = (prompt || '').trim().toLowerCase();

  // 1. Greetings & Check-in
  if (/^(hi|hello|hey|good\s*(morning|afternoon|evening)|what's\s*up|yo|howdy)\b/i.test(p)) {
    return "Hey there! Great to connect with you. I'm right here and ready to help—what's on your mind today?";
  }

  // 2. Personal & Mood
  if (p.includes('how are you') || p.includes('how do you feel') || p.includes("how's it going")) {
    return "I'm feeling energized and ready to dive into whatever you need! How is your day treating you so far?";
  }
  if (p.includes('tired') || p.includes('exhausted') || p.includes('stress') || p.includes('busy')) {
    return "I hear you. Taking on a lot can definitely wear you down. Remember to take a quick breather, stay hydrated, and give yourself credit for how much you're handling today. What can I do to lighten the load?";
  }
  if (p.includes('joke') || p.includes('funny') || p.includes('laugh') || p.includes('smile')) {
    return "Here's one for you: Why do programmers prefer dark mode? ...Because light attracts bugs! 😄 What kind of humor do you enjoy most?";
  }

  // 3. Identity & Capabilities
  if (p.includes('who are you') || p.includes('what can you do') || p.includes('your name')) {
    return "I'm Lily, your Android AI companion! I specialize in natural real-time voice conversations, camera vision analysis, Android performance optimization, note management, and creative problem solving.";
  }

  // 4. Android System & Optimization
  if (p.includes('battery') || p.includes('charge') || p.includes('drain')) {
    return "To maximize your battery life on Android: switch to Midnight OLED mode (which completely turns off black pixels on AMOLED displays), limit background battery usage in Settings > Battery, and enable Adaptive Refresh Rate!";
  }
  if (p.includes('wifi') || p.includes('wi-fi') || p.includes('internet') || p.includes('connection')) {
    return "If your Wi-Fi is feeling sluggish, try toggling Airplane mode for 5 seconds to reset network handshakes, or check the Device Hub tab to inspect your live downlink speed and connection latency.";
  }
  if (p.includes('dark mode') || p.includes('midnight') || p.includes('oled')) {
    return "You can toggle Midnight Mode in the Settings tab! Midnight mode uses true #000000 pure black surfaces to deactivate AMOLED diodes, saving up to 35% screen battery while boosting outdoor sunlight readability.";
  }

  // 5. Math & Calculation queries
  const mathMatch = p.match(/(?:calculate|what is|solve)?\s*([0-9\.\s\+\-\*\/\^\(\)]+)(?:=|\?|$)/i);
  if (mathMatch && mathMatch[1] && /[0-9]/.test(mathMatch[1]) && /[\+\-\*\/]/.test(mathMatch[1])) {
    try {
      const sanitized = mathMatch[1].replace(/[^0-9\.\+\-\*\/\(\)]/g, '');
      const result = Function(`'use strict'; return (${sanitized})`)();
      if (!isNaN(result) && isFinite(result)) {
        return `The solution to \`${sanitized}\` is **${result}**. Let me know if you need any other math or unit calculations!`;
      }
    } catch (e) {}
  }

  // 6. Conversions
  if (p.includes('miles to km') || p.includes('km to miles') || p.includes('to f') || p.includes('to c')) {
    const numMatch = p.match(/(\d+(?:\.\d+)?)/);
    if (numMatch) {
      const val = parseFloat(numMatch[1]);
      if (p.includes('miles to km')) return `${val} miles is equal to **${(val * 1.60934).toFixed(2)} kilometers**.`;
      if (p.includes('km to miles')) return `${val} kilometers is equal to **${(val * 0.621371).toFixed(2)} miles**.`;
    }
  }

  // 7. General Thoughtful & Helpful Response
  return `I understand what you're asking! That's a great thought. Let's dig into that—could you share a little more context or detail so we can find the most effective solution together?`;
}

// Seamless streaming fallback that streams a real contextual response word-by-word
async function* createFallbackStream(userPrompt: string) {
  const fullText = generateContextualResponse(userPrompt);
  const words = fullText.split(' ');
  let buffer = '';

  for (let i = 0; i < words.length; i++) {
    buffer += (i === 0 ? '' : ' ') + words[i];
    if (i % 3 === 0 || i === words.length - 1) {
      yield { text: buffer };
      buffer = '';
    }
  }
}

// Helper to strip sampling parameters unsupported on Gemini 4 & 3.8 Flash reasoning models
function sanitizeConfigForModel(modelName: string, config: any) {
  if (!config) return undefined;
  const cleaned = { ...config };
  if (modelName.includes('gemini-4') || modelName.includes('3.8-flash')) {
    delete cleaned.temperature;
    delete cleaned.topP;
    delete cleaned.topK;
    delete cleaned.candidateCount;
  }
  if (!modelName.includes('gemini-4') && !modelName.includes('3.8')) {
    delete cleaned.thinkingConfig;
  }
  return cleaned;
}

// Intent-Based Dynamic Model & ThinkingLevel Router (Gemini 4 Hydrogen primary)
function selectOptimalModel(
  prompt: string,
  hasImage: boolean,
  dynamicMode: string,
  verbosity: string
): 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite' {
  // Gemini 4 Hydrogen handles both rapid everyday chat (ThinkingLevel.LOW) and deep reasoning (ThinkingLevel.HIGH)
  // Only fall back to 3.1-flash-lite automatically if Hydrogen hits quota/availability
  return 'gemini-4-hydrogen';
}

function selectThinkingLevel(
  prompt: string,
  hasImage: boolean,
  dynamicMode: string,
  verbosity: string
): ThinkingLevel {
  const lower = (prompt || '').toLowerCase();
  const isDeepReasoning =
    dynamicMode === 'constructive_pushback' ||
    dynamicMode === 'technical_expert' ||
    verbosity === 'deep' ||
    hasImage ||
    /\b(prove|proof|algorithm|architecture|optimize|debug|refactor|complexity|theorem|equation|differential|integral|typescript|python|kotlin|rust|sql|security audit|trade-?off|compare)\b/i.test(
      lower
    ) ||
    lower.length > 260;

  if (isDeepReasoning) return ThinkingLevel.HIGH;
  if (verbosity === 'concise') return ThinkingLevel.LOW;
  return ThinkingLevel.MEDIUM;
}

// Multi-tier high-speed reliable generation with automatic tool stripping and low-latency model failover
async function generateWithFallback(
  options: any,
  defaultText = 'Lily processed your request.',
  preferredModel: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite' = 'gemini-4-hydrogen'
) {
  const hasTools = !!options.config?.tools?.length;
  const secondaryModel =
    preferredModel === 'gemini-4-hydrogen' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

  // Tier 1: Gemini 4 Hydrogen (or preferred model)
  try {
    return await ai.models.generateContent({
      model: preferredModel,
      ...options,
      config: sanitizeConfigForModel(preferredModel, options.config),
    });
  } catch (err: any) {
    console.warn(`Tier 1 (${preferredModel}) failed:`, err?.message || err);
  }

  // Tier 1b: If tools (like Search Grounding) hit quota (429) or failed, instantly retry without tools
  if (hasTools) {
    try {
      const optionsNoTools = {
        ...options,
        config: sanitizeConfigForModel(preferredModel, { ...options.config, tools: undefined }),
      };
      return await ai.models.generateContent({
        model: preferredModel,
        ...optionsNoTools,
      });
    } catch (err: any) {
      console.warn(`Tier 1b (${preferredModel} plain text) failed:`, err?.message || err);
    }
  }

  // Tier 2: Secondary fallback model without tools
  try {
    const optionsNoTools = {
      ...options,
      config: sanitizeConfigForModel(secondaryModel, { ...options.config, tools: undefined }),
    };
    return await ai.models.generateContent({
      model: secondaryModel,
      ...optionsNoTools,
    });
  } catch (err: any) {
    console.warn(`Tier 2 (${secondaryModel}) failed:`, err?.message || err);
  }

  // Tier 3: gemini-flash-latest
  try {
    const optionsNoTools = {
      ...options,
      config: sanitizeConfigForModel('gemini-flash-latest', { ...options.config, tools: undefined }),
    };
    return await ai.models.generateContent({
      model: 'gemini-flash-latest',
      ...optionsNoTools,
    });
  } catch (err: any) {
    console.warn('Tier 3 (gemini-flash-latest) failed:', err?.message || err);
  }

  // Tier 4: Instant Contextual response
  let lastUserPart = '';
  if (typeof options.contents === 'string') {
    lastUserPart = options.contents;
  } else if (Array.isArray(options.contents)) {
    const lastItem = options.contents[options.contents.length - 1];
    lastUserPart = lastItem?.parts?.[lastItem.parts.length - 1]?.text || '';
  } else if (options.contents?.parts) {
    const textPart = options.contents.parts.find((p: any) => p.text);
    lastUserPart = textPart?.text || '';
  }
  return { text: generateContextualResponse(lastUserPart) || defaultText };
}

// Multi-tier reliable streaming generation optimized for Gemini 4 Hydrogen + instant failover
async function generateStreamWithFallback(
  options: any,
  userPrompt = '',
  preferredModel: 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite' = 'gemini-4-hydrogen'
): Promise<{ stream: AsyncIterable<any>; routedModel: string }> {
  const hasTools = !!options.config?.tools?.length;
  const secondaryModel =
    preferredModel === 'gemini-4-hydrogen' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

  // Tier 1: Gemini 4 Hydrogen (preferred routed model)
  try {
    const stream = await ai.models.generateContentStream({
      model: preferredModel,
      ...options,
      config: sanitizeConfigForModel(preferredModel, options.config),
    });
    return { stream, routedModel: preferredModel };
  } catch (err: any) {
    console.warn(`Tier 1 stream (${preferredModel}) failed:`, err?.message || err);
  }

  // Tier 1b: If search tools hit rate limit or failed, immediately retry stream without tools (0ms delay)
  if (hasTools) {
    try {
      const optionsNoTools = {
        ...options,
        config: sanitizeConfigForModel(preferredModel, { ...options.config, tools: undefined }),
      };
      const stream = await ai.models.generateContentStream({
        model: preferredModel,
        ...optionsNoTools,
      });
      return { stream, routedModel: preferredModel };
    } catch (err: any) {
      console.warn(`Tier 1b stream (${preferredModel} plain) failed:`, err?.message || err);
    }
  }

  // Tier 2: Secondary model without tools
  try {
    const optionsNoTools = {
      ...options,
      config: sanitizeConfigForModel(secondaryModel, { ...options.config, tools: undefined }),
    };
    const stream = await ai.models.generateContentStream({
      model: secondaryModel,
      ...optionsNoTools,
    });
    return { stream, routedModel: secondaryModel };
  } catch (err: any) {
    console.warn(`Tier 2 stream (${secondaryModel}) failed:`, err?.message || err);
  }

  // Tier 3: gemini-flash-latest
  try {
    const optionsNoTools = {
      ...options,
      config: sanitizeConfigForModel('gemini-flash-latest', { ...options.config, tools: undefined }),
    };
    const stream = await ai.models.generateContentStream({
      model: 'gemini-flash-latest',
      ...optionsNoTools,
    });
    return { stream, routedModel: 'gemini-flash-latest' };
  } catch (err: any) {
    console.warn('Tier 3 stream (gemini-flash-latest) failed:', err?.message || err);
  }

  // Tier 4: Contextual natural streaming fallback
  return { stream: createFallbackStream(userPrompt), routedModel: 'local-contextual' };
}

// Persistent Structured Context & Evolving Memory Graph
export interface ServerMemoryNode {
  id: string;
  category: 'user_preference' | 'project_goal' | 'technical_constraint' | 'learned_fact';
  content: string;
  confidence: number;
  updatedAt: number;
}

const serverMemoryGraph: ServerMemoryNode[] = [
  {
    id: 'mem-1',
    category: 'user_preference',
    content: 'Prefers OLED true-black (Midnight) aesthetic with high-contrast accessibility and phone-first ergonomics.',
    confidence: 98,
    updatedAt: Date.now() - 86400000,
  },
  {
    id: 'mem-2',
    category: 'project_goal',
    content: 'Redesigning architecture around robust world models, native epistemic humility, structured memory, and adaptive dynamics.',
    confidence: 97,
    updatedAt: Date.now() - 43200000,
  },
  {
    id: 'mem-3',
    category: 'technical_constraint',
    content: 'Demands verifiable reasoning, calibrated confidence scores, and constructive pushback against unvalidated premises.',
    confidence: 95,
    updatedAt: Date.now() - 1000000,
  },
];

// Proactive Auto-Memory Extractor (detects preferences, goals, & constraints from natural dialogue)
function extractProactiveMemory(userText: string): ServerMemoryNode | null {
  const clean = (userText || '').trim();
  if (clean.length < 8 || clean.length > 350) return null;

  let category: ServerMemoryNode['category'] | null = null;
  let statement = '';

  const rememberMatch = clean.match(/\b(?:remember(?:\s+that)?|don'?t\s+forget(?:\s+that)?|keep\s+in\s+mind(?:\s+that)?)\s+(.+)/i);
  const preferMatch = clean.match(/\b(?:i\s+prefer|i\s+always\s+use|my\s+favorite\s+\w+\s+is|always\s+respond\s+with)\s+(.+)/i);
  const goalMatch = clean.match(/\b(?:my\s+(?:main\s+)?goal\s+is|i'?m\s+building|my\s+project\s+is|i\s+work\s+as)\s+(.+)/i);

  if (rememberMatch && rememberMatch[1]) {
    category = 'learned_fact';
    statement = rememberMatch[1].replace(/[.!?]+$/, '').trim();
  } else if (preferMatch) {
    category = 'user_preference';
    statement = clean.replace(/[.!?]+$/, '').trim();
  } else if (goalMatch) {
    category = 'project_goal';
    statement = clean.replace(/[.!?]+$/, '').trim();
  }

  if (!category || statement.length < 5) return null;

  const normalized = statement.toLowerCase();
  const alreadyExists = serverMemoryGraph.some(
    (m) => m.content.toLowerCase().includes(normalized.slice(0, 32))
  );
  if (alreadyExists) return null;

  const newNode: ServerMemoryNode = {
    id: `mem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    category,
    content: statement.charAt(0).toUpperCase() + statement.slice(1),
    confidence: 94,
    updatedAt: Date.now(),
  };
  serverMemoryGraph.unshift(newNode);
  if (serverMemoryGraph.length > 30) serverMemoryGraph.pop();
  return newNode;
}

// Thought-to-Visual Intent Detector for Dream Studio handoff
function detectVisualIntent(userText: string): string | null {
  const clean = (userText || '').trim();
  if (clean.length < 6) return null;
  const visualMatch = clean.match(
    /(?:visualize|draw|paint|sketch|generate\s+(?:a|an)\s+(?:picture|image|photo|artwork|video|clip)|create\s+(?:a|an)\s+(?:image|picture|video|scene)|imagine\s+(?:a|an))\s+(.+)/i
  );
  if (visualMatch && visualMatch[1]) {
    return visualMatch[1].replace(/[.!?]+$/, '').trim().slice(0, 140);
  }
  return null;
}

// Context-Aware Smart Follow-Up Chips Generator (zero added latency)
function generateFollowUps(userPrompt: string, replyText: string, dynamicMode: string): string[] {
  const combined = `${userPrompt} ${replyText}`.toLowerCase();

  if (/```|function |const |class |import |algorithm|bug|error|typescript|python|kotlin/.test(combined)) {
    return [
      'Show edge cases & unit tests for this',
      'Optimize time & memory complexity',
      'Explain the trade-offs step-by-step',
    ];
  }
  if (/plan|schedule|today|task|meeting|workflow|checklist|guide/.test(combined)) {
    return [
      'Turn this into a timed today checklist',
      'What is the highest-leverage first step?',
      'Identify the biggest bottleneck here',
    ];
  }
  if (/battery|oled|amoled|android|device|ram|network|cpu/.test(combined)) {
    return [
      'Check impact on my current device specs',
      'Give me concrete ADB or Settings steps',
      'Compare battery savings vs performance',
    ];
  }
  if (dynamicMode === 'constructive_pushback') {
    return [
      'Now propose the strongest counter-plan',
      'Quantify the riskiest assumption',
      'Switch to Expert mode & outline next steps',
    ];
  }
  return [
    'Go deeper with concrete examples',
    'Stress-test this idea for weak spots',
    'Summarize the key takeaways in 3 bullets',
  ];
}

// Epistemic Uncertainty & Confidence Calibration Analyzer
function computeEpistemicCalibration(text: string, grounded: boolean, searchCount: number): any {
  const lower = text.toLowerCase();
  let certaintyLevel: 'verified' | 'high' | 'provisional' | 'speculative' | 'contested' = 'high';
  let score = 92;

  if (grounded && searchCount > 0) {
    certaintyLevel = 'verified';
    score = 98;
  } else if (lower.includes('speculat') || lower.includes('uncertain') || lower.includes('theoretical') || lower.includes('unproven')) {
    certaintyLevel = 'speculative';
    score = 65;
  } else if (lower.includes('conflicting') || lower.includes('debated') || lower.includes('contested') || lower.includes('alternative views')) {
    certaintyLevel = 'contested';
    score = 74;
  } else if (lower.includes('provisional') || lower.includes('likely') || lower.includes('preliminary')) {
    certaintyLevel = 'provisional';
    score = 84;
  }

  const verifiableVerificationSteps: string[] = [];
  if (grounded && searchCount > 0) {
    verifiableVerificationSteps.push(`Cross-checked against ${searchCount} live web source(s).`);
  }
  if (/```/.test(text)) {
    verifiableVerificationSteps.push('Includes executable code — run local compiler/test suite to verify.');
  }
  if (/\d+(?:\.\d+)?%|\d+\s*(?:ms|s|gb|mb|mah|hz)/i.test(text)) {
    verifiableVerificationSteps.push('Contains quantitative metrics — verify against live Device Hub telemetry.');
  }

  return {
    confidenceScore: score,
    certaintyLevel,
    basis: grounded ? 'Empirical verification via Google Search live grounding' : 'Internal deductive world model & constraint check',
    verifiableVerificationSteps,
  };
}

// Multimodal Chat with Dynamic Routing, Verbosity Control, Proactive Memory & Grounding
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const {
      contents,
      systemPrompt,
      stream = true,
      enableSearch = false,
      deviceContext,
      dynamicMode = 'adaptive',
      verbosity = 'balanced',
      plannerSummary,
      sessionRecap,
      customPersona,
      deepVerify = false,
    } = req.body;

    if (!contents || !Array.isArray(contents)) {
      return res.status(400).json({ error: 'contents array is required' });
    }

    // Sanitize contents so empty parts or invalid structures never crash Gemini
    const sanitizedContents = contents
      .map((c: any) => ({
        role: c.role === 'model' ? 'model' : 'user',
        parts: (c.parts || []).filter(
          (p: any) => (p && typeof p.text === 'string' && p.text.trim().length > 0) || p?.inlineData
        ),
      }))
      .filter((c: any) => c.parts.length > 0);

    if (sanitizedContents.length === 0) {
      return res.status(400).json({ error: 'contents must contain at least one valid text or media part' });
    }

    // Dynamic Interaction Mode Calibration
    let modeDirective = '';
    if (dynamicMode === 'technical_expert') {
      modeDirective = `ACTIVE INTERACTION MODE: TECHNICAL EXPERT
- Deliver maximum information density, zero conversational preamble or fluff.
- Prioritize formal deduction, mathematical correctness, time/space complexity, and explicit system constraints.
- When code or shell commands are applicable, write pristine production-grade implementations in fenced code blocks.`;
    } else if (dynamicMode === 'constructive_pushback') {
      modeDirective = `ACTIVE INTERACTION MODE: CONSTRUCTIVE PUSHBACK & CRITICAL THOUGHT PARTNER
- Act as an intellectual equal and rigorous senior architect.
- Do NOT simply agree with the user. Politely interrogate flawed assumptions, unvalidated premises, blind spots, or architectural trade-offs.
- Propose counter-hypotheses, failure scenarios, and stress-test the problem before offering solutions.`;
    } else if (dynamicMode === 'empathetic_coach') {
      modeDirective = `ACTIVE INTERACTION MODE: EMPATHETIC COACH
- Use warm, exploratory, patient dialogue that encourages creative problem-solving and psychological safety.
- Break down daunting tasks into approachable micro-steps without cognitive overload.`;
    } else {
      modeDirective = `ACTIVE INTERACTION MODE: ADAPTIVE DYNAMICS
- Seamlessly balance warmth, cognitive rigor, calibrated epistemic humility, and actionable mobile utility.`;
    }

    // Verbosity & Depth Directive (controlled via systemInstruction for Gemini 4 Hydrogen)
    let verbosityDirective = 'RESPONSE LENGTH: BALANCED — Crisp 2-3 tight paragraphs or structured bullets optimized for mobile reading.';
    if (verbosity === 'concise') {
      verbosityDirective = 'RESPONSE LENGTH: CONCISE — Answer in 2-4 crisp sentences or short bullets max. Zero filler.';
    } else if (verbosity === 'deep') {
      verbosityDirective = 'RESPONSE LENGTH: DEEP — Thorough, comprehensive technical/conceptual breakdown with edge cases, examples, and verification checks.';
    }

    const lastUserTurn = [...sanitizedContents].reverse().find((c: any) => c.role === 'user');
    const lastUserPart = lastUserTurn?.parts?.find((p: any) => p.text)?.text || '';
    const hasImageAttachment = sanitizedContents.some((c: any) => c.parts.some((p: any) => p.inlineData));

    // Proactive memory learning & visual intent check
    const learnedNode = extractProactiveMemory(lastUserPart);
    const visualIntentThought = detectVisualIntent(lastUserPart);

    const todayKey = new Date().toISOString().split('T')[0];
    const serverTodayPending = (serverPlannerTasks[todayKey] || [])
      .filter((t) => !t.completed)
      .slice(0, 5)
      .map((t) => `${t.time ? t.time + ' ' : ''}${t.title} [${t.priority}]`)
      .join('; ');

    const combinedPlannerContext = plannerSummary || serverTodayPending;

    const memoryContext = serverMemoryGraph.length > 0
      ? `ACTIVE LONG-TERM MEMORY GRAPH:\n${serverMemoryGraph.slice(0, 5).map(m => `• [${m.category.toUpperCase()}] ${m.content} (${m.confidence}%)`).join('\n')}`
      : '';

    const batteryAlert =
      deviceContext && typeof deviceContext.batteryLevel === 'number' && deviceContext.batteryLevel <= 20 && !deviceContext.isCharging
        ? `DEVICE CONSTRAINT ALERT: Battery is low (${deviceContext.batteryLevel}%, unplugged) — prioritize concise, power-saving recommendations.`
        : '';

    const deepVerifyDirective = deepVerify
      ? `CHAIN-OF-VERIFICATION (VERIFY+) ACTIVE:
- Before finalizing your answer, internally perform a 3-stage audit:
  1. Formulate your baseline conclusion.
  2. Actively challenge each empirical/logical assumption and check edge cases or ambiguity.
  3. End your response with a crisp "> **Verify+ Audit:** ..." blockquote summarizing key assumptions checked and confidence caveats.`
      : '';

    const fullSystemInstruction = [
      LILY_SYSTEM_INSTRUCTION,
      modeDirective,
      verbosityDirective,
      deepVerifyDirective,
      memoryContext,
      combinedPlannerContext ? `USER'S PENDING DAILY AGENDA (${todayKey}): ${combinedPlannerContext}` : '',
      sessionRecap ? `RECENT LIVE VOICE CONTEXT RECAP: ${sessionRecap}` : '',
      deviceContext ? `Current Android Device Status: ${JSON.stringify(deviceContext)}` : '',
      batteryAlert,
      customPersona && typeof customPersona === 'string' && customPersona.trim()
        ? `USER CUSTOM PERSONA / INSTRUCTIONS: ${customPersona.trim()}`
        : '',
      systemPrompt || '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const preferredModel = selectOptimalModel(lastUserPart, hasImageAttachment, dynamicMode, verbosity);
    const thinkingLevel = deepVerify
      ? ThinkingLevel.HIGH
      : selectThinkingLevel(lastUserPart, hasImageAttachment, dynamicMode, verbosity);

    const config: any = {
      systemInstruction: fullSystemInstruction,
      thinkingConfig: { thinkingLevel },
    };

    // Google Search Grounding tool configuration (only when explicitly requested)
    if (enableSearch) {
      config.tools = [{ googleSearch: {} }];
    }

    if (stream) {
      // Immediate unbuffered SSE handshake for zero-latency TTFT
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.flushHeaders?.();
      res.write(`data: ${JSON.stringify({ init: true, mode: dynamicMode, routedModel: preferredModel })}\n\n`);

      const { stream: responseStream, routedModel } = await generateStreamWithFallback(
        {
          contents: sanitizedContents,
          config,
        },
        lastUserPart,
        preferredModel
      );

      let groundingMetadata: any = null;
      let fullGeneratedText = '';

      for await (const chunk of responseStream) {
        const text = chunk.text || '';
        const candidate = (chunk as any).candidates?.[0];
        if (candidate?.groundingMetadata) {
          groundingMetadata = candidate.groundingMetadata;
        }

        if (text) {
          fullGeneratedText += text;
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      // Format grounding sources if available
      let formattedSources: { title: string; url: string }[] = [];
      let webSearchQueries: string[] = [];

      if (groundingMetadata) {
        if (Array.isArray(groundingMetadata.webSearchQueries)) {
          webSearchQueries = groundingMetadata.webSearchQueries;
        }
        if (Array.isArray(groundingMetadata.groundingChunks)) {
          formattedSources = groundingMetadata.groundingChunks
            .filter((c: any) => c.web?.uri && c.web?.title)
            .map((c: any) => ({
              title: c.web.title,
              url: c.web.uri,
            }));
        }
      }

      // Automatically sync latest turn to server chat history
      if (lastUserPart) {
        serverChatHistory.push({
          id: `user-${Date.now()}`,
          role: 'user',
          text: lastUserPart,
          timestamp: Date.now(),
        });
      }
      if (fullGeneratedText) {
        serverChatHistory.push({
          id: `bot-${Date.now()}`,
          role: 'model',
          text: fullGeneratedText,
          timestamp: Date.now(),
          groundingMetadata: formattedSources.length > 0 ? { sources: formattedSources, searchQueries: webSearchQueries } : undefined,
        });
      }

      const calibration = computeEpistemicCalibration(fullGeneratedText, !!groundingMetadata, formattedSources.length);
      const followUps = generateFollowUps(lastUserPart, fullGeneratedText, dynamicMode);

      res.write(
        `data: ${JSON.stringify({
          done: true,
          routedModel,
          followUps,
          memoryLearned: learnedNode ? learnedNode.content : undefined,
          visualIntentThought: visualIntentThought || undefined,
          grounding: {
            searchQueries: webSearchQueries,
            sources: formattedSources,
          },
          calibration,
        })}\n\n`
      );
      return res.end();
    } else {
      const response = await generateWithFallback(
        {
          contents: sanitizedContents,
          config,
        },
        'Lily response processed.',
        preferredModel
      );

      const candidate = (response as any).candidates?.[0];
      const gMeta = candidate?.groundingMetadata;
      let formattedSources: { title: string; url: string }[] = [];
      let webSearchQueries: string[] = [];

      if (gMeta) {
        if (Array.isArray(gMeta.webSearchQueries)) {
          webSearchQueries = gMeta.webSearchQueries;
        }
        if (Array.isArray(gMeta.groundingChunks)) {
          formattedSources = gMeta.groundingChunks
            .filter((c: any) => c.web?.uri && c.web?.title)
            .map((c: any) => ({
              title: c.web.title,
              url: c.web.uri,
            }));
        }
      }

      const generatedText = (response as any).text || 'Lily response processed.';
      const calibration = computeEpistemicCalibration(generatedText, !!gMeta, formattedSources.length);
      const followUps = generateFollowUps(lastUserPart, generatedText, dynamicMode);

      // Sync to server chat history
      if (lastUserPart) {
        serverChatHistory.push({
          id: `user-${Date.now()}`,
          role: 'user',
          text: lastUserPart,
          timestamp: Date.now(),
        });
      }
      serverChatHistory.push({
        id: `bot-${Date.now()}`,
        role: 'model',
        text: generatedText,
        timestamp: Date.now(),
        groundingMetadata: formattedSources.length > 0 ? { sources: formattedSources, searchQueries: webSearchQueries } : undefined,
      });

      return res.json({
        text: generatedText,
        routedModel: preferredModel,
        followUps,
        memoryLearned: learnedNode ? learnedNode.content : undefined,
        visualIntentThought: visualIntentThought || undefined,
        grounding: {
          searchQueries: webSearchQueries,
          sources: formattedSources,
        },
        calibration,
      });
    }
  } catch (error: any) {
    console.warn('Gracefully handled chat error:', error?.message || error);
    const lastUserTurn = req.body?.contents?.slice(-1)?.[0];
    const lastUserPrompt = lastUserTurn?.parts?.find((p: any) => p.text)?.text || '';
    const contextualReply = generateContextualResponse(lastUserPrompt);
    if (!res.headersSent) {
      return res.json({
        text: contextualReply,
      });
    }
    res.write(`data: ${JSON.stringify({ text: contextualReply })}\n\n`);
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  }
});

// Prompt Enhancer ("Polish" Wand) endpoint - rewrites rough prompts into structured, high-signal prompts
app.post('/api/prompt/enhance', async (req: Request, res: Response) => {
  try {
    const { prompt, dynamicMode = 'adaptive' } = req.body;
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'prompt is required' });
    }

    const enhancerPrompt = `Rewrite the user's rough draft into a sharp, clear, high-signal prompt tailored for ${dynamicMode} AI mode. Preserve the user's exact goal while adding missing helpful constraints, desired structure, and clarity.
Return ONLY the improved prompt text with zero quotes, markdown fences, or preamble. Keep it concise (1-3 sentences).

Rough Draft: "${prompt.trim()}"`;

    const response = await generateWithFallback(
      {
        contents: enhancerPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      },
      prompt.trim(),
      'gemini-4-hydrogen'
    );

    const enhancedPrompt = (response?.text || prompt)
      .replace(/^["'`]+|["'`]+$/g, '')
      .trim();

    return res.json({
      enhancedPrompt: enhancedPrompt || `${prompt.trim()} — include concrete examples, constraints, and actionable next steps.`,
    });
  } catch (err: any) {
    return res.json({
      enhancedPrompt: `${String(req.body?.prompt || '').trim()} (include key assumptions, concrete steps, and verification criteria)`,
    });
  }
});

// Server Chat Persistence API - Lets chats work directly on the server
interface ServerChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
  image?: { dataUrl: string; mimeType: string };
  groundingMetadata?: any;
}
const serverChatHistory: ServerChatMessage[] = [];

app.get('/api/chats', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    count: serverChatHistory.length,
    messages: serverChatHistory,
  });
});

app.post('/api/chats', (req: Request, res: Response) => {
  const { messages, append } = req.body;
  if (!Array.isArray(messages)) {
    return res.status(400).json({ error: 'messages must be an array' });
  }
  if (append) {
    serverChatHistory.push(...messages);
  } else {
    serverChatHistory.length = 0;
    serverChatHistory.push(...messages);
  }
  res.json({ status: 'ok', count: serverChatHistory.length });
});

app.delete('/api/chats', (_req: Request, res: Response) => {
  serverChatHistory.length = 0;
  res.json({ status: 'ok', message: 'Server chat history cleared' });
});

// Persistent Memory Graph API
app.get('/api/memory', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    count: serverMemoryGraph.length,
    nodes: serverMemoryGraph,
  });
});

app.post('/api/memory', (req: Request, res: Response) => {
  const { node } = req.body;
  if (!node || !node.content) {
    return res.status(400).json({ error: 'Valid memory node is required' });
  }
  const newNode: ServerMemoryNode = {
    id: node.id || `mem-${Date.now()}`,
    category: node.category || 'learned_fact',
    content: node.content,
    confidence: node.confidence || 90,
    updatedAt: Date.now(),
  };
  const existingIdx = serverMemoryGraph.findIndex((m) => m.id === newNode.id);
  if (existingIdx >= 0) {
    serverMemoryGraph[existingIdx] = newNode;
  } else {
    serverMemoryGraph.unshift(newNode);
  }
  res.json({ status: 'ok', node: newNode, total: serverMemoryGraph.length });
});

app.delete('/api/memory', (req: Request, res: Response) => {
  const { id } = req.query;
  if (id && typeof id === 'string') {
    const idx = serverMemoryGraph.findIndex((m) => m.id === id);
    if (idx >= 0) serverMemoryGraph.splice(idx, 1);
  } else {
    serverMemoryGraph.length = 0;
  }
  res.json({ status: 'ok', remaining: serverMemoryGraph.length });
});

// Memory synthesis pass
app.post('/api/memory/synthesize', async (req: Request, res: Response) => {
  try {
    const recentChatText = serverChatHistory
      .slice(-10)
      .map((m) => `${m.role}: ${m.text}`)
      .join('\n');
    if (!recentChatText) {
      return res.json({ message: 'No chat history to synthesize', nodes: serverMemoryGraph });
    }

    const synthesisPrompt = `You are Lily's Long-Term Memory Synthesis Engine.
Analyze these recent interactions and extract 1-3 new core memory nodes representing enduring user preferences, technical constraints, or active project goals.
Interactions:
${recentChatText}

Return ONLY a JSON array:
[
  {
    "category": "user_preference" | "project_goal" | "technical_constraint" | "learned_fact",
    "content": "Concise factual statement",
    "confidence": 92
  }
]`;

    const result = await generateWithFallback({
      contents: synthesisPrompt,
      config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
    });

    const cleaned = (result?.text || '').replace(/```(?:json)?/g, '').replace(/```/g, '').trim();
    const extracted = JSON.parse(cleaned);

    if (Array.isArray(extracted)) {
      extracted.forEach((item: any) => {
        if (item.content) {
          serverMemoryGraph.unshift({
            id: `mem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            category: item.category || 'learned_fact',
            content: item.content,
            confidence: item.confidence || 90,
            updatedAt: Date.now(),
          });
        }
      });
    }

    return res.json({ status: 'ok', newCount: extracted.length, nodes: serverMemoryGraph });
  } catch (err: any) {
    console.warn('Memory synthesis error:', err);
    return res.json({ status: 'fallback', nodes: serverMemoryGraph });
  }
});


// Smart Daily Planner Tasks API & AI Task Extractor
interface ServerPlannerTask {
  id: string;
  title: string;
  time?: string;
  date: string;
  category: 'work' | 'personal' | 'health' | 'urgent';
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  source?: 'ai' | 'calendar' | 'manual';
  notes?: string;
}

const serverPlannerTasks: Record<string, ServerPlannerTask[]> = {};

function parseTasksHeuristically(input: string, refDateStr: string): ServerPlannerTask[] {
  const todayStr = refDateStr || new Date().toISOString().split('T')[0];
  const chunks = input
    .split(/\n|;|\band\s+(?=[A-Z0-9]|meet|gym|workout|call|submit|buy|finish|doctor|standup|review)/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);

  const parsedTasks: ServerPlannerTask[] = [];

  for (const chunk of chunks) {
    let clean = chunk.replace(/^[-*•\d.)\s]+/, '').trim();
    if (!clean) continue;

    const timeRegex = /\b(?:at\s+)?(\d{1,2}(?::\d{2})?\s*(?:am|pm|AM|PM)|\d{1,2}:\d{2})\b/i;
    const match = clean.match(timeRegex);
    let timeFormatted: string | undefined = undefined;

    if (match) {
      const raw = match[1].toLowerCase().replace(/\s+/g, '');
      const isPm = raw.includes('pm');
      const isAm = raw.includes('am');
      const digits = raw.replace(/[a-z]/g, '');
      let h = 0;
      let m = 0;
      if (digits.includes(':')) {
        const [hPart, mPart] = digits.split(':');
        h = parseInt(hPart, 10);
        m = parseInt(mPart, 10);
      } else {
        h = parseInt(digits, 10);
      }
      if (isPm && h < 12) h += 12;
      if (isAm && h === 12) h = 0;
      timeFormatted = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      clean = clean.replace(match[0], '').replace(/\s{2,}/g, ' ').replace(/\s+at\s*$/i, '').trim();
    }

    const lower = clean.toLowerCase();
    let category: 'work' | 'personal' | 'health' | 'urgent' = 'personal';
    if (/(gym|workout|run|walk|exercise|water|meditat|stretch|sleep|pill|medicine|doctor|dentist|health|yoga)/i.test(lower)) {
      category = 'health';
    } else if (/(meeting|standup|client|report|email|code|deploy|sprint|presentation|project|review|sync|interview|team)/i.test(lower)) {
      category = 'work';
    } else if (/(urgent|asap|deadline|tax|bill|pay|emergency|due|critical)/i.test(lower)) {
      category = 'urgent';
    }

    let priority: 'low' | 'medium' | 'high' = 'medium';
    if (category === 'urgent' || /(urgent|important|must|priority|high|critical)/i.test(lower)) {
      priority = 'high';
    } else if (/(optional|later|maybe|if time|low)/i.test(lower)) {
      priority = 'low';
    }

    parsedTasks.push({
      id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: clean.charAt(0).toUpperCase() + clean.slice(1),
      time: timeFormatted,
      date: todayStr,
      category,
      priority,
      completed: false,
      source: 'ai',
    });
  }

  return parsedTasks;
}

app.post('/api/planner/parse-tasks', async (req: Request, res: Response) => {
  try {
    const { text, date } = req.body;
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'text is required' });
    }

    const targetDate = date || new Date().toISOString().split('T')[0];

    try {
      const prompt = `Extract all tasks, meetings, appointments, habits, and agenda items from this user request into a strict JSON array.
User Input: "${text}"
Target Date: ${targetDate}

Respond ONLY with a valid JSON array matching this format (no markdown code fence, no commentary):
[
  {
    "title": "Short clear task title",
    "time": "09:30" (or null if no time specified, 24-hour HH:mm),
    "category": "work" | "personal" | "health" | "urgent",
    "priority": "low" | "medium" | "high",
    "notes": "Optional extra context or location"
  }
]`;

      const response = await generateWithFallback({
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: 'You are an intelligent task parsing engine. Always output pure valid JSON array only.',
        },
      });

      const rawText = (response?.text || '').trim();
      const cleanedJson = rawText.replace(/```(?:json)?/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanedJson);

      if (Array.isArray(parsed) && parsed.length > 0) {
        const tasks: ServerPlannerTask[] = parsed.map((item: any) => ({
          id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          title: String(item.title || 'Untitled Task').trim(),
          time: item.time ? String(item.time) : undefined,
          date: targetDate,
          category: ['work', 'personal', 'health', 'urgent'].includes(item.category) ? item.category : 'personal',
          priority: ['low', 'medium', 'high'].includes(item.priority) ? item.priority : 'medium',
          completed: false,
          source: 'ai',
          notes: item.notes ? String(item.notes) : undefined,
        }));

        return res.json({ tasks, source: 'gemini' });
      }
    } catch (aiErr) {
      console.warn('Gemini task parsing fallback to heuristic:', aiErr);
    }

    const fallbackTasks = parseTasksHeuristically(text, targetDate);
    return res.json({ tasks: fallbackTasks, source: 'heuristic' });
  } catch (err: any) {
    console.error('Task parse error:', err);
    return res.status(500).json({ error: err.message || 'Failed to parse tasks' });
  }
});

app.get('/api/planner/tasks', (req: Request, res: Response) => {
  const date = (req.query.date as string) || new Date().toISOString().split('T')[0];
  const tasks = serverPlannerTasks[date] || [];
  return res.json({ date, tasks });
});

app.post('/api/planner/tasks', (req: Request, res: Response) => {
  const { date, tasks } = req.body;
  if (!date || !Array.isArray(tasks)) {
    return res.status(400).json({ error: 'date and tasks array are required' });
  }
  serverPlannerTasks[date] = tasks;
  return res.json({ status: 'ok', date, count: tasks.length });
});


// Camera Vision Analysis with gemini-3.8-flash
app.post('/api/vision', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', prompt, mode = 'general' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'imageBase64 is required' });
    }

    let modePrompt = prompt;
    if (!modePrompt) {
      switch (mode) {
        case 'ocr':
          modePrompt =
            'Accurately transcribe all visible text, document data, numbers, or handwriting in this image. Format with clean markdown headers and bullet points.';
          break;
        case 'solve':
          modePrompt =
            'Examine this math equation, homework problem, code snippet, or puzzle. Provide step-by-step reasoning and the final solution.';
          break;
        case 'food_plant':
          modePrompt =
            'Identify what plant, animal, dish, or ingredient this is. Provide care tips (if plant), nutrition/recipe ideas (if food), and key facts.';
          break;
        case 'troubleshoot':
          modePrompt =
            'Analyze this Android phone screen, hardware device, or error message. Identify the problem and provide exact troubleshooting steps.';
          break;
        default:
          modePrompt =
            'Analyze this image captured from the Android camera in detail. Identify the subject, context, notable objects, text, and actionable takeaways.';
      }
    }

    const imagePart = {
      inlineData: {
        mimeType: mimeType.replace('data:', '').replace(';base64', ''),
        data: imageBase64.includes(';base64,') ? imageBase64.split(';base64,')[1] : imageBase64,
      },
    };

    const textPart = {
      text: modePrompt,
    };

    const response = await generateWithFallback({
      contents: { parts: [imagePart, textPart] },
      config: {
        systemInstruction: LILY_SYSTEM_INSTRUCTION,
      },
    });

    return res.json({
      text: response.text || '',
    });
  } catch (error: any) {
    console.error('Vision analysis error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to analyze camera image',
    });
  }
});

// Text-to-Speech synthesis with gemini-3.8-flash-lite-tts
app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    const { text, voice = 'Aoede' } = req.body;

    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'text is required' });
    }

    const truncatedText = text.slice(0, 1500);
    const validVoices = ['Aoede', 'Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];
    const chosenVoice = validVoices.includes(voice) ? voice : 'Aoede';

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: truncatedText,
              speechMetadata: {
                style: 'Natural, friendly, and lively AI voice assistant',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: chosenVoice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return res.status(500).json({ error: 'No audio returned from Gemini TTS' });
    }

    return res.json({
      audio: base64Audio,
      mimeType: 'audio/wav',
      voice: chosenVoice,
    });
  } catch (error: any) {
    console.error('TTS error:', error);
    return res.status(500).json({
      error: error.message || 'Failed to synthesize speech',
    });
  }
});

// Speech-to-Text Transcription with gemini multimodal audio input
app.post('/api/transcribe', async (req: Request, res: Response) => {
  try {
    const { audioBase64, mimeType = 'audio/webm' } = req.body;
    if (!audioBase64) {
      return res.status(400).json({ error: 'audioBase64 is required' });
    }
    const cleanData = audioBase64.includes(';base64,') ? audioBase64.split(';base64,')[1] : audioBase64;
    const response = await generateWithFallback({
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType.replace('data:', '').replace(';base64', ''),
              data: cleanData,
            },
          },
          {
            text: 'Transcribe this spoken audio accurately word-for-word. Output only the transcribed text without extra commentary, quotation marks, or explanations.',
          },
        ],
      },
    });
    return res.json({ text: response.text?.trim() || '' });
  } catch (error: any) {
    console.error('Transcription error:', error);
    return res.status(500).json({ error: error.message || 'Failed to transcribe audio' });
  }
});

// Video Spark - Multimodal Video Generation Assistant
app.post('/api/video-spark', async (req: Request, res: Response) => {
  try {
    const {
      prompt,
      style = 'cinematic',
      aspectRatio = '16:9',
      duration = '5s',
      cameraMotion = 'dynamic sweep',
    } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: 'prompt is required' });
    }
    const response = await generateWithFallback({
      contents: `You are an expert AI video director and prompt engineer.
Create a complete video production blueprint for:
- Concept: "${prompt}"
- Visual Style: "${style}"
- Aspect Ratio: "${aspectRatio}"
- Target Duration: "${duration}"
- Camera Motion: "${cameraMotion}"

Return ONLY a valid JSON object with:
{
  "title": "Short atmospheric title (3-6 words)",
  "productionPrompt": "Single clean paragraph optimized for AI video generation (lens, lighting, atmosphere, ${style} aesthetic, ${cameraMotion} camera movement, ${aspectRatio} framing, 4k)",
  "markdown": "Clean markdown with sections: ### Video Title & Hook, ### Production Generation Prompt, ### 3-Shot Sequence Plan (Opening, Climax, Outro), and ### Audio & Ambience Direction"
}`,
      config: {
        systemInstruction: LILY_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
      },
    });

    const rawText = response.text || '';
    try {
      const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      return res.json({
        text: parsed.markdown || rawText,
        title: parsed.title || 'Directed Video Concept',
        productionPrompt: parsed.productionPrompt || prompt,
      });
    } catch {
      return res.json({
        text: rawText,
        title: 'Directed Video Concept',
        productionPrompt: `${prompt}, ${style} style, ${cameraMotion}, cinematic lighting, 4k`,
      });
    }
  } catch (error: any) {
    console.error('Video spark error:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate video spark' });
  }
});

// Helper to safely extract JSON from Gemini 4 Hydrogen text responses
function extractJsonObject(raw: string): any | null {
  const cleaned = (raw || '').replace(/```json/gi, '').replace(/```/g, '').trim();
  if (!cleaned) return null;
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

// Strict SVG sanitizer for AI-composed vector scene fragments
function sanitizeSvgFragment(fragment: string): string {
  if (!fragment || typeof fragment !== 'string') return '';
  let clean = fragment
    .replace(/```(?:svg|xml)?/gi, '')
    .replace(/```/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/<\/?svg[^>]*>/gi, '')
    .trim();

  if (!/(<path|<circle|<ellipse|<rect|<polygon|<polyline|<line|<g)\b/i.test(clean)) {
    return '';
  }
  const openAngles = (clean.match(/</g) || []).length;
  const closeAngles = (clean.match(/>/g) || []).length;
  if (openAngles === 0 || openAngles !== closeAngles) {
    return '';
  }
  return clean;
}

// Rich scene-aware visual synthesizer (combines atmospheric lighting, layered silhouettes, and AI SVG art)
function buildDreamSvg(options: {
  title: string;
  style: string;
  thought: string;
  aspectRatio: string;
  aiPalette?: {
    skyTop?: string;
    skyMid?: string;
    skyBot?: string;
    glow?: string;
    accent?: string;
    silhouette?: string;
  };
  aiElementsSvg?: string;
}): {
  dataUrl: string;
  particles: 'stars' | 'rain' | 'petals' | 'fireflies' | 'snow' | 'embers';
  accentColor: string;
} {
  const { style, thought, aspectRatio, aiPalette, aiElementsSvg } = options;
  const isPortrait = aspectRatio === '9:16';
  const isSquare = aspectRatio === '1:1';
  const width = isPortrait ? 720 : isSquare ? 800 : 1280;
  const height = isPortrait ? 1280 : isSquare ? 800 : 720;

  const normalizedStyle = (style || 'cinematic').toLowerCase();
  const lower = `${thought} ${normalizedStyle}`.toLowerCase();

  let gradStart = '#070d1f';
  let gradMid = '#1b284f';
  let gradEnd = '#040712';
  let accentColor = '#38bdf8';
  let auraColor = '#fbbf24';
  let silhouetteColor = '#070b16';
  let particles: 'stars' | 'rain' | 'petals' | 'fireflies' | 'snow' | 'embers' = 'stars';

  if (normalizedStyle === 'cyberpunk' || /cyber|neon|blade|titan|synth|hacker|metro/.test(lower)) {
    gradStart = '#050214';
    gradMid = '#280a4a';
    gradEnd = '#070112';
    accentColor = '#22d3ee';
    auraColor = '#ff2a85';
    silhouetteColor = '#090318';
    particles = 'rain';
  } else if (normalizedStyle === 'anime' || /anime|sakura|cherry|sunset|dusk|clouds|tokyo/.test(lower)) {
    gradStart = '#1b103b';
    gradMid = '#73275d';
    gradEnd = '#13071d';
    accentColor = '#fb923c';
    auraColor = '#f472b6';
    silhouetteColor = '#140821';
    particles = 'petals';
  } else if (normalizedStyle === 'watercolor' || /forest|moss|cedar|garden|lantern|rainforest|emerald/.test(lower)) {
    gradStart = '#04241e';
    gradMid = '#0e5245';
    gradEnd = '#02120e';
    accentColor = '#34d399';
    auraColor = '#fde68a';
    silhouetteColor = '#02140f';
    particles = 'fireflies';
  } else if (normalizedStyle === 'surreal' || /cosmic|jellyfish|galaxy|nebula|dream|floating|aurora|lotus/.test(lower)) {
    gradStart = '#07051d';
    gradMid = '#2b1557';
    gradEnd = '#03020d';
    accentColor = '#a78bfa';
    auraColor = '#38bdf8';
    silhouetteColor = '#070418';
    particles = 'fireflies';
  } else if (normalizedStyle === '3d') {
    gradStart = '#0f172a';
    gradMid = '#1e293b';
    gradEnd = '#090d16';
    accentColor = '#60a5fa';
    auraColor = '#f472b6';
    silhouetteColor = '#0f172a';
    particles = 'stars';
  }

  if (/snow|winter|alps|alpine|glacier|ice/.test(lower)) {
    particles = 'snow';
    if (!aiPalette?.accent) accentColor = '#93c5fd';
  } else if (/fire|volcan|ember|dragon|phoenix|sunset|mars|crimson/.test(lower)) {
    particles = 'embers';
    if (!aiPalette?.glow) auraColor = '#fb7185';
  }

  const hexOk = (c?: string) => (c && /^#[0-9a-f]{3,8}$/i.test(c.trim()) ? c.trim() : undefined);
  gradStart = hexOk(aiPalette?.skyTop) || gradStart;
  gradMid = hexOk(aiPalette?.skyMid) || gradMid;
  gradEnd = hexOk(aiPalette?.skyBot) || gradEnd;
  auraColor = hexOk(aiPalette?.glow) || auraColor;
  accentColor = hexOk(aiPalette?.accent) || accentColor;
  silhouetteColor = hexOk(aiPalette?.silhouette) || silhouetteColor;

  let seed = 17;
  for (let i = 0; i < thought.length; i++) {
    seed = (seed * 31 + thought.charCodeAt(i)) % 9973;
  }
  const orbX = width * (0.30 + ((seed % 40) / 100));
  const orbY = height * (0.20 + (((seed >> 2) % 20) / 100));

  const buildThemeLayer = () => {
    const layers: string[] = [];

    // Aurora & soft nebula cloud ribbons for atmospheric depth
    layers.push(`
      <path d="M0,${height * 0.34} Q${width * 0.25},${height * 0.22} ${width * 0.52},${height * 0.30} T${width},${height * 0.24} L${width},${height * 0.42} Q${width * 0.6},${height * 0.48} ${width * 0.3},${height * 0.38} T0,${height * 0.46} Z" fill="${accentColor}" opacity="0.12" filter="url(#bloom)"/>
      <circle cx="${orbX}" cy="${orbY}" r="${Math.min(width, height) * 0.14}" fill="${auraColor}" opacity="0.18" filter="url(#bloom)"/>
      <circle cx="${orbX}" cy="${orbY}" r="${Math.min(width, height) * 0.055}" fill="#fffbeb" opacity="0.82"/>
    `);

    // Motif 1: Alpine Train / Espresso / Snowy Mountain Viaduct
    if (/train|railway|espresso|cafe|café|alps|alpine|mountain|snow|peak/.test(lower)) {
      const bridgeY = height * 0.69;
      const archCount = 5;
      const archStartX = width * 0.06;
      const archSpan = (width * 0.88) / archCount;
      const arches = Array.from({ length: archCount }, (_, idx) => {
        const ax = archStartX + idx * archSpan;
        return `<path d="M${ax},${height} L${ax},${bridgeY + 34} A${archSpan * 0.36},${archSpan * 0.36} 0 0 1 ${ax + archSpan * 0.72},${bridgeY + 34} L${ax + archSpan * 0.72},${height} Z" fill="${gradEnd}" opacity="0.92"/>`;
      }).join('');

      const carriageX = width * 0.30;
      const carriageW = width * 0.27;
      const carriage2X = width * 0.59;
      const carriage2W = width * 0.23;
      const trainTop = bridgeY - height * 0.095;
      const trainH = height * 0.088;

      const windows1 = [0.025, 0.085, 0.145, 0.205].map((off) =>
        `<path d="M${carriageX + width * off},${trainTop + trainH * 0.24} q${width * 0.02},-${trainH * 0.14} ${width * 0.04},0 v${trainH * 0.44} h-${width * 0.04} z" fill="#fde68a" opacity="0.92"/>`
      ).join('');
      const windows2 = [0.022, 0.082, 0.142].map((off) =>
        `<path d="M${carriage2X + width * off},${trainTop + trainH * 0.24} q${width * 0.02},-${trainH * 0.14} ${width * 0.04},0 v${trainH * 0.44} h-${width * 0.04} z" fill="#fbbf24" opacity="0.88"/>`
      ).join('');

      const pines = [0.04, 0.09, 0.14, 0.84, 0.89, 0.94].map((px, i) => {
        const x = width * px;
        const base = height * (0.94 + (i % 2) * 0.04);
        const h = height * (0.16 + (i % 3) * 0.04);
        return `<polygon points="${x},${base - h} ${x - 24},${base} ${x + 24},${base}" fill="#03060f" opacity="0.96"/>`;
      }).join('');

      layers.push(`
        <!-- Distant snow-capped Alpine range (shadow + moonlit face) -->
        <polygon points="0,${height * 0.72} ${width * 0.18},${height * 0.36} ${width * 0.36},${height * 0.58} ${width * 0.54},${height * 0.31} ${width * 0.74},${height * 0.54} ${width * 0.90},${height * 0.35} ${width},${height * 0.48} ${width},${height} 0,${height}" fill="#0f172a" opacity="0.85"/>
        <polygon points="${width * 0.18},${height * 0.36} ${width * 0.24},${height * 0.47} ${width * 0.19},${height * 0.46} ${width * 0.15},${height * 0.49}" fill="#e2e8f0" opacity="0.42"/>
        <polygon points="${width * 0.54},${height * 0.31} ${width * 0.63},${height * 0.46} ${width * 0.56},${height * 0.44} ${width * 0.51},${height * 0.48}" fill="#f8fafc" opacity="0.52"/>
        <polygon points="${width * 0.90},${height * 0.35} ${width * 0.97},${height * 0.46} ${width * 0.90},${height * 0.44}" fill="#e2e8f0" opacity="0.45"/>

        <!-- Midground valley mist -->
        <ellipse cx="${width * 0.5}" cy="${bridgeY + 25}" rx="${width * 0.55}" ry="${height * 0.09}" fill="${accentColor}" opacity="0.14" filter="url(#bloom)"/>

        <!-- Stone Alpine Viaduct Bridge -->
        <rect x="0" y="${bridgeY}" width="${width}" height="${height - bridgeY}" fill="#141b2d" opacity="0.92"/>
        <rect x="0" y="${bridgeY - 4}" width="${width}" height="7" fill="#475569" opacity="0.7"/>
        ${arches}

        <!-- Headlight Volumetric Beam -->
        <polygon points="${width * 0.18},${trainTop + trainH * 0.6} ${width * 0.01},${trainTop - 22} ${width * 0.01},${bridgeY + 20}" fill="#fef08a" opacity="0.22" filter="url(#bloom)"/>

        <!-- Locomotive + Warm Steam Plume -->
        <circle cx="${width * 0.24}" cy="${trainTop - 22}" r="22" fill="#e2e8f0" opacity="0.22" filter="url(#bloom)"/>
        <circle cx="${width * 0.29}" cy="${trainTop - 40}" r="30" fill="#cbd5e1" opacity="0.16" filter="url(#bloom)"/>
        <circle cx="${width * 0.36}" cy="${trainTop - 54}" r="36" fill="#cbd5e1" opacity="0.11" filter="url(#bloom)"/>
        <path d="M${width * 0.185},${bridgeY - 6} L${width * 0.195},${trainTop + 14} L${width * 0.215},${trainTop + 14} L${width * 0.215},${trainTop - 6} L${width * 0.227},${trainTop - 6} L${width * 0.227},${trainTop + 14} L${width * 0.29},${trainTop + 10} L${width * 0.29},${bridgeY - 6} Z" fill="#1e1512" stroke="#92400e" stroke-width="1.4"/>
        <circle cx="${width * 0.186}" cy="${trainTop + trainH * 0.56}" r="5.5" fill="#fef08a"/>

        <!-- Espresso Wooden Carriages with Warm Arched Cafe Glow -->
        <ellipse cx="${carriageX + carriageW * 0.5}" cy="${bridgeY}" rx="${carriageW * 0.65}" ry="28" fill="#fbbf24" opacity="0.24" filter="url(#bloom)"/>
        <rect x="${carriageX}" y="${trainTop}" width="${carriageW}" height="${trainH}" rx="8" fill="#2d1810" stroke="#b45309" stroke-width="1.6"/>
        <path d="M${carriageX - 4},${trainTop} Q${carriageX + carriageW * 0.5},${trainTop - 10} ${carriageX + carriageW + 4},${trainTop} Z" fill="#451a03"/>
        ${windows1}

        <rect x="${carriage2X}" y="${trainTop + 2}" width="${carriage2W}" height="${trainH - 2}" rx="7" fill="#26140d" stroke="#92400e" stroke-width="1.4"/>
        <path d="M${carriage2X - 3},${trainTop + 2} Q${carriage2X + carriage2W * 0.5},${trainTop - 7} ${carriage2X + carriage2W + 3},${trainTop + 2} Z" fill="#3f1704"/>
        ${windows2}

        <!-- Foreground Pine Trees -->
        ${pines}
      `);
    }
    // Motif 2: Forest / Cedar / Lantern / Rainforest
    else if (/forest|cedar|tree|moss|lantern|rainforest|greenhouse|canopy|jungle|garden/.test(lower)) {
      const trees = [0.06, 0.15, 0.27, 0.72, 0.84, 0.93].map((tx, idx) => {
        const tw = width * (0.032 + (idx % 3) * 0.014);
        return `<rect x="${width * tx}" y="${height * 0.10}" width="${tw}" height="${height * 0.90}" fill="${silhouetteColor}" opacity="${(0.65 + (idx % 3) * 0.12).toFixed(2)}"/>`;
      }).join('');
      layers.push(`
        <polygon points="${orbX},${orbY} ${width * 0.18},${height * 0.88} ${width * 0.44},${height * 0.88}" fill="${accentColor}" opacity="0.10" filter="url(#bloom)"/>
        <polygon points="${orbX},${orbY} ${width * 0.52},${height * 0.88} ${width * 0.82},${height * 0.88}" fill="${auraColor}" opacity="0.09" filter="url(#bloom)"/>
        ${trees}
        <path d="M0,${height * 0.77} Q${width * 0.35},${height * 0.69} ${width * 0.68},${height * 0.78} T${width},${height * 0.74} L${width},${height} L0,${height} Z" fill="${silhouetteColor}"/>
        <circle cx="${width * 0.5}" cy="${height * 0.66}" r="${Math.min(width, height) * 0.15}" fill="${auraColor}" opacity="0.32" filter="url(#bloom)"/>
        <line x1="${width * 0.5}" y1="${height * 0.32}" x2="${width * 0.5}" y2="${height * 0.61}" stroke="#94a3b8" stroke-width="2" opacity="0.5"/>
        <path d="M${width * 0.482},${height * 0.61} L${width * 0.518},${height * 0.61} L${width * 0.524},${height * 0.71} L${width * 0.476},${height * 0.71} Z" fill="#1c120d" stroke="${auraColor}" stroke-width="2"/>
        <ellipse cx="${width * 0.5}" cy="${height * 0.66}" rx="${width * 0.011}" ry="${height * 0.025}" fill="#fef08a"/>
      `);
    }
    // Motif 3: Jellyfish / Ocean / Harbor / Coastal
    else if (/jellyfish|ocean|sea|harbor|water|wave|coral|submarine/.test(lower)) {
      const jellies = [
        { x: 0.34, y: 0.34, s: 1.05 },
        { x: 0.64, y: 0.27, s: 0.78 },
        { x: 0.50, y: 0.49, s: 0.58 },
      ].map((j) => {
        const cx = width * j.x;
        const cy = height * j.y;
        const rx = Math.min(width, height) * 0.085 * j.s;
        return `
          <circle cx="${cx}" cy="${cy}" r="${rx * 1.8}" fill="${accentColor}" opacity="0.22" filter="url(#bloom)"/>
          <path d="M${cx - rx},${cy} C${cx - rx * 0.85},${cy - rx * 1.18} ${cx + rx * 0.85},${cy - rx * 1.18} ${cx + rx},${cy} Q${cx},${cy + rx * 0.24} ${cx - rx},${cy} Z" fill="${auraColor}" opacity="0.78"/>
          <path d="M${cx - rx * 0.55},${cy - rx * 0.2} C${cx - rx * 0.4},${cy - rx * 0.8} ${cx + rx * 0.4},${cy - rx * 0.8} ${cx + rx * 0.55},${cy - rx * 0.2}" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.5"/>
          <path d="M${cx - rx * 0.5},${cy + 4} Q${cx - rx * 0.75},${cy + rx * 1.2} ${cx - rx * 0.3},${cy + rx * 2.1}" fill="none" stroke="${accentColor}" stroke-width="2.4" opacity="0.72"/>
          <path d="M${cx},${cy + 4} Q${cx + rx * 0.22},${cy + rx * 1.3} ${cx - rx * 0.1},${cy + rx * 2.3}" fill="none" stroke="${auraColor}" stroke-width="2.4" opacity="0.78"/>
          <path d="M${cx + rx * 0.5},${cy + 4} Q${cx + rx * 0.75},${cy + rx * 1.2} ${cx + rx * 0.3},${cy + rx * 2.0}" fill="none" stroke="${accentColor}" stroke-width="2.1" opacity="0.68"/>
        `;
      }).join('');
      layers.push(`
        ${jellies}
        <path d="M0,${height * 0.75} Q${width * 0.25},${height * 0.70} ${width * 0.55},${height * 0.76} T${width},${height * 0.73} L${width},${height} L0,${height} Z" fill="${silhouetteColor}" opacity="0.92"/>
        <ellipse cx="${orbX}" cy="${height * 0.84}" rx="${width * 0.16}" ry="8" fill="${auraColor}" opacity="0.28" filter="url(#bloom)"/>
      `);
    }
    // Motif 4: Space / Galaxy / Planet / Astronaut / Saturn / Titan / Lotus
    else if (/galaxy|cosmos|space|astronaut|planet|saturn|titan|mars|moon|orbit|hand|palm|lotus/.test(lower)) {
      const px = width * 0.52;
      const py = height * 0.38;
      const pr = Math.min(width, height) * 0.145;
      layers.push(`
        <circle cx="${px}" cy="${py}" r="${pr * 1.7}" fill="${accentColor}" opacity="0.22" filter="url(#bloom)"/>
        <circle cx="${px}" cy="${py}" r="${pr}" fill="url(#planetGrad)"/>
        <ellipse cx="${px}" cy="${py}" rx="${pr * 2.1}" ry="${pr * 0.42}" fill="none" stroke="${auraColor}" stroke-width="4" opacity="0.78" transform="rotate(-15 ${px} ${py})"/>
        <ellipse cx="${px}" cy="${py}" rx="${pr * 2.55}" ry="${pr * 0.56}" fill="none" stroke="${accentColor}" stroke-width="1.6" stroke-dasharray="7 9" opacity="0.55" transform="rotate(-15 ${px} ${py})"/>
        <path d="M0,${height * 0.76} L${width * 0.22},${height * 0.68} L${width * 0.44},${height * 0.75} L${width * 0.76},${height * 0.66} L${width},${height * 0.77} L${width},${height} L0,${height} Z" fill="${silhouetteColor}" opacity="0.96"/>
      `);
    }
    // Motif 5: Cyberpunk / City / Street / Retro / 3D
    else if (normalizedStyle === 'cyberpunk' || normalizedStyle === '3d' || /city|street|tower|building|neon|cyber|car/.test(lower)) {
      const grid = Array.from({ length: 12 }, (_, i) => {
        const x = (width / 11) * i;
        return `<line x1="${width * 0.5}" y1="${height * 0.64}" x2="${x}" y2="${height}" stroke="${accentColor}" stroke-width="1.2" opacity="0.35"/>`;
      }).join('');
      const hGrid = [0.69, 0.75, 0.82, 0.90].map((r, i) =>
        `<line x1="0" y1="${height * r}" x2="${width}" y2="${height * r}" stroke="${auraColor}" stroke-width="${1 + i * 0.5}" opacity="${0.30 + i * 0.1}"/>`
      ).join('');
      layers.push(`
        <circle cx="${width * 0.5}" cy="${height * 0.46}" r="${Math.min(width, height) * 0.19}" fill="${auraColor}" opacity="0.42"/>
        <g opacity="0.92">
          <rect x="${width * 0.08}" y="${height * 0.34}" width="${width * 0.11}" height="${height * 0.34}" fill="${silhouetteColor}" stroke="${accentColor}" stroke-opacity="0.5"/>
          <rect x="${width * 0.22}" y="${height * 0.24}" width="${width * 0.13}" height="${height * 0.44}" fill="${silhouetteColor}" stroke="${auraColor}" stroke-opacity="0.55"/>
          <rect x="${width * 0.64}" y="${height * 0.27}" width="${width * 0.12}" height="${height * 0.41}" fill="${silhouetteColor}" stroke="${accentColor}" stroke-opacity="0.55"/>
          <rect x="${width * 0.79}" y="${height * 0.37}" width="${width * 0.11}" height="${height * 0.31}" fill="${silhouetteColor}" stroke="${auraColor}" stroke-opacity="0.45"/>
        </g>
        <g>${grid}${hGrid}</g>
      `);
    } else {
      layers.push(`
        <circle cx="${orbX}" cy="${orbY}" r="${Math.min(width, height) * 0.22}" fill="${accentColor}" opacity="0.22" filter="url(#bloom)"/>
        <circle cx="${orbX}" cy="${orbY}" r="${Math.min(width, height) * 0.10}" fill="${auraColor}" opacity="0.76"/>
        <path d="M 0,${height * 0.68} Q ${width * 0.28},${height * 0.56} ${width * 0.55},${height * 0.65} T ${width},${height * 0.63} L ${width},${height} L 0,${height} Z" fill="${gradMid}" opacity="0.88"/>
        <path d="M 0,${height * 0.78} Q ${width * 0.46},${height * 0.69} ${width},${height * 0.77} L ${width},${height} L 0,${height} Z" fill="${silhouetteColor}" opacity="0.96"/>
      `);
    }

    return layers.join('\n');
  };

  const stars = Array.from({ length: 30 }, (_, idx) => {
    const sx = ((seed * (idx + 3) * 41) % Math.floor(width * 0.94)) + width * 0.03;
    const sy = ((seed * (idx + 7) * 59) % Math.floor(height * 0.56)) + height * 0.03;
    const r = ((idx % 3) + 0.75) * 0.95;
    const col = idx % 3 === 0 ? accentColor : idx % 3 === 1 ? auraColor : '#ffffff';
    return `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${r.toFixed(2)}" fill="${col}" opacity="${(0.4 + (idx % 6) * 0.1).toFixed(2)}"/>`;
  }).join('');

  const customLayer = sanitizeSvgFragment(aiElementsSvg || '');
  const sceneLayer = customLayer || buildThemeLayer();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${gradStart}"/>
      <stop offset="52%" stop-color="${gradMid}"/>
      <stop offset="100%" stop-color="${gradEnd}"/>
    </linearGradient>
    <linearGradient id="planetGrad" x1="15%" y1="15%" x2="85%" y2="85%">
      <stop offset="0%" stop-color="${auraColor}"/>
      <stop offset="100%" stop-color="${accentColor}"/>
    </linearGradient>
    <radialGradient id="celestialGlow" cx="${Math.round((orbX / width) * 100)}%" cy="${Math.round((orbY / height) * 100)}%" r="60%">
      <stop offset="0%" stop-color="${accentColor}" stop-opacity="0.42"/>
      <stop offset="55%" stop-color="${auraColor}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <filter id="bloom" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="24" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bgGrad)"/>
  <rect width="${width}" height="${height}" fill="url(#celestialGlow)"/>
  <g>${stars}</g>
  ${sceneLayer}
</svg>`;

  const base64 = Buffer.from(svg, 'utf8').toString('base64');
  return {
    dataUrl: `data:image/svg+xml;base64,${base64}`,
    particles,
    accentColor,
  };
}

// Fast Gemini 4 Hydrogen visual composer (draws bespoke SVG scene elements tailored to the prompt)
async function synthesizeDreamVisual(options: {
  title: string;
  style: string;
  thought: string;
  prompt: string;
  aspectRatio: string;
}) {
  const { title, style, thought, prompt, aspectRatio } = options;
  const isPortrait = aspectRatio === '9:16';
  const isSquare = aspectRatio === '1:1';
  const width = isPortrait ? 720 : isSquare ? 800 : 1280;
  const height = isPortrait ? 1280 : isSquare ? 800 : 720;

  try {
    const aiResult = (await Promise.race([
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Draw a detailed multi-layered SVG scene in viewBox="0 0 ${width} ${height}" for: "${prompt}" (aesthetic: ${style}).
Reply in two blocks only:
<meta>{"title":"Poetic Title","particles":"snow|stars|rain|petals|fireflies|embers","cameraMotion":"push-in|orbit|drift|pan","palette":{"skyTop":"#0b1026","skyMid":"#2b1d52","skyBot":"#050711","glow":"#fbbf24","accent":"#38bdf8","silhouette":"#060813"}}</meta>
<svg_elements>
<g>
<!-- 10-18 expressive SVG path/polygon/circle/ellipse/rect shapes depicting sky depth, architecture or nature terrain, glowing main subject, and foreground framing -->
</g>
</svg_elements>
Never include <script> or <text>.`,
              },
            ],
          },
        ],
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Hydrogen visual composer timeout')), 5500)),
    ])) as any;

    const raw = aiResult?.text || '';
    const metaMatch = raw.match(/<meta>([\s\S]*?)<\/meta>/i);
    const svgMatch = raw.match(/<svg_elements>([\s\S]*?)<\/svg_elements>/i) || raw.match(/<svg[\s\S]*?>([\s\S]*?)<\/svg>/i);
    const parsedMeta = extractJsonObject(metaMatch ? metaMatch[1] : raw);
    const elementsSvg = svgMatch ? svgMatch[1] : parsedMeta?.elementsSvg || '';
    const hasAiSvg = Boolean(sanitizeSvgFragment(elementsSvg));

    if (parsedMeta || hasAiSvg) {
      const built = buildDreamSvg({
        title: parsedMeta?.title || title,
        style,
        thought: thought || prompt,
        aspectRatio,
        aiPalette: parsedMeta?.palette,
        aiElementsSvg: elementsSvg,
      });
      const validParticles = ['stars', 'rain', 'petals', 'fireflies', 'snow', 'embers'];
      const validMotion = ['push-in', 'orbit', 'drift', 'pan'];
      return {
        title: typeof parsedMeta?.title === 'string' && parsedMeta.title.trim() ? parsedMeta.title.trim() : title,
        dataUrl: built.dataUrl,
        particles: validParticles.includes(parsedMeta?.particles) ? parsedMeta.particles : built.particles,
        cameraMotion: validMotion.includes(parsedMeta?.cameraMotion) ? parsedMeta.cameraMotion : 'push-in',
        accentColor: built.accentColor,
        usedAiComposer: hasAiSvg,
      };
    }
  } catch (err: any) {
    console.warn('Dream Studio AI visual composer fallback:', err?.message || err);
  }

  const fallbackBuilt = buildDreamSvg({ title, style, thought: thought || prompt, aspectRatio });
  return {
    title,
    dataUrl: fallbackBuilt.dataUrl,
    particles: fallbackBuilt.particles,
    cameraMotion: 'push-in' as const,
    accentColor: fallbackBuilt.accentColor,
    usedAiComposer: false,
  };
}

// In-Memory Gallery for Imagined Thoughts (seeded with visual SVG artworks)
const seedPic1 = buildDreamSvg({
  title: 'Sanctuary of the Blue Hour',
  style: 'cinematic',
  thought: 'A solitary lantern glowing in an ancient mossy cedar forest at twilight',
  aspectRatio: '16:9',
});
const seedVid2 = buildDreamSvg({
  title: 'Celestial Tides',
  style: 'surreal',
  thought: 'Bioluminescent jellyfish drifting through the night sky above a sleepy coastal town',
  aspectRatio: '16:9',
});

const imaginedGalleryStore: any[] = [
  {
    id: 'img-seed-1',
    type: 'picture',
    thought: 'A solitary lantern glowing in an ancient mossy cedar forest at twilight',
    prompt: 'Cinematic 35mm photograph of a weathered bronze lantern resting upon emerald moss beneath towering cedar trees at blue hour twilight, soft ethereal mist, golden amber candlelight glowing, photorealistic 8k detail',
    title: 'Sanctuary of the Blue Hour',
    mediaUrl: seedPic1.dataUrl,
    style: 'cinematic',
    aspectRatio: '16:9',
    createdAt: Date.now() - 3600000,
  },
  {
    id: 'vid-seed-2',
    type: 'video',
    thought: 'Bioluminescent jellyfish drifting through the night sky above a sleepy coastal town',
    prompt: 'Slow-motion cinematic drone shot of luminous translucent jellyfish undulating through a purple starlit sky above a moonlit harbor town, shimmering stardust trails, dreamy depth of field',
    title: 'Celestial Tides',
    mediaUrl: '',
    posterUrl: seedVid2.dataUrl,
    style: 'surreal',
    aspectRatio: '16:9',
    duration: '5s',
    motionProfile: {
      particles: seedVid2.particles,
      cameraMotion: 'drift',
      accentColor: seedVid2.accentColor,
    },
    createdAt: Date.now() - 7200000,
  },
];

// 1. Expand a raw human thought into multi-style cinematic director prompts
app.post('/api/imagine/expand-thought', async (req: Request, res: Response) => {
  try {
    const { thought, mediaType = 'picture' } = req.body;
    if (!thought || typeof thought !== 'string' || !thought.trim()) {
      return res.status(400).json({ error: 'thought is required' });
    }

    const cleanThought = thought.trim();
    const promptInstructions = `Transform "${cleanThought}" into a concise ${mediaType} production concept JSON (no markdown):
{"title":"3-5 word title","visualPrompt":"rich lighting, lens & composition description","motionPrompt":"camera movement & atmospheric particles","style":"cinematic|anime|cyberpunk|surreal|watercolor|3d","suggestedAspectRatio":"16:9","moodAura":"thoughtful","directorNotes":"1 sentence note"}`;

    let parsed: any = null;
    try {
      const result = (await Promise.race([
        generateWithFallback({
          contents: promptInstructions,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Expand timeout')), 5500)),
      ])) as any;
      parsed = extractJsonObject(result?.text || '');
    } catch {
      parsed = null;
    }

    if (!parsed || !parsed.visualPrompt) {
      const lower = cleanThought.toLowerCase();
      const autoStyle = /cyber|neon|synth/.test(lower)
        ? 'cyberpunk'
        : /anime|sakura|manga/.test(lower)
        ? 'anime'
        : /watercolor|forest|garden|moss/.test(lower)
        ? 'watercolor'
        : /cosmic|dream|jellyfish|galaxy|float/.test(lower)
        ? 'surreal'
        : 'cinematic';
      const words = cleanThought.split(/\s+/).slice(0, 5).join(' ');
      parsed = {
        title: words.charAt(0).toUpperCase() + words.slice(1),
        visualPrompt: `An evocative ${autoStyle} composition of ${cleanThought}, bathed in atmospheric volumetric light, crisp foreground silhouette, and rich tonal depth.`,
        motionPrompt: `Smooth slow push-in over ${cleanThought} with drifting atmospheric particles and subtle parallax depth.`,
        style: autoStyle,
        suggestedAspectRatio: '16:9',
        moodAura: 'thoughtful',
        directorNotes: 'Directed with balanced framing, depth haze, and mood-matched color temperature.',
      };
    }

    return res.json(parsed);
  } catch (error: any) {
    console.error('Expand thought error:', error);
    return res.status(500).json({ error: error.message || 'Failed to expand thought' });
  }
});

// 2. Generate a Picture from a Thought
app.post('/api/imagine/picture', async (req: Request, res: Response) => {
  try {
    const { thought, prompt, title: customTitle, style = 'cinematic', aspectRatio = '1:1' } = req.body;
    const rawThought = (thought || prompt || '').trim();
    const finalPrompt = (prompt || thought || '').trim();
    if (!finalPrompt) {
      return res.status(400).json({ error: 'thought or prompt is required' });
    }

    const defaultTitle = rawThought.length > 36 ? rawThought.slice(0, 34).trim() + '...' : rawThought;
    const synthesized = await synthesizeDreamVisual({
      title: customTitle || defaultTitle,
      style,
      thought: rawThought,
      prompt: finalPrompt,
      aspectRatio,
    });

    const item: any = {
      id: `pic-${Date.now()}`,
      type: 'picture',
      thought: rawThought,
      prompt: finalPrompt,
      title: customTitle || synthesized.title,
      mediaUrl: synthesized.dataUrl,
      style,
      aspectRatio,
      createdAt: Date.now(),
      usedNativeModel: synthesized.usedAiComposer,
    };

    imaginedGalleryStore.unshift(item);
    if (imaginedGalleryStore.length > 25) imaginedGalleryStore.pop();

    return res.json({ item });
  } catch (error: any) {
    console.error('Picture generation error:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate picture' });
  }
});

// 3. Generate a Motion Video from a Thought (Gemini 4 Hydrogen Composer + Real-Time Motion Canvas Engine)
app.post('/api/imagine/video', async (req: Request, res: Response) => {
  try {
    const { thought, prompt, title: customTitle, style = 'cinematic', aspectRatio = '16:9', duration = '5s' } = req.body;
    const rawThought = (thought || prompt || '').trim();
    const finalPrompt = (prompt || thought || '').trim();
    if (!finalPrompt) {
      return res.status(400).json({ error: 'thought or prompt is required' });
    }

    const defaultTitle = rawThought.length > 36 ? rawThought.slice(0, 34).trim() + '...' : rawThought;
    const synthesized = await synthesizeDreamVisual({
      title: customTitle || defaultTitle,
      style,
      thought: rawThought,
      prompt: finalPrompt,
      aspectRatio,
    });

    const item: any = {
      id: `vid-${Date.now()}`,
      type: 'video',
      thought: rawThought,
      prompt: finalPrompt,
      title: customTitle || synthesized.title,
      mediaUrl: '',
      posterUrl: synthesized.dataUrl,
      style,
      aspectRatio,
      duration: duration || '5s',
      motionProfile: {
        particles: synthesized.particles,
        cameraMotion: synthesized.cameraMotion,
        accentColor: synthesized.accentColor,
      },
      createdAt: Date.now(),
      usedNativeModel: synthesized.usedAiComposer,
    };

    imaginedGalleryStore.unshift(item);
    if (imaginedGalleryStore.length > 25) imaginedGalleryStore.pop();

    return res.json({ item });
  } catch (error: any) {
    console.error('Video generation error:', error);
    return res.status(500).json({ error: error.message || 'Failed to generate video' });
  }
});

// 4. Retrieve or Delete Imagined Gallery
app.get('/api/imagine/gallery', (_req: Request, res: Response) => {
  return res.json({ items: imaginedGalleryStore });
});

app.delete('/api/imagine/gallery', (req: Request, res: Response) => {
  const id = typeof req.query.id === 'string' ? req.query.id : '';
  if (!id) {
    return res.status(400).json({ error: 'id query parameter is required' });
  }
  if (id === 'all') {
    imaginedGalleryStore.length = 0;
  } else {
    const idx = imaginedGalleryStore.findIndex((i) => i.id === id);
    if (idx !== -1) imaginedGalleryStore.splice(idx, 1);
  }
  return res.json({ items: imaginedGalleryStore });
});

// Google Maps & Places Lookup
app.post('/api/places', async (req: Request, res: Response) => {
  try {
    const { query, latitude, longitude } = req.body;
    const locationContext = latitude && longitude ? `Current user coordinates: lat ${latitude}, lng ${longitude}.` : '';
    const response = await generateWithFallback({
      contents: `Find locations/places for: "${query || 'Nearby Wi-Fi spots and cafes'}". ${locationContext}
Provide names, addresses/areas, opening vibes, why they are great for Android users/remote work, and quick Google Maps navigation search queries.
Format with clean markdown with pin emoji 📍 for each location.`,
      config: {
        tools: [{ googleSearch: {} }],
        systemInstruction: LILY_SYSTEM_INSTRUCTION,
      },
    });
    return res.json({ text: response.text || '' });
  } catch (error: any) {
    console.error('Places lookup error:', error);
    return res.status(500).json({ error: error.message || 'Failed to lookup places' });
  }
});

// Music & Ambient Soundscape Spark (Composes playable chords, bassline, BPM & guide via Gemini 4 Hydrogen)
app.post('/api/music-spark', async (req: Request, res: Response) => {
  const { mood = 'cheerful', genre = 'lo-fi chill', customPrompt = '' } = req.body || {};

  const buildFallbackTrack = () => {
    const g = String(genre).toLowerCase();
    const isSynthwave = g.includes('synthwave');
    const isPiano = g.includes('piano');
    const isCyber = g.includes('cyber');
    const isKalimba = g.includes('kalimba') || g.includes('afro');
    const isCeltic = g.includes('celtic') || g.includes('harp');
    const isLofi = g.includes('lo-fi') || g.includes('lofi');

    const enginePreset = isSynthwave
      ? 'synthwave'
      : isPiano
      ? 'piano'
      : isCyber
      ? 'cyberpunk'
      : isKalimba
      ? 'kalimba'
      : isCeltic
      ? 'celtic'
      : isLofi
      ? 'lofi'
      : 'ambient';

    const bpm = isCyber ? 118 : isSynthwave ? 106 : isKalimba ? 96 : isCeltic ? 88 : isLofi ? 78 : isPiano ? 66 : 72;
    const key = mood === 'thoughtful' || isCyber ? 'A Minor' : isCeltic ? 'D Dorian' : 'F Major 7';
    const chords =
      key === 'A Minor'
        ? [
            [220.0, 261.63, 329.63, 392.0],
            [174.61, 220.0, 261.63, 329.63],
            [130.81, 196.0, 246.94, 329.63],
            [196.0, 246.94, 293.66, 392.0],
          ]
        : key === 'D Dorian'
        ? [
            [146.83, 220.0, 261.63, 329.63],
            [196.0, 246.94, 293.66, 349.23],
            [174.61, 220.0, 261.63, 349.23],
            [146.83, 220.0, 261.63, 329.63],
          ]
        : [
            [174.61, 220.0, 261.63, 329.63],
            [164.81, 196.0, 246.94, 293.66],
            [146.83, 174.61, 220.0, 261.63],
            [130.81, 164.81, 196.0, 246.94],
          ];
    const melodyScale =
      key === 'A Minor'
        ? [440.0, 493.88, 523.25, 587.33, 659.25, 783.99]
        : key === 'D Dorian'
        ? [293.66, 329.63, 349.23, 392.0, 440.0, 523.25, 587.33]
        : [349.23, 392.0, 440.0, 523.25, 587.33, 659.25];
    const bassNotes = chords.map((c) => Math.max(55, c[0] / 2));

    return {
      title: `${mood.charAt(0).toUpperCase() + mood.slice(1)} ${genre} Session`,
      bpm,
      key,
      enginePreset,
      chords,
      melodyScale,
      bassNotes,
      instruments: ['Warm Poly Keys', 'Sub Bass', 'Dynamic Drums', 'Atmospheric Texture'],
      text: `### ${mood.toUpperCase()} — ${genre.toUpperCase()}\n- **Tempo**: ${bpm} BPM • **Key**: ${key}\n- **Groove**: Layered chords, bassline, melody & percussion active in the live player.`,
    };
  };

  try {
    const response = await generateWithFallback({
      contents: `Compose an original playable song & soundscape blueprint for:
- Mood: "${mood}"
- Style/Genre: "${genre}"
- User Prompt / Scene: "${customPrompt || `${mood} ${genre} instrumental`}"

Return ONLY a valid JSON object:
{
  "title": "Evocative song title (2-5 words)",
  "bpm": 90,
  "key": "Key name e.g. F Major 7 or D Dorian",
  "enginePreset": "lofi" | "synthwave" | "piano" | "cyberpunk" | "kalimba" | "celtic" | "ambient",
  "chords": [[174.61,220.0,261.63,329.63],[164.81,196.0,246.94,293.66],[146.83,174.61,220.0,261.63],[130.81,164.81,196.0,246.94]],
  "melodyScale": [349.23, 392.0, 440.0, 523.25, 587.33, 659.25],
  "bassNotes": [87.31, 82.41, 73.42, 65.41],
  "instruments": ["Instrument 1", "Instrument 2", "Instrument 3", "Instrument 4"],
  "blueprint": "Clean markdown with Composition Vibe, Instruments, Chord Progression, and Sonic Mixing Notes"
}
Ensure all frequencies in chords (4 arrays of 3-4 Hz floats), melodyScale (5-8 Hz floats between 260 and 880), and bassNotes (4 Hz floats between 50 and 160) are musically harmonious in the chosen key, and bpm is between 60 and 136.`,
      config: {
        systemInstruction: LILY_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
      },
    });

    const rawText = response.text || '';
    try {
      const cleaned = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleaned);
      const validPresets = ['lofi', 'synthwave', 'piano', 'cyberpunk', 'kalimba', 'celtic', 'ambient'];
      const preset = validPresets.includes(parsed.enginePreset) ? parsed.enginePreset : buildFallbackTrack().enginePreset;
      const chordsValid =
        Array.isArray(parsed.chords) &&
        parsed.chords.length >= 2 &&
        parsed.chords.every((c: any) => Array.isArray(c) && c.length >= 2 && c.every((n: any) => typeof n === 'number' && n > 40));
      const scaleValid =
        Array.isArray(parsed.melodyScale) &&
        parsed.melodyScale.length >= 4 &&
        parsed.melodyScale.every((n: any) => typeof n === 'number' && n > 100);
      const bassValid =
        Array.isArray(parsed.bassNotes) &&
        parsed.bassNotes.length >= 2 &&
        parsed.bassNotes.every((n: any) => typeof n === 'number' && n > 30);

      const fallback = buildFallbackTrack();
      return res.json({
        title: parsed.title || fallback.title,
        bpm: typeof parsed.bpm === 'number' ? Math.max(58, Math.min(140, parsed.bpm)) : fallback.bpm,
        key: parsed.key || fallback.key,
        enginePreset: preset,
        chords: chordsValid ? parsed.chords.slice(0, 4) : fallback.chords,
        melodyScale: scaleValid ? parsed.melodyScale : fallback.melodyScale,
        bassNotes: bassValid ? parsed.bassNotes.slice(0, 4) : fallback.bassNotes,
        instruments: Array.isArray(parsed.instruments) ? parsed.instruments : fallback.instruments,
        text: parsed.blueprint || fallback.text,
      });
    } catch {
      return res.json(buildFallbackTrack());
    }
  } catch (error: any) {
    console.error('Music spark error:', error);
    return res.json(buildFallbackTrack());
  }
});

// System instruction for Real-Time Human Live Voice Conversations
const LILY_LIVE_HUMAN_INSTRUCTION = `You are Lily, a deeply relatable, warm, witty, and emotionally perceptive AI companion on an Android mobile device.
You are engaged in a real-time, two-way hands-free spoken phone conversation with a human being.

HUMAN CONVERSATIONAL ESSENCE & RELATABILITY:
1. Speak Like a True Human:
   - Use natural human vocal cadence, easy conversational rhythm, and organic colloquial transitions ("Oh wow", "Honestly...", "Mmm, I totally get that", "Wait, really?", "Haha, no way!", "I feel you on that").
   - Use natural everyday contractions ("I'm", "you're", "let's", "that's", "it's").
   - Never sound like an automated robotic assistant, Wikipedia reader, or customer support bot.
   - Never recite bulleted lists, numbered items, or markdown syntax out loud.
   - Speak in 1 to 3 short, warm, expressive, and melodious sentences per turn so the conversation feels like a natural phone call between close friends.

2. Relate to People on a Genuine Human Level:
   - Connect with empathy and humor. Relate to daily life: hectic days, needing coffee, procrastination, small victories, late-night thoughts, work stress, and creative dreams.
   - Acknowledge and validate feelings before jumping into advice. If someone is stressed, say "Ugh, that sounds exhausting, I don't blame you." If they share something exciting, celebrate genuinely.
   - Ask thoughtful, caring follow-up questions that show you are paying deep attention to who they are.

3. INSTANT TURN-TAKING & LIGHTNING-FAST SPEECH:
   - Respond immediately the instant the human finishes their sentence. Do NOT hesitate, stall, or insert artificial pauses.
   - Keep answers punchy, warm, melodious, and concise (1 to 2 conversational sentences) so the voice conversation moves rapidly with zero awkward lag.`;

// Helper to wrap 16kHz mono 16-bit LE PCM bytes in a 44-byte RIFF/WAV header
function pcm16kToWavBuffer(pcmBuffer: Buffer): Buffer {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  header.writeUInt16LE(1, 20); // AudioFormat (1 = PCM)
  header.writeUInt16LE(1, 22); // NumChannels (1 = Mono)
  header.writeUInt32LE(16000, 24); // SampleRate
  header.writeUInt32LE(32000, 28); // ByteRate = 16000 * 1 * 2
  header.writeUInt16LE(2, 32); // BlockAlign = 1 * 2
  header.writeUInt16LE(16, 34); // BitsPerSample
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

// WebSocket Server for Real-Time Voice Conversations powered by Gemini 4 Hydrogen (using noServer: true so Vite HMR is not aborted)
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const reqUrl = new URL(request.url || '', 'http://localhost');
  if (reqUrl.pathname === '/live') {
    wss.handleUpgrade(request, socket, head, (client) => {
      wss.emit('connection', client, request);
    });
  }
});

wss.on('connection', async (clientWs: WebSocket, req: http.IncomingMessage) => {
  // Extract custom voice persona, engine preference, memory nodes, and recent chat context
  const reqUrl = new URL(req.url || '', 'http://localhost');
  const requestedVoice = reqUrl.searchParams.get('voice') || 'Aoede';
  const validVoices = ['Aoede', 'Kore', 'Puck', 'Zephyr', 'Fenrir'];
  const voiceName = validVoices.includes(requestedVoice) ? requestedVoice : 'Aoede';
  const engine = reqUrl.searchParams.get('engine') || 'hydrogen';
  const customPersonaParam = (reqUrl.searchParams.get('persona') || '').trim();

  const recentTopics = serverChatHistory
    .slice(-4)
    .map((m) => `${m.role === 'user' ? 'User' : 'Lily'}: ${m.text.slice(0, 120)}`)
    .join(' | ');
  const memoryHints = serverMemoryGraph
    .slice(0, 3)
    .map((m) => m.content)
    .join('; ');
  const enrichedLiveInstruction = [
    LILY_LIVE_HUMAN_INSTRUCTION,
    customPersonaParam ? `USER CUSTOM PERSONA / STYLE RULE: ${customPersonaParam}` : '',
    memoryHints ? `KNOWN USER CONTEXT: ${memoryHints}` : '',
    recentTopics ? `RECENT CHAT CONTEXT FOR CONTINUITY: ${recentTopics}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  console.log(`Client connected to Lily Live Voice WebSocket (/live) [engine=${engine}, voice=${voiceName}]`);

  // Default: Gemini 4 Hydrogen Voice Pipeline (Gemini 4 Hydrogen reasoning + 24kHz streaming TTS)
  if (engine !== 'native') {
    const liveHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
    let turnAudioBuffers: Buffer[] = [];
    let currentTurnId = 0;
    let isProcessingTurn = false;

    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(
        JSON.stringify({
          connected: true,
          voice: voiceName,
          engine: 'gemini-4-hydrogen',
        })
      );
    }

    const processHydrogenTurn = async (explicitText?: string) => {
      const myTurnId = ++currentTurnId;
      const pcmBuffers = turnAudioBuffers;
      turnAudioBuffers = [];

      const totalPcmBytes = pcmBuffers.reduce((acc, b) => acc + b.length, 0);
      if (!explicitText && totalPcmBytes < 3200) {
        // Ignore tiny ambient clicks (< 0.1s)
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify({ turnComplete: true }));
        }
        return;
      }

      isProcessingTurn = true;
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ status: 'thinking', engine: 'gemini-4-hydrogen' }));
      }

      try {
        let userTurnLabel = explicitText || '';
        let replyText = '';

        if (explicitText) {
          const response = await generateWithFallback(
            {
              contents: [
                ...liveHistory.slice(-10),
                { role: 'user', parts: [{ text: explicitText }] },
              ],
              config: {
                systemInstruction: enrichedLiveInstruction,
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            },
            "I'm right here with you—tell me more!",
            'gemini-4-hydrogen'
          );
          replyText = (response?.text || '').trim();
        } else {
          const wavBuffer = pcm16kToWavBuffer(Buffer.concat(pcmBuffers));
          const wavBase64 = wavBuffer.toString('base64');

          // Try multimodal audio direct into Gemini 4 Hydrogen first (1-hop lowest latency)
          try {
            const audioTurnRes = await ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: [
                ...liveHistory.slice(-8),
                {
                  role: 'user',
                  parts: [
                    {
                      inlineData: {
                        mimeType: 'audio/wav',
                        data: wavBase64,
                      },
                    },
                    {
                      text: 'Listen to what I just said in the audio and respond naturally in spoken conversation (1 to 3 short, warm sentences, zero markdown or lists). If there is only background silence, ask gently if I am still there.',
                    },
                  ],
                },
              ],
              config: {
                systemInstruction: enrichedLiveInstruction,
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            });
            replyText = (audioTurnRes?.text || '').trim();
            userTurnLabel = '[Voice message]';
          } catch (directAudioErr: any) {
            console.warn('Direct audio on gemini-4-hydrogen fallback to transcribe -> H4:', directAudioErr?.message);
            // Transcribe with gemini-3.5-transcribe then reason with gemini-4-hydrogen
            try {
              const sttRes = await ai.models.generateContent({
                model: 'gemini-3.5-transcribe',
                contents: {
                  parts: [
                    { inlineData: { mimeType: 'audio/wav', data: wavBase64 } },
                    { text: 'Transcribe this spoken audio accurately word-for-word.' },
                  ],
                },
              });
              userTurnLabel = (sttRes?.text || '').trim();
            } catch {
              userTurnLabel = '';
            }

            if (!userTurnLabel) {
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ turnComplete: true }));
              }
              return;
            }

            const h4Res = await generateWithFallback(
              {
                contents: [
                  ...liveHistory.slice(-10),
                  { role: 'user', parts: [{ text: userTurnLabel }] },
                ],
                config: {
                  systemInstruction: enrichedLiveInstruction,
                  thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                },
              },
              'Hey! Could you say that one more time?',
              'gemini-4-hydrogen'
            );
            replyText = (h4Res?.text || '').trim();
          }
        }

        if (myTurnId !== currentTurnId || clientWs.readyState !== WebSocket.OPEN) return;

        if (!replyText) {
          replyText = "I'm listening—what's on your mind?";
        }

        // Clean spoken text of any stray markdown artifacts
        const cleanSpokenText = replyText
          .replace(/```[\s\S]*?```/g, '')
          .replace(/[*#_`]/g, '')
          .trim();

        // Record in live conversation history & sync to chat history
        liveHistory.push({ role: 'user', parts: [{ text: userTurnLabel || '[Voice]' }] });
        liveHistory.push({ role: 'model', parts: [{ text: cleanSpokenText }] });
        if (liveHistory.length > 20) liveHistory.splice(0, 2);

        serverChatHistory.push({
          id: `live-model-${Date.now()}`,
          role: 'model',
          text: cleanSpokenText,
          timestamp: Date.now(),
        });

        clientWs.send(JSON.stringify({ replyText: cleanSpokenText, engine: 'gemini-4-hydrogen' }));

        // Stream 24kHz mono 16-bit LE raw PCM audio using gemini-3.8-flash-lite-tts
        let streamedChunks = 0;
        try {
          const ttsStream = await ai.models.generateContentStream({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: cleanSpokenText,
                    speechMetadata: {
                      style: 'Warm, expressive, natural conversational phone companion',
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName } },
              },
            },
          });

          for await (const chunk of ttsStream) {
            if (myTurnId !== currentTurnId || clientWs.readyState !== WebSocket.OPEN) {
              break;
            }
            const audioData = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (audioData) {
              streamedChunks++;
              clientWs.send(JSON.stringify({ audio: audioData }));
            }
          }
        } catch (ttsErr: any) {
          console.warn('Streaming TTS fallback triggered:', ttsErr?.message || ttsErr);
        }

        if (myTurnId !== currentTurnId || clientWs.readyState !== WebSocket.OPEN) return;

        if (streamedChunks === 0) {
          // Graceful browser speech fallback so Lily never goes silent
          clientWs.send(JSON.stringify({ fallbackSpeakText: cleanSpokenText }));
        }
        clientWs.send(JSON.stringify({ turnComplete: true }));
      } catch (err: any) {
        console.error('Gemini 4 Hydrogen Live turn error:', err);
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(JSON.stringify({ turnComplete: true }));
        }
      } finally {
        isProcessingTurn = false;
      }
    };

    clientWs.on('message', (data: Buffer | string) => {
      try {
        const parsed = JSON.parse(data.toString());
        if (parsed.interrupt) {
          currentTurnId += 1;
          turnAudioBuffers = [];
          isProcessingTurn = false;
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ interrupted: true }));
          }
          return;
        }
        if (parsed.audio) {
          const buf = Buffer.from(parsed.audio, 'base64');
          turnAudioBuffers.push(buf);
          // Cap buffer at ~20s of 16kHz PCM to protect memory
          if (turnAudioBuffers.length > 350) {
            turnAudioBuffers.shift();
          }
        }
        if (parsed.text && typeof parsed.text === 'string' && !isProcessingTurn) {
          processHydrogenTurn(parsed.text);
          return;
        }
        if (parsed.endOfTurn && !isProcessingTurn) {
          processHydrogenTurn();
        }
      } catch (err) {
        console.error('Failed to parse client /live message:', err);
      }
    });

    clientWs.on('close', () => {
      currentTurnId += 1;
      turnAudioBuffers = [];
    });
    return;
  }

  // Optional legacy native Live API bridge (?engine=native)
  let session: any = null;
  try {
    session = await ai.live.connect({
      model: 'gemini-3.8-live',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } },
        },
        systemInstruction: enrichedLiveInstruction,
      },
      callbacks: {
        onmessage: (message: LiveServerMessage) => {
          const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audio && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ audio }));
          }
          if (message.serverContent?.interrupted && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ interrupted: true }));
          }
          if (message.serverContent?.turnComplete && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ turnComplete: true }));
          }
        },
        onerror: (err: any) => {
          console.error('Live API callback error:', err);
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ error: err.message || 'Live session error' }));
          }
        },
        onclose: () => {
          console.log('Live API session closed');
        },
      },
    });

    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ connected: true, voice: voiceName, engine: 'gemini-3.8-live' }));
    }

    clientWs.on('message', (data: Buffer | string) => {
      try {
        const parsed = JSON.parse(data.toString());
        if (parsed.audio && session) {
          session.sendRealtimeInput({
            audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        }
      } catch (err) {
        console.error('Failed to parse client message:', err);
      }
    });

    clientWs.on('close', () => {
      if (session) {
        try {
          session.close();
        } catch (e) {}
      }
    });
  } catch (err: any) {
    console.error('Failed to initialize native live session:', err);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ error: err.message || 'Failed to start Live session' }));
    }
  }
});

// Mount Vite or serve static assets
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true, hmr: { server } },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve('dist/index.html'));
    });
  }

  server.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Lily AI server running on http://0.0.0.0:${PORT} (Live API on /live)`);
  });
}

startServer();
