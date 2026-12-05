import { useCallback, useEffect, useRef, useState } from "react";

import {
  isRecordingSupported,
  startAudioRecordingSession,
  type ActiveRecordingSession,
} from "../../pronunciation/infrastructure/audio/microphoneRecorder";

interface UseMicrophoneReturn {
  isRecording: boolean;
  audioUrl: string | null;
  error: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  clearRecording: () => void;
}

export function useMicrophone(): UseMicrophoneReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sessionRef = useRef<ActiveRecordingSession | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const clearRecording = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }

    setAudioUrl(null);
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
      onStart: () => {
        setIsRecording(true);
      },
      onComplete: ({ audioUrl: nextUrl }) => {
        sessionRef.current = null;
        audioUrlRef.current = nextUrl;
        setAudioUrl(nextUrl);
        setIsRecording(false);
      },
      onError: (message) => {
        sessionRef.current = null;
        setIsRecording(false);
        setError(message);
      },
    });

    if (session) {
      sessionRef.current = session;
    }
  }, [clearRecording]);

  useEffect(() => {
    return () => {
      sessionRef.current?.abort();
      sessionRef.current = null;

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  return {
    isRecording,
    audioUrl,
    error,
    startRecording,
    stopRecording,
    clearRecording,
  };
}
