export interface SpeechSynthesisLike {
  speaking: boolean;
  pending: boolean;
  paused: boolean;
  getVoices: () => SpeechSynthesisVoice[];
  speak: (utterance: SpeechSynthesisUtterance) => void;
  pause: () => void;
  resume: () => void;
  cancel: () => void;
}

export interface UtteranceCallbacks {
  readonly onStart: () => void;
  readonly onPause: () => void;
  readonly onResume: () => void;
  readonly onEnd: () => void;
  readonly onError: (errorCode: string) => void;
}

export function findChineseVoice(
  speech: Pick<SpeechSynthesisLike, "getVoices">,
): SpeechSynthesisVoice | undefined {
  return speech.getVoices().find((voice) => /^zh([-_]|$)/i.test(voice.lang));
}

export function toggleOrSpeakChineseUtterance(
  speech: SpeechSynthesisLike | undefined,
  UtteranceCtor: typeof SpeechSynthesisUtterance | undefined,
  currentUtterance: SpeechSynthesisUtterance | null,
  text: string,
  callbacks: UtteranceCallbacks,
): SpeechSynthesisUtterance | null {
  if (!speech || !UtteranceCtor) {
    callbacks.onError("not-supported");
    return null;
  }

  if (currentUtterance && (speech.speaking || speech.pending)) {
    if (speech.paused) {
      speech.resume();
    } else {
      speech.pause();
    }

    return currentUtterance;
  }

  speech.cancel();

  const utterance = new UtteranceCtor(text);
  utterance.lang = "zh-CN";
  utterance.rate = 0.8;

  const chineseVoice = findChineseVoice(speech);
  if (chineseVoice) {
    utterance.voice = chineseVoice;
  }

  utterance.onstart = callbacks.onStart;
  utterance.onpause = callbacks.onPause;
  utterance.onresume = callbacks.onResume;
  utterance.onend = callbacks.onEnd;
  utterance.onerror = (event) => {
    callbacks.onError(event.error);
  };

  speech.speak(utterance);
  return utterance;
}
