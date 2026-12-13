# AFTER HOURS — treatment

Mid-century Cartoon (1950s flat colour, off-register cels, limited animation, a calm classroom narrator, cool jazz). ~75 s, 1920×1080, 24 fps. English narration.

## 1. Three candidate structures

1. **A straight thriller**: the boy is alone, noises grow, the father appears. Works, but it throws away the style's best tool, the calm numbered card.
2. **A how-to that goes wrong (chosen)**: the film is "a rules card for waiting alone in an office". The narrator reads three numbered rules in a steady classroom voice. Each rule gets broken, and the medallion cracks. The calm voice against the rising panic is the tension. Act 3 adds a fourth rule that the boy learns rather than obeys.
3. **A countdown clock**: ten minutes to the father's return. Clean escalation, but the clock answers the question the story should ask.

**Why 2**: the style's grammar (numbered medallions, a held body with only the eyes and hands moving, iris transitions) becomes the screenplay. The rules are what Yusuf *thinks* he needs. Breaking them is Act 2.

## 2. Character spine

- **What Yusuf thinks he wants (Act 1)**: to be brave, a big boy who needs no one and follows the rules. "He is nine. He is not afraid."
- **What he really wants (Act 3)**: not to be alone. Courage was never the point. The father was looking for him too.
- **Act 2**: each escalation strips one rule away until he is in the dark, counting, with no rules left.

Logline: alone at night in his father's office building, a nine-year-old follows the rules for being brave, until the dark teaches him the one rule that matters.

## 3. Escalation every 5 seconds

| block | t (s) | what rises |
|---|---|---|
| 1 | 0–5 | **Hook**: inserts of a clock at 9:58, darting eyes, an elevator needle moving by itself, a lamp buzz, tapping sneakers → DING |
| 2 | 5–10 | Title card; L1 |
| 3 | 10–15 | Wide: empty desks; the father pushes his cart into the elevator; the doors close; L2 |
| 4 | 15–20 | RULE 1 medallion stamps; held body, eyes only; the tick gets louder; L3 |
| 5 | 20–25 | RULE 2; a far phone rings once and stops; L4 |
| 6 | 25–30 | RULE 3; a row of lights flickers off; L5 |
| 7 | 30–35 | Montage: typewriter keys, flying papers, water cooler gulp, a fan, a shadow; L6 "thinks he wants" |
| 8 | 35–40 | Every phone rings; smash cuts; he runs; RULE 1 cracks; L7 |
| 9 | 40–45 | Elevator: needle spins, doors open on a dark floor; RULE 2 cracks; L8 |
| 10 | 45–50 | Corridor jump cuts; a tall shadow grows (the mop cart); bongos at peak |
| 11 | 50–55 | **Lights out.** Silence. Counting medallions 1–10 flash; L9 "Rule three." |
| 12 | 55–60 | A flashlight circle finds him: the father; L10 |
| 13 | 60–65 | Embrace; match cut: the father's worried eyes = the boy's eyes from the hook; L11, L12 |
| 14 | 65–76 | Window, city lights; both pray side by side; RULE 4 medallion; L13; iris-out |

## 4. Shot list

Every block holds 3–8 shots. Inserts are drawn at native scale inside round call-outs or as full-frame details. Transitions are hard cuts on the beat, iris wipes through medallions, and colour-block wipes. No dissolves. Full list in `timeline.js` (id, block, duration, purpose).

## 5. Cue map

- The cool-jazz combo (vibraphone, walking pizzicato bass, brushes, flute, bongos, snaps) at 120 bpm (0.5 s per beat). Each 5-second block is 10 beats: every cut lands on a beat or an eighth note.
- Escalation per block: (1) tick + vibe tremolo; (2) vibe chord + flute; (3) + bass; (4) + brushes; (5) + snaps; (6) bass up a step; (7) double-time brushes; (8) bongos + muted-trumpet stabs; (9) sticks on the ride; (10) everything plus a rising glissando; (11) **hard cut to silence**; (12) one vibraphone note, then flute; (13) chords return, half-time; (14) the full resolving chord, then the end.
- Silences: 50.0 (lights out) and a beat of room tone before the flashlight at 55.0.

## 6. Sound design

| block | ambience | foley | music |
|---|---|---|---|
| 1–3 | room tone, mantel clock | lamp buzz, sneaker taps, DING, cart wheels, doors | vibes, flute |
| 4–6 | room tone, clock louder | stamp thuds, a phone ring, light flicker clicks | + bass, brushes, snaps |
| 7–10 | wind through the window | typewriter, paper swishes, cooler gulp, phones, elevator, running steps | double time, bongos, trumpet |
| 11 | none | breath; counting pips | silence |
| 12–14 | city hush | flashlight click, footsteps, cloth | flute, vibes, final chord |

## 7. Type

Oleo Script kicker, Alfa Slab One titles and numerals, Jost captions on a paper caption card. Rule medallions: an ink disc with a paper numeral that stamps on with a back-ease.

## 8. Narration (13 lines)

1. This is Yusuf. He is nine. He is not afraid.
2. His father cleans this building at night. Yusuf waits at desk forty.
3. Rule one. Stay at the desk.
4. Rule two. Never touch the elevator.
5. Rule three. If the lights go out, count to ten.
6. Yusuf thinks he wants to be brave.
7. Rule one is broken.
8. Rule two is broken.
9. Rule three.
10. What Yusuf really wanted was never to be brave.
11. He wanted not to be alone.
12. And his father had been looking for him too.
13. Rule four. Nobody is brave alone.

## 9. Rendering per shot / scene

`./build.sh list`, `./build.sh shot <id>`, `./build.sh scene <block>`, `./build.sh all-shots`. Each writes its picture and its four stems (music, ambience, vocal, sfx) plus the mix.
