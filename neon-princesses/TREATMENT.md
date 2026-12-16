# Neon Princesses — treatment

Style: Neon Tubes. Length 49.2 s (the user's track, `music.wav`), 30 fps, 1920×1080. No voice, no dialogue, no on-screen words.

## Three candidate structures
1. **One becomes a crowd** — a single princess sign strikes on a dark wet street; each phrase another sign lights and joins until the whole street dances; the breakdown takes them away; the drop brings them all back; dawn switches them off.
2. **Two signs answer** — a warm princess and a cool princess across a road trade dance moves, call and response.
3. **Countdown to the ball** — signs strike one per beat like a clock counting down to a ball.

**Chosen: 1.** The request is a *crowd* dancing, and the track's shape (quiet intro → build → mid section → near-silent breakdown at 29.6 s → drop at 35.5 s → sparse outro) maps directly onto alone → many → alone → everyone → gone.

## Logline and arc
On a rainy night street one neon princess flickers to life and dances; one by one the signs around her join, until a whole street of glass princesses dances on the beat — then the power falls, she dances alone, and the whole city strikes back on.
Setup: one sign, one dancer. Turn: the breakdown, everything off but her. Ending: the drop's full crowd, then signs going off one per beat until one is left in the puddle.

## Benchmark (grammar only)
Night rain street photography (light only from signs, doubled in asphalt); animated switched-frame shop signs; music-video crowd choreography (unison on the drop, canon in the build). Not taken: any real sign, character or princess design — the princesses are generic: crown, head, ball gown, arms.

## Characters
Each princess = one bent tube outline (crown, head, gown) + one arm tube, switched pose per beat, never tweened. 8 poses: arms up, arms out, left up, right up, hips, twirl (wide flared gown), curtsy (low), reach. Each princess owns a gas colour (neon red-orange, argon blue, phosphor pink, turquoise, gold, violet, green, white); the hero princess is turquoise with a pink crown.

## Shot list / beat sheet (beat = 0.4907 s at 122.3 BPM, grid starts 0.215 s)
| # | Time | Framing / move | Why |
|---|---|---|---|
| 1 | 0–3.16 | Low camera at puddle level, rising; street dark, rain; a crown flickers in the puddle | hook: a reflection lights before the thing itself |
| 2 | 3.16–9.0 | Locked medium on hero sign; double-flash strike on the downbeat; she dances one pose per beat | meet her |
| 3 | 9.0–15.9 | Lateral truck along the facade; neighbour signs strike in sequence, one per beat | the crowd assembling |
| 4 | 15.9–29.6 | Mid section: medium pairs, whip pans every 2 bars, alternate-circuit gowns swapping colours on beats | variety, canon dancing |
| 5 | 29.6–35.5 | Breakdown: every sign dies (crack + drain on others), slow push on the hero alone dancing at half-time; near-silence = hum | the turn |
| 6 | 35.5–43.4 | Drop: whole street strikes at once (strike = life); pull back and rise to the whole street, 24 princesses dancing in unison on 8ths; chaser borders | signature shot |
| 7 | 43.4–49.2 | Signs switch off one per beat; tilt down to the puddle; one princess left doubled in still water | ending echo of the opening |

## Cue map
Section times from onset analysis of the track: intro 0–3.16, A 3.16–15.9, B 15.9–29.6, breakdown 29.6–35.5, drop 35.5–43.4, outro 43.4–49.2. Every pose switch, strike and cut lands on a beat of the detected grid.

## Sound design
| Section | Ambience | Foley | Music |
|---|---|---|---|
| Intro | rain bed, transformer hum | drips, first strike click+buzz | track |
| A | rain, hum | strike clicks per sign, soft relay ticks on pose switches | track |
| B | rain | relay clacks on circuit swaps, whoosh on whip pans | track |
| Breakdown | hum up, rain | crack ting + sizzle, crackle as signs die | track (already sparse) |
| Drop | rain | big multi-strike burst + thump on 35.5 | track, ducked 3 dB for 0.3 s |
| Outro | rain, hum | falling clicks as signs go off, final puddle plop | track |

## Titles
None: the film is wordless.

## Revision 1: inserts cut on transients
`onsets.py` finds 157 transients in the track (spectral flux peaks above a moving average). 80 of them get a hard-cut insert (0.1–0.5 s, never a dissolve) that returns to the main shot on the next hit: crown macros, face-to-face match cuts between princesses, hand details, electrode and hem details, puddle-level reflections, transformer box and board texture, abstract glass fragments, locked full signs, marquee chaser close-ups. The density follows the music: every hit above 0.42 strength in the A, B and drop sections; only the strongest in the breakdown, so it keeps its breath; every hit in the two beats before the drop (a rapid montage); none in the drop's own first beat or the final 2.2 s. The strongest hits also get a one-frame white flash, and every insert has a soft relay snap in the mix.

## Revision 2: shader finish
Every frame now passes through a WebGL2 shader (`glPass` in index.html). It builds a height field from luminance, so each tube shades as rounded 3D glass with a champagne specular highlight and a rim light. Behind the signs, each shot gets its own three-stop gradient from a palette of deep jewel tones (sapphire to rose, emerald to gold, aubergine to coral, ink to teal to champagne…) at its own angle; inserts change palette on every cut. Dark clutter is pushed down so the gradient owns the negative space. The finish adds a vibrance boost, mip-chain bloom tinted by the gradient, an ACES filmic curve and a soft vignette.
