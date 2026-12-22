"use client";

import { useMemo, useState } from "react";

import {
  ClipboardList,
  Search,
  Eye,
  MapPin,
  UserRound,
  Users,
  Download,
  Ambulance,
  FileText,
  Clock,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import type { Incident, IncidentStatus, Priority } from "@/lib/types";

interface IncidentHistoryProps {
  incidents: Incident[];
  onStatusChange: (id: string, status: IncidentStatus) => void;
}

const statuses: IncidentStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
];

function formatDate(timestamp: string) {
  return new Date(timestamp).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function IncidentHistory({
  incidents,
  onStatusChange,
}: IncidentHistoryProps) {
  const [search, setSearch] = useState("");

  const [priority, setPriority] = useState<Priority | "ALL">("ALL");

  const [status, setStatus] = useState<IncidentStatus | "ALL">("ALL");

  const [source, setSource] = useState("ALL");

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedIncident = incidents.find(
    (incident) => incident.id === selectedId,
  );

  const filteredIncidents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return incidents.filter((incident) => {
      const searchable = [
        incident.referenceId,
        incident.category,
        incident.summary,
        incident.reportedLocation,
        incident.callerName ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return (
        (!query || searchable.includes(query)) &&
        (priority === "ALL" || incident.priority === priority) &&
        (status === "ALL" || incident.status === status) &&
        (source === "ALL" || incident.source === source)
      );
    });
  }, [incidents, search, priority, status, source]);

  const selectClass =
    "rounded-lg border bg-white px-3 py-2.5 text-xs text-zinc-700";

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Incident History</h1>

          <p className="page-description">
            Review, search and manage recorded incident tickets.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={!filteredIncidents.length}
          onClick={() =>
            downloadJson("rakshak-incidents.json", filteredIncidents)
          }
        >
          <Download size={16} />
          Export Records
        </Button>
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
              placeholder="Search incidents..."
              aria-label="Search incidents"
              className="w-full rounded-lg border bg-white py-2.5 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            value={priority}
            aria-label="Filter by priority"
            onChange={(event) =>
              setPriority(event.target.value as Priority | "ALL")
            }
            className={selectClass}
          >
            <option value="ALL">All priorities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            value={status}
            aria-label="Filter by status"
            onChange={(event) =>
              setStatus(event.target.value as IncidentStatus | "ALL")
            }
            className={selectClass}
          >
            <option value="ALL">All statuses</option>

            {statuses.map((item) => (
              <option key={item} value={item}>
                {item.replaceAll("_", " ")}
              </option>
            ))}
          </select>

          <select
            value={source}
            aria-label="Filter by source"
            onChange={(event) => setSource(event.target.value)}
            className={selectClass}
          >
            <option value="ALL">All sources</option>
            <option value="LIVE">Live</option>
            <option value="MANUAL">Manual</option>
            <option value="DEMO">Demo</option>
          </select>
        </div>

        <div className="border-b px-5 py-3 text-xs text-zinc-500">
          Showing {filteredIncidents.length} of {incidents.length} incidents
        </div>

        {!filteredIncidents.length ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <ClipboardList size={25} />
            </div>

            <h3 className="empty-state-title">No incidents found</h3>

            <p className="empty-state-description">
              Create an incident ticket or adjust your search filters.
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference ID</th>
                  <th>Incident</th>
                  <th>Priority</th>
                  <th>Reported Location</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredIncidents.map((incident) => (
                  <tr key={incident.id}>
                    <td>
                      <span className="reference-id whitespace-nowrap">
                        {incident.referenceId}
                      </span>

                      <div className="mt-1">
                        <span
                          className={`status-badge status-${incident.source.toLowerCase()}`}
                        >
                          {incident.source}
                        </span>
                      </div>
                    </td>

                    <td className="font-medium">{incident.category}</td>

                    <td>
                      <span
                        className={`status-badge priority-${incident.priority.toLowerCase()}`}
                      >
                        {incident.priority}
                      </span>
                    </td>

                    <td>
                      <div className="max-w-[220px]">
                        {incident.reportedLocation || "Unknown"}

                        <p className="mt-1 text-[10px] text-zinc-400">
                          {incident.locationConfirmed
                            ? "Operator confirmed"
                            : "Unverified"}
                        </p>
                      </div>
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

                    <td className="whitespace-nowrap text-xs">
                      {formatDate(incident.createdAt)}
                    </td>

                    <td>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedId(incident.id)}
                      >
                        <Eye size={15} />
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog
        open={Boolean(selectedIncident)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        {selectedIncident && (
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[720px]">
            <DialogHeader>
              <DialogTitle>Incident Details</DialogTitle>

              <DialogDescription>
                {selectedIncident.referenceId}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                <span
                  className={`status-badge priority-${selectedIncident.priority.toLowerCase()}`}
                >
                  {selectedIncident.priority}
                </span>

                <span
                  className={`status-badge status-${selectedIncident.source.toLowerCase()}`}
                >
                  {selectedIncident.source}
                </span>

                <span
                  className={`status-badge status-${selectedIncident.status
                    .toLowerCase()
                    .replaceAll("_", "-")}`}
                >
                  {selectedIncident.status.replaceAll("_", " ")}
                </span>
              </div>

              <div>
                <p className="field-label">Incident Category</p>

                <h3 className="text-lg font-semibold">
                  {selectedIncident.category}
                </h3>
              </div>

              <div className="rounded-xl border bg-zinc-50 p-4">
                <p className="field-label">Incident Summary</p>

                <p className="whitespace-pre-wrap text-sm leading-relaxed">
                  {selectedIncident.summary}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-4">
                  <MapPin size={17} className="mb-2 text-orange-600" />

                  <p className="field-label">Reported Location</p>

                  <p className="text-sm font-medium">
                    {selectedIncident.reportedLocation || "Unknown"}
                  </p>

                  <p className="mt-1 text-xs text-zinc-500">
                    {selectedIncident.locationConfirmed
                      ? "Operator confirmed"
                      : "Unverified"}
                  </p>
                </div>

                <div className="rounded-lg border p-4">
                  <UserRound size={17} className="mb-2 text-orange-600" />

                  <p className="field-label">Caller Name</p>

                  <p className="text-sm font-medium">
                    {selectedIncident.callerName || "Not provided"}
                  </p>
                </div>

                <div className="rounded-lg border p-4">
                  <Users size={17} className="mb-2 text-orange-600" />

                  <p className="field-label">People Affected</p>

                  <p className="text-sm font-medium">
                    {selectedIncident.peopleAffected ?? "Unknown"}
                  </p>
                </div>

                <div className="rounded-lg border p-4">
                  <Clock size={17} className="mb-2 text-orange-600" />

                  <p className="field-label">Created At</p>

                  <p className="text-sm font-medium">
                    {formatDate(selectedIncident.createdAt)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border p-4">
                <div className="mb-3 flex items-center gap-2">
                  <Ambulance size={18} className="text-orange-600" />

                  <h3 className="text-sm font-semibold">Suggested Response</h3>
                </div>

                <div className="flex flex-wrap gap-2">
                  {selectedIncident.dispatchSuggestion
                    .filter(Boolean)
                    .map((service, index) => (
                      <span
                        key={`${service}-${index}`}
                        className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-800"
                      >
                        {service}
                      </span>
                    ))}
                </div>

                <p className="mt-3 text-xs text-zinc-500">
                  Advisory recommendations. All dispatch records are
                  simulations; no real services are contacted.
                </p>
              </div>

              {!!selectedIncident.dispatchRecords?.length && (
                <div className="rounded-xl border p-4">
                  <h3 className="mb-3 text-sm font-semibold">
                    Dispatched Units (Simulation)
                  </h3>
                  <div className="space-y-2">
                    {selectedIncident.dispatchRecords.map((record) => (
                      <div
                        key={record.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-green-800">
                            {record.service}
                          </p>
                          <p className="mt-1 text-xs text-green-700">
                            {record.location}
                          </p>
                          <p className="mt-1 text-xs text-green-700">
                            {formatDate(record.dispatchedAt)}
                          </p>
                        </div>
                        <span className="rounded-md bg-green-100 px-3 py-1.5 text-xs font-medium text-green-800">
                          Dispatched (Demo)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl border p-4">
                <div className="mb-4 flex items-center gap-2">
                  <FileText size={17} className="text-orange-600" />

                  <h3 className="text-sm font-semibold">Original Transcript</h3>
                </div>

                <div className="max-h-[300px] space-y-3 overflow-y-auto">
                  {selectedIncident.transcript.map((message) => (
                    <div
                      key={message.id}
                      className={`rounded-lg p-3 ${
                        message.speaker === "operator"
                          ? "bg-orange-50"
                          : "bg-zinc-100"
                      }`}
                    >
                      <p className="mb-1 text-[10px] font-semibold uppercase text-zinc-500">
                        {message.speaker}
                      </p>

                      <p className="text-sm leading-relaxed">{message.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <div>
                  <label
                    htmlFor="update-incident-status"
                    className="field-label"
                  >
                    Update Status
                  </label>

                  <select
                    id="update-incident-status"
                    value={selectedIncident.status}
                    onChange={(event) =>
                      onStatusChange(
                        selectedIncident.id,
                        event.target.value as IncidentStatus,
                      )
                    }
                    className={selectClass}
                  >
                    {statuses.map((item) => (
                      <option key={item} value={item}>
                        {item.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <Button
                  variant="outline"
                  onClick={() =>
                    downloadJson(
                      `${selectedIncident.referenceId}.json`,
                      selectedIncident,
                    )
                  }
                >
                  <Download size={15} />
                  Export Ticket
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

export default IncidentHistory;
