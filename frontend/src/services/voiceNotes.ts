// ─── Voice Notes Service (expo-av) ─────────────────
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';

let recording: Audio.Recording | null = null;
let sound: Audio.Sound | null = null;

export async function requestAudioPermissions() {
  const { status } = await Audio.requestPermissionsAsync();
  return status === 'granted';
}

export async function startRecording(): Promise<void> {
  try {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      playsInSilentModeIOS: true,
    });

    const { recording: newRecording } = await Audio.Recording.createAsync(
      Audio.RecordingOptionsPresets.HIGH_QUALITY
    );
    recording = newRecording;
  } catch (err: any) {
    console.error('Error iniciando grabacion:', err.message);
    throw err;
  }
}

export async function stopRecording(): Promise<string | null> {
  if (!recording) return null;
  try {
    await recording.stopAndUnloadAsync();
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
    const uri = recording.getURI();
    recording = null;
    return uri;
  } catch (err: any) {
    console.error('Error deteniendo grabacion:', err.message);
    throw err;
  }
}

export async function playRecording(uri: string): Promise<void> {
  try {
    if (sound) {
      await sound.unloadAsync();
    }
    const { sound: newSound } = await Audio.Sound.createAsync({ uri });
    sound = newSound;
    await sound.playAsync();
  } catch (err: any) {
    console.error('Error reproduciendo:', err.message);
    throw err;
  }
}

export async function stopPlayback(): Promise<void> {
  if (sound) {
    await sound.stopAsync();
    await sound.unloadAsync();
    sound = null;
  }
}

export async function deleteRecording(uri: string): Promise<void> {
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch (err: any) {
    console.error('Error borrando audio:', err.message);
  }
}

export function getRecordingDurationMillis(rec: Audio.Recording): number {
  const status = rec.getStatusAsync ? 0 : 0;
  return status as any || 0;
}
