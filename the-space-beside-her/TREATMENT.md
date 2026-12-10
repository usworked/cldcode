# The Space Beside Her — treatment

Tilt-Shift Miniature · 1920×1080 · 24 fps · ~121 s · no dialogue, no narration, no on-screen text.
Everything is told by action, face and sound. Four separate audio stems: music, ambience, vocal (wordless: breath, hum, cough, gasp, sob, the distant call), sfx.

## Brief, as decided

- Style: Tilt-Shift Miniature (`styles/tilt-shift/STYLE.md`, kept whole).
- Topic: a young Muslim boy, his mother, and his struggle to keep the five daily prayers. Suspenseful hook, rising intensity, tragic ending, wisdom carried by the plot, not by words.
- **No voice, no subtitles, no titles**: the voice, speech-check, subtitle and title steps are dropped. The "vocal" stem holds only wordless human sound (breathing, a hummed lullaby, a cough, gasps, a sob) and the distant call from the minaret, sung as a wordless melisma so no text is spoken or sung.
- No user material: everything is built in code. English is the working language (nothing is read on screen).
- Per-shot / per-scene rendering is a build option (`sh build.sh --shot I13`, `sh build.sh --scene maghrib`).

## 1. Three candidate structures

1. **One day, five calls, with a flash-forward cold open.** The night's ending is shown first, in fragments; then the day runs from dawn to night, one chapter per prayer, each a variation of the same ritual. An epilogue on the next dawn. The five calls give the film a built-in metronome and a countdown the audience feels without being told.
2. **The shadow clock.** One locked top-down vantage on the family roof for the whole day; the minaret's shadow sweeps across it like a clock hand, and everything happens in that frame with cutaways. Pure and hypnotic, but it starves the montage the film wants and keeps the boy's world off screen.
3. **Reverse chronology.** From the discovery back to the morning, ending on the mother waking him. Strong irony, but it ends on a warm image: the ending would not be tragic.

**Chosen: 1, with the shadow clock of 2 folded in as a recurring insert.** It holds the suspense (the hook is a question the whole day answers), lets each prayer repeat with variation (the engine of the build-up), and ends in the next dawn where the tragedy and the grace sit in the same frame.

**The medium's idea, which is the film's wisdom**: in this style time-lapse makes the world a toy. The boy lives in time-lapse: play, football, kites — jittery, stepped, fast-forward. His mother's prayers are the only moments that run in **real time**, smooth and silky. In one Dhuhr frame the two clocks share the screen: she prays at ×1 while he bobs through his prayer at ×4. When he finds her, the whole world drops to ×1 and never speeds up again. In the epilogue, he prays at ×1 while the town still stutters around him, and in the last shot the lens un-tilts: the toy town becomes a real place. Prayer is where time becomes real.

**Motifs (setup → payoff)**

| Motif | Setup | Payoff |
|---|---|---|
| The green mat | She unrolls his small green mat beside her red one, every prayer; it stays empty | He finally kneels on it, beside her, when it is too late. Epilogue: he stands on it and leaves *her* red mat empty beside him (bookend of the first empty mat) |
| The raised finger | Dhuhr: from the football lot he raises one finger at her — "one minute" | Epilogue: the same finger raised in the tashahhud of his prayer, lit by the first sun (match cut) |
| The tasbih | Asr: its string is frayed; she ties a knot | Isha: he grabs her wrist, the knot gives, 33 beads scatter (the hook) · Epilogue: re-strung, shorter, under his thumb |
| The wave | At each call she waves from the parapet to call him | Isha: he looks home for the wave; the parapet is empty, the bulb swings |
| Her hand to her chest | A cough at Fajr, a wince at Dhuhr, a pill hidden in her sleeve, a cough at Asr | Never explained in words; the audience sees what he does not |
| The shadow clock | The minaret's shadow sweeps the rooftops; a stick's shadow grows to its own length (the true sign of Asr) | Epilogue: the shadow starts again from the dawn side |

She dies in prostration, the posture tradition calls the nearest a person comes to God: tragic for him, peaceful for her. The film never says it; the last frame of her is calm.

