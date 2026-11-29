import { ArrowDownLeft, Box, ChevronDown, Eye, EyeOff, Hash, Import } from "lucide-react";
import type { ReactNode } from "react";
import { KindIcon } from "../../glyphs";
import { useWindowKeys, type Mode } from "../editor/shell";
import { emberGuild, sgSources } from "./data";
import { RefPicker } from "./picker";
import { SgEditor, type Platform } from "./shell";

/**
 * SG2b-D item 4 (G2; Proposal, 2026-11-28): Use… in the `/` menu and the reference picker, drawn as states of
 * `e1-editor-page-edits` (the page edits as built stay as they are). In a block the menu gains a Use row (`use ref`);
 * at the top level a Root use row (`root use ref`, on a module's page: `sg2b-module-page`). Choosing it opens the picker
 * in the menu's place; ↵ inserts the line, which the page draws as a mention, selected, as any inserted statement.
 * Drawn on Ember Guild's Forge Master (Lantern Marches), in its Master model's block.
 */
export type UseState = "use-menu" | "use-picker" | "use-as" | "use-inserted";
export const useStates: { id: UseState; title: string }[] = [
  { id: "use-menu", title: "SG2b-D Proposal: / menu with Use" },
  { id: "use-picker", title: "SG2b-D Proposal: Use… the reference picker, “blade”" },
  { id: "use-as", title: "SG2b-D Proposal: the picker asks for a key (as)" },
  { id: "use-inserted", title: "SG2b-D Proposal: the inserted use on the page" },
];
export const isUseState = (state?: string) => useStates.some((s) => s.id === state);

/** The `/` menu in a model block: the as-built list with Use after Profile (the design's first five stay first). */
const MENU: { icon: ReactNode; name: string; syntax: string; added?: boolean }[] = [
  { icon: <KindIcon kind="upgrade" size={15} />, name: "Upgrade", syntax: "upgrade key range" },
  { icon: <KindIcon kind="group" size={15} />, name: "Group", syntax: "group key n default ref" },
  { icon: <KindIcon kind="profile-type" size={15} />, name: "Profile", syntax: "profile key: type | values" },
  { icon: <Import size={15} />, name: "Use", syntax: "use ref [as key]", added: true },
  { icon: <KindIcon kind="cost-type" size={15} />, name: "Cost", syntax: "cost type value" },
  { icon: <EyeOff size={15} />, name: "Hide when", syntax: "hide when condition" },
  { icon: <KindIcon kind="category" size={15} />, name: "Category", syntax: "cat category" },
  { icon: <KindIcon kind="rule" size={15} />, name: "Rule", syntax: "rule key" },
  { icon: <Box size={15} />, name: "Info group", syntax: "infogroup key" },
  { icon: <Box size={15} />, name: "Max", syntax: "max value" },
  { icon: <Eye size={15} />, name: "Show when", syntax: "show when condition" },
];

function UseMenu() {
  return (
    <div className="d-slashmenu cg-pe-slashmenu cg-sg-usemenu" role="menu" aria-label="Insert a statement">
      <p>Valid in <span className="mono">model master</span></p>
      {MENU.map((item) => (
        <button type="button" role="menuitem" key={item.name} className={item.name === "Use" ? "sel" : ""}>
          {item.icon}<span><strong>{item.name}</strong><small className="mono">{item.syntax}</small></span>
          {item.added ? <em className="cg-sg-newtag" title="Added by this proposal">new</em> : null}
          {item.name === "Use" ? <kbd>↵</kbd> : null}
        </button>
      ))}
    </div>
  );
}

const block = (indent: 0 | 1 | 2, kw: string, body: ReactNode, extra?: { className?: string }) => (
  <div className={`d-block i${indent}${extra?.className ? ` ${extra.className}` : ""}`}><span className="d-tog-space" /><span className="d-kw">{kw}</span>{body}</div>
);

