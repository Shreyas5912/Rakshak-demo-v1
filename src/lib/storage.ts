import type {
  Incident,
  IncidentAnalysis,
  IncidentStatus,
  TranscriptSession,
  ActivityLog,
  ActivityAction,
  DashboardStats,
  SessionSource,
  Language,
} from "./types";

const KEYS = {
  incidents: "rakshak_incidents_v1",
  sessions: "rakshak_sessions_v1",
  logs: "rakshak_logs_v1",
};

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;

  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") {
    throw new Error("Browser storage is unavailable.");
  }

  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error("Unable to save records to browser storage.");
  }
}

export function generateId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function generateReferenceId(): string {
  const date = new Date();

  const dateString =
    date.getFullYear().toString() +
    String(date.getMonth() + 1).padStart(2, "0") +
    String(date.getDate()).padStart(2, "0");

  const existing = new Set(
    getIncidents().map((incident) => incident.referenceId)
  );

  let sequence = 1;
  let reference: string;

  do {
    reference = `RAK-${dateString}-${String(sequence).padStart(4, "0")}`;
    sequence++;
  } while (existing.has(reference));

  return reference;
}

export function getIncidents(): Incident[] {
  return readStorage<Incident[]>(KEYS.incidents, []);
}

export function getIncident(id: string): Incident | undefined {
  return getIncidents().find((incident) => incident.id === id);
}

export function saveIncident(incident: Incident): Incident {
  const incidents = getIncidents();

  const index = incidents.findIndex(
    (item) => item.id === incident.id
  );

  if (index >= 0) {
    incidents[index] = incident;
  } else {
    incidents.unshift(incident);
  }

  writeStorage(KEYS.incidents, incidents);

  return incident;
}

export function createIncident(
  session: TranscriptSession,
  analysis: IncidentAnalysis
): Incident {
  const existing = getIncidents().find(
    (incident) => incident.sessionId === session.id
  );

  if (existing) return existing;

  if (!session.messages.some((message) => message.text.trim())) {
    throw new Error("A transcript is required to create an incident.");
  }

  const now = new Date().toISOString();

  const incident: Incident = {
    ...analysis,
    id: generateId(),
    referenceId: generateReferenceId(),
    sessionId: session.id,
    source: session.source,
    status: "OPEN",
    transcript: session.messages.filter(
      (message) => message.isFinal
    ),
    createdAt: now,
    updatedAt: now,
  };

  saveSession(session);
  saveIncident(incident);

  addActivityLog(
    "INCIDENT_CREATED",
    `Incident ${incident.referenceId} created`,
    incident.id
  );

  return incident;
}

