import { describe, expect, it, vi } from "vitest";

import {
  mapMicrophoneError,
  startAudioRecordingSession,
} from "./microphoneRecorder";

function createFakeStream() {
  const track = { stop: vi.fn() };
  return {
    stream: {
      getTracks: () => [track],
    } as unknown as MediaStream,
    track,
  };
}

function createFakeRecorder() {
  const recorder = {
    state: "inactive" as RecordingState,
    mimeType: "audio/webm",
    ondataavailable: null as ((event: BlobEvent) => void) | null,
    onstop: null as (() => void) | null,
    onerror: null as (() => void) | null,
    start: vi.fn(function (this: { state: RecordingState }) {
      this.state = "recording";
    }),
    stop: vi.fn(function (this: {
      state: RecordingState;
      ondataavailable: ((event: BlobEvent) => void) | null;
      onstop: (() => void) | null;
    }) {
      this.state = "inactive";
      this.ondataavailable?.({
        data: new Blob(["hello-audio"], { type: "audio/webm" }),
      } as BlobEvent);
      this.onstop?.();
    }),
  };

  return recorder as unknown as MediaRecorder;
}

describe("microphoneRecorder", () => {
  it("starts and stops a recording session, creates a blob URL, and stops tracks", async () => {
    const { stream, track } = createFakeStream();
    const recorder = createFakeRecorder();
    let currentTime = 1000;

    const onStart = vi.fn();
    const onComplete = vi.fn();
    const onError = vi.fn();

    const session = await startAudioRecordingSession(
      { onStart, onComplete, onError },
      {
        requestStream: async () => stream,
        createRecorder: () => recorder,
        getSupportedMimeType: () => "audio/webm",
        createObjectUrl: () => "blob:http://localhost/rec-1",
        revokeObjectUrl: vi.fn(),
        now: () => currentTime,
      },
    );

    expect(session).not.toBeNull();
    expect(onStart).toHaveBeenCalledWith(stream);

    currentTime = 1600; // 600ms recording
    session?.stop();

    expect(onError).not.toHaveBeenCalled();
    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        audioUrl: "blob:http://localhost/rec-1",
        durationSeconds: 0.6,
      }),
    );
    expect(track.stop).toHaveBeenCalledTimes(1);
  });

  it("supports re-recording cleanly after a previous recording", async () => {
    const first = createFakeStream();
    const second = createFakeStream();
    let callCount = 0;
    let time = 1000;

    const urls = ["blob:http://localhost/rec-1", "blob:http://localhost/rec-2"];

    const onComplete = vi.fn();
    const onError = vi.fn();

    const s1 = await startAudioRecordingSession(
      { onStart: vi.fn(), onComplete, onError },
      {
        requestStream: async () => (callCount++ === 0 ? first.stream : second.stream),
        createRecorder: () => createFakeRecorder(),
        getSupportedMimeType: () => "audio/webm",
        createObjectUrl: () => urls.shift() ?? "blob:fallback",
        revokeObjectUrl: vi.fn(),
        now: () => time,
      },
    );
    time = 1500;
    s1?.stop();

    const s2 = await startAudioRecordingSession(
      { onStart: vi.fn(), onComplete, onError },
      {
        requestStream: async () => second.stream,
        createRecorder: () => createFakeRecorder(),
        getSupportedMimeType: () => "audio/webm",
        createObjectUrl: () => urls.shift() ?? "blob:fallback",
        revokeObjectUrl: vi.fn(),
        now: () => time,
      },
    );
    time = 2100;
    s2?.stop();

    expect(onError).not.toHaveBeenCalled();
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(first.track.stop).toHaveBeenCalledTimes(1);
    expect(second.track.stop).toHaveBeenCalledTimes(1);
  });

  it("rejects recordings shorter than 0.25 s", async () => {
    const { stream, track } = createFakeStream();
    const recorder = createFakeRecorder();
    let currentTime = 1000;

    const onComplete = vi.fn();
    const onError = vi.fn();

    const session = await startAudioRecordingSession(
      { onStart: vi.fn(), onComplete, onError },
      {
        requestStream: async () => stream,
        createRecorder: () => recorder,
        getSupportedMimeType: () => "audio/webm",
        createObjectUrl: () => "blob:should-not-exist",
        revokeObjectUrl: vi.fn(),
        now: () => currentTime,
      },
    );

    currentTime = 1100; // 100ms -> too short
    session?.stop();

    expect(onComplete).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledWith(expect.stringContaining("too short"));
    expect(track.stop).toHaveBeenCalledTimes(1);
  });

  it("handles permission denied and missing microphone errors clearly", async () => {
    const onDenied = vi.fn();
    await startAudioRecordingSession(
      { onStart: vi.fn(), onComplete: vi.fn(), onError: onDenied },
      {
        requestStream: async () => {
          throw new DOMException("Permission denied", "NotAllowedError");
        },
      },
    );
    expect(onDenied).toHaveBeenCalledWith(
      expect.stringContaining("permission was denied"),
    );

    const onNoMic = vi.fn();
    await startAudioRecordingSession(
      { onStart: vi.fn(), onComplete: vi.fn(), onError: onNoMic },
      {
        requestStream: async () => {
          throw new DOMException("No device", "NotFoundError");
        },
      },
    );
    expect(onNoMic).toHaveBeenCalledWith(
      expect.stringContaining("No microphone was found"),
    );

    expect(
      mapMicrophoneError(new DOMException("Busy", "NotReadableError")),
    ).toContain("busy");
  });

  it("keeps browser audio processing disabled as a preference on constraint fallback", async () => {
    const originalNavigator = globalThis.navigator;
    const getUserMedia = vi.fn()
      .mockRejectedValueOnce(new DOMException("Unsupported", "OverconstrainedError"))
      .mockResolvedValueOnce({} as MediaStream);
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { mediaDevices: { getUserMedia, enumerateDevices: vi.fn(async () => []) } },
    });

    try {
      const { requestMicrophoneStream } = await import("./microphoneRecorder");
      await requestMicrophoneStream();
      expect(getUserMedia).toHaveBeenNthCalledWith(2, {
        audio: {
          echoCancellation: { ideal: false },
          noiseSuppression: { ideal: false },
          autoGainControl: { ideal: false },
        },
      });
    } finally {
      Object.defineProperty(globalThis, "navigator", {
        configurable: true,
        value: originalNavigator,
      });
    }
  });
});
