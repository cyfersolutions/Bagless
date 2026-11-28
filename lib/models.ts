// Every 3D model the app uses, all from public/assets/models. See ASSETS.md for
// where each pack came from and its licence.

import type { BuddyId } from "./content";

const ROOT = "/assets/models";
const url = (path: string) => encodeURI(`${ROOT}/${path}`);

export const town = (name: string) => url(`kenney_fantasy-town-kit_2.0/Models/GLB format/${name}.glb`);
export const nature = (name: string) => url(`kenney_nature-kit/Models/GLTF format/${name}.glb`);
export const character = (name: string) => url(`characters/glTF/${name}.gltf`);
export const animal = (name: string) => url(`animals/glTF/${name}.gltf`);

/** Space pack ("asntrounate" is the folder's name on disk). */
export const space = (name: string) => url(`asntrounate/Environment/GLTF/${name}.gltf`);
export const spaceCraft = (name: string) => url(`asntrounate/Vehicles/GLTF/${name}.gltf`);
export const spaceItem = (name: string) => url(`asntrounate/Items/GLTF/${name}.gltf`);
export const spaceCrew = (name: string) => url(`asntrounate/Characters/GLTF/${name}.gltf`);
export const medieval = (name: string) => url(`Medieval Village Pack-glb/${name}.glb`);
export const fantasy = (name: string) => url(`Fantasy Props MegaKit[Standard]/Exports/glTF/${name}.gltf`);
export const townBuilding = (name: string) => url(`hospital-buildings/OBJ/${name}.obj`);
export const townTexture = (name: string) => url(`hospital-buildings/Textures/${name}.png`);
export const vehicle = (name: string) => url(`vehicles/OBJ/${name}.obj`);

export const DOWNLOADS = {
  saloon: url("low-poly-saloon-wild-west-building/source/Low Poly Saloon - Wild West Building.glb"),
  hay: url("Hay by Quaternius - Yu8TOERkpw.glb"),
  crystal: url("Mineral by Quaternius - STixpWYaTd.glb"),
  firstAid: url("First Aid Kit by Quaternius - wP00rePSRD.glb"),
  stethoscope: url("Stethoscope by Poly by Google - a1ukOFrR9nJ.glb"),
};

export const food = (name: string) => url(`kenney_food-kit/Models/GLB format/${name}.glb`);

/** The water lab's things. The Kenney kitchen pieces face backwards, so they are turned round. */
export const LAB = {
  stove: { src: url("Kitchen Stove by Kenney - kTJU2y4R15.glb"), h: 1.2, turn: Math.PI },
  fridge: { src: url("Kitchen Fridge Large by Kenney - McgsrFB5x6.glb"), h: 2.6, turn: Math.PI },
  sink: {
    src: url("Kitchen Sink by Kenney - nNGtcp9qK2/kitchenSink.obj"),
    h: 1.307,
    turn: Math.PI,
    // The OBJ loader doesn't read the colour file, so its colours are repeated here.
    colors: { wood: "#c97a4a", woodDark: "#8a4a2a", metal: "#9bb8bf", metalDark: "#33474a", metalLight: "#e2f5e8", _defaultMat: "#ffffff" },
  },
  kettle: { src: url("Kettle by Isa Lousberg - vhYEWaQZvT.glb"), h: 0.65 },
  globe: { src: url("Globe by CreativeTrio - Y4Dof9b2p5.glb"), h: 0.85 },
  pot: { src: food("pot") },
  potLid: { src: food("pot-lid") },
  table: { src: fantasy("Table_Large"), w: 2.6 },
  cabinet: { src: fantasy("Cabinet"), h: 1.1 },
  bucket: { src: fantasy("Bucket_Wooden_1"), h: 0.6 },
  box: { src: fantasy("Crate_Wooden"), h: 0.85 },
  cloth: fantasy("Banner_1_Cloth"),
  post: { src: town("pillar-wood"), h: 2.4 },
  planks: town("planks"),
};

export const BUDDY_MODELS: Record<BuddyId, string> = {
  wizard: character("Wizard"),
  cowboy: character("Cowboy_Male"),
  doctor: character("Doctor_Male_Young"),
  astronaut: spaceCrew("Astronaut_FinnTheFrog"),
};

/**
 * The character pack ships with black skin and white eyes as an art style.
 * These natural tones replace it. Delete this to get the original look back.
 */
export const SKIN_TONES: Record<string, string> = {
  Wizard: "#e3b08c",
  Cowboy_Male: "#c98d65",
  Cowboy_Female: "#a8704a",
  Doctor_Male_Young: "#d9a27c",
  Doctor_Female_Young: "#dba27c",
  Casual3_Male: "#b98058",
  Casual_Female: "#d9a077",
  Casual2_Male: "#a9714b",
  Casual2_Female: "#e6b591",
  Casual_Bald: "#8f5f3f",
  Doctor_Male_Old: "#d7a47e",
  Doctor_Female_Old: "#a56d48",
  Viking_Male: "#d49a72",
  Casual3_Female: "#9c6843",
  Worker_Male: "#c68a62",
  Viking_Female: "#e0ad8a",
  Elf: "#b97e55",
  Chef_Male: "#a87049",
};
