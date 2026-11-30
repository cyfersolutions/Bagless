# Handoff: "Little Worlds" (folder `little-kids/`)

**To:** a Claude instance picking up this project.
**State as of:** 2026-11-27. Check claims against the code before relying on them.

---

## 0. Read this first

### How the user likes to work
- They write short messages, often with typos, and appear to be a non-native English speaker. **Reply in short, simple English.** Lead with what changed and what they should check.
- **No Playwright, browser tests or stress tests for now.** They stopped a browser run and said so. Verify with type-check, lint, build and logic tests, and **say plainly that nothing was seen in a browser.**
- **If new 3D models are needed, send a list with download links first** and let them download. Check each licence on the model's own page.
- **Use their model packs** (`public/assets/models/`) rather than self-made models. Simple effects and shapes in code (water, steam, belt, balloons, obstacles) are in use; say so when you add more.
- **No "coming soon" screens.** A feature or class appears only once it has real content.
- When a request is ambiguous, say how you read it. They send screenshots or error text when something looks wrong.
- They are interested in real behaviour: "interactive" means the child does something and sees a result, **not tap-an-object-and-hear-its-name**.

### Code rules
- `AGENTS.md`: this Next.js version differs from older ones. **Read the relevant guide in `node_modules/next/dist/docs/` before writing Next-specific code.**
- ESLint includes React Compiler rules (no ref access during render, no synchronous set-state in effects).
- **Nothing is committed.** Git has only the Create Next App initial commit. All work is modified or untracked. Commit only if the user asks.

### Secrets and safety
- The ElevenLabs key and voice IDs live in `.env` (ignored by Git). **Never print, copy or commit them.**
- `.env.example` once held real values. They were removed (the same values stay in `.env`). The key was not found in Git history. Keep `.env.example` blank.
- **When sharing the project, exclude `.env`, `.cache/`, `.next/` and `node_modules/`.** An `Archive.zip` (0 bytes when this was written, not created by Claude) sits in the project root and is **not** ignored by Git. Check its contents before it is shared or committed.

---

## 1. What the product is

A 3D learning village for children, starting from `../kindergarten_app_prd.docx` (ages 3–6) and a Magic Patterns design export next to it. The user later widened it to three classes.

Flow: **name → class → buddy → village green → subject village (walk a path) → enter a house (chapter) → pick a lesson → Story → Play → Quiz** (each part unlocks the next).

| Class (`LevelId`) | Subjects | Lessons | "Play" part | Look |
|---|---|---|---|---|
| KG (`kg`) | Letters, Numbers, Shapes | 48 | 44 keyboard games, 4 counting/comparing rounds | Bright cartoon, sparse, very large writing, no typed chat |
| Grades 1–3 (`junior`) | Science, Maths, English | 9 | Hands-on 3D missions | Medium busy |
| Grades 4–5 (`senior`) | Science, Maths, Health & Food | 16 | Hands-on 3D missions | Full |

- **Buddies** (each brings its own village, sky and interiors): Milo (wizard, Magic Village), Cody (cowboy, Cowboy Town), Ben (doctor, Health Town), Finn (frog astronaut, Space Station).
- A soccer buddy ("Leo") was planned and is **on hold at the user's request**.
- Also: **homework** (one lesson per subject each day), **attendance trail** with rewards, **buddy chat** (replies written in advance, on-device, not an AI), tap-to-hear.
- **Games** button: 6 per class (18 total): conveyor belt, balloon pop, hurdle adventure.

---

## 2. Run it

```bash
export PATH="$HOME/.nvm/versions/node/v26.7.0/bin:$PATH"   # or: nvm use (.nvmrc = 26)
npm install
npm run dev                      # the user often has this running on :3000; don't kill it
npx tsc --noEmit && npx eslint . && npx next build
```

For server tests, use a temporary `npx next start -p 3212` and stop it afterwards. Restart the dev server after changing `.env` or dependencies.

Stack: Next.js 16.4.6 (App Router, `cacheComponents`, `partialPrefetching`), React 19.3, three 0.187, @react-three/fiber 9, drei 10, framer-motion 11, Tailwind 4, fonts Fredoka and Andika (KG). The game is client-only (`next/dynamic`, `ssr: false`). Progress is in `localStorage` under `little-worlds:v1`. There is no database or sign-in.

