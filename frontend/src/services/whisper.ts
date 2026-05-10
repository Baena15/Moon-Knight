// ─── Whisper Transcription Service (OpenAI API) ─────────────────
// MVP: Usa OpenAI Whisper API. Para producción, migrar a whisper.cpp on-device.

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY || '';

export async function transcribeAudio(uri: string): Promise<string> {
  if (!OPENAI_API_KEY) {
    throw new Error('No hay API key de OpenAI configurada. Añade EXPO_PUBLIC_OPENAI_API_KEY al .env');
  }

  const formData = new FormData();
  formData.append('file', {
    uri,
    type: 'audio/m4a',
    name: 'recording.m4a',
  } as any);
  formData.append('model', 'whisper-1');
  formData.append('language', 'es');
  formData.append('response_format', 'json');

  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Error Whisper: ${res.status}`);
  }

  const data = await res.json();
  return data.text || '';
}
