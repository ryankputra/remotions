// The template's only composition. Register each new video next to it (see STYLE.md).
import React from "react";
import { Composition } from "remotion";
import { InvisibleShort, INVISIBLE_FRAMES } from "./videos/invisible/Invisible";

export const Root: React.FC = () => (
  <>
    <Composition id="InvisibleShort" component={InvisibleShort} durationInFrames={INVISIBLE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
