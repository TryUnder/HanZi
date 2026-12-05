import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

import { toggleOrSpeakChineseUtterance } from "../utils/audioPlaybackController";

interface UsePronunciationOptions {
  audioUrl: string | null;
  text: string;
}

interface UsePronunciationReturn {
  audioRef: RefObject<HTMLAudioElement | null>;
  isPlaying: boolean;
  error: string | null;
  play: () => Promise<void>;
}

export function usePronunciation({
  audioUrl,
  text,
}: UsePronunciationOptions): UsePronunciationReturn {
  const audioRef = useRef<HTMLAudioElement>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioUnavailableRef = useRef(false);
  const pendingPlayFallbackRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const speakWithSynthesis = useCallback(() => {
    const speech =
      typeof window !== "undefined" && "speechSynthesis" in window
        ? window.speechSynthesis
        : undefined;
    const UtteranceCtor =
      typeof SpeechSynthesisUtterance !== "undefined"
        ? SpeechSynthesisUtterance
        : undefined;

    utteranceRef.current = toggleOrSpeakChineseUtterance(
      speech,
      UtteranceCtor,
      utteranceRef.current,
      text,
      {
        onStart: () => {
          setIsPlaying(true);
          setError(null);
        },
        onPause: () => {
          setIsPlaying(false);
        },
        onResume: () => {
          setIsPlaying(true);
        },
        onEnd: () => {
          setIsPlaying(false);
          utteranceRef.current = null;
        },
        onError: (errorCode) => {
          setIsPlaying(false);
          utteranceRef.current = null;

          if (errorCode === "not-supported") {
            setError("Speech synthesis is not supported in this browser.");
            return;
          }

          if (errorCode !== "canceled" && errorCode !== "interrupted") {
            setError(
              "Speech playback failed. Check your browser's Chinese voice settings.",
            );
          }
        },
      },
    );
  }, [text]);

  const play = useCallback(async (): Promise<void> => {
    setError(null);

    if (audioUrl && !audioUnavailableRef.current) {
      const audio = audioRef.current;

      if (!audio) {
        speakWithSynthesis();
        return;
      }

      if (
        utteranceRef.current &&
        typeof window !== "undefined" &&
        "speechSynthesis" in window
      ) {
        window.speechSynthesis.cancel();
        utteranceRef.current = null;
      }

      if (!audio.paused) {
        pendingPlayFallbackRef.current = false;
        audio.pause();
        return;
      }

      pendingPlayFallbackRef.current = true;

      try {
        if (audio.ended) {
          audio.currentTime = 0;
        }

        await audio.play();
        pendingPlayFallbackRef.current = false;
      } catch {
        pendingPlayFallbackRef.current = false;
        audioUnavailableRef.current = true;
        setIsPlaying(false);
        speakWithSynthesis();
      }

      return;
    }

    speakWithSynthesis();
  }, [audioUrl, speakWithSynthesis]);

  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    const handlePlay = () => {
      pendingPlayFallbackRef.current = false;
      setIsPlaying(true);
      setError(null);
    };

    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      pendingPlayFallbackRef.current = false;
      setIsPlaying(false);
    };

    const handleError = () => {
      setIsPlaying(false);
      audioUnavailableRef.current = true;

      if (pendingPlayFallbackRef.current) {
        pendingPlayFallbackRef.current = false;
        speakWithSynthesis();
      }
    };

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
    };
  }, [speakWithSynthesis]);

  useEffect(() => {
    const audio = audioRef.current;

    audioUnavailableRef.current = false;
    pendingPlayFallbackRef.current = false;
    audio?.pause();

    if (audio) {
      audio.currentTime = 0;
    }

    if (
      utteranceRef.current &&
      typeof window !== "undefined" &&
      "speechSynthesis" in window
    ) {
      window.speechSynthesis.cancel();
      utteranceRef.current = null;
    }
  }, [audioUrl, text]);

  useEffect(() => {
    const audio = audioRef.current;

    return () => {
      pendingPlayFallbackRef.current = false;
      audio?.pause();

      if (
        utteranceRef.current &&
        typeof window !== "undefined" &&
        "speechSynthesis" in window
      ) {
        window.speechSynthesis.cancel();
        utteranceRef.current = null;
      }
    };
  }, []);

  return {
    audioRef,
    isPlaying,
    error,
    play,
  };
}
