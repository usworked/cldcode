# Princess Drop — treatment

Mid-century Cartoon (50s flat cartoon), 49.2 s, 1920×1080, 24 fps. No voice, no subtitles, no dialogue.
Music: the user's own track (`music.wav`), untouched; sfx layered on top.

## Music map (measured, `analyze.py` / `a2.py`)
- Kick grid: P = 0.4915 s (≈122 BPM), anchored on the first drop kick at **12.04 s**.
- 0–12.04 **Intro**: no kick, airy texture; one low swell at ~3.1 s.
- **12.04 DROP 1** — bass + kick every beat to 27.3 (32 beats).
- 27.30–35.63 **Break**: bass out, highs up (shimmer). Near-silence of the low end = the breath.
- **35.63 DROP 2** — the biggest moment, to 43.05.
- 43.05–49.2 **Outro**: bass out, fade.

## Three structures
1. *One princess becomes a crowd*: a single figure in the intro, multiplying on every bar after the drop. 
2. *Ballroom tour*: a camera tracking across rooms of dancers. 
3. *Colour-plane kaleidoscope*: abstract planes that turn into a crowd and back into pattern.

**Chosen: 1 + 3.** One princess alone, holding still while the ground breathes; at the drop she splits off-register into a crowd that dances on the kick; the break dissolves the crowd into an atomic-age textile pattern (the style's "function becomes ornament" native move); drop 2 rebuilds the crowd as a giant kaleidoscopic ring seen from above; the outro irises out on the one princess again. Abstract/experimental: the colour grounds snap on the beat; the dance is limited animation (held bodies, moving arms and skirts).

**Logline**: one princess, one beat, and suddenly a hundred of them.
Arc: alone → multiplied → dissolved into pattern → reassembled as a giant flower → alone again (echo).

## Benchmark
Learn from 50s flat-colour shorts and Busby-Berkeley-style overhead formations (grammar only): colour-plane rooms, geometric figures, overhead kaleidoscope geometry. Copy no characters, designs or shots; no existing princesses: the figures are original geometric "bean" princesses in flat gowns with simple crowns.

## Shot list / beat sheet
| t | Shot | Camera | Why |
|---|---|---|---|
| 0–3.1 | Empty cream ground, sparkles twinkle in; a crown drops in on 3.1 swell | slow push | hook: something is about to arrive |
| 3.1–12.0 | Single princess, full shot, held body, arms sway; ground tints cycle slowly; starburst grows; last bar: everything slows, ink line trembles | push in to medium, then **dead still 11.0–12.04** (pre-drop silence of motion) | build tension |
| 12.04 | DROP: colour-block wipe splits her into 5, then rows | snap pull-back | the drop = the multiplication |
| 12.04–19.9 | Crowd line dancing: each kick = pose change (on twos), ground colour swaps every 2 beats | pan along the line | lock to kick |
| 19.9–27.3 | Rows in depth (3 tiers), skirts spin, starbursts on every 4th beat; 19.3/23.2 fills = sparkle bursts | tilt up across tiers | escalation |
| 27.3–35.63 | Break: dancers dissolve into kidney / boomerang / dot textile that slowly rotates; one princess silhouette spins in the centre medallion | slow counter-rotation | breath; native move |
| 35.0–35.63 | Freeze; pattern collapses to one dot | still | pre-drop |
| 35.63 DROP 2 | Iris out of the dot: overhead ring of 16 princesses, skirts as flower petals | overhead, rotating | signature shot |
| 35.63–43.05 | Ring pulses on kick, second inner ring counter-rotates, colours invert every bar | spin + zoom pulses | peak |
| 43.05–49.2 | Rings fall away, one princess bows; iris-out on her crown | pull to iris | echo ending |

## Sound design
| Section | Ambience | Foley / sfx | Music |
|---|---|---|---|
| Intro | track only | sparkle tings on sparkles, crown "boing" 3.1, slide whistle into 11.0 | track |
| Drop 1 | — | skirt swish every 2 beats, heel taps low in the mix, cymbal-ish sparkle on 4-beat starbursts | track |
| Break | — | glass chimes on pattern pieces, iris "shhk" | track |
| Drop 2 | — | big damped stamp + whoosh on 35.63, swishes, finger snaps on backbeats | track |
| Outro | — | chime cascade, iris shhk at end | track fades |

Titles: none (abstract music video). End card: a script "The End" kicker (Oleo Script) for the last 2 s.

## Revision 2: insert shots on the transients
`transients.py` measures spectral-flux transients (local contrast, ≥ 0.36 s apart, top 70) and writes `inserts.js`.
On each one the film **smash-cuts** to a 3–7-frame insert and hard-cuts back: no dissolves. Inserts longer than 0.2 s split into a two-shot staccato burst.
Kinds depend on the section: intro = sparkle/texture macros, then eye, crown, glove, lips and hem close-ups; drop 1 = glove snaps, hem taps, crown, starburst punctuation, three-panel fragments; break = textile texture shots and atmospheric sparkles; drop 2 = overhead flower-princess fragments, bursts and panels; outro = crown/lips.
Match cut: the crown landing at 3.14 s cuts to a crown extreme close-up. Every insert has a snap push or pull, a random mirror and tilt, a one-frame ink-frame accent on the hit frame, and a quiet "snip" sfx.
Kept clean: the freeze before drop 1 (11.0–12.2), the dot before drop 2 (35.0–35.95) and "The End" (46.3 s on).

## Revision 3: 3D shader finish
Every frame passes through a WebGL2 shader (`shade.js`): luminance-derived relief gives the flat cels a lit, enamel-like 3D bevel (diffuse + satin specular + rim light), a diagonal two-tone jewel gradient light that changes on every cut (`shotKey`) and turns slowly within a shot, richer saturation, bloom, a vignette and a filmic shoulder. Paper grain reduced for a cleaner, minimal finish.
