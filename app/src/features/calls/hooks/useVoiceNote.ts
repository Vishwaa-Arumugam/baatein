import { VOICE_NOTE_MAX_SECONDS } from "@baatein/contracts";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from "expo-audio";
import { useEffect, useState } from "react";

// Speech doesn't need studio quality: 16 kHz mono is what Saaras works best with, and keeps files small.
const VOICE_NOTE_OPTIONS: RecordingOptions = {
  ...RecordingPresets.HIGH_QUALITY,
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 64000,
};

export type VoiceNoteState = "idle" | "recording" | "recorded";

/** Records one short voice note, stopping by itself at VOICE_NOTE_MAX_SECONDS. */
export function useVoiceNote() {
  const recorder = useAudioRecorder(VOICE_NOTE_OPTIONS);
  const status = useAudioRecorderState(recorder, 250);
  const [uri, setUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const seconds = Math.floor(status.durationMillis / 1000);

  let state: VoiceNoteState = "idle";
  if (uri) state = "recorded";
  if (status.isRecording) state = "recording";

  async function start() {
    setError(null);
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      setError("Baatein needs the microphone to record your note. You can allow it in Settings.");
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    setUri(null);
  }

  async function stop() {
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    setUri(recorder.uri);
  }

  function discard() {
    setUri(null);
  }

  // Stop automatically at the limit.
  const reachedLimit = status.isRecording && seconds >= VOICE_NOTE_MAX_SECONDS;
  useEffect(() => {
    if (reachedLimit) void stop();
  }, [reachedLimit]);

  return { state, seconds, uri, error, start, stop, discard };
}
