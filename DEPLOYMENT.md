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


## Approved Milton voice (2.0.1)

The approved Artlist angry audition is bundled at public/audio/milton-angry.mp3.
Enable sound on both devices. Calling Petty Court plays this recording once
per hearing on each audio-enabled device. Replay Milton and the recording
test in Sound settings play the same clip. Muting or disabling voices stops
it. The browser's speech system still reads dynamic verdicts and other
unscripted lines; no paid voice API is connected, and no additional voice
generation is performed during gameplay.

## Milton court dialogue (2.0.2)
Seven additional pre-recorded Artlist voice lines are included. Court openings
alternate between the original angry audition and a second complaint. If neither
player has filed when the opening ends, Milton explains how to state a case.
When the first player submits, a waiting line plays. The rules-based timing,
etiquette and ambiguity findings have matching recorded reactions. The full
verdict remains visible, and Read verdict aloud still reads the full text.
Other verdicts (including AI-assisted results and official-record disputes)
use device speech. The final court dismissal has a recorded closing line.
No AI generation calls are made during playback.

## Ruling accuracy (2.0.3)
The rules engine supplies the actual finding category. Voice reactions are
chosen only for the matching completed rules-based verdict. The ambiguity
recording is played only when exactly one player won and the sole ambiguity
challenger lost; otherwise the exact ruling is read by device speech.
Missing recordings, old sessions, other findings and AI-assisted verdicts
also fall back to reading the exact ruling. A separate reaction replay is
available for matched recordings. The verdict text always remains authoritative.
All 36 ordered claim-category combinations are tested.

## Underwhelming Gentleman (2.0.4)
Sixteen approved Bradford Eleven v4 recordings cover introductions, successful
rounds, unsuccessful rounds, ten-second warnings, booed prompts, wheel events,
winners and tied matches. Host selection is respected; Milton retains his own
ruling-specific voice. Passing a round is never treated as an incorrect answer.
The sharper factual wrong-answer joke only plays on suitable question games.
Timer warnings are skipped for Quick Draw, clue handoffs, locked, paused or
submitted turns; no timer warnings are generated during play. The engine
confirms boo events and publishes them to both devices. Recorded reactions
supplement exact on-screen rules and scores; use Read host aloud for exact
dynamic text. Sound settings include a British host voice test. All audio is
bundled; no runtime Artlist calls or charges. Native iPhone playback remains
unverified.

## Dialogue context audit (2.0.5)
Host wrong-answer clips require a question-based game and two submitted
answers, with neither player successful. Passes, timeouts, laugh ties,
reflex failures and personal challenges do not receive wrong-answer insults.
Ten-second dialogue is limited to genuine answer timers; it does not interrupt
reflex, laugh, personal, clue-memorization or bluff-speaker turns. The original
angry Milton counting joke is restricted to unsuccessful completed number
rounds, and remains available in the recording test. Other hearings use the
generic opening. Exact dynamic rulings and game instructions remain available
via the read-aloud controls. No newly generated recordings or credit costs.

## Sir Absolutely Not recorded voice (2.0.6)

Sixteen original Frederick Surrey recordings (Eleven v4, British, stability 30%).
Both recorded hosts now share the same outcome guards with independent variant
rotation. Sir Absolutely Not only reacts to real game events, including genuine
ten-second answer timers and confirmed boo events. Court dialogue remains
Milton's responsibility; the exact displayed rules, scores and rulings are
unchanged. Sound settings contain a dedicated voice test for each recorded host.
The clips are bundled locally, with no per-play Artlist charges.


## Professor Bureaucracy recorded voice (2.0.7)

Sixteen approved original synthetic ElevenLabs v4 recordings are bundled in
public/audio/professor-*.mp3. Professor uses the shared event guards; his
knowledge-specific win reactions are limited to completed question games.
Sound settings include a Professor voice test. Milton continues to handle
court, and all exact dynamic instructions and scores remain authoritative.
No additional generation or provider calls occur during playback.


## Recorded voices only, including Petty Commissioner (2.0.8)

