export const MINIMUM_RECORDING_DURATION_MS = 250;

const PREFERRED_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
  "audio/ogg",
] as const;

export interface RecordingSessionCallbacks {
  readonly onStart: (stream: MediaStream) => void;
  readonly onComplete: (result: {
    readonly blob: Blob;
    readonly audioUrl: string;
    readonly durationSeconds: number;
  }) => void;
  readonly onError: (message: string) => void;
}

export interface ActiveRecordingSession {
  readonly stop: () => void;
  readonly abort: () => void;
}

export interface RecordingEnvironment {
  readonly requestStream: () => Promise<MediaStream>;
  readonly createRecorder: (
    stream: MediaStream,
    mimeType?: string,
  ) => MediaRecorder;
  readonly getSupportedMimeType: () => string | undefined;
  readonly createObjectUrl: (blob: Blob) => string;
  readonly revokeObjectUrl: (url: string) => void;
  readonly now: () => number;
}

export function isRecordingSupported(): boolean {
  return (
    typeof navigator !== "undefined" &&
    typeof navigator.mediaDevices?.getUserMedia === "function" &&
    typeof MediaRecorder !== "undefined"
  );
}

export function getSupportedAudioMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") {
    return undefined;
  }

  return PREFERRED_MIME_TYPES.find((mimeType) =>
    MediaRecorder.isTypeSupported(mimeType),
  );
}

export async function ensureMicrophoneAvailable(): Promise<void> {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.mediaDevices?.enumerateDevices !== "function"
  ) {
    return;
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    if (
      devices.length > 0 &&
      !devices.some((device) => device.kind === "audioinput")
    ) {
      throw new DOMException("No audio input device found.", "NotFoundError");
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "NotFoundError") {
      throw error;
    }
  }
}

export async function requestMicrophoneStream(): Promise<MediaStream> {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.mediaDevices?.getUserMedia !== "function"
  ) {
    throw new Error("Microphone access is not supported in this browser.");
  }

  await ensureMicrophoneAvailable();

  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "OverconstrainedError") {
      // Best-effort fallback preserves the requested low-processing behavior
      // without requiring browsers to support each constraint exactly.
      return navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: { ideal: false },
          noiseSuppression: { ideal: false },
          autoGainControl: { ideal: false },
        },
      });
    }
    throw error;
  }
}

export function mapMicrophoneError(caughtError: unknown): string {
  if (caughtError instanceof DOMException) {
    switch (caughtError.name) {
      case "NotAllowedError":
      case "PermissionDeniedError":
        return "Microphone permission was denied. Allow microphone access in your browser settings and try again.";
      case "NotFoundError":
      case "DevicesNotFoundError":
        return "No microphone was found. Connect a microphone and try again.";
      case "NotReadableError":
      case "TrackStartError":
      case "AbortError":
        return "The microphone is busy or unavailable in another application.";
      case "SecurityError":
        return "Microphone access requires a secure (HTTPS) connection.";
      case "OverconstrainedError":
        return "The microphone does not support the requested audio settings.";
      default:
        return caughtError.message || "Could not access the microphone.";
    }
  }

  if (caughtError instanceof Error && caughtError.message.trim()) {
    return caughtError.message;
  }

  return "Could not start audio recording.";
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) {
    return;
  }

  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export function computeNormalizedAudioLevel(
  timeDomainData: Uint8Array<ArrayBuffer>,
): number {
  if (timeDomainData.length === 0) {
    return 0;
  }

  let sumSquares = 0;

  for (let index = 0; index < timeDomainData.length; index += 1) {
    const sample = ((timeDomainData[index] ?? 128) - 128) / 128;
    sumSquares += sample * sample;
  }

  const rms = Math.sqrt(sumSquares / timeDomainData.length);

  return Math.max(0, Math.min(1, rms * 3.2));
}

const DEFAULT_ENVIRONMENT: RecordingEnvironment = {
  requestStream: requestMicrophoneStream,
  createRecorder: (stream, mimeType) =>
    mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream),
  getSupportedMimeType: getSupportedAudioMimeType,
  createObjectUrl: (blob) => URL.createObjectURL(blob),
  revokeObjectUrl: (url) => URL.revokeObjectURL(url),
  now: () => Date.now(),
};

export async function startAudioRecordingSession(
  callbacks: RecordingSessionCallbacks,
  env: Partial<RecordingEnvironment> = {},
): Promise<ActiveRecordingSession | null> {
  const resolvedEnv: RecordingEnvironment = { ...DEFAULT_ENVIRONMENT, ...env };

  let stream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let chunks: Blob[] = [];
  let startedAtMs = 0;
  let aborted = false;

  try {
    stream = await resolvedEnv.requestStream();
    const mimeType = resolvedEnv.getSupportedMimeType();
    recorder = resolvedEnv.createRecorder(stream, mimeType);

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onstop = () => {
      const currentStream = stream;
      const currentRecorder = recorder;
      const elapsedMs = resolvedEnv.now() - startedAtMs;
      const blob = new Blob(chunks, {
        type: currentRecorder?.mimeType || mimeType || "audio/webm",
      });

      chunks = [];
      recorder = null;
      stream = null;
      stopMediaStream(currentStream);

      if (aborted) {
        return;
      }

      if (blob.size === 0) {
        callbacks.onError("The recording is empty. Please try again.");
        return;
      }

      if (elapsedMs < MINIMUM_RECORDING_DURATION_MS) {
        callbacks.onError(
          "The recording is too short (under 0.25 s). Speak clearly and try again.",
        );
        return;
      }

      const audioUrl = resolvedEnv.createObjectUrl(blob);
      callbacks.onComplete({
        blob,
        audioUrl,
        durationSeconds: Math.max(0, elapsedMs / 1000),
      });
    };

    recorder.onerror = () => {
      const currentStream = stream;
      chunks = [];
      recorder = null;
      stream = null;
      stopMediaStream(currentStream);

      if (!aborted) {
        callbacks.onError("An error occurred while recording audio.");
      }
    };

    startedAtMs = resolvedEnv.now();
    recorder.start();
    callbacks.onStart(stream);

    return {
      stop: () => {
        if (recorder && recorder.state !== "inactive") {
          recorder.stop();
        }
      },
      abort: () => {
        aborted = true;
        if (recorder) {
          recorder.onstop = null;
          recorder.onerror = null;
          recorder.ondataavailable = null;
          if (recorder.state !== "inactive") {
            recorder.stop();
          }
        }
        chunks = [];
        recorder = null;
        stopMediaStream(stream);
        stream = null;
      },
    };
  } catch (caughtError) {
    stopMediaStream(stream);
    chunks = [];
    recorder = null;
    stream = null;
    callbacks.onError(mapMicrophoneError(caughtError));
    return null;
  }
}
