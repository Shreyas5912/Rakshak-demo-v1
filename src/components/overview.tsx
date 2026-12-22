"use client";

import {
  ClipboardList,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Headset,
  ArrowUpRight,
  Activity,
  Mic,
  Database,
  ShieldCheck,
  FlaskConical,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type { DashboardStats, Incident } from "@/lib/types";

interface OverviewProps {
  stats: DashboardStats;
  incidents: Incident[];
  onOpenLiveDesk: () => void;
  onOpenIncidents: () => void;
  onRunDemo: () => void;
}

export function Overview({
  stats,
  incidents,
  onOpenLiveDesk,
  onOpenIncidents,
  onRunDemo,
}: OverviewProps) {
  const cards = [
    {
      label: "Total Incidents",
      value: stats.totalIncidents,
      icon: ClipboardList,
      color: "bg-orange-50 text-orange-600",
      description: "All recorded incidents",
    },
    {
      label: "Critical Incidents",
      value: stats.criticalIncidents,
      icon: AlertTriangle,
      color: "bg-red-50 text-red-600",
      description: "Require urgent attention",
    },
    {
      label: "Pending Incidents",
      value: stats.openIncidents + stats.inProgressIncidents,
      icon: Clock,
      color: "bg-amber-50 text-amber-600",
      description: "Open and in progress",
    },
    {
      label: "Resolved Incidents",
      value: stats.resolvedIncidents,
      icon: CheckCircle2,
      color: "bg-green-50 text-green-600",
      description: "Resolved or closed",
    },
  ];

  const demoCount = incidents.filter(
    (incident) => incident.source === "DEMO",
  ).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Operations Overview</h1>

          <p className="page-description">
            Monitor incident activity and manage emergency assistance sessions.
          </p>
        </div>

        <Button onClick={onOpenLiveDesk}>
          <Headset size={17} />
          Open Live Desk
        </Button>
      </div>

      <div className="stats-grid">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div key={card.label} className="stat-card">
              <div className="flex items-center justify-between gap-2">
                <span className="stat-label">{card.label}</span>

                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${card.color}`}
                >
                  <Icon size={18} />
                </div>
              </div>

              <div className="stat-value">{card.value}</div>

              <p className="mt-2 text-[11px] text-zinc-500">
                {card.description}
              </p>
            </div>
          );
        })}
      </div>

      {demoCount > 0 && (
        <div className="demo-banner">
          <FlaskConical size={16} />
          Statistics include {demoCount} synthetic demonstration incident
          {demoCount !== 1 ? "s" : ""}.
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <section className="panel lg:col-span-2">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Recent Incidents</h2>

              <p className="panel-description">
                Latest recorded incident tickets
              </p>
            </div>

            <Button variant="ghost" size="sm" onClick={onOpenIncidents}>
              View all
              <ArrowUpRight size={15} />
            </Button>
          </div>

          {incidents.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <ClipboardList size={24} />
              </div>

              <h3 className="empty-state-title">No incidents recorded</h3>

              <p className="empty-state-description">
                Create an incident from the live conversation workspace to see
                it here.
              </p>

              <Button
                variant="outline"
                className="mt-4"
                onClick={onOpenLiveDesk}
              >
                Start a session
              </Button>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {incidents.slice(0, 6).map((incident) => (
                    <tr key={incident.id}>
                      <td>
                        <div className="reference-id">
                          {incident.referenceId}
                        </div>

                        {incident.source === "DEMO" && (
                          <span className="mt-1 inline-block text-[10px] text-violet-600">
                            Demo
                          </span>
                        )}
                      </td>

                      <td>{incident.category}</td>

                      <td>
                        <span
                          className={`status-badge priority-${incident.priority.toLowerCase()}`}
                        >
                          {incident.priority}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`status-badge status-${incident.status
                            .toLowerCase()
                            .replaceAll("_", "-")}`}
                        >
                          {incident.status.replaceAll("_", " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Session Activity</h2>

              <p className="panel-description">Recorded workspace usage</p>
            </div>

            <Activity size={19} className="text-orange-600" />
          </div>

          <div className="panel-body space-y-5">
            <div className="rounded-xl border bg-zinc-50 p-4">
              <p className="text-xs text-zinc-500">Total Sessions</p>

              <p className="mt-2 text-3xl font-semibold tracking-tight">
                {stats.totalSessions}
              </p>
            </div>

            <div className="rounded-xl border bg-zinc-50 p-4">
              <p className="text-xs text-zinc-500">Average Session Duration</p>

              <p className="mt-2 text-3xl font-semibold tracking-tight">
                {Math.floor(stats.averageSessionDuration / 60)}m{" "}
                {stats.averageSessionDuration % 60}s
              </p>
            </div>
          </div>
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Workspace Capabilities</h2>

              <p className="panel-description">
                Available demonstration features
              </p>
            </div>
          </div>

          <div className="panel-body space-y-4">
            {[
              {
                icon: Mic,
                title: "Live Transcription",
                description: "Browser microphone recognition",
              },
              {
                icon: ShieldCheck,
                title: "Incident Intelligence",
                description: "Structured analysis and operator review",
              },
              {
                icon: Database,
                title: "Local Persistence",
                description: "Incident and transcript history",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.title} className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                    <Icon size={19} />
                  </div>

                  <div>
                    <p className="text-sm font-medium">{item.title}</p>

                    <p className="mt-1 text-xs text-zinc-500">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="flex h-full flex-col justify-center bg-orange-50/60 p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
              <FlaskConical size={24} />
            </div>

            <h2 className="text-xl font-semibold tracking-tight">
              Experience Rakshak AI
            </h2>

            <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-600">
              Run a synthetic emergency conversation and experience
              transcription playback, incident intelligence, response
              suggestions and ticket creation.
            </p>

            <Button className="mt-5 w-fit" onClick={onRunDemo}>
              <FlaskConical size={16} />
              Launch Demonstration
            </Button>

            <p className="mt-3 text-[11px] text-zinc-500">
              Synthetic data. No emergency services are contacted.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Overview;
