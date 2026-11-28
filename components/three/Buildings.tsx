"use client";

import { isBright } from "@/lib/look";
import { town } from "@/lib/models";
import { isKit, type House, type SignColours } from "@/lib/worlds";
import { WoodBoard } from "./boards";
import { Fit } from "./Fit";
import { Kit } from "./Model";

type BlockProps = {
  /** Width in kit squares. Every block is one square deep. */
  width: number;
  floors: number;
  walls: "wall" | "wall-wood";
  roof: "roof-gable" | "roof-high-gable" | "roof-point" | "roof-high-point";
  door?: boolean;
  position?: [number, number, number];
};

const FRONT = -Math.PI / 2;

/** Snaps wall panels into rooms and puts a roof on top. Units are kit squares. */
function TownBlock({ width, floors, walls, roof, door, position }: BlockProps) {
  const cells = Array.from({ length: width }, (_, i) => i - (width - 1) / 2);
  const doorAt = Math.floor((width - 1) / 2);
  return (
    <group position={position}>
      {Array.from({ length: floors }, (_, floor) =>
        cells.map((x, i) => {
          const isDoor = door && floor === 0 && i === doorAt;
          const window = walls === "wall" && floor > 0 ? "wall-window-round" : `${walls}-window-shutters`;
          return (
            <group key={`${floor}-${i}`} position={[x, floor, 0]}>
              {/* Each panel sits on one side of its square, so turning it picks the side. */}
              <Kit src={town(isDoor ? `${walls}-door` : window)} turn={FRONT} />
              <Kit src={town(walls)} turn={-FRONT} />
              {i === 0 && <Kit src={town(floor > 0 ? window : walls)} turn={Math.PI} />}
              {i === width - 1 && <Kit src={town(floor > 0 ? window : walls)} />}
            </group>
          );
        }),
      )}
      {cells.map((x) => (
        <Kit key={x} src={town(roof)} position={[x, floors, 0]} />
      ))}
    </group>
  );
}

const COTTAGES: Pick<BlockProps, "width" | "floors" | "walls" | "roof">[] = [
  { width: 2, floors: 1, walls: "wall", roof: "roof-high-gable" },
  { width: 2, floors: 2, walls: "wall-wood", roof: "roof-gable" },
  { width: 3, floors: 1, walls: "wall", roof: "roof-gable" },
  { width: 2, floors: 2, walls: "wall", roof: "roof-gable" },
  { width: 3, floors: 1, walls: "wall-wood", roof: "roof-high-gable" },
];

const BANNERS = ["banner-red", "banner-green"];

/** Where a house's front wall sits, measured from the middle of its plot. */
const FRONT_Z = 1.7;

/** How high a building's name label should float. */
export function roofHeight(house: House, index: number) {
  if (!isKit(house)) return house.h ?? 4.5;
  return house.kit === "keep" ? 7.4 : house.kit === "barn" ? 4.9 : COTTAGES[index % COTTAGES.length].floors * 1.8 + 2.7;
}

/** A house assembled from Fantasy Town Kit pieces. */
function KitHouse({ kit, index }: { kit: "cottage" | "barn" | "keep"; index: number }) {
  const cottage = COTTAGES[index % COTTAGES.length];
  const banner = town(BANNERS[index % BANNERS.length]);
  const front = kit === "keep" ? 1.35 : 1.28;
  return (
    <>
      {kit === "keep" ? (
        <group scale={[1.75, 1.75, 2]}>
          <TownBlock width={1} floors={3} walls="wall" roof="roof-high-point" door />
          {[-1, 1].map((x) => (
            <TownBlock key={x} position={[x, 0, -0.08]} width={1} floors={index % 2 ? 2 : 1} walls="wall" roof="roof-point" />
          ))}
        </group>
      ) : (
        <group scale={[1.8, 1.8, 2.3]}>
          {kit === "barn" ? (
            <TownBlock width={3} floors={index % 2 ? 2 : 1} walls="wall-wood" roof="roof-high-gable" door />
          ) : (
            <TownBlock {...cottage} door />
          )}
          <Kit src={town("chimney")} position={[-0.55, (kit === "barn" ? 1 + (index % 2) : cottage.floors) + 0.15, -0.15]} />
        </group>
      )}
      {[-1, 1].map((side) => (
        <Kit key={side} src={banner} turn={FRONT} position={[side * (kit === "keep" ? 0.62 : 1.55), 0.35, front - 0.5]} scale={1.35} />
      ))}
    </>
  );
}

/** One chapter's building, with a signpost showing what is taught inside. */
export function Building({ house, index, glyph, sign, ink }: { house: House; index: number; glyph: string; sign: SignColours; /** Colour of the writing in KG, instead of the dark default. */ ink?: string }) {
  // KG's signs are more than twice the size.
  const big = isBright();
  const colours = big && ink ? { ...sign, ink } : sign;
  return (
    <>
      {isKit(house) ? <KitHouse kit={house.kit} index={index} /> : <Fit model={house} position={[0, 0, FRONT_Z]} anchor="front" />}
      <group position={[big ? 2.5 : 1.75, 0, FRONT_Z + (big ? 1 : 0.55)]}>
        <mesh position={[0, 0.6, -0.1]} castShadow>
          <boxGeometry args={[0.14, 1.2, 0.14]} />
          <meshStandardMaterial color={sign.side} roughness={1} />
        </mesh>
        <WoodBoard text={glyph} position={[0, big ? 2.1 : 1.45, 0]} width={big ? 3 : 1.35} colours={colours} />
      </group>
    </>
  );
}

