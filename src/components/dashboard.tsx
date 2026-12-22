"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  Menu,
  ShieldCheck,
  Database,
  FlaskConical,
  Download,
  Trash2,
  Mic,
  Info,
  Headset,
  CircleHelp,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import { Sidebar, type DashboardView } from "@/components/sidebar";

import { LiveTranscript } from "@/components/live-transcript";
import { IncidentIntelligence } from "@/components/incident-intelligence";
import { Overview } from "@/components/overview";
import { IncidentHistory } from "@/components/incident-history";
import { TranscriptHistory } from "@/components/transcript-history";
import { CallControl } from "@/components/call-control";
import { ActivityLogs } from "@/components/activity-logs";

import { useTranscription } from "@/hooks/use-transcription";

import { analyzeTranscript, getEmptyAnalysis } from "@/lib/intelligence";

import { DEMO_SCENARIOS } from "@/lib/demo-scenarios";

import type {
  Incident,
  IncidentAnalysis,
  IncidentStatus,
  TranscriptSession,
  ActivityLog,
  ActivityAction,
  DashboardStats,
  DispatchRecord,
} from "@/lib/types";

const STORAGE_KEY = "rakshak-workspace-v1";

interface WorkspaceData {
  incidents: Incident[];
  sessions: TranscriptSession[];
  logs: ActivityLog[];
  dispatchRecords: DispatchRecord[];
}

const emptyWorkspace: WorkspaceData = {
  incidents: [],
  sessions: [],
  logs: [],
  dispatchRecords: [],
};

const viewTitles: Record<DashboardView, string> = {
  overview: "Overview",
  live: "Live Incident Desk",
  incidents: "Incident History",
  transcripts: "Transcripts",
  logs: "Activity Logs",
  settings: "Settings",
};

function createId() {
  return crypto.randomUUID();
}

function createReferenceId() {
  const date = new Date();

  const year = date.getFullYear();

  const suffix = createId().replaceAll("-", "").slice(0, 8).toUpperCase();

  return `RAK-${year}-${suffix}`;
}

