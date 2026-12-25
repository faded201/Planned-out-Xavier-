'use client';

import { useEffect, useState, type DetailedHTMLProps, type HTMLAttributes } from 'react';
import { XAVIER_VOICE_KEY } from '@/lib/voice-choice';

type PickerProps = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  src: string; 'storage-key': string; 'own-label': string; heading: string;
};
declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX { interface IntrinsicElements { 'voice-picker': PickerProps } }
}

/** Lets people pick Xavier's voice. Shows only when the cloud voice is connected, since the choice does nothing without it. */
export function XavierVoicePicker() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch('/api/voice', { cache: 'no-store' });
        if (!response.ok || !(await response.json())?.configured) return;
        // The picker is a plain file shared by all the apps, so it is loaded from public/ and not bundled.
        const file = '/voices/voice-picker.js';
        await import(/* webpackIgnore: true */ file);
        if (active) setReady(true);
      } catch { /* the app keeps Xavier's own voice */ }
    })();
    return () => { active = false; };
  }, []);

  if (!ready) return null;
  return (
    <details className="xavier-voice-picker" style={{ padding: '8px 12px' }}>
      <summary style={{ cursor: 'pointer', padding: '8px 0' }}>Choose Xavier&apos;s voice</summary>
      <voice-picker src="/voices/voices.json" storage-key={XAVIER_VOICE_KEY} own-label="Xavier's own voice" heading="Voice" />
    </details>
  );
}