export function updateIncident(
  id: string,
  updates: Partial<IncidentAnalysis>
): Incident | null {
  const incident = getIncident(id);

  if (!incident) return null;

  const updated: Incident = {
    ...incident,
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  saveIncident(updated);

  addActivityLog(
    "INCIDENT_UPDATED",
    `Incident ${incident.referenceId} updated`,
    id
  );

  return updated;
}

export function updateIncidentStatus(
  id: string,
  status: IncidentStatus
): Incident | null {
  const incident = getIncident(id);

  if (!incident) return null;

  const updated: Incident = {
    ...incident,
    status,
    updatedAt: new Date().toISOString(),
  };

  saveIncident(updated);

  addActivityLog(
    "STATUS_CHANGED",
    `${incident.referenceId}: ${incident.status} → ${status}`,
    id
  );

  return updated;
}

export function getSessions(): TranscriptSession[] {
  return readStorage<TranscriptSession[]>(KEYS.sessions, []);
}

export function getSession(
  id: string
): TranscriptSession | undefined {
  return getSessions().find((session) => session.id === id);
}

export function saveSession(
  session: TranscriptSession
): TranscriptSession {
  const sessions = getSessions();

  const index = sessions.findIndex(
    (item) => item.id === session.id
  );

  if (index >= 0) {
    sessions[index] = session;
  } else {
    sessions.unshift(session);
  }

  writeStorage(KEYS.sessions, sessions);

  return session;
}

export function createSession(
  source: SessionSource = "LIVE",
  language: Language = "en-IN"
): TranscriptSession {
  const session: TranscriptSession = {
    id: generateId(),
    source,
    status: "ACTIVE",
    messages: [],
    startedAt: new Date().toISOString(),
    endedAt: null,
    duration: 0,
    language,
  };

  saveSession(session);

  addActivityLog(
    source === "DEMO" ? "DEMO_STARTED" : "SESSION_STARTED",
    `${source} transcription session started`,
    session.id
  );

  return session;
}

export function endSession(
  session: TranscriptSession
): TranscriptSession {
  if (session.status === "COMPLETED") return session;

  const endedAt = new Date().toISOString();

  const duration = Math.max(
    0,
    Math.floor(
      (new Date(endedAt).getTime() -
        new Date(session.startedAt).getTime()) /
        1000
    )
  );

  const completed: TranscriptSession = {
    ...session,
    status: "COMPLETED",
    endedAt,
    duration,
  };

  saveSession(completed);

  addActivityLog(
    "SESSION_ENDED",
    `Session completed after ${duration} seconds`,
    session.id
  );

  return completed;
}

export function getActivityLogs(): ActivityLog[] {
  return readStorage<ActivityLog[]>(KEYS.logs, []);
}

export function addActivityLog(
  action: ActivityAction,
  description: string,
  entityId?: string
): ActivityLog {
  const log: ActivityLog = {
    id: generateId(),
    action,
    description,
    entityId,
    timestamp: new Date().toISOString(),
  };

  const logs = getActivityLogs();

  logs.unshift(log);

  writeStorage(KEYS.logs, logs);

  return log;
}

export function getDashboardStats(): DashboardStats {
  const incidents = getIncidents();
  const sessions = getSessions();

  const completedSessions = sessions.filter(
    (session) => session.status === "COMPLETED"
  );

  const totalDuration = completedSessions.reduce(
    (sum, session) => sum + session.duration,
    0
  );

  return {
    totalIncidents: incidents.length,

    criticalIncidents: incidents.filter(
      (incident) =>
        incident.priority === "CRITICAL" &&
        ["OPEN", "IN_PROGRESS"].includes(incident.status)
    ).length,

    openIncidents: incidents.filter(
      (incident) => incident.status === "OPEN"
    ).length,

    inProgressIncidents: incidents.filter(
      (incident) => incident.status === "IN_PROGRESS"
    ).length,

    resolvedIncidents: incidents.filter(
      (incident) =>
        incident.status === "RESOLVED" ||
        incident.status === "CLOSED"
    ).length,

    totalSessions: sessions.length,

    averageSessionDuration: completedSessions.length
      ? Math.round(totalDuration / completedSessions.length)
      : 0,
  };
}

export function exportRecords(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      incidents: getIncidents(),
      sessions: getSessions(),
      activityLogs: getActivityLogs(),
    },
    null,
    2
  );
}

export function clearDemoRecords(): void {
  const demoSessionIds = new Set(
    getSessions()
      .filter((session) => session.source === "DEMO")
      .map((session) => session.id)
  );

  const demoIncidentIds = new Set(
    getIncidents()
      .filter((incident) => incident.source === "DEMO")
      .map((incident) => incident.id)
  );

  writeStorage(
    KEYS.incidents,
    getIncidents().filter(
      (incident) => incident.source !== "DEMO"
    )
  );

  writeStorage(
    KEYS.sessions,
    getSessions().filter(
      (session) => session.source !== "DEMO"
    )
  );

  writeStorage(
    KEYS.logs,
    getActivityLogs().filter(
      (log) =>
        !log.entityId ||
        (!demoSessionIds.has(log.entityId) &&
          !demoIncidentIds.has(log.entityId))
    )
  );
}