function downloadWorkspace(data: WorkspaceData) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = "rakshak-workspace-backup.json";
  anchor.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Dashboard() {
  const controller = useTranscription();

  const { session, messages, isActive, isDemoPlaying, error, playDemo, reset } =
    controller;

  const [activeView, setActiveView] = useState<DashboardView>("live");

  const [mobileOpen, setMobileOpen] = useState(false);

  const [workspace, setWorkspace] = useState<WorkspaceData>(emptyWorkspace);

  const [hydrated, setHydrated] = useState(false);

  const [analysis, setAnalysis] = useState<IncidentAnalysis>(getEmptyAnalysis);

  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [autoAnalyze, setAutoAnalyze] = useState(true);

  const [incidentReference, setIncidentReference] = useState<string | null>(
    null,
  );

  const [storageError, setStorageError] = useState(false);

  const analysisVersion = useRef(0);

  const lastSessionId = useRef<string | null>(null);

  const completedSessions = useRef(new Set<string>());

  const createdSessions = useRef(new Set<string>());

  const previousMessageSignature = useRef("");

  const previousError = useRef<string | null>(null);

  function addLog(
    action: ActivityAction,
    description: string,
    entityId?: string,
  ) {
    const log = {
      id: createId(),
      action,
      description,
      entityId,
      timestamp: new Date().toISOString(),
    } as ActivityLog;

    setWorkspace((previous) => ({
      ...previous,
      logs: [log, ...previous.logs].slice(0, 1000),
    }));
  }

  // Load previously saved workspace.

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);

      if (raw) {
        const saved = JSON.parse(raw);

        setWorkspace({
          incidents: Array.isArray(saved.incidents) ? saved.incidents : [],
          sessions: Array.isArray(saved.sessions) ? saved.sessions : [],
          logs: Array.isArray(saved.logs) ? saved.logs : [],
          dispatchRecords: Array.isArray(saved.dispatchRecords)
            ? saved.dispatchRecords
            : [],
        });
      }
    } catch {
      setStorageError(true);
    } finally {
      setHydrated(true);
    }
  }, []);

  // Save workspace whenever records change.

  useEffect(() => {
    if (!hydrated) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));

      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [workspace, hydrated]);

  // Detect new sessions.

  useEffect(() => {
    if (!session) {
      lastSessionId.current = null;
      analysisVersion.current += 1;
      setAnalysis(getEmptyAnalysis());
      setIncidentReference(null);
      setIsAnalyzing(false);
      return;
    }

    if (lastSessionId.current === session.id) {
      return;
    }

    lastSessionId.current = session.id;
    setAutoAnalyze(true);

    analysisVersion.current += 1;

    setAnalysis(getEmptyAnalysis());
    setIncidentReference(null);
    setIsAnalyzing(false);

    previousMessageSignature.current = "";

    addLog(
      session.source === "DEMO" ? "DEMO_STARTED" : "SESSION_STARTED",
      `${session.source} conversation session started.`,
      session.id,
    );
  }, [session?.id]);

  // Automatically save session snapshots.

  useEffect(() => {
    if (!session || !hydrated) return;

    const snapshot: TranscriptSession = {
      ...session,
      messages: [...messages],
      duration: controller.duration,
    };

    setWorkspace((previous) => ({
      ...previous,
      sessions: [
        snapshot,
        ...previous.sessions.filter((item) => item.id !== snapshot.id),
      ],
    }));

    if (
      session.status === "COMPLETED" &&
      !completedSessions.current.has(session.id)
    ) {
      completedSessions.current.add(session.id);

      addLog(
        "SESSION_ENDED",
        `Session completed with ${messages.length} transcript messages.`,
        session.id,
      );

      toast.success("Conversation saved");
    }
  }, [session, messages, controller.duration, hydrated]);

  // Track transcript modifications.

  useEffect(() => {
    if (!session || messages.length === 0) {
      return;
    }

    const signature = JSON.stringify(
      messages.map((message) => ({
        id: message.id,
        text: message.text,
      })),
    );

    if (signature === previousMessageSignature.current) {
      return;
    }

    previousMessageSignature.current = signature;

    addLog(
      "TRANSCRIPT_UPDATED",
      `Transcript updated. ${messages.length} messages recorded.`,
      session.id,
    );
  }, [messages, session?.id]);

  // Record recognition errors.

  useEffect(() => {
    if (!error) {
      previousError.current = null;
      return;
    }

    if (error === previousError.current) return;

    previousError.current = error;

    addLog("SYSTEM_ERROR", error, session?.id);
  }, [error]);

  // Automatic rule-based analysis.

  useEffect(() => {
    if (!autoAnalyze || !messages.length || incidentReference) {
      return;
    }

    const version = ++analysisVersion.current;

    const timer = setTimeout(() => {
      if (version !== analysisVersion.current) {
        return;
      }

      try {
        const result = analyzeTranscript(messages);

        setAnalysis((previous) => ({
          ...result,

          ...(previous.locationConfirmed
            ? {
                reportedLocation: previous.reportedLocation,
                locationConfirmed: true,
              }
            : {}),
        }));
      } catch {
        toast.error("Automatic analysis failed");
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [messages, autoAnalyze, incidentReference]);

  // Manual analysis through API, with local fallback.

  async function runAnalysis() {
    if (!messages.length) {
      toast.error("No transcript available");
      return;
    }

    const version = ++analysisVersion.current;

    setIsAnalyzing(true);

    try {
      let result = analyzeTranscript(messages);

      try {
        const response = await fetch("/api/analyze", {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({ messages }),

          signal: AbortSignal.timeout(8000),
        });

        if (response.ok) {
          const data = await response.json();

          if (data.success && data.analysis) {
            result = data.analysis;
          }
        }
      } catch {
        // Local analysis remains available.
      }

      if (version !== analysisVersion.current) {
        return;
      }

      setAnalysis((previous) => ({
        ...result,

        ...(previous.locationConfirmed
          ? {
              reportedLocation: previous.reportedLocation,
              locationConfirmed: true,
            }
          : {}),
      }));

      addLog("ANALYSIS_COMPLETED", "Incident analysis refreshed.", session?.id);

      toast.success("Incident analysis updated");
    } catch {
      toast.error("Unable to analyze conversation");

      addLog("SYSTEM_ERROR", "Incident analysis failed.", session?.id);
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleAnalysisChange(updated: IncidentAnalysis) {
    analysisVersion.current += 1;

    // Prevent automatic analysis from overwriting
    // operator corrections.

    setAutoAnalyze(false);

    setAnalysis(updated);
  }

  // Create an incident ticket.

  function handleDispatch(record: DispatchRecord) {
    const log: ActivityLog = {
      id: createId(),
      action: "UNIT_DISPATCHED",
      description: `${record.service} dispatched in simulation to ${record.location}.`,
      entityId: record.sessionId,
      timestamp: record.dispatchedAt,
    };
    setWorkspace((previous) => {
      if (
        previous.dispatchRecords.some(
          (item) =>
            item.sessionId === record.sessionId &&
            item.service === record.service,
        )
      )
        return previous;
      return {
        ...previous,
        dispatchRecords: [record, ...previous.dispatchRecords],
        logs: [log, ...previous.logs].slice(0, 1000),
        incidents: previous.incidents.map((incident) =>
          incident.sessionId === record.sessionId
            ? {
                ...incident,
                dispatchRecords: [...(incident.dispatchRecords ?? []), record],
                updatedAt: record.dispatchedAt,
              }
            : incident,
        ),
      };
    });
  }

  function createIncident() {
    if (!session || !messages.length) {
      toast.error("A transcript is required");
      return;
    }

    if (!analysis.summary.trim()) {
      toast.error("Incident summary is required");
      return;
    }

    if (createdSessions.current.has(session.id) || incidentReference) {
      toast.error("An incident already exists for this session");

      return;
    }

    const timestamp = new Date().toISOString();

    const incident = {
      ...analysis,

      id: createId(),

      referenceId: createReferenceId(),

      sessionId: session.id,

      source: session.source,

      status: "OPEN",

      transcript: [...messages],
      dispatchRecords: workspace.dispatchRecords.filter(
        (record) => record.sessionId === session.id,
      ),

      createdAt: timestamp,

      updatedAt: timestamp,
    } as Incident;

    createdSessions.current.add(session.id);

    setWorkspace((previous) => ({
      ...previous,
      incidents: [incident, ...previous.incidents],
    }));

    setIncidentReference(incident.referenceId);

    addLog(
      "INCIDENT_CREATED",
      `Incident ${incident.referenceId} created. Category: ${incident.category}. Priority: ${incident.priority}.`,
      incident.id,
    );

    toast.success("Incident ticket created", {
      description: incident.referenceId,
    });
  }

  // Update existing incident status.

  function updateIncidentStatus(id: string, status: IncidentStatus) {
    setWorkspace((previous) => ({
      ...previous,

      incidents: previous.incidents.map((incident) =>
        incident.id === id
          ? {
              ...incident,
              status,
              updatedAt: new Date().toISOString(),
            }
          : incident,
      ),
    }));

    addLog(
      "STATUS_CHANGED",
      `Incident status changed to ${status.replaceAll("_", " ")}.`,
      id,
    );

    toast.success("Incident status updated");
  }

  // One-click demonstration.

  function handleAcceptCall() {
    if (isActive || isDemoPlaying) return;
    const scenario =
      DEMO_SCENARIOS.find((item) => item.id === "road-accident") ??
      DEMO_SCENARIOS[0];
    if (!scenario) {
      toast.error("No demo scenario available");
      return;
    }
    setAutoAnalyze(true);
    setIncidentReference(null);
    playDemo(scenario, 1);
  }

  function handleEndCall() {
    if (isDemoPlaying) controller.stopDemo();
    else if (isActive) controller.finishSession();
  }

  function runDemo() {
    if (isActive || isDemoPlaying) {
      toast.error("End the current session before starting a demo");

      return;
    }

    const scenario =
      DEMO_SCENARIOS.find((item) => item.id === "road-accident") ??
      DEMO_SCENARIOS[0];

    if (!scenario) {
      toast.error("No demo scenario available");
      return;
    }

    setActiveView("live");
    setAutoAnalyze(true);
    setIncidentReference(null);

    playDemo(scenario, 2);
  }

  // Calculate dashboard statistics.

  const stats = useMemo(() => {
    const incidents = workspace.incidents;
    const sessions = workspace.sessions;

    return {
      totalIncidents: incidents.length,

      criticalIncidents: incidents.filter(
        (item) => item.priority === "CRITICAL",
      ).length,

      openIncidents: incidents.filter((item) => item.status === "OPEN").length,

      inProgressIncidents: incidents.filter(
        (item) => item.status === "IN_PROGRESS",
      ).length,

      resolvedIncidents: incidents.filter(
        (item) => item.status === "RESOLVED" || item.status === "CLOSED",
      ).length,

      totalSessions: sessions.length,

      averageSessionDuration: sessions.length
        ? Math.round(
            sessions.reduce((sum, item) => sum + item.duration, 0) /
              sessions.length,
          )
        : 0,
    } as DashboardStats;
  }, [workspace.incidents, workspace.sessions]);

  function clearWorkspace() {
    if (isActive || isDemoPlaying) {
      toast.error("End the active session first");
      return;
    }

    if (
      !window.confirm(
        "Delete all locally stored incidents, transcripts, dispatch records and activity logs? This cannot be undone.",
      )
    ) {
      return;
    }

    reset();

    setWorkspace({
      incidents: [],
      sessions: [],
      logs: [],
      dispatchRecords: [],
    });

    setAnalysis(getEmptyAnalysis());
    setIncidentReference(null);

    completedSessions.current.clear();
    createdSessions.current.clear();

    toast.success("Workspace data cleared");
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        onViewChange={setActiveView}
        isSessionActive={isActive}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <main className="app-main">
        {/* Header */}

        <header className="app-header">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={21} />
            </Button>

            <div>
              <div className="text-[11px] text-zinc-400">
                Workspace / Operations
              </div>

              <h2 className="mt-1 text-sm font-semibold">
                {viewTitles[activeView]}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs text-zinc-600 sm:flex">
              <span className="status-dot status-dot-online" />
              Workspace Ready
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={runDemo}
              disabled={isActive || isDemoPlaying}
              className="border-orange-200 text-orange-700 hover:bg-orange-50"
            >
              <FlaskConical size={15} />

              <span className="hidden sm:inline">Quick Demo</span>
            </Button>
          </div>
        </header>

        <div className="app-content">
          {storageError && (
            <div className="warning-banner mb-5">
              <Info size={16} />
              Local storage is unavailable. Export workspace records before
              refreshing.
            </div>
          )}

          {/* Overview */}

          {activeView === "overview" && (
            <Overview
              stats={stats}
              incidents={workspace.incidents}
              onOpenLiveDesk={() => setActiveView("live")}
              onOpenIncidents={() => setActiveView("incidents")}
              onRunDemo={runDemo}
            />
          )}

          {/* Live Desk */}

          {activeView === "live" && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <span className="rounded-md border border-orange-200 bg-orange-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-orange-700">
                      Operations Workspace
                    </span>
                  </div>

                  <h1 className="page-title">Live Incident Desk</h1>

                  <p className="page-description">
                    Transcribe conversations, understand incidents and
                    coordinate suggested emergency responses.
                  </p>
                </div>

                <label className="flex cursor-pointer items-center gap-2 rounded-lg border bg-white px-3 py-2.5 text-xs font-medium text-zinc-600">
                  <input
                    type="checkbox"
                    checked={autoAnalyze}
                    onChange={(event) => setAutoAnalyze(event.target.checked)}
                    className="h-4 w-4 accent-orange-600"
                  />
                  Automatic Analysis
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                  {
                    label: "Recorded Incidents",
                    value: workspace.incidents.length,
                  },
                  {
                    label: "Open Incidents",
                    value: stats.openIncidents,
                  },
                  {
                    label: "Critical Incidents",
                    value: stats.criticalIncidents,
                  },
                  {
                    label: "Conversation Messages",
                    value: messages.length,
                  },
                ].map((item) => (
                  <div key={item.label} className="stat-card">
                    <p className="stat-label">{item.label}</p>

                    <p className="stat-value">{item.value}</p>
                  </div>
                ))}
              </div>

              <CallControl
                onAccept={handleAcceptCall}
                onEnd={handleEndCall}
                sessionActive={isActive || isDemoPlaying}
              />
              <div className="workspace-grid">
                <LiveTranscript controller={controller} />

                <IncidentIntelligence
                  sessionId={session?.id ?? null}
                  dispatchRecords={workspace.dispatchRecords}
                  onDispatch={handleDispatch}
                  analysis={analysis}
                  onChange={handleAnalysisChange}
                  onAnalyze={runAnalysis}
                  onCreateIncident={createIncident}
                  isAnalyzing={isAnalyzing}
                  canCreateIncident={
                    messages.length > 0 &&
                    !isDemoPlaying &&
                    Boolean(session) &&
                    !incidentReference
                  }
                  incidentReference={incidentReference}
                  hasTranscript={messages.length > 0}
                />
              </div>

              <div className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-400">
                <ShieldCheck size={15} className="shrink-0" />
                Rakshak AI is an assisted emergency operations prototype. All
                incident details and response recommendations require operator
                verification.
              </div>
            </div>
          )}

          {/* Incident History */}

          {activeView === "incidents" && (
            <IncidentHistory
              incidents={workspace.incidents}
              onStatusChange={updateIncidentStatus}
            />
          )}

          {/* Transcript History */}

          {activeView === "transcripts" && (
            <TranscriptHistory sessions={workspace.sessions} />
          )}

          {/* Activity Logs */}

          {activeView === "logs" && <ActivityLogs logs={workspace.logs} />}

          {/* Settings */}

          {activeView === "settings" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h1 className="page-title">Workspace Settings</h1>

                <p className="page-description">
                  Manage transcription preferences, analysis and local records.
                </p>
              </div>

              <section className="panel">
                <div className="panel-header">
                  <div className="flex items-center gap-3">
                    <Mic size={20} className="text-orange-600" />

                    <div>
                      <h2 className="panel-title">Transcription</h2>

                      <p className="panel-description">
                        Browser recognition configuration
                      </p>
                    </div>
                  </div>
                </div>

                <div className="panel-body space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">Speech Recognition</p>

                      <p className="mt-1 text-xs text-zinc-500">
                        Browser microphone compatibility
                      </p>
                    </div>

                    <span
                      className={`status-badge ${
                        controller.isSupported
                          ? "status-resolved"
                          : "priority-medium"
                      }`}
                    >
                      {controller.isSupported ? "Supported" : "Unavailable"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                    <div>
                      <p className="text-sm font-medium">
                        Recognition Language
                      </p>

                      <p className="mt-1 text-xs text-zinc-500">
                        Select the spoken language
                      </p>
                    </div>

                    <select
                      value={controller.language}
                      onChange={(event) =>
                        controller.changeLanguage(
                          event.target.value as typeof controller.language,
                        )
                      }
                      className="rounded-lg border bg-white px-3 py-2 text-sm"
                    >
                      <option value="en-IN">English</option>

                      <option value="hi-IN">Hindi</option>

                      <option value="mr-IN">Marathi</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t pt-5">
                    <div>
                      <p className="text-sm font-medium">
                        Automatic Incident Analysis
                      </p>

                      <p className="mt-1 text-xs text-zinc-500">
                        Analyze incoming transcript messages
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={autoAnalyze}
                      onChange={(event) => setAutoAnalyze(event.target.checked)}
                      className="h-5 w-5 accent-orange-600"
                    />
                  </div>
                </div>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <div className="flex items-center gap-3">
                    <Database size={20} className="text-orange-600" />

                    <div>
                      <h2 className="panel-title">Data Management</h2>

                      <p className="panel-description">
                        Local workspace persistence
                      </p>
                    </div>
                  </div>
                </div>

                <div className="panel-body space-y-5">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      {
                        label: "Incidents",
                        value: workspace.incidents.length,
                      },
                      {
                        label: "Sessions",
                        value: workspace.sessions.length,
                      },
                      {
                        label: "Activity Logs",
                        value: workspace.logs.length,
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-lg border bg-zinc-50 p-4"
                      >
                        <p className="text-xs text-zinc-500">{item.label}</p>

                        <p className="mt-2 text-2xl font-semibold">
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="warning-banner">
                    <Info size={16} className="shrink-0" />
                    Records are stored in this browser. Clearing browser data
                    may remove saved records. Use synthetic data during
                    demonstrations.
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="outline"
                      onClick={() => downloadWorkspace(workspace)}
                    >
                      <Download size={16} />
                      Export Workspace
                    </Button>

                    <Button
                      variant="outline"
                      onClick={clearWorkspace}
                      disabled={isActive}
                      className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 size={16} />
                      Clear All Records
                    </Button>
                  </div>
                </div>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <div className="flex items-center gap-3">
                    <CircleHelp size={20} className="text-orange-600" />

                    <div>
                      <h2 className="panel-title">About Rakshak AI</h2>

                      <p className="panel-description">
                        Emergency operations prototype
                      </p>
                    </div>
                  </div>
                </div>

                <div className="panel-body">
                  <p className="text-sm leading-relaxed text-zinc-600">
                    Rakshak AI assists emergency operators by converting spoken
                    conversations into structured incident information,
                    identifying reported locations, suggesting response services
                    and maintaining incident records.
                  </p>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {[
                      "Next.js",
                      "TypeScript",
                      "Web Speech API",
                      "Local Storage",
                      "Rule-based Intelligence",
                    ].map((item) => (
                      <span
                        key={item}
                        className="rounded-md border bg-zinc-50 px-3 py-1.5 text-xs text-zinc-600"
                      >
                        {item}
                      </span>
                    ))}
                  </div>

                  <Button
                    className="mt-5"
                    onClick={() => setActiveView("live")}
                  >
                    <Headset size={16} />
                    Return to Live Desk
                  </Button>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Dashboard;
