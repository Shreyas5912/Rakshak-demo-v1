export type Speaker = "caller" | "operator";

export type Priority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export type IncidentCategory =
  | "Road Accident"
  | "Medical Emergency"
  | "Fire"
  | "Crime / Assault"
  | "Building Collapse"
  | "Gas Leakage"
  | "Natural Disaster"
  | "Other"
  | "Unknown";

export type IncidentStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "CLOSED";

export type SessionSource = "LIVE" | "MANUAL" | "DEMO";

export type SessionStatus = "ACTIVE" | "COMPLETED";

export type AnalysisSource =
  | "GROQ"
  | "GEMINI"
  | "RULE_BASED"
  | "MANUAL";

export type Language = "en-IN" | "hi-IN" | "mr-IN";

export type TranscriptionSource =
  | "GROQ_WHISPER"
  | "WEB_SPEECH"
  | "MANUAL"
  | "DEMO";

export interface TranscriptMessage {
  id: string;
  speaker: Speaker;
  text: string;
  timestamp: string;
  isFinal: boolean;
  detectedLanguage?: string;
  translatedText?: string;
  transcriptionSource?: TranscriptionSource;
}

export interface TranscriptSession {
  id: string;
  source: SessionSource;
  status: SessionStatus;
  messages: TranscriptMessage[];
  startedAt: string;
  endedAt: string | null;
  duration: number;
  language: Language;
}

export interface IncidentAnalysis {
  category: IncidentCategory;
  priority: Priority;
  summary: string;
  reportedLocation: string;
  locationConfirmed: boolean;
  callerName: string | null;
  peopleAffected: number | null;
  injuriesReported: boolean | null;
  immediateRisks: string[];
  dispatchSuggestion: string[];
  followUpQuestions: string[];
  missingInformation: string[];
  detectedLanguages?: string[];
  analysisSource: AnalysisSource;
}

export interface Incident extends IncidentAnalysis {
  id: string;
  referenceId: string;
  sessionId: string;
  status: IncidentStatus;
  source: SessionSource;
  transcript: TranscriptMessage[];
  createdAt: string;
  updatedAt: string;
  dispatchRecords?: DispatchRecord[];
}

export type ActivityAction =
  | "SESSION_STARTED"
  | "SESSION_ENDED"
  | "TRANSCRIPT_UPDATED"
  | "ANALYSIS_COMPLETED"
  | "INCIDENT_CREATED"
  | "INCIDENT_UPDATED"
  | "STATUS_CHANGED"
  | "DEMO_STARTED"
  | "UNIT_DISPATCHED"
  | "SYSTEM_ERROR";

export interface ActivityLog {
  id: string;
  action: ActivityAction;
  description: string;
  entityId?: string;
  timestamp: string;
}

export interface DashboardStats {
  totalIncidents: number;
  criticalIncidents: number;
  openIncidents: number;
  inProgressIncidents: number;
  resolvedIncidents: number;
  totalSessions: number;
  averageSessionDuration: number;
}

export interface DemoScenario {
  id: string;
  title: string;
  description: string;
  language: Language;
  messages: {
    speaker: Speaker;
    text: string;
    delay: number;
  }[];
}

export type DispatchStatus =
  | "PENDING"
  | "DISPATCHING"
  | "DISPATCHED";

export interface DispatchRecord {
  id: string;
  sessionId: string;
  service: string;
  location: string;
  status: DispatchStatus;
  dispatchedAt: string;
  simulated: boolean;
}