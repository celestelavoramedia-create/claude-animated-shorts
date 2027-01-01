// Every short is one import + one entry in SHORTS. scripts/new-short.mjs adds both at the marker lines.
import React from "react";
import { Composition, registerRoot } from "remotion";
// @imports

const SHORTS: { id: string; component: React.FC; frames: number }[] = [
  // @shorts
];

registerRoot(() => (
  <>
    {SHORTS.map((s) => <Composition key={s.id} id={s.id} component={s.component} durationInFrames={s.frames} fps={30} width={1080} height={1920} />)}
  </>
));