`.env` variable names: `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_NARRATOR` (currently empty, on purpose is fine), `_WIZARD`, `_COWBOY`, `_DOCTOR`, `_ASTRONAUT`, `ELEVENLABS_MODEL_ID` (optional).

---

## 3. History, in order

1. Built the 3D village with Letters, Numbers and Shapes. The user asked for realism and for their downloaded kits to be used.
2. Lessons moved inside houses (with an exit door), roaming characters, interactive buddy picker, per-buddy scenery, sounds, tap-to-hear, text chat, ElevenLabs routes, homework and attendance.
3. Replaced the simple themes with **four complete data-driven villages** (`lib/worlds.ts`).
4. Fixed: hospital drawn as lines; no animals in Health Town (patients, nurses and doctors instead); witches and goblins in Magic Village.
5. Added **classes** (KG, 1–3, 4–5). The user rated screen busyness 3/10, 7/10, 10/10. Built the **water lab** (states of matter).
6. Geography was **dropped** for **Health & Food** at the user's request. Built all of Grades 1–3 and the extra Grades 4–5 chapters on a shared mission engine.
7. KG made bright and cartoon-like (they mentioned Doraemon as a style reference; we did not copy it). Buddy-told stories, real ElevenLabs voices, keyboard games for all classes.
8. KG writing enlarged (about 3× in games; less where the screen limits it).
9. Fixed stories sticking on scene one and pages turning before the voice finished.
10. Added a marker under the child's buddy, and fixed a KG village-green label covering the big **A**.

**Awaiting the user's feedback on items 7–10.**

---

## 4. Where things are

| Path | What |
|---|---|
| `components/Game.tsx` | Screen state machine: level, buddy, islands, village, lesson, games, game |
| `lib/content.ts` | `LEVELS` (with the `Look` busyness settings), KG lessons, the water lab lesson, Grades 4–5 Science |
| `lib/school.ts` | Stories and quizzes for the other Grades 1–5 lessons |
| `lib/progress.ts` | Progress, per-class homework and stars, attendance |
| `lib/worlds.ts` | Everything in each buddy's village. **Change data here, not in the scenes** |
| `lib/look.ts` | `setBright()` / `getWorld()`: KG's colours. Scenes must use `getWorld`, not `WORLDS` |
| `lib/models.ts` | Model paths, `LAB` models, skin tones |
| `components/three/` | `IslandsScene` (green), `VillageScene`, `InteriorScene`, `BuddyPickerScene`, `StoryStage`, `LabScene`, `ActivityScene`, `GameScene`, `HeroMarker`, `Fit`, `Model`, `boards` |
| `lib/labs/water.ts` | Pure water simulation, missions (`MISSIONS`, `JUNIOR_MISSIONS`) |
| `components/lab/` | `WaterLab`, `MissionLab`, guess/result `Cards`, `Magnifier`, `stations` |
| `lib/activities/` | `engine.ts` (types and four shared kinds), `maths.ts`, `plants.ts`, `forces.ts`, `changes.ts`, `junior.ts`, `senior.ts`, `index.ts` (registry) |
| `lib/games/` | `engine.ts` (belt, balloons), `quest.ts` (hurdle adventure), `library.ts` (all rounds and quests) |
| `components/game/MiniGameScreen.tsx` | Game loop, keyboard and touch controls |
| `lib/audio.ts`, `lib/narrate.ts`, `lib/tapToHear.ts` | Sound, speech, story pacing |
| `lib/server/elevenlabs.ts`, `app/api/speech`, `app/api/sound` | Server-side ElevenLabs |
| `README.md`, `ASSETS.md` | Docs and model licences |

---

## 5. How the main systems work

### Activities (hands-on missions)
Pure logic, no React or 3D. An `Activity<S>` has `start`, `missions`, `act(state, command)`, optional `step(state, dt)`, `view(state, tall)`, `buttons`, `readout`. `view` returns a list of `Thing`s (model, actor, board, pad, block, wedge, coin, balloon, star, fx) that `ActivityScene` draws. **Thing ids must stay stable** (a moved thing glides); set `live: true` for constantly moving ones.

