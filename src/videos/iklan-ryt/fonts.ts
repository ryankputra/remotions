import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

// Bundled faces only: the render machine must never fetch a font from the network.
const FACES: { family: string; file: string; weight: string }[] = [
  { family: "ArchivoBlack", file: "fonts/ArchivoBlack-Regular.ttf", weight: "400" },
  { family: "Inter", file: "fonts/Inter-400.woff2", weight: "400" },
  { family: "Inter", file: "fonts/Inter-600.woff2", weight: "600" },
  { family: "Inter", file: "fonts/Inter-700.woff2", weight: "700" },
  { family: "Inter", file: "fonts/Inter-800.woff2", weight: "800" },
];

export const useBrandFonts = (): boolean => {
  const [handle] = useState(() => delayRender("brand fonts"));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = FACES.map(async (f) => {
      const face = new FontFace(f.family, `url(${staticFile(f.file)})`, { weight: f.weight });
      await face.load();
      // TS 5.8's DOM lib omits FontFaceSet.add
      (document.fonts as unknown as { add: (f: FontFace) => void }).add(face);
    });

    Promise.all(load)
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) setReady(true);
        continueRender(handle);
      });

    return () => {
      cancelled = true;
    };
  }, [handle]);

  return ready;
};