## 2. Logline and arc

A boy who treats every call to prayer as an interruption learns, on the night his mother does not rise from her prostration, that the space she kept for him beside her was never about the mat.

- **Setup** (Fajr, Dhuhr): the day as a toy; her patient ritual in real time; his "one minute".
- **Turn** (Asr, Maghrib): the frayed string, the snapped kite string, the chase; cross-cut: each step he takes after the kite, she takes one step deeper into prayer.
- **Ending** (Isha, epilogue): the empty parapet, the run home, the drop to real time, the beads; at dawn he wakes before the alarm.

## 3. Benchmarks (grammar only)

| Work | Learn | Do not take |
|---|---|---|
| Tilt-shift time-lapse photography, e.g. Sam O'Hare, *The Sandpit* | high vantage, the sharp band, stepped time-lapse, cloud and shadow sweeps | places, shots, music |
| The "ritual montage" grammar of fast insert editing (tap · water · hands · face), as in late-90s American indie cinema | a repeated ritual told in 3–6-frame inserts, each with one percussive sound; changing its rhythm changes the character | any subject matter, shots, sounds |
| Wordless lifetime montages in animated features | repetition with variation; illness shown only by hidden small gestures | characters, music, shots |
| Iranian children's cinema of the 1990s (alleys, rooftops, a child running an errand) | the child's eye level, tenderness, the long run through alleys at the climax | story, places, characters |

## 4. Shot list

Framings: W wide (high oblique, ~45–55°), TD top-down, M medium at actor height with blurred foreground, CU close-up, ECU, INS insert (macro detail). Time-lapse shots are stepped (8 Hz = every 3 frames, on the 16th-note grid; 4 Hz in the frantic wudu); ×1 shots are smooth every frame. Camera always moves smoothly.

### HOOK — night, ×1 (0.0–8.0)

| # | t | Fr | Shot / camera | Why |
|---|---|---|---|---|
| H0 | 0.00–0.40 | — | black, a heartbeat | silence first |
| H1 | 0.40–1.20 | INS | wooden beads raining onto night tiles, bouncing, tight band, slight drift | the question in one image |
| H2 | 1.20–2.40 | TD | night town far below, one lit roof in the band; slow push | where; the smallness |
| H3 | 2.40–2.80 | INS | bare feet slapping stone, low lateral track (stepped 12 Hz: the run is the only night footage in time-lapse, so the drop to ×1 at 84.5 still lands) | someone running |
| H4 | 2.80–3.30 | CU | the boy's face, terrified, panting, lamp light flicking over him; handheld drift | who, and dread |
| H5 | 3.30–3.60 | INS | a crumpled red kite in his fist, tail whipping | an object to remember |
| H6 | 3.60–4.00 | M | low: blue door banging open, light spilling | arrival |
| H7 | 4.00–6.00 | W | the roof: a still figure prostrate on a red mat, an empty green mat beside her; the boy stops at the stairs; slow push | the image the day must explain |
| H8 | 6.00–6.40 | INS | the green mat's corner lifting in the breeze | the empty place |
| H9 | 6.40–6.90 | ECU | his eyes widen, a tear forms | the emotion, unexplained |
| H10 | 6.90–7.30 | INS | a snapped string end, one bead sliding off | suspense, not answer |
| H11 | 7.30–8.00 | — | black; a low boom, then silence | the breath before the day |

### FAJR — dawn (8.0–24.0)

