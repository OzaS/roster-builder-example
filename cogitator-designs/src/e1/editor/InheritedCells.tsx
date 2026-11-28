import { ArrowDownLeft, ChevronDown, CornerDownLeft, Hash, Layers, ScrollText } from "lucide-react";
import { KindIcon } from "../../glyphs";
import type { DSource } from "../../directions/direction-d-content";
import { x0Sources } from "../redundancy/data";
import { Tip } from "./toolbar";
import "./xl.css";

/**
 * XL-A7 (approved by the user 2026-11-28, review page battle-augur-captures/xl-lang/review): a derived profile's inherited
 * `$` cells show the base's text and its language tag on the table, the same way an inherited row's cells do (Signal Horn's
 * Effect after R2). The row stays locked: it isn't written here. The cell's tooltip names the base's pack and says to edit
 * the text on the base's page. Drawn on the X0 synthetic dataset as the review page drew it: R10 (Smoke Flask) extracted,
 * and Cinder Warden's Flamebearer holds `profile smoke-flask extends common-kit:smoke-flask`.
 */

export const CINDER = "ash-lodge:cinder-warden";
const FLASK_TEXT = "Once per game, enemy shots at this unit need one extra success until the end of the round.";
export const FLASK_TIP = "Common Kit’s text (common-kit/text/en.dkl), inherited through extends: edit it on Common Kit’s Smoke Flask";

/** Ash Lodge's entries as X0 writes them (the shared X0 list keeps its own rows; this page needs Cinder Warden). */
export const ashLodge: DSource = {
  ...x0Sources.find((s) => s.id === "ash-lodge")!,
  groups: [{ label: "Units", rows: [
    { id: "ash-lodge:ash-priest", name: "Ash Priest", kind: "unit", cost: 70 },
    { id: CINDER, name: "Cinder Warden", kind: "unit", cost: 30 },
    { id: "ash-lodge:pyre-cart", name: "Pyre Cart", kind: "unit", cost: 110 },
  ] }],
};

/** X0's sources with Ash Lodge's own rows, for the sidebar. */
export const x0WithAshLodge: DSource[] = x0Sources.map((s) => (s.id === "ash-lodge" ? ashLodge : s));

const Space = () => <span className="d-tog-space" />;

/** Cinder Warden's page: the Flamebearer model with its own fighter profile and the derived Smoke Flask profile. */
export function InheritedCellsPage({ tip }: { tip?: boolean }) {
  return (
    <article className="d-page cg-linked-page cg-xl-page">
      <button type="button" className="cg-from" title="Back (⌘[)"><CornerDownLeft size={13} />From Ash Priest<kbd>⌘[</kbd></button>
      <div className="d-pageicon"><KindIcon kind="unit" size={28} /></div>
      <h1>Cinder Warden</h1>
      <p className="d-backlinks"><ArrowDownLeft size={14} /><span className="d-muted">1 backlink</span><span className="d-mention">Ash Lodge</span></p>
      <dl className="d-props">
        <div><dt><KindIcon kind="unit" size={14} />Kind</dt><dd>Unit<span className="d-muted"><span className="mono">{CINDER}</span></span></dd></div>
        <div><dt><ChevronDown size={14} />Categories</dt><dd><span className="d-tag t1">infantry</span></dd></div>
        <div><dt><Hash size={14} />Cost</dt><dd><strong className="num">30 pts</strong></dd></div>
        <div><dt><ScrollText size={14} />Rules</dt><dd><span className="d-mention">Forge Oath</span></dd></div>
        <div><dt><Layers size={14} />Layer</dt><dd>Base</dd></div>
      </dl>
      <div className="d-blocks">
        <h2 className="d-h">Models</h2>
        <div className="d-block i0"><button type="button" className="d-tog" aria-label="Fold model" aria-expanded title="Fold"><ChevronDown size={14} /></button><span className="d-kw">model</span><strong>Flamebearer</strong><span className="d-muted">3 to 5 models</span></div>
        <div className="d-block i1"><Space /><span className="d-kw">cost</span><span className="num">20 pts</span></div>
        <div className="d-block i1 d-tableblock"><Space />
          <table>
            <thead><tr><th>Profile</th><th>Type</th><th>Move</th><th>Skill</th><th>Toughness</th><th>Wounds</th></tr></thead>
            <tbody><tr><td>Flamebearer</td><td><span className="d-mention">fighter</span></td><td className="num">5"</td><td className="num">4</td><td className="num">4</td><td className="num">2</td></tr></tbody>
          </table>
        </div>
        {/* The derived profile: its whole row comes from common-kit:smoke-flask, so it stays locked (not written here). */}
        <div className="d-block i1 d-tableblock cg-xl-locked" title="This row isn’t written here (inherited or set by a patch): edit it where it is written"><Space />
          <table>
            <thead><tr><th>Profile</th><th>Type</th><th>Effect</th></tr></thead>
            <tbody><tr>
              <td>Smoke Flask</td>
              <td><span className="d-mention">ability</span></td>
              <td className="num cg-cell-long cg-xl-inh-cell" title={FLASK_TIP}>
                <span className="cg-pack-text">{FLASK_TEXT}</span><span className="cg-lang-tag">en</span>
                {tip ? <Tip className="cg-xl-tip" name={FLASK_TIP} /> : null}
              </td>
            </tr></tbody>
          </table>
        </div>
        <div className="d-block i1"><Space /><span className="d-kw">use</span><span className="d-mention">Ember Blade</span><span className="d-muted">6 pts</span></div>
        <div className="d-block i0 typing"><Space /><span className="d-slashbtn"><span className="d-slash">/</span><span className="d-placeholder">Type / to insert a statement</span></span></div>
      </div>
    </article>
  );
}
