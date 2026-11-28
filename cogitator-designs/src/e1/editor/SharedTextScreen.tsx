import { ArrowDownLeft, CopyMinus, CornerDownLeft, Layers, Users } from "lucide-react";
import { KindIcon } from "../../glyphs";
import type { DSource } from "../../directions/direction-d-content";
import { layout } from "../../language/layout";
import { x0Sources, x0Tables } from "../redundancy/data";
import { BackForward, Sidebar, SourceList, Win, type Mode } from "./shell";
import { PageTools } from "./toolbar";
import "../redundancy/redundancy.css";
import "./feedback.css";
import "./xl.css";

/**
 * XL-A6 (Proposal, 2026-11-28; the choice approved in principle by the user, the look not yet). A member that writes its
 * own `text: $` reads the base's entry through the fallback while its own pack has none. Editing that text writes the
 * base's shared entry by default (A, as built): every member reads it. The field's foot now names the shared text and
 * the entries that read it, and offers a second save action that writes the member's own key in the member's pack
 * instead (B, an override: the other members keep the base's text). Texts on statements the member only inherits stay
 * locked, as now. Drawn on the X0 dataset as the review page drew it: R7 (Rally) extracted, and Ember Guild's Rally
 * writes its own `text: $`.
 */
export type SharedTextState = "choice" | "saved-own";
export const sharedTextStates: SharedTextState[] = ["choice", "saved-own"];

const RALLY = "ember-guild:rally";
const EDITED = "Once per round, one friendly unit within 8\" that is retreating may stop and face the enemy.";
const OWN_TIP = "Writes rally.text to ember-guild/text/en.dkl, an override of Common Kit’s text: Moss Covenant’s and Tide Compact’s Rally keep Common Kit’s";
const SHARED_TIP = "Writes rally.text in common-kit/text/en.dkl: Ember Guild’s, Moss Covenant’s and Tide Compact’s Rally read it";

/** Ember Guild's entries with its two rules (the shared X0 list holds only its units). */
const emberGuild: DSource = (() => {
  const base = x0Sources.find((s) => s.id === "ember-guild")!;
  return { ...base, groups: [{ label: "Rules", rows: [{ id: "ember-guild:forge-oath", name: "Forge Oath", kind: "rule" }, { id: RALLY, name: "Rally", kind: "rule" }] }, ...base.groups] };
})();
const sources = x0Sources.map((s) => (s.id === "ember-guild" ? emberGuild : s));

/** The Text block being edited: the head as built (the base's pack), the text with the caret, then the foot with the choice. */
function SharedTextField() {
  return (
    <div className="cg-textblock cg-xl-field" role="group" aria-label="Text, en, from the text pack common-kit/text/en.dkl: editing">
      <span className="cg-textblock-head"><strong>Text</strong><span className="cg-lang-tag">en</span><span>from the text pack</span><span className="mono">common-kit/text/en.dkl</span></span>
      <p className="cg-xl-value">{EDITED}<span className="cg-caret" aria-hidden /></p>
      <div className="cg-xl-foot">
        <p className="cg-xl-shared"><Users size={13} /> <strong>Shared text:</strong> Common Kit’s <span className="mono">rally.text</span>, read by 3 entries: Ember Guild’s, Moss Covenant’s and Tide Compact’s Rally.</p>
        <button type="button" className="d-btn sm primary" title={SHARED_TIP}>Save shared text<kbd>↵</kbd></button>
        <button type="button" className="d-btn sm" title={OWN_TIP}>Save as Ember Guild’s own<kbd>⌥↵</kbd></button>
        <span className="cg-xl-keys">Esc cancels</span>
      </div>
    </div>
  );
}

