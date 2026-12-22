"use client";

import { useMemo, useState } from "react";

import {
  MessagesSquare,
  Search,
  Eye,
  Download,
  UserRound,
  Headset,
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

import type { TranscriptSession } from "@/lib/types";

interface TranscriptHistoryProps {
  sessions: TranscriptSession[];
}

function formatDate(timestamp: string) {
  return new Date(timestamp).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${minutes}m ${remaining}s`;
}

const languageNames = {
  "en-IN": "English",
  "hi-IN": "Hindi",
  "mr-IN": "Marathi",
};

function downloadTranscript(session: TranscriptSession) {
  const content = [
    "RAKSHAK AI — SESSION TRANSCRIPT",
    `Session ID: ${session.id}`,
    `Source: ${session.source}`,
    `Language: ${languageNames[session.language]}`,
    `Started: ${formatDate(session.startedAt)}`,
    `Duration: ${formatDuration(session.duration)}`,
    "",
    session.source === "DEMO"
      ? "SYNTHETIC DEMONSTRATION — NOT A REAL EMERGENCY"
      : "",
    "",
    ...session.messages.map(
      (message) =>
        `[${new Date(message.timestamp).toLocaleTimeString(
          "en-IN",
        )}] ${message.speaker.toUpperCase()}: ${message.text}`,
    ),
  ].join("\n");

  const blob = new Blob([content], {
    type: "text/plain;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `rakshak-transcript-${session.id.slice(0, 8)}.txt`;

  anchor.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function TranscriptHistory({ sessions }: TranscriptHistoryProps) {
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("ALL");

  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectedSession = sessions.find((session) => session.id === selectedId);

  const filteredSessions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sessions.filter((session) => {
      const searchable = [
        session.id,
        session.source,
        ...session.messages.map((message) => message.text),
      ]
        .join(" ")
        .toLowerCase();

      return (
        (!query || searchable.includes(query)) &&
        (source === "ALL" || session.source === source)
      );
    });
  }, [sessions, search, source]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Transcript History</h1>

        <p className="page-description">
          Review and export previous conversation sessions.
        </p>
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
              placeholder="Search transcript content..."
              aria-label="Search transcripts"
              className="w-full rounded-lg border bg-white py-2.5 pl-9 pr-3 text-sm"
            />
          </div>

          <select
            value={source}
            aria-label="Filter session source"
            onChange={(event) => setSource(event.target.value)}
            className="rounded-lg border bg-white px-3 py-2.5 text-xs"
          >
            <option value="ALL">All sessions</option>
            <option value="LIVE">Live</option>
            <option value="MANUAL">Manual</option>
            <option value="DEMO">Demo</option>
          </select>
        </div>

        <div className="border-b px-5 py-3 text-xs text-zinc-500">
          {filteredSessions.length} sessions found
        </div>

        {!filteredSessions.length ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <MessagesSquare size={25} />
            </div>

            <h3 className="empty-state-title">No transcripts found</h3>

            <p className="empty-state-description">
              Start a live, manual or demonstration session to record a
              conversation.
            </p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Session ID</th>
                  <th>Source</th>
                  <th>Language</th>
                  <th>Messages</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredSessions.map((session) => (
                  <tr key={session.id}>
                    <td className="reference-id">
                      {session.id.slice(0, 8).toUpperCase()}
                    </td>

                    <td>
                      <span
                        className={`status-badge status-${session.source.toLowerCase()}`}
                      >
                        {session.source}
                      </span>
                    </td>

                    <td>{languageNames[session.language]}</td>

                    <td>{session.messages.length}</td>

                    <td>{formatDuration(session.duration)}</td>

                    <td>
                      <span
                        className={`status-badge ${
                          session.status === "ACTIVE"
                            ? "status-live"
                            : "status-closed"
                        }`}
                      >
                        {session.status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap">
                      {formatDate(session.startedAt)}
                    </td>

                    <td>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="View transcript"
                          onClick={() => setSelectedId(session.id)}
                        >
                          <Eye size={16} />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Download transcript"
                          onClick={() => downloadTranscript(session)}
                        >
                          <Download size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Dialog
        open={Boolean(selectedSession)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        {selectedSession && (
          <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[720px]">
            <DialogHeader>
              <DialogTitle>Conversation Transcript</DialogTitle>

              <DialogDescription>
                Session {selectedSession.id.slice(0, 8).toUpperCase()}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`status-badge status-${selectedSession.source.toLowerCase()}`}
              >
                {selectedSession.source}
              </span>

              <span className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Clock size={13} />

                {formatDuration(selectedSession.duration)}
              </span>

              <span className="text-xs text-zinc-500">
                {languageNames[selectedSession.language]}
              </span>
            </div>

            {selectedSession.source === "DEMO" && (
              <div className="demo-banner">
                Synthetic demonstration transcript.
              </div>
            )}

            <div className="max-h-[55dvh] space-y-5 overflow-y-auto rounded-xl border bg-zinc-50 p-4">
              {!selectedSession.messages.length && (
                <p className="py-10 text-center text-sm text-zinc-500">
                  No messages recorded.
                </p>
              )}

              {selectedSession.messages.map((message) => {
                const operator = message.speaker === "operator";

                return (
                  <div
                    key={message.id}
                    className={`chat-row ${
                      operator ? "chat-row-operator" : "chat-row-caller"
                    }`}
                  >
                    {!operator && (
                      <div className="chat-avatar">
                        <UserRound size={16} />
                      </div>
                    )}

                    <div className="chat-message">
                      <div className="chat-message-meta">
                        <span className="chat-speaker">
                          {operator ? "Operator" : "Caller"}
                        </span>

                        <span className="chat-timestamp">
                          {new Date(message.timestamp).toLocaleTimeString(
                            "en-IN",
                          )}
                        </span>
                      </div>

                      <div
                        className={`chat-bubble ${
                          operator
                            ? "chat-bubble-operator"
                            : "chat-bubble-caller"
                        }`}
                      >
                        {message.text}
                      </div>
                    </div>

                    {operator && (
                      <div className="chat-avatar chat-avatar-operator">
                        <Headset size={16} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <Button
              variant="outline"
              onClick={() => downloadTranscript(selectedSession)}
            >
              <Download size={16} />
              Download Transcript
            </Button>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

export default TranscriptHistory;
