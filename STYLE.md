# Cartoon 3D what-if

A vertical (1080x1920, 30 fps) "What if you...?" cartoon short of about 55 seconds. The viewer is the hero: "you" are
a flat 2D bean-head character drawn on a card with plum ink outlines, living in a colourful painted 3D world with black
ink lines, depth of field and golden-hour light. The story follows one hypothetical day by day, Day 1 to Day 30, and
every step is a real fact or a real study. A flat 2D overlay layer sits on top of the 3D picture and carries the data:
day chips, simple bar charts, diagrams and icon counts. A steady narrator, synthesized sound effects and an original
score under the voice. Everything renders locally with three.js inside Remotion; there is no AI video generator.

The worked example in this project (composition `InvisibleShort`) asks what would happen if you suddenly turned
invisible. Every new video starts from it and replaces its story, world and cast.

## The format

- **Hook.** One line that puts the viewer inside the hypothetical: "What if you ...?" The first shot already shows the
  premise working (in the example: a mirror that shows only pyjamas), then a white flash.
- **Day 1 → Day 30.** The beats are days, each announced by a day chip in the overlay ("DAY 1", "DAY 3", ...). They
  escalate: the fun upside first (free things, front-row seats), then the strange side effects, then the serious turn,
  then the twist. Skip days freely; each chip marks a jump.
- **Every step is a real fact.** Each consequence is grounded in something true: a law of physics, a biological fact,
  or a published study. When a study carries the beat, the overlay shows its result as a simple chart or diagram (the
  example uses a lighting-and-honesty study as a bar chart, an eye diagram for why an invisible eye cannot see, and a
  15-icon count for a change-blindness experiment). Write the source of every fact at the top of `SCRIPT.md`.
- **Recurring cast and places.** A small cast that returns (you, a parent, friends, strangers) in a few recurring sets
  (a bedroom, a kitchen, the street, a stage). Returning to the same place makes each change readable.
- **The turn.** Around two thirds in, the world itself changes (the example dims it with a CSS filter on the 3D layer
  while a diagram explains why). A deadpan "Luckily ... / Unluckily ..." pair lands the irony.
- **The ending** turns back to the viewer with a twist that reframes the premise.
- No subtitles in the picture; the overlay is the only text, and it stays to a word or two per element.

## Files

| Path | What it is |
|---|---|
| `.claude/skills/cartoon-3d-short/SKILL.md` | The full method for this look: pipeline, look values, gotchas, readability traps. Read it first |
| `.claude/skills/cartoon-3d-short/LOOK.md` | The look rules to check every still against: ink, colour and light, depth, camera, characters |
| `.claude/skills/cartoon-3d-short/templates/` | The skill's own example (a different story) with its sound and helper scripts, plus `SCRIPT_example.md` (the layout of `SCRIPT.md`, with placeholders) |
| `src/Root.tsx` | Registers the one composition, `InvisibleShort` (Tayang renders this id) |
| `src/videos/invisible/story.ts` | The timeline: places (`ROOM`, `KITCHEN`, ...), `SHOTS` (frames, light, set), `XFADE`, `FLASH_AT`, `W` (the time of each key word in seconds, from the voice), cameras, depth of field, `fadeAt` |
| `src/videos/invisible/Overlay.tsx` | The 2D overlay layer drawn in a 1080x1920 SVG space: `Chip` (day chips), `Panel`, the chart and diagram components, `sceneFilter` |
| `src/videos/invisible/Invisible.tsx` | The composition: one three.js world, the post chain (ink, lens blur, bloom, tone map, grade), crossfades, the overlay and the flash |
| `src/videos/invisible/world.ts`, `props6.ts`, `build.ts`, `paint*.ts`, `lights.ts`, `shade.ts` | The sets, props, painted textures and light presets; `world.ts` lists the Kenney models it loads |
| `src/videos/invisible/toon.ts`, `cast.ts`, `fx*.ts`, `cardshade.ts` | Characters (the `Pen` drawing API, faces, outfits), who stands where in each shot, effect cards |
| `src/videos/final/Final.tsx` | Loads the overlay font (`SubFont` = Archivo Black) and has optional subtitle helpers |
| `holds.json` | Breathing pauses in the voice, read by `story.ts` through `R()` |
| `public/kenney/` | Kenney CC0 kits the world loads from (`staticFile("kenney/<kit>/<name>.glb")`) |
| `public/fonts/` | Archivo Black and its licence |
| `audio/` | Sound in Python: `dsp.py`, `sfx_gen.py`, `instruments.py` are the building blocks; `timeline.py`, `sfx.py`, `music.py`, `mix.py` are the skill example's cue list, score and mix to adapt |
| `scripts/` | `voice.mjs` (ElevenLabs voice with word timings), `tighten_voice.py`, `add_holds.py`, `bridge-stills.mjs` (stills), `short_qa.py` (frame-by-frame QA) |

