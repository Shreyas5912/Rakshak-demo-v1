"use client";

import { useEffect, useRef, useState } from "react";

import {
  Mic,
  MicOff,
  Pause,
  Play,
  Square,
  Send,
  UserRound,
  Headset,
  MessagesSquare,
  Clock,
  FlaskConical,
  AlertCircle,
  Pencil,
  Trash2,
  Check,
  X,
  RotateCcw,
  Languages,
  Keyboard,
  AudioLines,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type { Language, TranscriptMessage } from "@/lib/types";

import type { TranscriptionController } from "@/hooks/use-transcription";

import { DEMO_SCENARIOS, getDemoScenario } from "@/lib/demo-scenarios";

interface LiveTranscriptProps {
  controller: TranscriptionController;
}

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remaining = seconds % 60;

  const value = `${String(minutes).padStart(2, "0")}:${String(
    remaining,
  ).padStart(2, "0")}`;

  return hours ? `${String(hours).padStart(2, "0")}:${value}` : value;
}

function formatTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

interface MessageBubbleProps {
  message: TranscriptMessage;
  onEdit: (id: string, text: string) => void;
  onRemove: (id: string) => void;
  editable: boolean;
}

function MessageBubble({
  message,
  onEdit,
  onRemove,
  editable,
}: MessageBubbleProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.text);

  const isOperator = message.speaker === "operator";

  function saveEdit() {
    if (!draft.trim()) return;

    onEdit(message.id, draft);
    setEditing(false);
  }

  return (
    <div
      className={`chat-row group ${
        isOperator ? "chat-row-operator" : "chat-row-caller"
      }`}
    >
      {!isOperator && (
        <div className="chat-avatar">
          <UserRound size={16} />
        </div>
      )}

      <div className="chat-message">
        <div className="chat-message-meta">
          <span className="chat-speaker">
            {isOperator ? "Operator" : "Caller"}
          </span>

          <span className="chat-timestamp">
            {formatTime(message.timestamp)}
          </span>
        </div>

        {editing ? (
          <div className="rounded-xl border bg-white p-3">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              className="min-h-20 w-full resize-y rounded-md border p-2 text-sm"
              autoFocus
            />

            <div className="mt-2 flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setEditing(false)}
              >
                <X size={14} />
                Cancel
              </Button>

              <Button size="sm" onClick={saveEdit} disabled={!draft.trim()}>
                <Check size={14} />
                Save
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div
              className={`chat-bubble ${
                isOperator ? "chat-bubble-operator" : "chat-bubble-caller"
              }`}
            >
              {message.text}
            </div>

            {editable && (
              <div
                className={`mt-1 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 ${
                  isOperator ? "justify-end" : ""
                }`}
              >
                <button
                  title="Correct transcription"
                  aria-label="Correct transcription"
                  className="rounded p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                  onClick={() => {
                    setDraft(message.text);
                    setEditing(true);
                  }}
                >
                  <Pencil size={12} />
                </button>

                <button
                  title="Remove message"
                  aria-label="Remove message"
                  className="rounded p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                  onClick={() => {
                    if (window.confirm("Remove this transcript message?")) {
                      onRemove(message.id);
                    }
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {isOperator && (
        <div className="chat-avatar chat-avatar-operator">
          <Headset size={16} />
        </div>
      )}
    </div>
  );
}

export function LiveTranscript({ controller }: LiveTranscriptProps) {
  const {
    session,
    messages,
    interimText,
    speaker,
    language,
    duration,
    error,
    isActive,
    isListening,
    isPaused,
    isDemoPlaying,
    isSupported,
    startSession,
    finishSession,
    pause,
    resume,
    reset,
    changeSpeaker,
    changeLanguage,
    addManualMessage,
    editMessage,
    removeMessage,
    playDemo,
    stopDemo,
    clearError,
  } = controller;

  const [manualText, setManualText] = useState("");

  const [selectedDemo, setSelectedDemo] = useState("road-accident");

  const [demoSpeed, setDemoSpeed] = useState(1);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scrollRef.current;

    if (element) {
      element.scrollTo({
        top: element.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, interimText]);

  function sendMessage() {
    if (!manualText.trim()) return;

    const message = addManualMessage(manualText, speaker);

    if (message) {
      setManualText("");
    }
  }

  function startDemo() {
    const scenario = getDemoScenario(selectedDemo);

    if (scenario) {
      playDemo(scenario, demoSpeed);
    }
  }

  const sessionStatus = isDemoPlaying
    ? "Demo playback"
    : isListening
      ? "Listening"
      : isPaused
        ? "Paused"
        : isActive
          ? "Session active"
          : session?.status === "COMPLETED"
            ? "Completed"
            : "Ready";

  return (
    <section className="chat-panel">
      <div className="chat-header">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <MessagesSquare size={20} />
          </div>

          <div>
            <h2 className="panel-title">Live Conversation</h2>

            <p className="panel-description">
              {session
                ? `Session ${session.id.slice(0, 8).toUpperCase()}`
                : "Start a transcription session"}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span
              className={`status-dot ${
                isListening
                  ? "status-dot-recording"
                  : isDemoPlaying
                    ? "status-dot-processing"
                    : isActive
                      ? "status-dot-online"
                      : ""
              }`}
            />

            {sessionStatus}
          </div>

          <div className="flex items-center gap-1.5 text-zinc-500">
            <Clock size={12} />

            <span className="session-timer">{formatDuration(duration)}</span>
          </div>
        </div>
      </div>

      {session?.source === "DEMO" && (
        <div className="border-b bg-violet-50 px-4 py-2.5 text-xs text-violet-700">
          <div className="flex items-center gap-2">
            <FlaskConical size={15} />
            Synthetic demonstration — not a real emergency.
          </div>
        </div>
      )}

      {error && (
        <div className="mx-3 mt-3 error-banner">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />

          <span className="flex-1">{error}</span>

          <button onClick={clearError} aria-label="Dismiss error">
            <X size={15} />
          </button>
        </div>
      )}

      <div
        ref={scrollRef}
        className="chat-messages"
        role="log"
        aria-label="Conversation transcript"
      >
        {messages.length === 0 && !interimText && (
          <div className="chat-empty">
            <div className="chat-empty-icon">
              <AudioLines size={30} strokeWidth={1.7} />
            </div>

            <h3 className="text-base font-semibold">
              {isListening
                ? "Listening for speech"
                : "Ready for a conversation"}
            </h3>

            <p className="mt-2 max-w-[280px] text-xs leading-relaxed text-zinc-500">
              {isListening
                ? "Speak clearly into the microphone. Transcribed messages will appear here."
                : "Start live transcription, enter incident details manually, or run a demonstration scenario."}
            </p>

            {!isActive && (
              <Button
                className="mt-5"
                onClick={() => startSession("LIVE")}
                disabled={!isSupported}
              >
                <Mic size={16} />
                Start Transcription
              </Button>
            )}
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onEdit={editMessage}
            onRemove={removeMessage}
            editable={!isDemoPlaying && Boolean(isActive)}
          />
        ))}

        {interimText && (
          <div
            className={`chat-row ${
              speaker === "operator" ? "chat-row-operator" : "chat-row-caller"
            }`}
          >
            <div className="chat-message">
              <div className="chat-message-meta">
                <span className="chat-speaker">
                  {speaker === "caller" ? "Caller" : "Operator"}
                </span>

                <span className="text-[10px] text-orange-600">
                  Transcribing...
                </span>
              </div>

              <div className="chat-bubble chat-bubble-interim">
                {interimText}
              </div>
            </div>
          </div>
        )}

        {(isListening || isDemoPlaying) && !interimText && (
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <div className="typing-indicator">
              <span />
              <span />
              <span />
            </div>

            {isDemoPlaying ? "Next demo message..." : "Listening for speech..."}
          </div>
        )}
      </div>

      <div className="chat-composer space-y-3">
        {!isActive && (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => startSession("LIVE")}
              disabled={!isSupported}
            >
              <Mic size={15} />
              Live
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => startSession("MANUAL")}
            >
              <Keyboard size={15} />
              Manual
            </Button>

            {session && (
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw size={14} />
                Reset
              </Button>
            )}
          </div>
        )}

        {isActive && session?.source === "LIVE" && (
          <div className="chat-controls">
            {isListening ? (
              <Button variant="outline" size="sm" onClick={pause}>
                <Pause size={15} />
                Pause
              </Button>
            ) : (
              <Button size="sm" onClick={resume}>
                <Play size={15} />
                Resume
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={finishSession}
              className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <Square size={14} />
              End Session
            </Button>

            <div className="ml-auto">
              {isListening ? (
                <div className="audio-wave">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              ) : (
                <MicOff size={18} className="text-zinc-400" />
              )}
            </div>
          </div>
        )}

        {isActive && session?.source === "MANUAL" && (
          <Button variant="outline" size="sm" onClick={finishSession}>
            <Square size={14} />
            End Session
          </Button>
        )}

        {isDemoPlaying && (
          <Button variant="outline" size="sm" onClick={stopDemo}>
            <Square size={14} />
            Stop Demo
          </Button>
        )}

        {!isDemoPlaying && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-lg border bg-zinc-50 p-1">
                <button
                  onClick={() => changeSpeaker("caller")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    speaker === "caller"
                      ? "bg-white text-zinc-900 shadow-sm"
                      : "text-zinc-500"
                  }`}
                >
                  Caller
                </button>

                <button
                  onClick={() => changeSpeaker("operator")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    speaker === "operator"
                      ? "bg-orange-100 text-orange-700"
                      : "text-zinc-500"
                  }`}
                >
                  Operator
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Languages size={15} className="text-zinc-400" />

                <select
                  aria-label="Transcription language"
                  value={language}
                  onChange={(event) =>
                    changeLanguage(event.target.value as Language)
                  }
                  className="rounded-md border bg-white px-2 py-2 text-xs"
                >
                  <option value="en-IN">English</option>
                  <option value="hi-IN">Hindi</option>
                  <option value="mr-IN">Marathi</option>
                </select>
              </div>
            </div>

            <div className="flex items-end gap-2">
              <textarea
                value={manualText}
                onChange={(event) => setManualText(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                disabled={session?.status === "COMPLETED"}
                placeholder={`Enter ${speaker} message...`}
                aria-label="Manual transcript message"
                rows={2}
                className="min-h-[58px] flex-1 resize-none rounded-lg border bg-zinc-50 px-3 py-2.5 text-sm placeholder:text-zinc-400 focus:bg-white disabled:opacity-50"
              />

              <Button
                size="icon"
                className="h-10 w-10 shrink-0"
                aria-label="Send message"
                onClick={sendMessage}
                disabled={!manualText.trim() || session?.status === "COMPLETED"}
              >
                <Send size={17} />
              </Button>
            </div>
          </>
        )}

        {!isActive && (
          <div className="rounded-lg border bg-zinc-50 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-zinc-600">
              <FlaskConical size={14} className="text-violet-600" />
              Demonstration Mode
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={selectedDemo}
                onChange={(event) => setSelectedDemo(event.target.value)}
                aria-label="Demonstration scenario"
                className="min-w-0 flex-1 rounded-md border bg-white px-2 py-2 text-xs"
              >
                {DEMO_SCENARIOS.map((scenario) => (
                  <option key={scenario.id} value={scenario.id}>
                    {scenario.title}
                  </option>
                ))}
              </select>

              <select
                value={demoSpeed}
                onChange={(event) => setDemoSpeed(Number(event.target.value))}
                aria-label="Demonstration speed"
                className="rounded-md border bg-white px-2 text-xs"
              >
                <option value={1}>1×</option>
                <option value={2}>2×</option>
                <option value={4}>4×</option>
              </select>

              <Button
                variant="outline"
                size="sm"
                onClick={startDemo}
                className="border-violet-200 text-violet-700 hover:bg-violet-50 hover:text-violet-800"
              >
                <Play size={13} />
                Run Demo
              </Button>
            </div>
          </div>
        )}

        <p className="text-[10px] leading-relaxed text-zinc-400">
          Speaker labels are operator-selected. Live mode captures microphone
          speech, not telephone audio.
        </p>
      </div>
    </section>
  );
}

export default LiveTranscript;
