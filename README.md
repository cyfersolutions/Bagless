# Little Worlds

A 3D learning village with a level for each class. Each lesson has three parts in order: story, play, quiz.

| Class | Worlds | How busy the village is |
|---|---|---|
| KG | ABC Village, Number Farm, Shape Kingdom (48 lessons) | Calm: fewer plants, walkers and buildings, bigger buttons, no typed chat |
| Grades 1–3 | Science, Maths, English (9 lessons) | Medium |
| Grades 4–5 | Science, Maths, Health & Food (16 lessons) | Full |

For Grades 1–5, the "play" part is a set of hands-on missions: the child sometimes guesses first, tries, and then sees what was learned. In the science labs, times are shortened and the drawings (such as the particle magnifier) are simplified. **A teacher should review the lesson wording and quizzes before real use.** They have not been matched to a particular curriculum.

To add or change an activity, edit `lib/activities/`. Each mission lists the commands that solve it (`solve`), which makes it possible to test every mission without a browser.

The child picks a buddy, and the buddy brings a village of their own: buildings, plants, vehicles, animals, sky and house interiors.

| Buddy | Village |
|---|---|
| Milo the wizard | Magic Village |
| Cody the cowboy | Cowboy Town |
| Doctor Ben | Health Town |
| Finn the astronaut | Space Station |

A soccer buddy is planned.

## Games

Each class has six games under the **Games** button: conveyor belts, balloon pop and hurdle adventures. KG's letter, number, shape and colour lessons use them as their "play" step. Keys: ← → to move, Space to grab, throw or jump, 1–3 to answer. Tablets use the on-screen buttons. Game rules are in `lib/games/`.

## Run

```bash
nvm use        # Node 26 (.nvmrc)
npm install
npm run dev    # http://localhost:3000
```

## Voices and sounds (ElevenLabs)

```bash
cp .env.example .env.local   # then fill in the key and voice IDs
```

Add one voice ID per buddy (`ELEVENLABS_VOICE_WIZARD`, `_COWBOY`, `_DOCTOR`, `_ASTRONAUT`) and, if you like, `ELEVENLABS_VOICE_NARRATOR`. A buddy left empty uses the narrator. Without a narrator voice, the child's chosen buddy reads everything.

`.env` and `.env.local` are ignored by Git. **Never put a real key in `.env.example`**, which is meant to be shared. Generated audio is saved in `.cache/audio`, so a line is only paid for once on this computer.

Restart `npm run dev` afterwards. Without a key, the app uses the browser's voice and simple tones.

- The key stays on the server (`app/api/speech`, `app/api/sound`).
- Generating speech and sound effects uses ElevenLabs credits. Repeats are cached in memory until the server restarts.
- The child's name is replaced with "friend" before text is sent. Chat messages typed by the child are never sent.
- **Before going public:** these two endpoints only have a same-site check and a simple rate limit. Add sign-in or a stronger limit, or others could use up your credits.

## Where things are

| Path | What |
|---|---|
| `lib/content.ts` | Classes, KG lessons, games and quizzes |
| `lib/school.ts` | Stories and quizzes for Grades 1–5 |
| `lib/activities/` | Rules and missions of the hands-on activities (`engine.ts` has the shared kinds) |
| `components/lab/MissionLab.tsx`, `components/three/ActivityScene.tsx` | The screen and 3D scene that play any activity |
| `lib/labs/water.ts` | The water lab's science rules and missions (no 3D, so it can be tested alone) |
| `components/lab/`, `components/three/LabScene.tsx` | The water lab's screen and 3D scene |
| `lib/buddyBrain.ts` | What the buddy can answer in chat |
| `lib/progress.ts` | Progress, homework and attendance (browser localStorage) |
| `lib/worlds.ts` | Everything that makes up each buddy's village. Edit this to change what stands where |
| `components/three/` | Village, house interiors, buddy picker, camera |
| `components/ui/` | Homework, attendance and chat panels |
| `public/` | Models and media, see [ASSETS.md](ASSETS.md) |

## Current limits

- The buddy's chat replies are written in advance; it is not an AI chatbot.
- Homework is chosen by the app, not set by a teacher.
- Attendance means "opened the app and tapped the stamp". It is not a school register.
- Everything is saved in one browser. There are no accounts or backend.