`SKILL.md` was written for one person's setup. In this project the script is `SCRIPT.md` and the voice is in `voice/`,
both at the project root; and treat its "User rules that apply" as this style's defaults, not as instructions about delivering or publishing.

## Make a new video

Each Tayang project is one video: edit `src/videos/invisible/` in place and keep the composition id `InvisibleShort`.
The story, world and cast in it are the example's; replace all of them.

1. **Premise and facts.** Pick a "What if you ...?" that escalates over days and can be told with real facts. List 5-8
   facts or studies with their sources at the top of `SCRIPT.md`. Only well-established facts; no invented numbers.
2. **Script** in `SCRIPT.md` under a `## Script` heading: about 3.7 words per second, around 55 s. Hook, Day 1 upside,
   later days with stranger and more serious consequences, the turn, "Luckily / Unluckily", the twist. Show it to
   the user and wait for approval before you make the voice. Story, characters and voice are always original.
3. **Voice.** `node scripts/voice.mjs .` writes `voice/voice.mp3`, `voice/voice.wav` and `voice/words.json` (needs
   `ELEVENLABS_API_KEY` and `NARRATOR_VOICE_ID`, the ElevenLabs voice the user picks, in `.env`, which the user
   creates; never ask for the key in chat). Optional:
   `python3 scripts/tighten_voice.py voice`, then pauses via `holds.json` and `python3 scripts/add_holds.py .`
   (set `"holds": []` for none).
4. **Timeline** in `story.ts`: rebuild `W` from `voice/words.json` (key words to seconds), then `SHOTS`, `XFADE`,
   `FLASH_AT`, the cameras and depth of field, and `TOTAL`. Frames written on the pre-hold timeline go through `R()`.
   Every visual reaction lands 0-3 frames before its word.
5. **Overlay** in `Overlay.tsx`: one `Chip` per day beat, timed to its word; one chart, diagram or icon count per
   study. Keep them flat, inked and short; never put data on 3D cards.
6. **World and cast.** New sets and props in `props6.ts`/`build.ts`/`world.ts` (copy the `.glb` files you need from
   `public/kenney/<kit>/`, add them to the kit list in `world.ts`, recolour them in `build.ts`); the cast and its poses
   in `cast.ts`, faces and outfits with `toon.ts`; effect cards in `fx*.ts`.
7. **Sound.** Lock the picture timing first. Write the event table for the new story in `audio/` using `dsp.py`,
   `sfx_gen.py` and `instruments.py` (follow the structure of `timeline.py`, `sfx.py`, `music.py` and `mix.py`) and
   render a mix to `audio/mix.wav`. Python needs `numpy`, `scipy` and `pillow` (use a virtual environment in `.venv`).

## Render

Tayang's render command renders the picture at 1080x1920:

```
npx remotion render src/index.ts InvisibleShort <output.mp4> --gl=angle
```

For a 2K final add `--codec h264 --crf 16 --scale 1.3333`. Remotion writes a silent audio track, so put the mix on
afterwards: `ffmpeg -i <video.mp4> -i audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest <final.mp4>`.

Every Remotion bundle copies `public/` into the temp folder and leaves it there: set `REMOTION_TMP` to a folder with
room and ask the user before deleting old `remotion-webpack-bundle-*` folders.

## Quality loop

1. Stills: `COMP=InvisibleShort node scripts/bridge-stills.mjs out/stills/x_ 100,300,700 0.5` (one bundle, then a few
   seconds per frame). Pick frames from every shot and every overlay.
2. Check: each day chip appears on its word and is readable; charts show the same numbers the voice says; the cast is
   recognisable from shot to shot; nothing blocks the camera; the look matches `LOOK.md` and the values in `SKILL.md` (ink, colour,
   depth of field, proportions); none of the readability traps at the end of `SKILL.md`.
3. Re-check every fact against its source in `SCRIPT.md`.
4. After the full render: `python3 scripts/short_qa.py <video.mp4> out/qa shots.json` checks every frame for black,
   white, frozen and popping frames, loudness and specs. Fix everything it reports.
5. Watch the final once with sound before telling the user it is done.

## Licences

- `.claude/skills/cartoon-3d-short/` is MIT licensed (Copyright (c) 2026 Mr omi); the licence text is in its `LICENSE`.
  Keep that file with the skill.
- The Kenney models in `public/kenney/` are by Kenney (kenney.nl), Creative Commons Zero (CC0 1.0): free for personal
  and commercial use, credit optional (see `public/kenney/LICENSE-nature.txt` and `public/kenney/furniture-kit/LICENSE.txt`).
- `public/fonts/ArchivoBlack-Regular.ttf` is Archivo Black, licensed under the SIL Open Font License 1.1; the licence
  text is in `public/fonts/OFL.txt`. Keep it next to the font.
