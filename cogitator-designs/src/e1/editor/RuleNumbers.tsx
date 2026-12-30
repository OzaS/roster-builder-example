import { ArrowDownLeft, ChevronDown, CornerDownLeft, Hash, Layers, ScrollText, Sigma } from "lucide-react";
import { KindIcon } from "../../glyphs";
import { sourceById, type DSource } from "../../directions/direction-d-content";

/**
 * Rule numbers (RN1, RN2, RN4; approved by the user 2026-12-29, option A of each). A rule can have a number (`param x`),
 * a use gives it (`use charge(1)`), and the rule says how several combine in a unit. A used rule reads as printed
 * ("Charge 1"); the rule's own page keeps `{x}` in its title and says in words how the number works; the runner shows
 * the combined number with its sources. Drawn on Demo Skirmish with two invented rules, Charge {x} and Scout {x}.
 */
export const NUMBER_UNIT = "iron-wardens:warden-squad";
export const NUMBER_RULE = "demo-skirmish:scout";

/** Demo Skirmish's list with the two numbered rules (the shared list keeps its own rows). */
export const demoWithNumbers: DSource = (() => {
  const base = sourceById("demo-skirmish")!;
  return {
    ...base,
    groups: base.groups.map((g) => (g.label === "Rules"
      ? { ...g, rows: [{ id: "demo-skirmish:charge", name: "Charge {x}", kind: "rule" as const }, { id: NUMBER_RULE, name: "Scout {x}", kind: "rule" as const }, ...g.rows] }
      : g)),
  };
})();

/** RN4: Warden Squad's rules in the runner, its Banner taken. `from` is shown when more than one use counts. */
export const combinedRules: { name: string; text: string; from?: string }[] = [
  { name: "Charge 3", text: "Add 3 dice when this unit charges.", from: "Warden Squad 1 + Banner 2" },
  { name: "Scout 3", text: "Move 3 inches before the first round.", from: "Warden Squad 2 + Banner 2, at most 3" },
  { name: "Shield Wall", text: "While two or more models of this unit stand in base contact, attacks against them lose 1 attack." },
];

const Space = () => <span className="d-tog-space" />;
const Fold = ({ what }: { what: string }) => <button type="button" className="d-tog" aria-label={`Fold ${what}`} aria-expanded title="Fold"><ChevronDown size={14} /></button>;

/** RN1: the Rules property and the `use` lines of an upgrade show each use's number. */
export function UsedNumbersPage() {
  return (
    <article className="d-page cg-linked-page">
      <div className="d-pageicon"><KindIcon kind="unit" size={28} /></div>
      <h1>Warden Squad</h1>
      <p className="d-backlinks"><ArrowDownLeft size={14} /><span className="d-muted">1 backlink</span><span className="d-mention">Iron Wardens</span></p>
      <dl className="d-props">
        <div><dt><KindIcon kind="unit" size={14} />Kind</dt><dd>Unit<span className="d-muted"><span className="mono">{NUMBER_UNIT}</span></span></dd></div>
        <div><dt><ChevronDown size={14} />Categories</dt><dd><span className="d-tag t1">line</span></dd></div>
        <div><dt><Hash size={14} />Cost</dt><dd><strong className="num">18 pts</strong></dd></div>
        <div><dt><ScrollText size={14} />Rules</dt><dd><span className="d-mention">Charge 1</span><span className="d-mention">Scout 2</span><span className="d-mention">Shield Wall</span></dd></div>
        <div><dt><Layers size={14} />Layer</dt><dd>Base</dd></div>
      </dl>
      <div className="d-blocks">
        <h2 className="d-h">Models</h2>
        <div className="d-block i0"><Space /><span className="d-kw">model</span><strong>Warden</strong><span className="d-muted">5 to 10 models</span></div>
        <div className="d-block i0"><Fold what="upgrade" /><span className="d-kw">upgrade</span><strong>Banner</strong><span className="d-muted">up to 1</span></div>
        <div className="d-block i1"><Space /><span className="d-kw">cost</span><span className="num">10 pts</span></div>
        <div className="d-block i1"><Space /><span className="d-kw">use</span><span className="d-mention">Charge 2</span></div>
        <div className="d-block i1"><Space /><span className="d-kw">use</span><span className="d-mention">Scout 2</span></div>
        <div className="d-block i0 typing"><Space /><span className="d-slashbtn"><span className="d-slash">/</span><span className="d-placeholder">Type / to insert a statement</span></span></div>
      </div>
    </article>
  );
}

/** RN2: the rule's own page, `param x add once in unit max 3` as the Number property; the words say how it counts (user, 2026-12-29). */
export function NumberRulePage() {
  return (
    <article className="d-page cg-linked-page">
      <button type="button" className="cg-from" title="Back (⌘[)"><CornerDownLeft size={13} />From Warden Squad<kbd>⌘[</kbd></button>
      <div className="d-pageicon"><KindIcon kind="rule" size={28} /></div>
      <h1>Scout {"{x}"}</h1>
      <p className="d-backlinks"><ArrowDownLeft size={14} /><span className="d-muted">2 backlinks</span><span className="d-mention">Warden Squad</span></p>
      <dl className="d-props">
        <div><dt><KindIcon kind="rule" size={14} />Kind</dt><dd>Rule<span className="d-muted"><span className="mono">{NUMBER_RULE}</span></span></dd></div>
        <div><dt><Sigma size={14} />Number</dt><dd><span className="mono">x</span>adds up over the unit; each source counts once, at most 3</dd></div>
        <div><dt><Layers size={14} />Layer</dt><dd>Base</dd></div>
      </dl>
      <div className="d-blocks">
        <div className="d-block i0 typing"><Space /><span className="d-slashbtn"><span className="d-slash">/</span><span className="d-placeholder">Type / to insert a statement</span></span></div>
      </div>
    </article>
  );
}
