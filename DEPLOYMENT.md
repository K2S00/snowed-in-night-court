# Snowed In & Unsupervised — Night Court

This is the **full two-phone Cloudflare Worker project**, not a static-only
website ZIP. It includes a one-phone fallback too. The original deployed
`snowed-in-unsupervised` Worker has not been changed.

## Deploy as a NEW Worker

1. Keep the original Worker as a backup.
2. Extract this archive into its own project folder.
3. With VS Code / Wrangler, from this project's folder:
   ```sh
   npm install
   npx wrangler login
   npm run deploy
   ```
4. The configuration creates a distinct Worker called `snowed-in-night-court`,
   with its own Room Durable Object and Assets binding. Do not use the old
   project's name or copy its production configuration over this one.
5. Open the new Worker URL on both phones. One selects Host and the other Join.

For a phone-only setup, a Git-connected Worker can build this source repository
with `npm install` and deploy via `npx wrangler deploy`. Static ZIP/Pages
Direct Upload by itself does not provision the required Worker, Durable Object,
or optional AI binding. Do not drag this ZIP over the original game. The
Wrangler/Git deployment route is required unless the account's full Worker
deployment tooling is used.

## First: verify sound on BOTH phones

- Turn media volume up; tap **Enable sound** on the game.
- Tap **Test sound & host**. The bundled WAV should play on that device.
- Tap **Test judge voice only** to verify the device's built-in speech
  synthesizer independently.
- Each phone has its own volume, mute, host speech and optional room-tone
  settings. Keep the game tab foregrounded. A new browser session may require
  another tap to unlock audio.
- **Read host aloud** and **Read verdict aloud** are direct-tap fallbacks, in
  case the browser disallows an announcement arriving asynchronously.
- AudioContext effects have bundled WAV alternatives, including the gavel.
- Voice is an original character performed by the phone's text-to-speech
  engine, not a recreation of a celebrity's voice.

## Petty Court

After every question's result, either player may tap **Call Milton Crank**.
Milton is an original, irritable fictional etiquette referee. Each player
files a separate claim, both claims stay private until submitted, and the
game waits. Both hear/read the verdict and may return to the regular result
and continue. Either can dismiss the hearing. Verdicts are for fun only;
they never rewrite recorded scores. The official game result is retained.

The rules-based judge uses the category and recorded result, not a claim of
semantic AI understanding. For a more contextual verdict, both players can
separately opt into the AI-assisted judge. If both check the box and the
Workers AI binding is configured, the Worker sends the game rules, recorded
outcome, and both statements to Cloudflare Workers AI. Use only playful
game-related claims and do not include sensitive information. The Worker
allows at most 12 AI-assisted hearings per room; a failed or unavailable AI
call falls back to the rules-based verdict. No AI call occurs without two
players opting in. The Cloudflare free plan has a daily AI allocation;
paid-plan overages may incur charges. To remove AI entirely, delete the [ai]
section in wrangler.toml. No external API key is required.

## Verification

```sh
npm test
```

All nine game engine smoke tests passed, including two-seat reconnection,
single-device handoffs, saved state, pickup-line scoring, and the new court
state machine. Test coverage includes private submissions, no advancement
during the hearing, both-player acknowledgement, cancellation, and dual
consent for AI. Audio tests verify the direct-gesture handlers, speech request,
fallback media request, and non-silent bundled WAV data.

Actual iPhone Safari audio playback, the live Cloudflare WebSocket route, and
live Workers AI inference have not been tested in this environment. The new
Worker must be deployed and tested on both devices before treating the
upgrade as verified.
