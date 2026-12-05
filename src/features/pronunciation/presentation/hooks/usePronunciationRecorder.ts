import { useCallback, useEffect, useRef, useState } from "react";

import {
  computeNormalizedAudioLevel,
  isRecordingSupported,
  startAudioRecordingSession,
  type ActiveRecordingSession,
} from "../../infrastructure/audio/microphoneRecorder";

export interface UsePronunciationRecorderReturn {
  readonly isSupported: boolean;
  readonly isRecording: boolean;
  readonly recording: Blob | null;
  readonly audioUrl: string | null;
  readonly durationSeconds: number;
  readonly audioLevel: number;
  readonly error: string | null;
  readonly startRecording: () => Promise<void>;
  readonly stopRecording: () => void;
  readonly clearRecording: () => void;
}

export function usePronunciationRecorder(): UsePronunciationRecorderReturn {
  const isSupported = isRecordingSupported();

  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const sessionRef = useRef<ActiveRecordingSession | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const startedAtRef = useRef<number>(0);

  const meterContextRef = useRef<AudioContext | null>(null);
  const meterFrameRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);

  const stopMeter = useCallback(() => {
    if (
      meterFrameRef.current !== null &&
      typeof cancelAnimationFrame === "function"
    ) {
      cancelAnimationFrame(meterFrameRef.current);
      meterFrameRef.current = null;
    }

    if (timerIntervalRef.current !== null && typeof window !== "undefined") {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    const context = meterContextRef.current;
    meterContextRef.current = null;

    if (context && context.state !== "closed") {
      void context.close().catch(() => {});
    }

    setAudioLevel(0);
  }, []);

  const startMeter = useCallback((stream: MediaStream) => {
    startedAtRef.current = Date.now();

    if (typeof window !== "undefined") {
      timerIntervalRef.current = window.setInterval(() => {
        setDurationSeconds((Date.now() - startedAtRef.current) / 1000);
      }, 100);
    }

    if (
      typeof AudioContext === "undefined" ||
      typeof requestAnimationFrame !== "function"
    ) {
      return;
    }

    try {
      const context = new AudioContext();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const buffer = new Uint8Array(analyser.fftSize);
      meterContextRef.current = context;

      const update = () => {
        if (meterContextRef.current !== context) {
          return;
        }
        analyser.getByteTimeDomainData(buffer);
        setAudioLevel(computeNormalizedAudioLevel(buffer));
        meterFrameRef.current = requestAnimationFrame(update);
      };

      meterFrameRef.current = requestAnimationFrame(update);
    } catch {
      // Live audio level meter is optional; recording still works without it.
    }
  }, []);

  const clearRecording = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }

    setRecording(null);
    setAudioUrl(null);
    setDurationSeconds(0);
    setError(null);
  }, []);

  const stopRecording = useCallback(() => {
    sessionRef.current?.stop();
  }, []);

  const startRecording = useCallback(async () => {
    if (sessionRef.current !== null) {
      return;
    }

    setError(null);
    clearRecording();

    if (!isRecordingSupported()) {
      setError("Audio recording is not supported in this browser.");
      return;
    }

    const session = await startAudioRecordingSession({
      onStart: (stream) => {
        setIsRecording(true);
        startMeter(stream);
      },
      onComplete: ({ blob, audioUrl: nextUrl, durationSeconds: seconds }) => {
        sessionRef.current = null;
        stopMeter();
        audioUrlRef.current = nextUrl;
        setDurationSeconds(seconds);
        setRecording(blob);
        setAudioUrl(nextUrl);
        setIsRecording(false);
      },
      onError: (message) => {
        sessionRef.current = null;
        stopMeter();
        setDurationSeconds(0);
        setIsRecording(false);
        setError(message);
      },
    });

    if (session) {
      sessionRef.current = session;
    }
  }, [clearRecording, startMeter, stopMeter]);

  useEffect(() => {
    return () => {
      sessionRef.current?.abort();
      sessionRef.current = null;
      stopMeter();

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, [stopMeter]);

  return {
    isSupported,
    isRecording,
    recording,
    audioUrl,
    durationSeconds,
    audioLevel,
    error,
    startRecording,
    stopRecording,
    clearRecording,
  };
}
