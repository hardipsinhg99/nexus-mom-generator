export interface ActionItem {
  task: string;
  owner: string;
  dueDate: string;
  priority: 'High' | 'Medium' | 'Low';
}

export interface MeetingMinutes {
  title: string;
  date: string;
  duration: string;
  attendees: string[];
  summary: string;
  keyDecisions: string[];
  actionItems: ActionItem[];
  nextSteps: string;
  mood: 'Positive' | 'Neutral' | 'Tense' | 'Productive';
}

export interface Template {
  id: string;
  name: string;
  description: string;
  prompt: string;
  isCustom?: boolean;
}

export enum InputMode {
  TEXT = 'TEXT',
  AUDIO_UPLOAD = 'AUDIO_UPLOAD',
  RECORDING = 'RECORDING'
}

export enum ProcessingStatus {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface GenerationConfig {
  meetingType: 'Daily Standup' | 'Client Meeting' | 'Brainstorming' | 'Board Meeting' | 'General';
  templateId: string;
  customInstruction?: string;
}