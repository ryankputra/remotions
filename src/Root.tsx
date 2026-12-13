// The template's only composition. Register each new video next to it (see STYLE.md).
import React from "react";
import { Composition } from "remotion";
import { InvisibleShort, INVISIBLE_FRAMES } from "./videos/invisible/Invisible";
import { IklanRyt } from "./videos/iklan-ryt/IklanRyt";
import { TOTAL as IklanRytFrames } from "./videos/iklan-ryt/theme";

export const Root: React.FC = () => (
  <>
    <Composition id="InvisibleShort" component={InvisibleShort} durationInFrames={INVISIBLE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="IklanRyt" component={IklanRyt} durationInFrames={IklanRytFrames} fps={30} width={1080} height={1920} />
  </>
);
