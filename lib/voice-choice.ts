// The voices people can pick for Xavier, by the voice server's names. Keep in step with public/voices/voices.json.
export const XAVIER_VOICES = ['p225', 'p227', 'p228'] as const;
export const XAVIER_VOICE_KEY = 'xavier-voice';

export function isXavierVoice(value: unknown): value is string {
  return typeof value === 'string' && (XAVIER_VOICES as readonly string[]).includes(value);
}

/** The picked voice as part of a voice request. Empty when Xavier's own voice is picked, so nothing extra is sent. */
export function pickedVoice(): { voice?: string } {
  try {
    const saved = window.localStorage.getItem(XAVIER_VOICE_KEY);
    return isXavierVoice(saved) ? { voice: saved } : {};
  } catch { return {}; }
}