| # | t | Fr | Shot / camera | Why |
|---|---|---|---|---|
| F1 | 8.00–10.00 | W | blue dawn over the model town, time-lapse: lights blinking off, tiny figures flowing to the mosque; band on the minaret; slow slide | the place; the first call |
| F2 | 10.00–10.50 | INS | wind-up alarm clock rattling; her hand stops it | the day's first cut |
| F3 | 10.50–11.00 | CU | the mother's eyes open, calm | meet her: unhurried |
| F4–F7 | 11.00–12.25 | INS | wudu montage, ×1 silky, 0.25–0.5 s each: tap turned · water over cupped hands · forearm · wet feet on stone | the ritual, done with care |
| F8 | 12.25–14.00 | M | roof bed under a mosquito net, foreground water jug blurred; she shakes him gently; he drags the blanket over his head twice | the struggle, comic first |
| F9 | 14.00–14.50 | CU | his scrunched face under the blanket | the "no" |
| F10 | 14.50–15.50 | INS/TD | her hands unroll the red mat, then the small green one beside it | the motif is laid down |
| F11 | 15.50–18.50 | TD | she prays alone, ×1: takbir · standing · bowing · prostration; the green mat empty; his lump in the bed | the image the film is about |
| F12 | 18.50–19.00 | INS | her forehead meeting the mat, side view | the posture she will die in |
| F13 | 19.00–19.50 | INS | the empty green mat, fringe moving | the empty place, by day |
| F14 | 19.50–20.50 | M | she sits, beads clicking; looks at him with love; a small cough, hand to chest | the first hidden sign |
| F15 | 20.50–22.00 | W | time-lapse sunrise: shadows sweep, the minaret's shadow slides across the roofs, the town fills with jittering capsules | the shadow clock starts |
| F16 | 22.00–24.00 | TD | he wakes in time-lapse: sits, stretches, runs off; the mats already rolled | he lives fast-forward |

### DHUHR — noon (24.0–42.0)

| # | t | Fr | Shot / camera | Why |
|---|---|---|---|---|
| D1 | 24.00–26.00 | TD | the dusty lot at noon, short shadows, kids as colour capsules; band follows the red-shirt boy | his world as a board game |
| D2–D6 | 26.00–28.00 | INS/CU | football montage: foot and ball · dust puff · his grin · ball between the goal stones · kids jumping | joy, percussive |
| D7 | 28.00–28.50 | INS | the minaret's loudspeaker; pigeons burst off the balcony | the call cuts in |
| D8 | 28.50–30.00 | W | the other kids flow toward the mosque; one red dot stays with the ball | he is the one against the flow |
| D9 | 30.00–31.00 | M | from below, long lens: she appears at the parapet and beckons | her call |
| D10 | 31.00–31.75 | CU | he grins and raises one finger | "one minute" |
| D11 | 31.75–32.00 | INS | the raised finger against the sky | the motif |
| D12 | 32.00–33.00 | CU | her small sigh-smile; she turns away | patience |
| D13 | 33.00–35.00 | TD | she prays alone at ×1; the green mat empty | repetition |
| D14 | 35.00–37.00 | INS ×8 | his frantic wudu, stepped at 4 Hz: tap wrenched · splash on face · water flying · slip on wet feet · sandals kicked · … | the ritual rushed |
| D15 | 37.00–39.00 | TD | **two clocks in one frame**: he bobs through his prayer at ×4 beside her finishing at ×1 | the film's idea, seen |
| D16 | 39.00–39.50 | INS | her hand strokes his head | love, not anger |
| D17 | 39.50–40.00 | TD | he is gone; the green mat askew | the hole he leaves |
| D18 | 40.00–41.00 | M | rising, she winces, a hand to her chest, steadies on the parapet | second sign |
| D19 | 41.00–41.50 | INS | an amber pill bottle; a pill tipped into her palm | third sign |
| D20 | 41.50–42.00 | INS | the bottle slides into her sleeve | she hides it |

### ASR — afternoon (42.0–58.0)

