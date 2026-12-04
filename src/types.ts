export type MessageRole = 'user' | 'model' | 'system';

export interface GroundingSource {
  title: string;
  url: string;
}

export interface GroundingMetadata {
  searchQueries?: string[];
  sources?: GroundingSource[];
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: number;
  image?: {
    dataUrl: string;
    mimeType: string;
  };
  attachedFile?: {
    name: string;
    size: number;
    content: string;
    language?: string;
  };
  generatedMedia?: {
    type: 'picture' | 'video';
    url: string;
    thought?: string;
    prompt?: string;
    title?: string;
    aspectRatio?: string;
    duration?: string;
  };
  audioUrl?: string;
  isStreaming?: boolean;
  isOfflineResponse?: boolean;
  searchGrounded?: boolean;
  groundingMetadata?: GroundingMetadata;
  mood?: LilyMood;
  calibration?: EpistemicCalibration;
  dynamicMode?: InteractionDynamicMode;
  followUps?: string[];
  memoryLearned?: string;
  routedModel?: string;
  isPinned?: boolean;
  visualIntentThought?: string;
}

export type ResponseVerbosity = 'concise' | 'balanced' | 'deep';

export interface ImaginedItem {
  id: string;
  type: 'picture' | 'video';
  thought: string;
  prompt: string;
  title: string;
  mediaUrl: string;
  posterUrl?: string;
  style: string;
  aspectRatio: string;
  duration?: string;
  motionProfile?: {
    particles?: 'stars' | 'rain' | 'petals' | 'fireflies' | 'snow' | 'embers';
    cameraMotion?: 'push-in' | 'orbit' | 'drift' | 'pan';
    accentColor?: string;
  };
  createdAt: number;
}


export type LilyMood = 'cheerful' | 'thoughtful' | 'empathetic' | 'playful' | 'curious';

export interface DeviceInfo {
  batteryLevel: number | null; // 0 to 100
  isCharging: boolean | null;
  chargingTime: number | null;
  networkType: string;
  downlink: number | null;
  deviceMemory: number | null; // in GB
  hardwareConcurrency: number;
  screenResolution: string;
  isOnline: boolean;
  storageUsedMB: number | null;
  storageTotalGB: number | null;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  tags?: string[];
}

export type ActiveTab = 'assistant' | 'live' | 'vision' | 'device' | 'notes' | 'settings';

export type VisionPreset = 'general' | 'ocr' | 'solve' | 'food_plant' | 'troubleshoot';

export type AppTheme = 'dark' | 'midnight';

export type TaskCategory = 'work' | 'personal' | 'health' | 'urgent';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface PlannerTask {
  id: string;
  title: string;
  time?: string; // HH:mm format, e.g. "09:00"
  date: string; // YYYY-MM-DD
  category: TaskCategory;
  priority: TaskPriority;
  completed: boolean;
  source?: 'ai' | 'calendar' | 'manual';
  notes?: string;
}

export interface PlannerDay {
  date: string;
  tasks: PlannerTask[];
}
export type InteractionDynamicMode =
  | 'adaptive'
  | 'technical_expert'
  | 'constructive_pushback'
  | 'empathetic_coach';

export interface EpistemicCalibration {
  confidenceScore?: number; // 0 to 100
  certaintyLevel?: 'verified' | 'high' | 'provisional' | 'speculative' | 'contested';
  basis?: string;
  verifiableVerificationSteps?: string[];
}

export interface MemoryNode {
  id: string;
  category: 'user_preference' | 'project_goal' | 'technical_constraint' | 'learned_fact';
  content: string;
  confidence: number;
  updatedAt: number;
}