The generic device-synthesized voice and exact-text read-aloud controls are
removed entirely. Enable sound and Test sound effects play a chime; the four
recorded hosts play contextual bundled dialogue. The Petty Commissioner uses
sixteen original stock-voice recordings for the same eight event families as
the others. Calling Milton always uses an approved opening recording; waiting,
matched verdicts and closing have their own recordings. Dynamic questions and
unmatched rulings stay on-screen rather than using inaccurate or synthetic
audio. No generation requests or credits are used during play. The optional
unrecorded Menace remains text and effects only.


## Chaotic Petty Court and host selection (2.0.9)

Choose one of four recorded hosts directly from the lobby; selecting a host
plays their introduction and selects them for the match. Sound settings are
volume and mute controls, not a soundboard. Milton is independent of the chosen
host and speaks when either player calls court after a round.

The court randomly favors one player in 80% of completed hearings. The favored
player receives 1–3 points and the other may be fined 1–2 points. Remaining
cases: 10% both fined, 5% both awarded a point, 5% dismissed. Scores stay
nonnegative; actual adjustments apply once and update the winner. Court
verdicts cannot be canceled or rerolled after they have been issued. Existing
Milton recordings supply reactions, while the exact verdict and score changes
are displayed. AI-assisted hearings are removed; no inference binding or
runtime speech is used. One hearing per completed round, as before.

## Background audio cleanup (2.0.10)

Removed the continuous 98 Hz room-tone oscillator and its preference, including
legacy saved settings. Only recorded dialogue and short event sound effects remain.

## Less repetitive host dialogue (2.0.11)

Host selection and startup rotate the two available introductions rather than
always playing the first recording. Last-used variants persist across reloads.
Host selection counts as the introduction for the match; starting the match
does not repeat it or cut it off. A player who has not heard an introduction
hears one on the opening round, never on later rounds. Other recorded event
dialogue remains contextual. No new recordings or credits
are used.

## Player names (2.0.12)

New lobbies start with empty name fields in single-device, host, and join modes.
Players must supply nonblank names before starting or joining a game.
Existing matches and local rematches retain the players’ entered names.

## Milton court recordings by outcome (2.1.0)

Twenty additional Milton recordings are matched to what actually happens:

| Moment | Recordings |
|---|---|
| Court opens | 001, 003, court_open_02 (milton-angry after a failed counting round) |
| Asking for statements | 006, court_plea_01 |
| Waiting for the second statement | 011, court_wait_01; 007 only when Player One is still to file |
| Complaint: ambiguous answer | 013, 015 |
| Complaint: timing, in Quick Draw only | 019 |
| Complaint: unclear rules | 023 |
| Complaint: fishing for answers | 012 |
| Complaint: deliberate distraction | 024 |
| Complaint: snack crimes | 027 |
| Verdict: favor | one of 029 and 033 if a point was really deducted; otherwise one of 029 and court_close_01 |
| Verdict: both fined | one of 030 and 033; always 030 if neither player had points to lose |
| Verdict: bonus | 035 |
| Verdict: dismissed | 032 |
| Court adjourns | 038, 039; always 040 if 001 opened that hearing |
| Hearing withdrawn | 039, court_close_01 |

Each row plays **one** recording, not all of them. A hearing has at most one
opening, one request for statements, one waiting line, one complaint reaction,
one ruling and one closing. The written verdict always names the winner and the
exact points, so a penalty line may stand in for the spoken ruling.

Three grounds of objection were added so 012, 024 and 027 have a real trigger.
Scoring and verdict probabilities are unchanged. Complaint reactions play before
the ruling and respond to what a player claimed, not to a finding of fact.

The engine picks every recording once and stores it in the shared game state, so
both phones match after a reload, reconnect or missed update. The last pick of
each kind is kept between hearings to avoid immediate repeats.

**Sock callback policy:** the closing follows the opening that was *chosen*, not
what each phone managed to play. A phone that was muted during the opening may
hear the callback without its setup. Matching phones take priority.

Audio never gates play. A missing or broken file falls back to an older recording.
A recording that makes no progress for five seconds is abandoned and the next
line plays. Stopped recordings cannot trigger anything later.

**Merging to main deploys to the live game automatically** through Cloudflare's
Git integration, which does not run the tests first. Run `npm test` before merging.