Each `Mission` has `setup`, `done`, `hint`, optional `predict`, `learned`, and **`solve`** (the commands that complete it, with `wait:N` for time). Keep `solve` correct: it is how missions are tested.

Shared kinds: `sorting`, `ordering`, `collecting`, `grouping`. Own rules: fractions, area/perimeter fields, plant growth, ramps and friction, material changes. There are 23 activities with 79 missions, plus the water lab (6 missions; 4 simpler ones for juniors).

To add a lesson: add the activity, register it, then add a `school({... lab: "<activity id>"})` lesson and place it in a chapter. **Limits: 5 chapters per subject (5 houses on the path) and 3 subjects per class (3 buildings on the green).**

### Games
`MiniGame<S>`: `start`, `step(s, dt, held)`, `press(s, key)`, `view`, `hud`, `won`, and **`bot`** (a pretend player used in tests). Keys: ←/→ or A/D move; Space grabs, throws or jumps; ↑/W jumps; 1–3 answer. Touch buttons mirror them. `conveyor(..., big)` and `popping(..., {big: true})` give KG's large cards. Games are reachable from the dock; they don't award stars. Lesson games do count as the lesson's Play part.

### Stories and speech
- `Story.tsx` shows the buddy on `StoryStage` and calls `narrate()`. **The voice sets the pace:** a page turns only after `onEnd` (plus a short pause).
- `speak(text, voice, {onStart, onEnd, onCancel})`: each line ends or is cancelled exactly once. Fallbacks: ElevenLabs → browser voice → silent reading time. `prefetch()` loads the next page.
- `configureAudio()` runs on **every render**, so it must stop speech only when sound is switched off, not on each render.
- Tap-to-hear reads `data-say`, `data-speak`, buttons and headings. **`data-quiet`** turns it off (story, game controls).
- The child's name is replaced by "friend" before text goes to ElevenLabs. Typed chat is never sent.
- A video at `public/videos/<lesson id>.mp4` replaces that story. **There are none now.** When the user says "videos", they mean these stories.

### Server voice routes
Text is limited to 300 characters; sound effects come from a fixed allow-list. Voice fallback: requested voice → narrator → the child's buddy. **Two queues, one request each:** speech (newest first) and effects (oldest first), with retries on 429, because the plan refused concurrent requests. Audio is cached in memory and in `.cache/audio`. Protection is only a same-site check and an in-memory rate limit.

### Models and looks
- `Fit` resizes any GLB, glTF or OBJ to `h` and/or `w`, grounds it, and can hide parts, recolour materials, apply a texture or add plaques. It is wrapped in `Safe`, **so a broken model fails silently as a gap.**
- `Model.tsx` `restyle()` switches shared materials between calm and bright colours. Original values are saved so they can switch back.
- `setBright()` is a module-level flag set while `Game` renders. Only one class is on screen at a time.
- KG: big boards and CSS under `.level-kg`; fewer scenery items through `Look`.
- `HeroMarker`: blue ring plus arrow in town; **ring only** in games, so the arrow can't hide letters, and in missions and labs.

---

## 6. Traps already hit

| Problem | Cause and fix |
|---|---|
| Hospital drawn as lines | One `l` line in the OBJ makes three's loader draw lines. `SolidOBJLoader` removes them |
| Parts not found by name | three's GLTFLoader removes dots from node names |
| Crash reading `src` | A village had one near-tree model where two are needed. Types now require two. **Checking that files exist is not enough; check counts too** |
| Food kit would turn dark | Several Kenney packs name a material `colormap`. Weathering is now limited to the town kit |
| Kitchen models face backwards | Stove, fridge and sink are turned by π |
| Black skin and white eyes on characters | The pack's art style. Natural tones are applied at runtime (`SKIN_TONES`) |
| Character holding a weapon | Removed at load |
| Story picture stuck forever | `AnimatePresence mode="wait"` waited on an exiting child with an endless animation. **Don't put infinite framer animations inside waited exits** |
| Story pages cut the voice off | A text-length timer started before the audio had downloaded. Now event-driven |
| All voices would switch off | Empty narrator voice returned 501. Now falls back to the buddy |
| ElevenLabs 429 | Too many requests at once. Now queued |
| Boil-dry still "boiling" | Fixed in `water.ts` |
| KG label covered the **A** | Large KG labels. Stalls moved, with smaller names. **Check overlaps whenever sizes change** |
| `Element type is invalid` in `Body` (in the dev log) | Logged while files were being edited; type-check and build passed afterwards. Not confirmed in a browser |
| Hydration mismatch warning | Came from a browser extension on the user's machine, not the app |
| Wrong folder name | `asntrounate/` is really spelled that way on disk |

