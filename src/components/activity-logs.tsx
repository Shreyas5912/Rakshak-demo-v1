"use client";

import { useMemo, useState } from "react";

import {
  Activity,
  Search,
  Mic,
  Square,
  Pencil,
  BrainCircuit,
  ClipboardPlus,
  RefreshCw,
  AlertCircle,
  FlaskConical,
  Download,
  Clock,
  Send,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type { ActivityLog, ActivityAction } from "@/lib/types";

interface ActivityLogsProps {
  logs: ActivityLog[];
}

const actionConfig = {
  SESSION_STARTED: {
    label: "Session Started",
    icon: Mic,
    color: "bg-green-50 text-green-600",
  },
  SESSION_ENDED: {
    label: "Session Ended",
    icon: Square,
    color: "bg-zinc-100 text-zinc-600",
  },
  TRANSCRIPT_UPDATED: {
    label: "Transcript Updated",
    icon: Pencil,
    color: "bg-blue-50 text-blue-600",
  },
  ANALYSIS_COMPLETED: {
    label: "Analysis Completed",
    icon: BrainCircuit,
    color: "bg-orange-50 text-orange-600",
  },
  INCIDENT_CREATED: {
    label: "Incident Created",
    icon: ClipboardPlus,
    color: "bg-green-50 text-green-600",
  },
  INCIDENT_UPDATED: {
    label: "Incident Updated",
    icon: Pencil,
    color: "bg-blue-50 text-blue-600",
  },
  STATUS_CHANGED: {
    label: "Status Changed",
    icon: RefreshCw,
    color: "bg-orange-50 text-orange-600",
  },
  DEMO_STARTED: {
    label: "Demonstration Started",
    icon: FlaskConical,
    color: "bg-violet-50 text-violet-600",
  },
  SYSTEM_ERROR: {
    label: "System Error",
    icon: AlertCircle,
    color: "bg-red-50 text-red-600",
  },
  UNIT_DISPATCHED: {
    label: "Unit Dispatched (Simulation)",
    icon: Send,
    color: "bg-green-50 text-green-600",
  },
};

function formatDate(timestamp: string) {
  return new Date(timestamp).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function exportLogs(logs: ActivityLog[]) {
  const blob = new Blob([JSON.stringify(logs, null, 2)], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = "rakshak-activity-logs.json";
  anchor.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ActivityLogs({ logs }: ActivityLogsProps) {
  const [search, setSearch] = useState("");

  const [action, setAction] = useState<ActivityAction | "ALL">("ALL");

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();

    return logs.filter((log) => {
      const searchable = [log.description, log.action, log.entityId ?? ""]
        .join(" ")
        .toLowerCase();

      return (
        (!query || searchable.includes(query)) &&
        (action === "ALL" || log.action === action)
      );
    });
  }, [logs, search, action]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Activity Logs</h1>

          <p className="page-description">
            Review recorded workspace actions and system events.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={!filteredLogs.length}
          onClick={() => exportLogs(filteredLogs)}
        >
          <Download size={16} />
          Export Logs
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          {
            label: "Total Events",
            value: logs.length,
          },
          {
            label: "Sessions Started",
            value: logs.filter(
              (log) =>
                log.action === "SESSION_STARTED" ||
                log.action === "DEMO_STARTED",
            ).length,
          },
          {
            label: "Incidents Created",
            value: logs.filter((log) => log.action === "INCIDENT_CREATED")
              .length,
          },
          {
            label: "Units Dispatched (Demo)",
            value: logs.filter((log) => log.action === "UNIT_DISPATCHED")
              .length,
          },
          {
            label: "System Errors",
            value: logs.filter((log) => log.action === "SYSTEM_ERROR").length,
          },
        ].map((item) => (
          <div key={item.label} className="stat-card">
            <p className="stat-label">{item.label}</p>
            <p className="stat-value">{item.value}</p>
          </div>
        ))}
      </div>

      <section className="panel">
        <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <div className="relative min-w-[180px] flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search activity..."
              aria-label="Search activity logs"
              className="w-full rounded-lg border bg-white py-2.5 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            value={action}
            aria-label="Filter activity type"
            onChange={(event) =>
              setAction(event.target.value as ActivityAction | "ALL")
            }
            className="rounded-lg border bg-white px-3 py-2.5 text-xs"
          >
            <option value="ALL">All activity types</option>

            {Object.entries(actionConfig).map(([key, config]) => (
              <option key={key} value={key}>
                {config.label}
              </option>
            ))}
          </select>
        </div>

        <div className="border-b px-5 py-3 text-xs text-zinc-500">
          Showing {filteredLogs.length} events
        </div>

        {!filteredLogs.length ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Activity size={25} />
            </div>

            <h3 className="empty-state-title">No activity recorded</h3>

            <p className="empty-state-description">
              Workspace actions will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {filteredLogs.map((log) => {
              const config = actionConfig[
                log.action as keyof typeof actionConfig
              ] ?? {
                label: log.action,
                icon: Activity,
                color: "bg-zinc-100 text-zinc-600",
              };

              const Icon = config.icon;

              return (
                <div
                  key={log.id}
                  className="flex flex-wrap items-start gap-4 px-5 py-4 transition-colors hover:bg-zinc-50"
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${config.color}`}
                  >
                    <Icon size={18} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{config.label}</p>

                    <p className="mt-1 break-words text-xs leading-relaxed text-zinc-600">
                      {log.description}
                    </p>

                    {log.entityId && (
                      <p className="mt-2 font-mono text-[10px] text-zinc-400">
                        ID: {log.entityId.slice(0, 12)}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 text-[11px] text-zinc-500">
                    <Clock size={12} />
                    <span>{formatDate(log.timestamp)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="warning-banner">
        <AlertCircle size={16} className="mt-0.5 shrink-0" />

        <p>
          These activity records are stored locally in this browser. Dispatch
          events are simulated. These are demonstration logs, not tamper-proof
          security audit records.
        </p>
      </div>
    </div>
  );
}

export default ActivityLogs;
