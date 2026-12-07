import { createContext, createElement, useContext, type ReactNode } from "react";
import { createTrack, type DesignTrack } from "@designs/kit";

/**
 * The Battle Augur design track (DEC-074): Current is what the app ships, Next is designed but not yet built
 * (src/design-data/next-track.json). The store comes from the design kit; these names are what the gallery imports.
 * The root attribute is `data-look`, so the Next styles in `src/styles/next/` are scoped to `:root[data-look="next"]`.
 *
 * The open look (AI-1, promoted 2026-12-06): what the app built moved from Next to Current. Its rules are scoped to
 * `:root[data-look]` (every track, at the specificity the Next rules had, so the cascade is unchanged) and its markup reads
 * `useOpenLook()`. Frames the open look does not cover (the foldable, the archived tablet sketch) are wrapped in
 * `PinClassic`: they keep the earlier look on both tracks.
 */
export type { DesignTrack };
/** @deprecated Older name of {@link DesignTrack}. */
export type DesignLook = DesignTrack;

export const augurTrack = createTrack("roster-builder.look.v1");
export const { getTrack, setTrack, useTrack, useLook, useNextLook, PinLook } = augurTrack;

const Classic = createContext(false);

/** True for design markup in the open look (Current and Next); false inside `PinClassic`. */
export const useOpenLook = () => !useContext(Classic);

/** Keeps a subtree on the earlier look whatever the track: Next markup off (`PinLook current`) and the open look off. */
export const PinClassic = ({ children }: { children: ReactNode }) =>
  createElement(Classic.Provider, { value: true }, createElement(PinLook, { look: "current", children }));

/** @deprecated Older names. */
export const getLook = getTrack;
export const setLook = setTrack;