| # | t | Fr | Shot / camera | Why |
|---|---|---|---|---|
| A1 | 42.00–44.00 | W | long shadows; the minaret's shadow stretches across the roofs in time-lapse; kites over the town, one red kite in the band | the clock, the kite |
| A2 | 44.00–45.00 | M | the boy flying his kite on the roof, delighted | his happiness is real |
| A3 | 45.00–45.50 | INS | the spool spinning out | speed |
| A4 | 45.50–46.00 | INS | the kite against the sky, tail ribbons | beauty |
| A5 | 46.00–46.50 | INS | the shadow clock: a stick's shadow reaching its own length | Asr arrives, shown |
| A6 | 46.50–47.00 | INS | the loudspeaker | the call |
| A7 | 47.00–48.00 | M | she beckons from the stairs; he waves her off without looking | worse than "one minute" |
| A8 | 48.00–49.00 | CU | her tender, sad smile | she understands |
| A9 | 49.00–51.00 | TD | she prays alone; the kite's shadow slides across the empty green mat | his absence, drawn by his toy |
| A10 | 51.00–51.50 | INS | the kite shadow crossing the green mat | the same, closer |
| A11 | 51.50–52.00 | INS | the tasbih in her fingers: a frayed string | the plant |
| A12 | 52.00–53.00 | INS | her fingers tie a knot | the plant, sealed |
| A13 | 53.00–54.00 | M | seated, she coughs, presses her chest; watching him, her eyes glisten | the audience knows |
| A14 | 54.00–55.00 | INS | her hand smoothing the empty green mat | the space beside her |
| A15 | 55.00–58.00 | W | time-lapse: the sun drops, shadows race; the band climbs the kite string into the sky; accelerating | toward evening |

### MAGHRIB — sunset (58.0–74.0)

| # | t | Fr | Shot / camera | Why |
|---|---|---|---|---|
| M1 | 58.00–59.00 | INS | the string fraying against the parapet edge | dread |
| M2 | 59.00–59.25 | INS | **snap** | smash |
| M3 | 59.25–60.00 | W | the kite tumbles away over the roofs | the chase starts |
| M4 | 60.00–60.50 | CU | shock → resolve | he chooses |
| M5 | 60.50–62.00 | W/INS | chase: band follows him across roofs; a jump over a gap; a ladder | speed |
| M6–M21 | 62.00–70.50 | cross-cut, 0.5 s each | **her ×1 prayer against his stepped chase**: mats unrolled · she looks to the stairs · the sun touching the horizon · the call · he runs an alley · her takbir · he leaps · her bow · the kite snagged on a wire · she goes down in prostration · he climbs, straining · she sits, and goes down again · his fingers reach · her face, eyes closing, at peace · his fingers grab · the knotted tasbih at her still wrist | the two lines meet without touching |
| M22 | 70.50–72.00 | M low | he lifts the kite against the last red sky, triumphant | the hollow victory |
| M23 | 72.00–74.00 | W | dusk drains; town lights switch on one by one, each a note | night falls |

### ISHA — night (74.0–98.0)

