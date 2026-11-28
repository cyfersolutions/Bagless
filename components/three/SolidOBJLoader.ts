import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";

/**
 * Three's loader draws a whole object as lines if it holds even one stray line,
 * which Hospital.obj does. Buildings only need their faces, so lines are dropped.
 */
export class SolidOBJLoader extends OBJLoader {
  parse(text: string) {
    return super.parse(text.replace(/^l .*$/gm, ""));
  }
}
