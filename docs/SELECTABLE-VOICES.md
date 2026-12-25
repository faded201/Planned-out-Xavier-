# Choosing Xavier's voice

People on a paid plan can pick Xavier's own voice, p225, p227 or p228 in the assistant panel and the Xavier chat, play a
sample of each, and see the credits. The choice is kept in the browser under `xavier-voice`.

The picker shows only when `GET /api/voice` says the cloud voice is configured. `/api/voice` then adds `"voice": "p227"`
to the body it sends to `XAVIER_TTS_URL`. The voice server has to know those names. The CosyVoice 3 server in
faded201/Xavier-os (`colab/`) does, but it checks its own key, not a Planned Out sign-in, so the production voice
service still has to check the user's token itself, as `VALEBYTE-MIGRATION.md` describes. A server that ignores `voice`
keeps speaking as Xavier. The Windows server in `server/` ignores it for now.

`public/voices/` is a copy of `voices/` in faded201/Xavier-os. The voices are from the CSTR VCTK Corpus (CC BY 4.0), so
the credits under the list have to stay. To add a voice, add it there first, copy the files here, and add its id to
`lib/voice-choice.ts`.
