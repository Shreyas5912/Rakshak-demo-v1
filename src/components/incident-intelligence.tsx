"use client";

import { DispatchPanel } from "@/components/dispatch-panel";
import type { DispatchRecord } from "@/lib/types";

import {
  Sparkles,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  Users,
  MessageCircleQuestion,
  ClipboardPlus,
  RefreshCw,
  CheckCircle2,
  Loader2,
  BrainCircuit,
  Info,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type { IncidentAnalysis, IncidentCategory, Priority } from "@/lib/types";

import { getDispatchSuggestion } from "@/lib/intelligence";

interface IncidentIntelligenceProps {
  analysis: IncidentAnalysis;
  onChange: (analysis: IncidentAnalysis) => void;
  onAnalyze: () => void;
  onCreateIncident: () => void;
  isAnalyzing?: boolean;
  canCreateIncident?: boolean;
  incidentReference?: string | null;
  hasTranscript?: boolean;
  sessionId: string | null;
  dispatchRecords: DispatchRecord[];
  onDispatch: (record: DispatchRecord) => void;
}

const categories: IncidentCategory[] = [
  "Unknown",
  "Road Accident",
  "Medical Emergency",
  "Fire",
  "Crime / Assault",
  "Building Collapse",
  "Gas Leakage",
  "Natural Disaster",
  "Other",
];

const priorities: Priority[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

const priorityStyles: Record<Priority, string> = {
  CRITICAL: "border-red-200 bg-red-50 text-red-700",
  HIGH: "border-orange-200 bg-orange-50 text-orange-700",
  MEDIUM: "border-yellow-200 bg-yellow-50 text-yellow-700",
  LOW: "border-blue-200 bg-blue-50 text-blue-700",
};

const inputClass =
  "w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-zinc-800 placeholder:text-zinc-400 transition-colors focus:border-orange-400";

export function IncidentIntelligence({
  analysis,
  onChange,
  onAnalyze,
  onCreateIncident,
  isAnalyzing = false,
  canCreateIncident = false,
  incidentReference = null,
  hasTranscript = false,
  sessionId,
  dispatchRecords,
  onDispatch,
}: IncidentIntelligenceProps) {
  function updateField<K extends keyof IncidentAnalysis>(
    key: K,
    value: IncidentAnalysis[K],
  ) {
    onChange({
      ...analysis,
      [key]: value,
    });
  }

  function updateCategory(category: IncidentCategory) {
    onChange({
      ...analysis,
      category,
      dispatchSuggestion: getDispatchSuggestion(
        category,
        analysis.injuriesReported,
      ),
    });
  }

  function updateInjuries(value: boolean | null) {
    onChange({
      ...analysis,
      injuriesReported: value,
      dispatchSuggestion: getDispatchSuggestion(analysis.category, value),
    });
  }

  const sourceLabel =
    analysis.analysisSource === "GEMINI"
      ? "Gemini AI"
      : analysis.analysisSource === "MANUAL"
        ? "Manual"
        : "Rule-based";

  return (
    <section className="intelligence-panel">
      <div className="panel-header">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
            <Sparkles size={20} />
          </div>

          <div>
            <h2 className="panel-title">Incident Intelligence</h2>

            <p className="panel-description">
              Assisted analysis and operator review
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={onAnalyze}
          disabled={!hasTranscript || isAnalyzing}
          aria-label="Refresh incident analysis"
          title="Refresh incident analysis"
        >
          <RefreshCw size={15} className={isAnalyzing ? "animate-spin" : ""} />
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-zinc-50 px-5 py-3">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <BrainCircuit size={15} className="text-orange-600" />
          Analysis engine
          <span className="rounded-md border bg-white px-2 py-1 text-[10px] font-semibold text-zinc-700">
            {sourceLabel}
          </span>
        </div>

        {isAnalyzing && (
          <span className="flex items-center gap-1.5 text-xs text-orange-600">
            <Loader2 size={13} className="animate-spin" />
            Analysing
          </span>
        )}
      </div>

      {!hasTranscript && (
        <div className="mx-5 mt-4 flex items-start gap-2 rounded-lg border border-orange-100 bg-orange-50 p-3 text-xs leading-relaxed text-orange-800">
          <Info size={15} className="mt-0.5 shrink-0" />
          Incident details will populate as the conversation is transcribed.
        </div>
      )}

      <div className="intelligence-section space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="incident-category" className="field-label">
              Incident Category
            </label>

            <select
              id="incident-category"
              value={analysis.category}
              onChange={(event) =>
                updateCategory(event.target.value as IncidentCategory)
              }
              className={inputClass}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="incident-priority" className="field-label">
              Suggested Priority
            </label>

            <select
              id="incident-priority"
              value={analysis.priority}
              onChange={(event) =>
                updateField("priority", event.target.value as Priority)
              }
              className={`w-full rounded-lg border px-3 py-2.5 text-xs font-semibold ${
                priorityStyles[analysis.priority]
              }`}
            >
              {priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="incident-summary" className="field-label">
            Incident Summary
          </label>

          <textarea
            id="incident-summary"
            value={analysis.summary}
            onChange={(event) => updateField("summary", event.target.value)}
            placeholder="Incident summary will appear here..."
            rows={3}
            className={`${inputClass} min-h-[88px] resize-y leading-relaxed`}
          />
        </div>
      </div>

      <div className="intelligence-section">
        <div className="mb-3 flex items-center gap-2">
          <MapPin size={17} className="text-orange-600" />

          <h3 className="text-sm font-semibold">Reported Location</h3>
        </div>

        <textarea
          aria-label="Reported incident location"
          value={analysis.reportedLocation}
          onChange={(event) =>
            onChange({
              ...analysis,
              reportedLocation: event.target.value,
              locationConfirmed: false,
            })
          }
          placeholder="Location mentioned in conversation..."
          rows={2}
          className={`${inputClass} resize-y`}
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`status-badge ${
              analysis.locationConfirmed ? "status-resolved" : "priority-medium"
            }`}
          >
            {analysis.locationConfirmed ? (
              <ShieldCheck size={13} />
            ) : (
              <AlertTriangle size={12} />
            )}

            {analysis.locationConfirmed
              ? "Operator confirmed"
              : analysis.reportedLocation
                ? "Unverified location"
                : "Location unknown"}
          </span>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-600">
            <input
              type="checkbox"
              checked={analysis.locationConfirmed}
              disabled={!analysis.reportedLocation.trim()}
              onChange={(event) =>
                updateField("locationConfirmed", event.target.checked)
              }
              className="h-4 w-4 accent-orange-600"
            />
            Confirm location
          </label>
        </div>

        <p className="field-hint">
          Based on reported conversation details. No GPS or geolocation tracking
          is used.
        </p>
      </div>

      <div className="intelligence-section space-y-4">
        <div className="flex items-center gap-2">
          <Users size={17} className="text-orange-600" />

          <h3 className="text-sm font-semibold">Caller & Incident Details</h3>
        </div>

        <div>
          <label htmlFor="caller-name" className="field-label">
            Caller Name
          </label>

          <input
            id="caller-name"
            value={analysis.callerName ?? ""}
            onChange={(event) =>
              updateField("callerName", event.target.value || null)
            }
            placeholder="Not provided"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="people-affected" className="field-label">
              People Affected
            </label>

            <input
              id="people-affected"
              type="number"
              min={0}
              step={1}
              value={analysis.peopleAffected ?? ""}
              onChange={(event) => {
                const value = event.target.value;

                updateField(
                  "peopleAffected",
                  value === "" ? null : Math.max(0, Math.floor(Number(value))),
                );
              }}
              placeholder="Unknown"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="injury-status" className="field-label">
              Injuries Reported
            </label>

            <select
              id="injury-status"
              value={
                analysis.injuriesReported === null
                  ? "unknown"
                  : analysis.injuriesReported
                    ? "yes"
                    : "no"
              }
              onChange={(event) =>
                updateInjuries(
                  event.target.value === "unknown"
                    ? null
                    : event.target.value === "yes",
                )
              }
              className={inputClass}
            >
              <option value="unknown">Unknown</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="immediate-risks" className="field-label">
            Immediate Risks
          </label>

          <textarea
            id="immediate-risks"
            value={analysis.immediateRisks.join("\n")}
            onChange={(event) =>
              updateField("immediateRisks", event.target.value.split("\n"))
            }
            placeholder="No risks identified yet"
            rows={2}
            className={`${inputClass} resize-y text-xs`}
          />
        </div>
      </div>

      <div className="intelligence-section">
        <DispatchPanel
          sessionId={sessionId}
          services={analysis.dispatchSuggestion}
          location={analysis.reportedLocation}
          locationConfirmed={analysis.locationConfirmed}
          records={dispatchRecords}
          onDispatch={onDispatch}
        />

        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-medium text-orange-700">
            Edit response recommendations
          </summary>

          <textarea
            aria-label="Edit response recommendations"
            value={analysis.dispatchSuggestion.join("\n")}
            onChange={(event) =>
              updateField("dispatchSuggestion", event.target.value.split("\n"))
            }
            rows={3}
            className={`${inputClass} mt-2 resize-y`}
          />

          <p className="field-hint">Enter one recommended service per line.</p>
        </details>
      </div>

      <div className="intelligence-section">
        <div className="mb-3 flex items-center gap-2">
          <MessageCircleQuestion size={17} className="text-orange-600" />

          <h3 className="text-sm font-semibold">
            Suggested Follow-up Questions
          </h3>
        </div>

        {analysis.followUpQuestions.length ? (
          <div className="space-y-2">
            {analysis.followUpQuestions.map((question, index) => (
              <div key={`${question}-${index}`} className="question-card">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-orange-100 text-[10px] font-semibold text-orange-700">
                  {index + 1}
                </span>

                <span>{question}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-zinc-400">
            Questions will appear as the conversation progresses.
          </p>
        )}

        {analysis.missingInformation.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-medium text-zinc-500">
              Information to verify
            </p>

            <div className="flex flex-wrap gap-1.5">
              {analysis.missingInformation.map((item, index) => (
                <span
                  key={`${item}-${index}`}
                  className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] text-amber-800"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-b-xl bg-zinc-50 p-5">
        {incidentReference ? (
          <div className="success-banner">
            <CheckCircle2 size={19} className="shrink-0" />

            <div>
              <p className="font-semibold">Incident successfully created</p>

              <p className="mt-1 font-mono text-xs">{incidentReference}</p>
            </div>
          </div>
        ) : (
          <Button
            className="h-11 w-full font-semibold"
            disabled={
              !canCreateIncident || isAnalyzing || !analysis.summary.trim()
            }
            onClick={() => {
              if (
                window.confirm(
                  "Have you reviewed the incident details and response recommendations? Create this incident ticket?",
                )
              ) {
                onCreateIncident();
              }
            }}
          >
            <ClipboardPlus size={18} />
            Create Incident Ticket
          </Button>
        )}

        <p className="text-center text-[10px] leading-relaxed text-zinc-500">
          All AI-generated information is advisory. Operator verification is
          required before incident creation.
        </p>
      </div>
    </section>
  );
}

export default IncidentIntelligence;