function ForgeMasterPage({ state, platform }: { state: UseState; platform: Platform }) {
  const menuOpen = state === "use-menu";
  const picking = state === "use-picker" || state === "use-as";
  const horn = block(1, "use", <><span className="d-mention">Signal Horn</span><span className="d-muted">5 pts</span></>, { className: state === "use-menu" ? "cg-linked cg-linked-head" : undefined });
  return (
    <article className="d-page cg-sg-usepage">
      <div className="d-pageicon"><KindIcon kind="unit" size={28} /></div>
      <h1>Forge Master</h1>
      <p className="d-backlinks"><ArrowDownLeft size={14} /><span className="d-muted">1 backlink</span><span className="d-mention">Ember Guild</span><span className="d-muted">root use</span></p>
      <dl className="d-props">
        <div><dt><KindIcon kind="unit" size={14} />Kind</dt><dd>Unit<span className="d-muted"><span className="mono">ember-guild:forge-master</span></span></dd></div>
        <div><dt><ChevronDown size={14} />Categories</dt><dd><span className="d-tag t1">infantry</span></dd></div>
        <div><dt><Hash size={14} />Cost</dt><dd><strong className="num">80 pts</strong><span className="d-muted">1 cmd</span></dd></div>
      </dl>
      <div className="d-blocks">
        <h2 className="d-h">Rules</h2>
        {block(0, "use", <span className="d-mention">Rally</span>)}
        {block(0, "use", <span className="d-mention">Forge Oath</span>)}
        <h2 className="d-h">Models</h2>
        {block(0, "model", <><strong>Master</strong><span className="d-muted">1 model</span></>)}
        {block(1, "profile", <><strong>Master</strong><span className="d-mention">Fighter</span><span className="mono d-muted">5" | 5 | 4 | 3</span></>)}
        {block(1, "use", <><span className="d-mention">Great Blade</span><span className="d-muted">1 · 5 pts</span></>)}
        {horn}
        {state === "use-inserted" ? block(1, "use", <><span className="d-mention">Ember Blade</span><span className="d-muted">6 pts</span></>, { className: "cg-linked cg-linked-head" }) : null}
        {menuOpen || picking ? (
          <div className="cg-pe-slash-at cg-sg-slash-at">
            {menuOpen ? (
              <div className="d-block i1 typing">
                <span className="d-tog-space" />
                <span className="d-slashbtn"><span className="d-slash">/</span><span className="d-caret" /><span className="d-placeholder">Type to filter statements</span></span>
              </div>
            ) : block(1, "use", <span className="d-placeholder">choosing what to link…</span>, { className: "cg-sg-rootnew" })}
            {menuOpen ? <UseMenu /> : null}
            {picking ? (
              <RefPicker platform={platform} verb="use" className="cg-sg-picker-at cg-sg-picker-in"
                where={<>Entries and rules in scope in <span className="mono">model master</span>: this module, the system, the imports</>}
                query="blade" selected={state === "use-as" ? "common-kit:great-blade" : "ember-blade"}
                groups={[
                  { module: "Ember Guild", role: "this module", rows: [{ name: "Ember Blade", kind: "upgrade", written: "ember-blade", end: "6 pts" }] },
                  { module: "Common Kit", role: "imported library", rows: [{ name: "Great Blade", kind: "upgrade", written: "common-kit:great-blade", end: "5 pts", note: "used in this block" }] },
                ]}
                more={{ count: 1, module: "Siege Works", from: "Ember Guild" }}
                as={state === "use-as"
                  ? { value: "off-hand-blade", placeholder: "great-blade", needed: "This block has great-blade already: give this link its own key", focus: true }
                  : { placeholder: "ember-blade" }}
                writes={state === "use-as" ? "use common-kit:great-blade as off-hand-blade" : "use ember-blade"} />
            ) : null}
          </div>
        ) : null}
        {block(1, "group", <><strong>Relic</strong><span className="d-muted">up to 1</span></>)}
        {block(2, "upgrade", <><strong>Ember Crown</strong><span className="d-muted">15 pts</span></>)}
        {block(2, "upgrade", <><strong>Ash Cloak</strong><span className="d-muted">10 pts</span></>)}
      </div>
    </article>
  );
}

export function UseScreen({ mode, platform = "mac", state = "use-menu", interactive }: { mode: Mode; platform?: Platform; state?: string; interactive: boolean }) {
  const s = (isUseState(state) ? state : "use-menu") as UseState;
  const claim = useWindowKeys(interactive, () => undefined);
  const unsaved = s === "use-inserted";
  return (
    <SgEditor mode={mode} platform={platform} interactive={interactive} onClaim={claim} sources={sgSources} listSource={emberGuild} entry="ember-guild:forge-master"
      crumbs={<>Ember Guild<span>/</span>Forge Master</>} back="Levy Band" status={unsaved ? <span className="d-muted">Edited just now</span> : null}
      foot={unsaved ? <><span className="d-dot cg-dot-warn" />Unsaved · 1 file</> : undefined}
      page={<div className="d-scroll helper-collapsed"><div className="d-doc"><ForgeMasterPage state={s} platform={platform} /></div></div>} />
  );
}
