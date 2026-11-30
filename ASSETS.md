# Media

## 3D models in use (`public/assets/models/`)

| Folder or file | Used for | Source and licence |
|---|---|---|
| `kenney_fantasy-town-kit_2.0/Models/GLB format` | Timber houses, wizard and cowboy rooms, lamps | kenney.nl, CC0 |
| `kenney_nature-kit/Models/GLTF format` | Trees, grass, flowers, cactus, rocks, bridge | kenney.nl, CC0 |
| `characters/glTF` | Wizard, cowboy and doctor buddies, villagers | Quaternius, CC0 |
| `animals/glTF` | Animals | Quaternius, CC0 |
| `asntrounate/` | Space Station village and astronauts | Quaternius, CC0 (License.txt) |
| `Fantasy Props MegaKit[Standard]/Exports/glTF` | Wizard and cowboy props, stools | Quaternius, CC0 (License_Standard.txt) |
| `Medieval Village Pack-glb/` | Wizard and cowboy buildings | Listed as CC0 in a search result. **No licence file: confirm** |
| `low-poly-saloon-wild-west-building/` | Cowboy "General Store" | Sketchfab, listed as CC BY. **Credit needed: add creator's name** |
| `Stethoscope by Poly by Google - a1ukOFrR9nJ.glb` | Health Town | Listed as CC BY. **Credit Poly by Google; confirm on the download page** |
| `First Aid Kit …`, `Hay …`, `Mineral …` (`.glb`) | Props | Quaternius via Poly Pizza, listed as CC0 |
| `kenney_food-kit/Models/GLB format` | Water lab pot and lid, and the food in Grades 1–5 activities | kenney.nl, CC0 (License.txt) |
| `Kitchen Stove …`, `Kitchen Fridge Large …` (`.glb`), `Kitchen Sink …/` | Water lab | Kenney via Poly Pizza, CC0 |
| `Kettle by Isa Lousberg …glb` | Water lab | Poly Pizza, CC0 |
| `Globe by CreativeTrio …glb` | Water lab | Poly Pizza, CC0 |
| `Schoolhouse by jeremy …glb` | KG school building | Poly Pizza, **CC BY 3.0: credit required** |
| `Whiteboard by jeremy …glb` | KG classroom board | Poly Pizza, **CC BY 3.0: credit required** |
| `Locker by J-Toastie …glb` | School lockers | Poly Pizza, **CC BY 3.0: credit required** |
| `Wooden Door by Kenney …glb`, `Desk by Quaternius …glb`, `Backpack by Quaternius …glb` | School | Poly Pizza, CC0 |
| `kenney_furniture-kit/Models/GLTF format` | Desks, chairs, shelves, floor and classroom things. Its other formats are in `.vercelignore` | kenney.nl, CC0 (License.txt) |
| `characters/glTF/Suit_Female.gltf` | The teacher | Quaternius, CC0 |
| `hospital-buildings/` | Health Town buildings | **Source and licence unknown: confirm** |
| `vehicles/` | Health Town vehicles | **Source and licence unknown: confirm** |

Not used yet: `kenney_pirate-kit/`.

Not used: `Barrel by Quaternius …glb` (a blue oil drum), `Astronaut by Quaternius …glb` (the space pack's frog is used), `SoccerBall/`.

Which file is used where: `lib/worlds.ts` and `lib/models.ts`.

Changes made while loading (the files on disk are never changed):
- Calmer Town and Nature Kit colours, and natural skin tones.
- Weapons are removed from characters.
- The saloon's "SALOON" lettering is removed and replaced with "GENERAL STORE". Cowboy Town's other buildings are recoloured brown.
- The vehicle files contain only grey, so `lib/worlds.ts` colours them by part name. The building files name no texture, so it is chosen there too.

If the CC BY models stay, the app needs a credits screen or page. There isn't one yet. CC BY also asks you to note that a model was changed.

**Before going live:** everything in `public/` is deployed. Remove unused packs and formats (FBX, Blend, unused OBJ, previews) from `public/`. Keep each licence file.

## Optional files

| Folder | Files | Effect |
|---|---|---|
| `assets/audio/` | `tap`, `correct`, `wrong`, `celebrate`, `stamp`, `door`, `scroll`, `cow`, `horse`, `dog`, `deer`, `donkey`, `fox`, `splash`, `music`, `village-ambient` (`.mp3`) | Used instead of generated sounds |
| `assets/lottie/` | `confetti.json`, `star-burst.json` | Used instead of the built-in confetti |
| `assets/textures/` | `<village>-ground.jpg`, `<village>-path.jpg` (seamless), where village is `wizard`, `cowboy`, `doctor` or `astronaut` | Used instead of the painted ground |
| `videos/` | `<lesson id>-<page>.mp4`, e.g. `s-matter-1.mp4` (a lesson's `clips` name replaces its id) | Plays as that story page. Rename a file when you change it, so browsers don't show the old copy |
