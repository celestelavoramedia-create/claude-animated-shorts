import React from "react";
import { Composition, registerRoot } from "remotion";
import { EmuWar } from "./EmuWar";
import { FPS, TOTAL } from "./story";
registerRoot(() => <Composition id="EmuWar" component={EmuWar} width={1080} height={1920} fps={FPS} durationInFrames={TOTAL} defaultProps={{ sound: true }} />);
