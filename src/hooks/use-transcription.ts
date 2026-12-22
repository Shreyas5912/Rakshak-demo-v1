"use client";

import { useState, useRef, useEffect, useCallback } from "react";

import type {
  Speaker,
  Language,
  SessionSource,
  TranscriptMessage,
  TranscriptSession,
  DemoScenario,
} from "@/lib/types";

import {
  generateId,
  createSession,
  saveSession,
  endSession,
  addActivityLog,
} from "@/lib/storage";

interface RecognitionResult {
  isFinal: boolean;
  0: {
    transcript: string;
    confidence: number;
  };
}

interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}

interface RecognitionError {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;

  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionError) => void) | null;

  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor =
  new () => SpeechRecognitionInstance;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

export function useTranscription() {
  const [session, setSession] =
    useState<TranscriptSession | null>(null);

  const [messages, setMessages] =
    useState<TranscriptMessage[]>([]);

  const [interimText, setInterimText] = useState("");
  const [speaker, setSpeaker] = useState<Speaker>("caller");
  const [language, setLanguage] = useState<Language>("en-IN");

  const [isListening, setIsListening] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [isSupported, setIsSupported] = useState(false);

  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef =
    useRef<SpeechRecognitionInstance | null>(null);

  const sessionRef = useRef<TranscriptSession | null>(null);
  const messagesRef = useRef<TranscriptMessage[]>([]);
  const speakerRef = useRef<Speaker>("caller");
  const languageRef = useRef<Language>("en-IN");

  const shouldListenRef = useRef(false);
  const demoPlayingRef = useRef(false);
  const mountedRef = useRef(false);

  const restartTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const demoTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const demoIndexRef = useRef(0);
  const retryCountRef = useRef(0);

  const updateSession = useCallback(
    (updated: TranscriptSession) => {
      sessionRef.current = updated;
      setSession(updated);

      try {
        saveSession(updated);
      } catch {
        setError(
          "Unable to save transcript. Browser storage may be unavailable."
        );
      }
    },
    []
  );

  const reportError = useCallback((message: string) => {
    setError(message);

    try {
      addActivityLog(
        "SYSTEM_ERROR",
        message,
        sessionRef.current?.id
      );
    } catch {
      // Keep the interface functional if storage fails.
    }
  }, []);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const clearDemoTimer = useCallback(() => {
    if (demoTimerRef.current) {
      clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
  }, []);

  const stopRecognition = useCallback(() => {
    shouldListenRef.current = false;
    clearRestartTimer();

    const recognition = recognitionRef.current;

    if (recognition) {
      recognition.onstart = null;
      recognition.onend = null;
      recognition.onresult = null;
      recognition.onerror = null;

      try {
        recognition.abort();
      } catch {
        // Recognition may already be stopped.
      }

      recognitionRef.current = null;
    }

    setIsListening(false);
    setInterimText("");
  }, [clearRestartTimer]);

  const appendMessage = useCallback(
    (
      text: string,
      messageSpeaker: Speaker = speakerRef.current
    ): TranscriptMessage | null => {
      const cleanedText = text.trim();

      if (!cleanedText) return null;

      const currentSession = sessionRef.current;

      if (
        !currentSession ||
        currentSession.status !== "ACTIVE"
      ) {
        return null;
      }

      const message: TranscriptMessage = {
        id: generateId(),
        speaker: messageSpeaker,
        text: cleanedText,
        timestamp: new Date().toISOString(),
        isFinal: true,
      };

      const updatedMessages = [
        ...messagesRef.current,
        message,
      ];

      messagesRef.current = updatedMessages;
      setMessages(updatedMessages);

      const elapsed = Math.max(
        0,
        Math.floor(
          (Date.now() -
            new Date(currentSession.startedAt).getTime()) /
            1000
        )
      );

      updateSession({
        ...currentSession,
        messages: updatedMessages,
        duration: elapsed,
      });

      return message;
    },
    [updateSession]
  );

  const startRecognition = useCallback(() => {
    if (typeof window === "undefined") return false;

    const speechWindow = window as SpeechWindow;

    const Recognition =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      reportError(
        "Speech recognition is unsupported. Use Chrome or Edge, or enter messages manually."
      );

      return false;
    }

    if (recognitionRef.current) {
      return true;
    }

    const recognition = new Recognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = languageRef.current;

    recognitionRef.current = recognition;
    shouldListenRef.current = true;
    retryCountRef.current = 0;

    recognition.onstart = () => {
      if (!mountedRef.current) return;

      setIsListening(true);
      setIsPaused(false);
      setError(null);
    };

    recognition.onresult = (event: RecognitionEvent) => {
      if (!mountedRef.current) return;

      retryCountRef.current = 0;

      let interim = "";

      for (
        let index = event.resultIndex;
        index < event.results.length;
        index++
      ) {
        const result = event.results[index];
        const text = result[0].transcript.trim();

        if (!text) continue;

        if (result.isFinal) {
          appendMessage(text, speakerRef.current);
        } else {
          interim += `${text} `;
        }
      }

      setInterimText(interim.trim());
    };

    recognition.onerror = (event: RecognitionError) => {
      if (!mountedRef.current) return;

      setIsListening(false);

      switch (event.error) {
        case "not-allowed":
        case "service-not-allowed":
          shouldListenRef.current = false;

          reportError(
            "Microphone access was denied. Allow microphone permissions or use manual input."
          );

          break;

        case "audio-capture":
          shouldListenRef.current = false;

          reportError(
            "No microphone detected. Check your audio device."
          );

          break;

        case "network":
          shouldListenRef.current = false;

          reportError(
            "Speech recognition network error. Resume when the connection returns, or use manual input."
          );

          break;

        case "language-not-supported":
          shouldListenRef.current = false;

          reportError(
            "The selected recognition language is unavailable."
          );

          break;

        case "no-speech":
          // Recognition can restart automatically.
          break;

        case "aborted":
          break;

        default:
          shouldListenRef.current = false;

          reportError(
            `Speech recognition error: ${event.error}`
          );
      }
    };

    recognition.onend = () => {
      if (!mountedRef.current) return;

      setIsListening(false);
      setInterimText("");

      if (!shouldListenRef.current) {
        recognitionRef.current = null;
        return;
      }

      if (
        sessionRef.current?.status !== "ACTIVE"
      ) {
        recognitionRef.current = null;
        shouldListenRef.current = false;
        return;
      }

      retryCountRef.current++;

      if (retryCountRef.current > 5) {
        shouldListenRef.current = false;
        recognitionRef.current = null;

        reportError(
          "Recognition stopped repeatedly. Please resume manually."
        );

        return;
      }

      restartTimerRef.current = setTimeout(() => {
        restartTimerRef.current = null;

        if (
          !mountedRef.current ||
          !shouldListenRef.current ||
          recognitionRef.current !== recognition
        ) {
          return;
        }

        try {
          recognition.start();
        } catch {
          recognitionRef.current = null;
          shouldListenRef.current = false;

          reportError(
            "Unable to restart transcription. Please resume manually."
          );
        }
      }, 500);
    };

    try {
      recognition.start();
      return true;
    } catch {
      recognitionRef.current = null;
      shouldListenRef.current = false;

      reportError(
        "Unable to start microphone transcription."
      );

      return false;
    }
  }, [appendMessage, reportError]);

  const startSession = useCallback(
    (
      source: SessionSource = "LIVE",
      selectedLanguage: Language = languageRef.current
    ): TranscriptSession | null => {
      if (sessionRef.current?.status === "ACTIVE") {
        reportError(
          "End the current session before starting another."
        );

        return null;
      }

      stopRecognition();
      clearDemoTimer();

      demoPlayingRef.current = false;

      setIsDemoPlaying(false);
      setIsPaused(false);
      setError(null);
      setInterimText("");
      setDuration(0);

      messagesRef.current = [];
      setMessages([]);

      languageRef.current = selectedLanguage;
      setLanguage(selectedLanguage);

      speakerRef.current = "caller";
      setSpeaker("caller");

      try {
        const newSession = createSession(
          source,
          selectedLanguage
        );

        sessionRef.current = newSession;
        setSession(newSession);

        if (source === "LIVE") {
          startRecognition();
        }

        return newSession;
      } catch {
        reportError("Unable to create a new session.");
        return null;
      }
    },
    [
      stopRecognition,
      clearDemoTimer,
      startRecognition,
      reportError,
    ]
  );

  const pause = useCallback(() => {
    if (sessionRef.current?.status !== "ACTIVE") return;

    if (sessionRef.current.source !== "LIVE") return;

    shouldListenRef.current = false;
    clearRestartTimer();

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        stopRecognition();
      }
    }

    setIsPaused(true);
    setIsListening(false);
  }, [clearRestartTimer, stopRecognition]);

  const resume = useCallback(() => {
    if (
      !sessionRef.current ||
      sessionRef.current.status !== "ACTIVE" ||
      sessionRef.current.source !== "LIVE"
    ) {
      return;
    }

    stopRecognition();
    setError(null);
    setIsPaused(false);

    startRecognition();
  }, [startRecognition, stopRecognition]);

  const finishSession = useCallback(() => {
    const currentSession = sessionRef.current;

    if (!currentSession) return null;

    if (currentSession.status === "COMPLETED") {
      return currentSession;
    }

    stopRecognition();
    clearDemoTimer();

    demoPlayingRef.current = false;

    setIsDemoPlaying(false);
    setIsPaused(false);
    setInterimText("");

    try {
      const completed = endSession({
        ...currentSession,
        messages: messagesRef.current,
      });

      sessionRef.current = completed;

      setSession(completed);
      setDuration(completed.duration);

      return completed;
    } catch {
      reportError("Unable to save the completed session.");
      return null;
    }
  }, [
    stopRecognition,
    clearDemoTimer,
    reportError,
  ]);

  const changeSpeaker = useCallback(
    (newSpeaker: Speaker) => {
      if (speakerRef.current === newSpeaker) return;

      const wasListening = shouldListenRef.current;

      // Prevent an unfinished utterance from being
      // assigned to the wrong speaker.
      if (wasListening) {
        stopRecognition();
      }

      speakerRef.current = newSpeaker;
      setSpeaker(newSpeaker);
      setInterimText("");

      if (
        wasListening &&
        sessionRef.current?.status === "ACTIVE" &&
        sessionRef.current.source === "LIVE"
      ) {
        startRecognition();
      }
    },
    [stopRecognition, startRecognition]
  );

  const changeLanguage = useCallback(
    (newLanguage: Language) => {
      const wasListening = shouldListenRef.current;

      stopRecognition();

      languageRef.current = newLanguage;
      setLanguage(newLanguage);

      const currentSession = sessionRef.current;

      if (currentSession?.status === "ACTIVE") {
        updateSession({
          ...currentSession,
          language: newLanguage,
        });
      }

      if (
        wasListening &&
        currentSession?.status === "ACTIVE" &&
        currentSession.source === "LIVE"
      ) {
        startRecognition();
      }
    },
    [
      stopRecognition,
      startRecognition,
      updateSession,
    ]
  );

  const addManualMessage = useCallback(
    (
      text: string,
      messageSpeaker: Speaker = speakerRef.current
    ) => {
      if (!text.trim()) return null;

      if (!sessionRef.current) {
        const created = startSession("MANUAL");

        if (!created) return null;
      }

      if (sessionRef.current?.status !== "ACTIVE") {
        reportError(
          "Start a new session before adding messages."
        );

        return null;
      }

      if (demoPlayingRef.current) {
        reportError(
          "Wait for the demonstration playback to finish."
        );

        return null;
      }

      return appendMessage(text, messageSpeaker);
    },
    [startSession, appendMessage, reportError]
  );

  const editMessage = useCallback(
    (messageId: string, newText: string) => {
      const currentSession = sessionRef.current;

      if (!currentSession || !newText.trim()) return;

      const updatedMessages = messagesRef.current.map(
        (message) =>
          message.id === messageId
            ? {
                ...message,
                text: newText.trim(),
              }
            : message
      );

      messagesRef.current = updatedMessages;
      setMessages(updatedMessages);

      updateSession({
        ...currentSession,
        messages: updatedMessages,
      });

      try {
        addActivityLog(
          "TRANSCRIPT_UPDATED",
          "Operator corrected a transcript message",
          currentSession.id
        );
      } catch {
        // Transcript remains available in memory.
      }
    },
    [updateSession]
  );

  const removeMessage = useCallback(
    (messageId: string) => {
      const currentSession = sessionRef.current;

      if (!currentSession) return;

      const updatedMessages = messagesRef.current.filter(
        (message) => message.id !== messageId
      );

      messagesRef.current = updatedMessages;
      setMessages(updatedMessages);

      updateSession({
        ...currentSession,
        messages: updatedMessages,
      });

      try {
        addActivityLog(
          "TRANSCRIPT_UPDATED",
          "Operator removed a transcript message",
          currentSession.id
        );
      } catch {
        // Transcript remains available in memory.
      }
    },
    [updateSession]
  );

  const playDemo = useCallback(
    (scenario: DemoScenario, speed = 1) => {
      if (sessionRef.current?.status === "ACTIVE") {
        reportError(
          "End the current session before starting a demonstration."
        );

        return false;
      }

      const newSession = startSession(
        "DEMO",
        scenario.language
      );

      if (!newSession) return false;

      const playbackSpeed =
        Number.isFinite(speed) && speed > 0 ? speed : 1;

      demoPlayingRef.current = true;
      demoIndexRef.current = 0;

      setIsDemoPlaying(true);

      const playNext = () => {
        if (
          !mountedRef.current ||
          !demoPlayingRef.current
        ) {
          return;
        }

        const index = demoIndexRef.current;

        if (index >= scenario.messages.length) {
          demoPlayingRef.current = false;

          setIsDemoPlaying(false);
          finishSession();

          return;
        }

        const nextMessage = scenario.messages[index];

        demoTimerRef.current = setTimeout(() => {
          if (
            !mountedRef.current ||
            !demoPlayingRef.current
          ) {
            return;
          }

          speakerRef.current = nextMessage.speaker;
          setSpeaker(nextMessage.speaker);

          appendMessage(
            nextMessage.text,
            nextMessage.speaker
          );

          demoIndexRef.current++;

          playNext();
        }, Math.max(100, nextMessage.delay / playbackSpeed));
      };

      playNext();

      return true;
    },
    [
      startSession,
      appendMessage,
      finishSession,
      reportError,
    ]
  );

  const stopDemo = useCallback(() => {
    demoPlayingRef.current = false;

    clearDemoTimer();
    setIsDemoPlaying(false);

    return finishSession();
  }, [clearDemoTimer, finishSession]);

  const reset = useCallback(() => {
    if (sessionRef.current?.status === "ACTIVE") {
      reportError(
        "End the current session before resetting the workspace."
      );

      return false;
    }

    stopRecognition();
    clearDemoTimer();

    sessionRef.current = null;
    messagesRef.current = [];

    demoPlayingRef.current = false;

    setSession(null);
    setMessages([]);
    setInterimText("");
    setDuration(0);
    setError(null);
    setIsPaused(false);
    setIsDemoPlaying(false);

    speakerRef.current = "caller";
    setSpeaker("caller");

    return true;
  }, [
    stopRecognition,
    clearDemoTimer,
    reportError,
  ]);

  useEffect(() => {
    mountedRef.current = true;

    const speechWindow = window as SpeechWindow;

    setIsSupported(
      Boolean(
        speechWindow.SpeechRecognition ||
          speechWindow.webkitSpeechRecognition
      )
    );

    return () => {
      mountedRef.current = false;
      shouldListenRef.current = false;
      demoPlayingRef.current = false;

      if (restartTimerRef.current) {
        clearTimeout(restartTimerRef.current);
      }

      if (demoTimerRef.current) {
        clearTimeout(demoTimerRef.current);
      }

      const recognition = recognitionRef.current;

      if (recognition) {
        recognition.onstart = null;
        recognition.onend = null;
        recognition.onresult = null;
        recognition.onerror = null;

        try {
          recognition.abort();
        } catch {
          // Recognition already stopped.
        }

        recognitionRef.current = null;
      }

      const currentSession = sessionRef.current;

      if (currentSession?.status === "ACTIVE") {
        try {
          sessionRef.current = endSession({
            ...currentSession,
            messages: messagesRef.current,
          });
        } catch {
          // Browser storage may be unavailable.
        }
      }
    };
  }, []);

  useEffect(() => {
    if (!session || session.status !== "ACTIVE") {
      return;
    }

    const startedAt = new Date(
      session.startedAt
    ).getTime();

    const timer = setInterval(() => {
      const elapsed = Math.max(
        0,
        Math.floor((Date.now() - startedAt) / 1000)
      );

      setDuration(elapsed);
    }, 1000);

    return () => clearInterval(timer);
  }, [session?.id, session?.status, session?.startedAt]);

  const isActive = session?.status === "ACTIVE";

  return {
    // Session state
    session,
    messages,
    interimText,
    speaker,
    language,
    duration,
    error,

    // Status
    isActive,
    isListening,
    isPaused,
    isDemoPlaying,
    isSupported,

    // Session controls
    startSession,
    finishSession,
    pause,
    resume,
    reset,

    // Conversation controls
    changeSpeaker,
    changeLanguage,
    addManualMessage,
    editMessage,
    removeMessage,

    // Demonstration controls
    playDemo,
    stopDemo,

    // Error controls
    clearError: () => setError(null),
  };
}

export type TranscriptionController =
  ReturnType<typeof useTranscription>;