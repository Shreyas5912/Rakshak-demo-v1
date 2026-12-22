"use client";

import { useEffect, useRef, useState } from "react";

import {
  Phone,
  PhoneIncoming,
  PhoneOff,
  Mic,
  MicOff,
  Radio,
  Clock,
  Headset,
  FlaskConical,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type CallStatus = "IDLE" | "RINGING" | "CONNECTED" | "ENDED";

interface CallControlProps {
  onAccept: () => void;
  onEnd: () => void;
  sessionActive: boolean;
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");

  const remaining = (seconds % 60).toString().padStart(2, "0");

  return `${minutes}:${remaining}`;
}

export function CallControl({
  onAccept,
  onEnd,
  sessionActive,
}: CallControlProps) {
  const [status, setStatus] = useState<CallStatus>("IDLE");

  const [muted, setMuted] = useState(false);
  const [duration, setDuration] = useState(0);

  const startedAt = useRef<number | null>(null);

  const audioContext = useRef<AudioContext | null>(null);

  const ringtoneTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  function playRing() {
    const context = audioContext.current;

    if (!context || context.state !== "running") {
      return;
    }

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 440;

    gain.gain.setValueAtTime(0.08, context.currentTime);

    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.65);

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start();
    oscillator.stop(context.currentTime + 0.7);
  }

  function stopRingtone() {
    if (ringtoneTimer.current) {
      clearInterval(ringtoneTimer.current);
      ringtoneTimer.current = null;
    }
  }

  async function simulateIncomingCall() {
    if (sessionActive) {
      toast.error("End the current session first");
      return;
    }

    setDuration(0);
    setMuted(false);
    setStatus("RINGING");

    try {
      if (!audioContext.current) {
        audioContext.current = new AudioContext();
      }

      await audioContext.current.resume();

      playRing();

      ringtoneTimer.current = setInterval(playRing, 1800);
    } catch {
      // Visual notification remains available.
    }
  }

  function acceptCall() {
    if (sessionActive) {
      toast.error("Another session is active");
      return;
    }

    stopRingtone();

    startedAt.current = Date.now();

    setStatus("CONNECTED");
    setDuration(0);

    onAccept();

    toast.success("Demo call connected", {
      description: "Synthetic conversation started.",
    });
  }

  function declineCall() {
    stopRingtone();

    setStatus("ENDED");

    toast.info("Demo call declined");
  }

  function endCall() {
    stopRingtone();

    setStatus("ENDED");
    setMuted(false);

    onEnd();

    toast.success("Demo call ended");
  }

  useEffect(() => {
    if (status !== "CONNECTED") return;

    const timer = setInterval(() => {
      if (startedAt.current !== null) {
        setDuration(Math.floor((Date.now() - startedAt.current) / 1000));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    return () => {
      stopRingtone();

      if (audioContext.current) {
        void audioContext.current.close();
      }
    };
  }, []);

  return (
    <section
      className={`overflow-hidden rounded-xl border bg-white transition-all duration-300 ${
        status === "RINGING" ? "border-green-300 shadow-md" : "border-zinc-200"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
            <Headset size={19} />
          </div>

          <div>
            <h2 className="text-sm font-semibold">Call Operations</h2>

            <p className="mt-0.5 text-[11px] text-zinc-500">
              Browser call control
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md border border-orange-200 bg-orange-50 px-2 py-1 text-[10px] font-semibold text-orange-700">
            SIMULATION MODE
          </span>

          <span className="hidden items-center gap-1.5 text-xs text-zinc-500 sm:flex">
            <Radio size={13} />
            Demo channel
          </span>
        </div>
      </div>

      {(status === "IDLE" || status === "ENDED") && (
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
              <Phone size={22} />
            </div>

            <div>
              <p className="text-sm font-semibold">
                {status === "ENDED" ? "Call ended" : "Awaiting incoming calls"}
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                {status === "ENDED"
                  ? `Last call duration: ${formatDuration(duration)}`
                  : "Telephone provider not connected"}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            disabled={sessionActive}
            onClick={simulateIncomingCall}
            className="border-orange-200 text-orange-700 hover:bg-orange-50"
          >
            <FlaskConical size={16} />
            Simulate Incoming Call
          </Button>
        </div>
      )}

      {status === "RINGING" && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-5 bg-green-50/60 p-5"
        >
          <div className="flex items-center gap-4">
            <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700">
              <span className="absolute inset-0 animate-ping rounded-full bg-green-300 opacity-40" />

              <PhoneIncoming size={25} className="relative" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />

                <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
                  Incoming Call
                </p>
              </div>

              <p className="mt-1 text-xl font-semibold">Demo Caller 001</p>

              <p className="mt-1 text-xs text-zinc-500">
                Synthetic emergency call
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              onClick={declineCall}
              variant="outline"
              className="border-red-200 bg-white text-red-600 hover:bg-red-50 hover:text-red-700"
            >
              <PhoneOff size={17} />
              Decline
            </Button>

            <Button
              onClick={acceptCall}
              className="bg-green-600 text-white hover:bg-green-700"
            >
              <Phone size={17} />
              Accept Call
            </Button>
          </div>
        </div>
      )}

      {status === "CONNECTED" && (
        <div className="flex flex-wrap items-center justify-between gap-5 p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
              <Phone size={22} />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />

                <p className="text-xs font-semibold text-green-700">
                  DEMO CALL CONNECTED
                </p>
              </div>

              <p className="mt-1 text-base font-semibold">Demo Caller 001</p>

              <div className="mt-1 flex items-center gap-1.5 font-mono text-xs text-zinc-500">
                <Clock size={13} />

                {formatDuration(duration)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => setMuted(!muted)}
              className={muted ? "border-red-200 bg-red-50 text-red-600" : ""}
            >
              {muted ? <MicOff size={17} /> : <Mic size={17} />}

              {muted ? "Unmute" : "Mute"}
            </Button>

            <Button
              onClick={endCall}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              <PhoneOff size={17} />
              End Call
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

export default CallControl;