Useful when debugging the user's session: `.next/dev/logs/next-development.log`.

---

## 7. Testing: what was done and what was not

**The test scripts were written in a temporary scratch folder and are NOT in the project.** You probably won't have them. To rebuild them: transpile `lib/**/*.ts` (skip `lib/server`) to CommonJS with `typescript`'s `transpileModule`, then run them in Node.

| Check | What it did |
|---|---|
| Missions | For all 79: not solved at start, a blank "check" fails, `solve` completes it, 600 random taps break nothing, model files exist, spoken lines ≤ 300 characters |
| Games | The bot finished all 18 and the 44 KG lesson games at 30 fps; random key presses broke nothing |
| Lessons | Unique ids, every activity used, chapter and subject limits, quizzes sampled many times |
| Water sim | Ice stays at 0 °C while melting, water holds 100 °C while boiling, no water created, safety rules |
| Story timing | Real `audio.ts` and `narrate.ts` with a fake clock and audio: 10 cases (long voice, slow download, interruption, muted, blocked playback, service failure, no response, no end event) |
| ElevenLabs | Real requests: four buddy voices, narrator fallback, a sound effect, several simultaneous lines |
| Files | A temporary server returned the model files and linked textures used by activities and games |
| Layout | Offline still pictures from the real model files (Python/PIL), and screen-position calculations for the KG green |

Last runs of type-check, lint and production build passed. Mission, game and lesson checks were last run before the story fix; the later changes were to audio, scene layout and the buddy marker.

**Never verified in a real browser:** essentially everything visual or interactive, including keyboard and touch feel, animations and effects, the story screen, KG's colours and text sizes, house interiors, phone layouts, the buddy marker, and the latest label positions.

Limits of the offline pictures: no real HTML labels, lighting, effects or app colour changes, and the buddy is a placeholder. The final KG balloon tweak was not re-rendered. The KG green positions are estimates: clear on 7 wide screen sizes; for upright screens about 3% overlap was calculated for the final size and position.

---

## 7b. Added 2026-11-30: the KG school (read this)

The team now works in the Git repository folder `Bagless/`; the older `little-kids/` folder is out of date. The team has since added HTML games (`lib/games/html.ts`, `GameFrame`), a Grades 4–5 dashboard, per-page science videos, and removed unused model files.

