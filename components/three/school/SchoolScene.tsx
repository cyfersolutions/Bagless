"use client";

import { Canvas } from "@react-three/fiber";
import type { ComponentProps } from "react";
import { LabelStage } from "../Label";
import { Classroom } from "./Classroom";
import { Corridor } from "./Corridor";
import { Hall } from "./Hall";
import { Outside } from "./Outside";

export type SchoolSceneProps =
  | ({ room: "outside" } & ComponentProps<typeof Outside>)
  | ({ room: "hall" } & ComponentProps<typeof Hall>)
  | ({ room: "corridor" } & ComponentProps<typeof Corridor>)
  | ({ room: "class" } & ComponentProps<typeof Classroom>);

/** One canvas for the whole school. Each part is built afresh when the child moves into it. */
export default function SchoolScene(props: SchoolSceneProps) {
  return (
    <LabelStage>
      <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 34, position: [0, 8, 18] }} className="touch-none">
        {props.room === "outside" ? <Outside {...props} /> : null}
        {props.room === "hall" ? <Hall key="hall" {...props} /> : null}
        {props.room === "corridor" ? <Corridor key={props.subject.id} {...props} /> : null}
        {props.room === "class" ? <Classroom key={props.chapter.id} {...props} /> : null}
      </Canvas>
    </LabelStage>
  );
}
