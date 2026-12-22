"use client";

import { useEffect, useRef, useState } from "react";

import {
  Ambulance,
  Shield,
  Flame,
  Radio,
  CheckCircle2,
  Loader2,
  MapPin,
  Send,
  Clock,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";

import type { DispatchRecord } from "@/lib/types";

interface DispatchPanelProps {
  sessionId: string | null;
  services: string[];
  location: string;
  locationConfirmed: boolean;
  records: DispatchRecord[];
  onDispatch: (record: DispatchRecord) => void;
}

function ServiceIcon({ service }: { service: string }) {
  const name = service.toLowerCase();

  if (name.includes("ambulance") || name.includes("medical")) {
    return <Ambulance size={21} />;
  }

  if (name.includes("police")) {
    return <Shield size={21} />;
  }

  if (name.includes("fire")) {
    return <Flame size={21} />;
  }

  return <Radio size={21} />;
}

export function DispatchPanel({
  sessionId,
  services,
  location,
  locationConfirmed,
  records,
  onDispatch,
}: DispatchPanelProps) {
  const [processing, setProcessing] = useState<string[]>([]);

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    setProcessing([]);

    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
  }, [sessionId]);

  const dispatchedRecords = records.filter(
    (record) =>
      record.sessionId === sessionId && record.status === "DISPATCHED",
  );

  const uniqueServices = [
    ...new Set(services.map((service) => service.trim()).filter(Boolean)),
  ];

  function dispatchUnit(service: string) {
    if (!sessionId) {
      toast.error("Start a conversation first");
      return;
    }

    if (!locationConfirmed || !location.trim()) {
      toast.error("Confirm the incident location first");
      return;
    }

    if (
      processing.includes(service) ||
      dispatchedRecords.some((record) => record.service === service)
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Confirm simulated dispatch?\n\n` +
        `Service: ${service}\n` +
        `Location: ${location}\n\n` +
        `No actual emergency services will be contacted.`,
    );

    if (!confirmed) return;

    setProcessing((previous) => [...previous, service]);

    const timer = setTimeout(() => {
      const record: DispatchRecord = {
        id: crypto.randomUUID(),
        sessionId,
        service,
        location,
        status: "DISPATCHED",
        dispatchedAt: new Date().toISOString(),
        simulated: true,
      };

      onDispatch(record);

      setProcessing((previous) => previous.filter((item) => item !== service));

      toast.success(`${service} — Unit Dispatched`, {
        description: `Simulated dispatch to ${location}`,
        duration: 5000,
      });
    }, 1500);

    timers.current.push(timer);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold">Response Coordination</h3>

          <p className="mt-1 text-xs text-zinc-500">
            Manage recommended response units.
          </p>
        </div>

        <span className="rounded-md bg-orange-50 px-2 py-1 text-[10px] font-semibold text-orange-700">
          SIMULATION
        </span>
      </div>

      {!locationConfirmed && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <MapPin size={15} className="shrink-0" />
          Confirm the incident location to enable dispatch.
        </div>
      )}

      {uniqueServices.length === 0 && (
        <div className="rounded-lg border border-dashed p-5 text-center text-xs text-zinc-500">
          Response units will appear after incident analysis.
        </div>
      )}

      {uniqueServices.map((service) => {
        const record = dispatchedRecords.find(
          (item) => item.service === service,
        );

        const isProcessing = processing.includes(service);

        return (
          <div
            key={service}
            className={`rounded-xl border p-3 transition-all duration-300 ${
              record
                ? "border-green-200 bg-green-50/60"
                : "border-zinc-200 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                  record
                    ? "bg-green-100 text-green-700"
                    : "bg-orange-50 text-orange-600"
                }`}
              >
                <ServiceIcon service={service} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{service}</p>

                <p
                  className={`mt-1 text-[11px] ${
                    record ? "text-green-700" : "text-zinc-500"
                  }`}
                >
                  {record
                    ? "Simulated response activated"
                    : isProcessing
                      ? "Processing simulated dispatch"
                      : "Awaiting operator approval"}
                </p>
              </div>

              <Button
                size="sm"
                disabled={
                  Boolean(record) ||
                  isProcessing ||
                  !locationConfirmed ||
                  !sessionId
                }
                onClick={() => dispatchUnit(service)}
                className={`min-w-[125px] gap-2 transition-all ${
                  record
                    ? "border border-green-200 bg-green-100 text-green-800 disabled:opacity-100"
                    : "bg-orange-600 text-white hover:bg-orange-700"
                }`}
              >
                {record ? (
                  <>
                    <CheckCircle2 size={15} />
                    Dispatched
                  </>
                ) : isProcessing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Dispatching...
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    Dispatch Unit
                  </>
                )}
              </Button>
            </div>

            {record && (
              <div className="mt-3 flex items-center gap-2 border-t border-green-200 pt-3 text-[11px] text-green-700">
                <Clock size={13} />
                Unit dispatched (demo) at{" "}
                {new Date(record.dispatchedAt).toLocaleTimeString("en-IN")}
              </div>
            )}
          </div>
        );
      })}

      {dispatchedRecords.length > 0 && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4"
        >
          <CheckCircle2 size={23} className="shrink-0 text-green-600" />

          <div>
            <p className="text-sm font-semibold text-green-800">
              {dispatchedRecords.length}{" "}
              {dispatchedRecords.length === 1 ? "Unit" : "Units"} Dispatched
            </p>

            <p className="mt-1 text-xs text-green-700">
              Simulation completed successfully. No real units contacted.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default DispatchPanel;