New KG flow (replaces the village green and, for Letters, the village path): `components/screens/SchoolScreen.tsx` and `components/three/school/` (`Outside`, `Hall`, `Corridor`, `Classroom`, `SchoolScene`, `shared`). State is `SchoolAt` in `lib/schoolhouse.ts`.
- `SCHOOL_SUBJECTS` is `letters` only, as agreed: Letters first as a sample. Other KG doors open the old village path.
- Living characters: `components/three/Mascot.tsx` (code-made, approved by the user), `lib/mascot.ts` (places eyes, mouth and limbs from the glyph's pixels). `mouthOpen()` in `lib/audio.ts` follows the clip's loudness.
- The performance marks lesson part 0 (Story) as passed. `LessonScreen` takes `startPart` and `place`.
- Teacher pointing: `lib/aim.ts` rotates `UpperArmL` and `LowerArmL` each frame; tested on the real model in Node.
- Seated positions in `Classroom.tsx` match the packs' `SitDown` pose (hips about 0.14 of the height behind the origin). **The frog astronaut has no sit animation**: as the child's buddy it stands beside the desk, and it is never a classmate.
- `Walker` already draws the buddy marker. Its `rest` prop sets which way the buddy faces when standing (in the school: towards the door, not the child).
- The corridor is in perspective with doors alternating left and right (`Corridor.tsx`). **The sign positions and camera were calculated so no sign hides another**; re-check them if you change the camera, door spacing or chapter count (tested with 5).
- Corridor signs sit above their doors and rise with distance (`signY`, `SIGN_OUT`, `SIGN_WIDTH`). To fit them, the corridor has **no visible title** (kept for screen readers). Positions were checked against door frames, other signs and the two corner buttons on six wide screen sizes.
- Balloon games: balloons float behind the buddy (`BALLOON_Z`, spread by `SPREAD` so they line up) and the camera is farther back.
- Drip's Big Change v2 (the team's HTML game) was recoloured: no tone mapping, softer lights, bold ice, water and steam with dark outlines, stronger pads, floors and seas. Git has the previous version.
- KG classrooms: straight rows facing the board, coloured furniture, and decorations in `school/decor.tsx`. Lights only glow and breathe slowly; keep it that way (no flashing for young children).
- Checked with still renders (not the app itself), a face-placement test over 69 glyphs, the arm test, scripts for all 26 letters, type-check, lint of app code, build, file requests and two real voice lines. **Not seen in a browser.**
- `npx eslint .` reports errors in `public/Drip's Big Change game/support.js` (the team's file). Lint app code with `npx eslint app components lib`.

## 7c. Added 2026-11-30: sign-in and water lab clips

- `components/Portal.tsx` is now the first screen (loaded by `GameLoader`). It shows the dashboard's sign-in, then routes with `lib/session.ts`: KG and Grades 1–3 students to their world; Grades 4–5 students and all other roles to the dashboard. Grade 4 is treated like Grade 5.
- The dashboard posts `bs-login` and `bs-logout` to the app (`tellApp` in its script). **A new export of the dashboard will lose this.** The app accepts these only from its own origin.
- The session is kept in `sessionStorage` (`little-worlds:session`). Progress is per account (`little-worlds:v1:<account id>`). Progress saved before sign-in existed is not carried over.
- **It is a demo sign-in, not security.** This must be fixed with server-side sign-in before launch.
- The dashboard's sign-in video is `public/login-av1.mp4`. It is an H.264 file although the page labels it AV1, and `login.mp4` and `login-poster.jpg` are missing.
- Water lab story: clips 1 and 2 changed places, each with its caption. The files are now `science-water-lab-v2-1..4.mp4` (lesson field `clips`), because videos are cached for a day.
- Checked: sign-in, sign-out and routing run with the dashboard's own code for all 36 demo accounts; type-check, lint, build and file requests. **Not seen in a browser.**

## 8. Open items

**Next:** wait for the user's check of KG size and look, story voice timing, the games, the buddy marker, and the **A** on the KG green. Ask for class, lesson, page or screen, and a screenshot.

**Before any public launch:**
1. **Licences** (see `ASSETS.md`). Unconfirmed: Medieval Village Pack, `hospital-buildings/`, `vehicles/`. CC BY items need credit: the saloon (creator name still needed) and the stethoscope (confirm). **There is no credits screen yet.**
2. **Protect the voice routes** (sign-in or a real rate limit). Strangers could otherwise spend the credits. The disk cache has no size limit and may not work on serverless hosts.
3. **Clean `public/`** (about 860 MB and 7,300 files, mostly unused formats and packs). Everything there is deployed. It also causes a Turbopack "broad pattern" warning from `app/page.tsx`. Keep licence files.
4. **Teacher review** of all lesson text, quizzes and the simplified science. No curriculum has been matched.
5. Check **children's privacy rules** and **ElevenLabs terms** for child-directed apps.

**Minor / known:**
- `README.md` still says repeats are cached only in memory; they are now cached on disk too.
- `THREE.Clock` deprecation warnings in the console.
- Background ambience is the same in every village (birds, even in space).
- `kenney_pirate-kit/` is downloaded but unused (it was meant for Geography). A beaker model and Natural Earth map were once suggested and are **not needed**.
- On hold: the soccer buddy and soccer village.
