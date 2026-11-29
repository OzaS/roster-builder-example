import type { ReactNode } from "react";
import { WinCaption } from "../../frames";
import type { DSource } from "../../directions/direction-d-content";
import { layout } from "../../language/layout";
import { BackForward, Sidebar, SourceList, Win, type Mode } from "../editor/shell";
import { PageTools } from "../editor/toolbar";
import { DATASET, sgSources } from "./data";
import "../editor/feedback.css";
import "../editor/pins.css";
import "../tools/tools.css";
import "../start/start.css";
import "../editor/page-edit.css";
import "./sg2b.css";

/**
 * The editor window of the SG2b-D screens (Proposal, 2026-11-28): Direction D's sidebar, source list and page column
 * on the Lantern Marches dataset, composed from the E1 parts (D and every approved screen stay as they are). Windows
 * draws the caption buttons at the end of the page's header row, as the pinned pages screen does.
 */
export type Platform = "mac" | "windows";

export function SgEditor({ mode, platform = "mac", large, width = layout.windowDesign, interactive, onClaim, sources = sgSources, list, listSource, entry, crumbs, back, status, tools = true,
  page, menu, overlay, foot, newModule, toast }: {
  mode: Mode; platform?: Platform; large?: boolean; width?: number; interactive: boolean; onClaim?: () => void;
  sources?: DSource[];
  /** The source list: a custom node, or `listSource` drawn by D's SourceList; `null` folds it. */
  list?: ReactNode | null; listSource?: DSource; entry?: string | null;
  crumbs: ReactNode; back?: string; status?: ReactNode; tools?: boolean;
  page: ReactNode; menu?: ReactNode; overlay?: ReactNode; foot?: ReactNode;
  newModule?: { hover?: boolean }; toast?: ReactNode;
}) {
  const shownList = list === null ? null : list ?? (listSource ? <SourceList width={layout.sourceList} source={listSource} entry={entry} platform={platform} /> : null);
  const columns = `${layout.sidebar}px ${shownList ? layout.sourceList : 0}px minmax(${layout.pageMin}px, 1fr) 0px`;
  return (
    <Win mode={mode} width={width} large={large} interactive={interactive} onClaim={onClaim} platform={platform}>
      <div className="cg-tl-contents" inert={overlay ? true : undefined}>
        <div className="d-grid cg-fb-grid" style={{ gridTemplateColumns: columns }}>
          <Sidebar width={layout.sidebar} source={listSource?.id ?? null} entry={entry ?? null} updates={0} platform={platform} newModule={newModule}
            dataset={{ ...DATASET, sources }} redundancy={{ count: "9" }} foot={foot} />
          {shownList ?? <section className="d-src" aria-hidden />}
          <main className="d-main" aria-label="Page">
            <header className={`d-top${platform === "windows" ? " cg-pin-top-win" : ""}`}>
              <BackForward back={back} />
              <span className="d-crumbs">{crumbs}</span>
              <span className="d-spacer" />
              {status}
              {tools ? <PageTools interactive={interactive} menu={false} tip={null} source={false} platform={platform} /> : null}
              {platform === "windows" ? <WinCaption /> : null}
            </header>
            {page}
            {menu}
            {toast}
          </main>
          <aside className="d-panel" aria-hidden />
        </div>
      </div>
      {overlay}
    </Win>
  );
}

/** A key as each platform writes it. */
export const keyOf = (platform: Platform, mac: string, win: string) => (platform === "windows" ? win : mac);
