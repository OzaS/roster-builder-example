import type { E1Screen } from "./types";
import { startScreens } from "./start";
import { editorScreens } from "./editor";
import { toolScreens } from "./tools";
import { layerScreens } from "./layers";
import { redundancyScreens } from "./redundancy";
import { sg2bScreens } from "./sg2b";

/** Every E1 screen in page order. Each part keeps its own list so they can grow independently. */
export const e1Screens: E1Screen[] = [
  ...startScreens,
  ...editorScreens,
  ...toolScreens,
  ...layerScreens,
  ...redundancyScreens,
  ...sg2bScreens,
];

export const e1ScreenById = (id: string | null) => e1Screens.find((screen) => screen.id === id);