/** After Save as Ember Guild's own: the head names the member's pack; a line says the shared text stays for the others. */
function OwnTextBlock() {
  return (
    <>
      <div className="cg-textblock" role="button" tabIndex={0} aria-label="Text, en, from the text pack ember-guild/text/en.dkl: click to edit" title="Edit the text in the text pack">
        <span className="cg-textblock-head"><strong>Text</strong><span className="cg-lang-tag">en</span><span>from the text pack</span><span className="mono">ember-guild/text/en.dkl</span><span className="cg-textblock-edit">Click to edit</span></span>
        <p>{EDITED}</p>
      </div>
      <p className="cg-xl-after"><span className="cg-rd-own">own</span> Ember Guild’s own text. Common Kit’s shared text stays for Moss Covenant’s and Tide Compact’s Rally.</p>
    </>
  );
}

function RallyPage({ state }: { state: SharedTextState }) {
  return (
    <article className="d-page cg-linked-page">
      <button type="button" className="cg-from" title="Back (⌘[)"><CornerDownLeft size={13} />From Ash Priest<kbd>⌘[</kbd></button>
      <div className="d-pageicon"><KindIcon kind="rule" size={28} /></div>
      <h1>Rally</h1>
      <p className="d-backlinks">
        <ArrowDownLeft size={14} />
        <button type="button" className="cg-backlinks-btn" title="List every place that refers to this entry (⇧F12)">2 backlinks<kbd>⇧F12</kbd></button>
        <span className="d-mention">Ash Priest</span><span className="d-mention">Forge Master</span>
      </p>
      <dl className="d-props">
        <div><dt><KindIcon kind="rule" size={14} />Kind</dt><dd>Rule<span className="d-muted"><span className="mono">{RALLY}</span></span></dd></div>
        <div className="cg-rd-extends"><dt><CopyMinus size={14} />Extends</dt><dd><span className="d-mention">Rally</span><span className="d-muted">in Common Kit · 0 inherited, {state === "saved-own" ? "1 own, its own text" : "1 own"}</span><button type="button" className="cg-linkbtn" title="Copy what it inherits into this entry and drop extends (Entry › Make Independent…)">Make independent…</button></dd></div>
        <div><dt><Layers size={14} />Layer</dt><dd>Base</dd></div>
      </dl>
      {state === "choice" ? <SharedTextField /> : <OwnTextBlock />}
      <div className="d-blocks">
        <div className="d-block i0 typing"><span className="d-tog-space" /><span className="d-slashbtn"><span className="d-slash">/</span><span className="d-placeholder">Type / to insert the first statement, or start with a keyword: <code>cost</code>, <code>model</code>, <code>cat</code>, <code>use</code></span></span></div>
      </div>
    </article>
  );
}

export function SharedTextScreen({ mode, state = "choice", interactive }: { mode: Mode; state?: string; interactive: boolean }) {
  const s = (sharedTextStates.includes(state as SharedTextState) ? state : "choice") as SharedTextState;
  const columns = `${layout.sidebar}px ${layout.sourceList}px minmax(${layout.pageMin}px, 1fr) 0px`;
  return (
    <Win mode={mode} interactive={interactive}>
      <div className="d-grid cg-fb-grid" style={{ gridTemplateColumns: columns }}>
        <Sidebar width={layout.sidebar} source="ember-guild" entry={RALLY} updates={0} dataset={{ name: "Lantern Marches", mark: "L", sources, tables: x0Tables }} redundancy={{ count: "6" }}
          foot={s === "saved-own" ? <><span className="d-dot cg-dot-warn" />Unsaved · 1 file</> : undefined} />
        <SourceList width={layout.sourceList} source={emberGuild} entry={RALLY} />
        <main className="d-main" aria-label="Entry">
          <header className="d-top">
            <BackForward back="Ash Priest" />
            <span className="d-crumbs">Ember Guild<span>/</span>Rally</span>
            <span className="d-spacer" />
            {s === "saved-own" ? <span className="d-muted">Edited just now</span> : null}
            <PageTools key={s} interactive={interactive} menu={false} tip={null} source={false} />
          </header>
          <div className="d-scroll helper-floating">
            <div className="d-doc"><RallyPage state={s} /></div>
          </div>
        </main>
        <aside className="d-panel" aria-hidden />
      </div>
    </Win>
  );
}