| # | t | Fr | Shot / camera | Why |
|---|---|---|---|---|
| I1 | 74.00–75.00 | W | the minaret's light comes on; the call | the last call |
| I2 | 75.00–76.00 | CU | he looks home, smiling, waiting for her wave | habit |
| I3 | 76.00–78.00 | W long lens | his roof far off: the bulb lit, nobody at the parapet; band on the empty parapet | absence |
| I4 | 78.00–78.50 | CU | his smile fades | dread |
| I5 | 78.50–79.00 | INS | the bulb swinging on its wire | wrongness |
| I6 | 79.00–84.00 | montage, 0.5 → 0.125 s | the run home, accelerating: feet · face · kite · alley · wall · ladder · roofs · stairs (the hook's fragments, now in order) | intensity peaks |
| I7 | 84.00–84.50 | M | the door bangs open | smash |
| I8 | 84.50–86.50 | W | **the speed drop**: everything goes ×1, the music tape-stops into silence. She is prostrate on the red mat; the green mat empty; he stops at the stairs | the native move at the peak |
| I9 | 86.50–87.50 | CU | relief; he lifts the kite to show her, waits | hope |
| I10 | 87.50–88.50 | M low | her still back, foreground blur | nothing |
| I11 | 88.50–89.00 | CU | his smile wavers | — |
| I12 | 89.00–90.50 | TD | he kneels on the green mat — his place, at last — and touches her shoulder | the irony |
| I13 | 90.50–91.00 | INS | his small hand on her shoulder, shaking | — |
| I14 | 91.00–92.00 | M | she tips slowly onto her side | the truth |
| I15 | 92.00–92.50 | INS | he grabs her wrist; the knot gives — **snap** | the first sound after silence |
| I16 | 92.50–94.00 | INS ×3 | beads scattering across the tiles, one spinning into a crack | the hook, answered |
| I17 | 94.00–95.00 | ECU | realization; a tear falls | — |
| I18 | 95.00–98.00 | TD rise | rising straight up, logarithmic: two tiny figures, one lit roof, a dark town | grief, and the scale of the world |

### EPILOGUE — the next dawn (98.0–121.5)

| # | t | Fr | Shot / camera | Why |
|---|---|---|---|---|
| E1 | 98.00–99.50 | ECU | in blue light his eyes are already open | he woke before the alarm |
| E2 | 99.50–100.00 | INS | he stops the alarm before it rings (match of F2) | the same day, changed |
| E3 | 100.00–103.00 | INS ×4 | wudu at ×1, slow, the mother's inserts matched on small hands | her ritual, inherited |
| E4 | 103.00–104.00 | INS/TD | he unrolls the red mat, then the green one | the motif reversed |
| E5 | 104.00–105.00 | INS | the re-strung tasbih, shorter, laid on the red mat | what is left |
| E6 | 105.00–107.00 | TD | he stands on the green mat; the red one empty beside him (match of F11); the call | the bookend |
| E7 | 107.00–108.00 | CU | hands raised, eyes closed | calm |
| E8 | 108.00–110.00 | TD | bowing, prostration, at ×1, while the town around still stutters | prayer is where time becomes real |
| E9 | 110.00–111.00 | INS | his forehead on the mat (match of F12) | her posture, his now |
| E10 | 111.00–112.50 | INS | his raised finger in the tashahhud, lit by the first sun (match of D11) | "one minute" became testimony |
| E11 | 112.50–113.50 | INS | his thumb moves one bead | — |
| E12 | 113.50–120.00 | rise | camera rises and pulls back; **the lens un-tilts**: the band widens to full sharpness, the town turns real, time stops stepping | the world is not a toy any more |
| E13 | 120.00–121.50 | — | black; one bead click | — |

## 5. Beat sheet (second by second, condensed)

- 0–8 hook fragments · 8 first light · 10 alarm · 11–12 wudu · 12–15 she can't wake him · 15.5–18.5 she prays alone · 19.5 cough · 20.5 sunrise sweep · 22 he wakes, runs.
- 24 football · 28 call, pigeons · 30 her wave · 31 the finger · 33 she prays · 35 his frantic wudu · 37 two clocks · 40 wince · 41 the pill hidden.
- 42 shadow clock, kites · 46 Asr shadow · 47 he waves her off · 49 kite shadow across the green mat · 52 the knot · 53 cough, tear · 55 sun drops.
- 58 fray · 59 snap · 60 chase · 62–70.5 cross-cut · 70.5 triumph · 72 lights on.
- 74 last call · 76 empty parapet · 79–84 the run · 84.5 drop to real time, silence · 89 he kneels · 91 she tips · 92 snap · 92.5 beads · 95 rise.
- 98 eyes open · 100 wudu · 103 mats · 105 he stands · 108 prostration · 111 the finger · 113.5 the un-tilt · 120 black · 121 click.

## 6. Cue map

Grid: **120 bpm**, 4/4, one bar = 2.0 s, a 16th = 0.125 s = 3 frames. Time-lapse steps on 16ths (8 Hz), the frantic wudu on 8ths (4 Hz). Mode: D Hijaz (D Eb F# G A Bb C), with D minor for the lullaby.

| Section | Time | Bars | Tempo feel | Instruments | Cuts land on |
|---|---|---|---|---|---|
| Hook | 0–8 | free | heartbeat ~70 → 96 | sub heartbeat, bowed vibraphone cluster, reversed swell, impacts | heartbeats; black at 7.3 |
| Fajr | 8–24 | 4–11 | 120, sparse | glockenspiel first-light note (8.0), kalimba pulse joins (10.0), hang, marimba added one voice at a time; the hummed lullaby (vocal) 19.5–22 | downbeats; wudu inserts on 8ths |
| Dhuhr | 24–42 | 12–20 | 120 full | marimba pattern + phased second marimba, frame drum, woodblock, ney phrase at 30–33 | 8ths in the football montage; 4 Hz wudu |
| Asr | 42–58 | 21–28 | 120 airy | glockenspiel + vibraphone, ney theme over the kite, bowed vibraphone pad, pulse thins at 49 | beats; A15 accelerating |
| Maghrib | 58–74 | 29–36 | 120 → driving | frame drum 16ths, two marimbas phasing, low marimba ostinato, ney cries; cross-cut every 2 beats | every half bar 62–70.5; the snap on 59.0 |
| Isha | 74–84.5 | 37–42 | 120 → 16ths, accelerating montage | lights-on notes (glock/marimba), pulse breaks at 76, then frame drum + heartbeat drive the run | 16ths in the run |
| Drop | 84.5 | — | tape-stop into silence | bulb hum, one cricket | the snap at 92.0 is the first loud sound |
| Grief | 92–98 | — | free | bead notes (glass/kalimba, pitched per bead), bowed vibraphone low chord at 95 | — |
| Epilogue | 98–121.5 | 49–60 | ~60 felt, free | silence → kalimba → the lullaby as a music box (113.5), last note at 120 | the theme's notes |

## 7. Sound design

| Section | Ambience bed | Main foley | Vocal (wordless) | Music state |
|---|---|---|---|---|
| Hook | night wind, crickets, a distant dog | bead clatter, bare feet, paper kite, door bang, bulb hum | panting, a gasp | heartbeat, cluster, silence at 7.3 |
| Fajr | dawn birds, a rooster, soft wind; time-lapse hiss | alarm bells, tap squeak, water, mat unroll, blanket rustle, bead clicks | distant call; his grumble; her hum; a cough | sparse, entering voice by voice |
| Dhuhr | midday cicadas, distant play, pigeons | ball kicks, dust, claps, wings, splashes, sandals | call; her sigh; a wince | full groove |
| Asr | roof wind, kite flutter, swifts | spool ratchet, string hum, knot, cloth | call; cough; breath | airy |
| Maghrib | evening wind rising | snap, running, roof landings, ladder, wire twang | call; panting, strain | driving, cut at 70.5 |
| Isha | night crickets, distant town murmur, bulb hum | lights-on clicks, run, door, beads | call; panting, gasp, a sob | break, tape-stop, silence, bead notes |
| Epilogue | dawn birds, distant rooster | alarm hammer held, water, mat, one bead click | distant call; his steady breath | kalimba, music box |

Silences: 7.3–8.0 (before the day) and 84.5–92.0 (before the snap). Sound as transition: the call starts under F1's last frames of the hook black (J-cut); the bulb hum of the roof runs over the cut into I8; the kite's flutter in A15 runs into M1 (L-cut).

## 8. Titles and subtitles

None. The film has no on-screen text of any kind.

## 9. Changes made in production

- **The run home is stepped (12 Hz), not ×1.** The hook's running fragments (H3–H5) and the climax montage (I6) use the
  same stepping, so the drop to real time at 84.5 is the first moment the night runs smooth.
- **Wudu is done crouching at the low roof tap**, as it often is at a low tap; the mother's three tight wudu inserts hide
  her dress shell so the camera can see her hands (an insert cheat; nothing else changes).
- **Her last prayer is re-timed** so that her eyes close while she sits between prostrations (M19, 69.0–69.5) and her
  final prostration begins at 69.45: the audience sees her face at peace before she goes down for the last time.
- **E10 (the raised finger)** is shot from the qibla side, so the first sun lights the finger from the front.
- **Rendering**: software WebGL (no GPU in the build container), 1.5× supersampling, ambient occlusion only on close shots.
- **Audio deliverables**: four stems (music, ambience, vocal, sfx) at the film's final gain, plus per-scene / per-shot
  stems from `sh build.sh --scene <id>` or `--shot <id>`.
