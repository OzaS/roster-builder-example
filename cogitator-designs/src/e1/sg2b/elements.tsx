import type { ReactNode } from "react";
import { State, type Mode, type Platform } from "../../language/Specimen";
import { fighterColumns } from "./data";
import { ImportRow } from "./ModulePage";
import { RefPicker } from "./picker";
import { ColumnRow } from "./ProfileType";
import "../editor/feedback.css";
import "../tools/tools.css";
import "./sg2b.css";

/** Elements view renderers for the SG2b-D Proposals: the reference picker, a header's import row, a profile type's column row. */
type Renderer = { paper?: "pane" | "surface" | "none"; wide?: boolean; render: (mode: Mode, platform: Platform) => ReactNode; after?: ReactNode };
const box = (children: ReactNode, width = 560) => <div className="cg-ed fc-d" style={{ width, position: "relative" }}>{children}</div>;

export const sg2bRenderers: Record<string, Renderer> = {
  "sg2b.ref-picker": {
    wide: true,
    render: (_mode, platform) => (
      <div className="cg-stack">
        <State label="A result selected; the key as written" wide>{box(
          <RefPicker platform={platform} verb="use" interactive={false} where={<>Entries and rules in scope in <span className="mono">model master</span></>} query="blade" selected="ember-blade"
            groups={[
              { module: "Ember Guild", role: "this module", rows: [{ name: "Ember Blade", kind: "upgrade", written: "ember-blade", end: "6 pts" }] },
              { module: "Common Kit", role: "imported library", rows: [{ name: "Great Blade", kind: "upgrade", written: "common-kit:great-blade", end: "5 pts", note: "used in this block" }] },
            ]}
            more={{ count: 1, module: "Siege Works", from: "Ember Guild" }} as={{ placeholder: "ember-blade" }} writes="use ember-blade" />, 600)}
        </State>
        <State label="The key asked for (as)" wide>{box(
          <RefPicker platform={platform} verb="use" interactive={false} where={<>Entries and rules in scope in <span className="mono">model master</span></>} query="blade" selected="common-kit:great-blade"
            groups={[{ module: "Common Kit", role: "imported library", rows: [{ name: "Great Blade", kind: "upgrade", written: "common-kit:great-blade", end: "5 pts", note: "used in this block" }] }]}
            as={{ value: "off-hand-blade", placeholder: "great-blade", needed: "This block has great-blade already: give this link its own key", focus: true }} writes="use common-kit:great-blade as off-hand-blade" />, 600)}
        </State>
        <State label="Top level: root use, an entry that is a root entry already" wide>{box(
          <RefPicker platform={platform} verb="root use" interactive={false} where={<>Top level of <span className="mono">ember-guild/module.dkl</span></>} query="crew" selected="siege-works:siege-crew"
            groups={[
              { module: "Siege Works", role: "imported library", rows: [{ name: "Siege Crew", kind: "unit", written: "siege-works:siege-crew", end: "45 pts" }] },
              { module: "Common Kit", role: "imported library", rows: [{ name: "Sellsword Band", kind: "unit", written: "common-kit:sellsword-band", note: "a root entry here already", off: "Offered already", end: "45 pts" }] },
            ]}
            as={{ placeholder: "siege-crew" }} writes="root use siege-works:siege-crew" />, 600)}
        </State>
      </div>
    ),
  },
  "sg2b.import-row": {
    render: () => (
      <div className="cg-stack" style={{ width: 420 }}>
        <State label="An import" wide>{box(<ImportRow name="Common Kit" kind="library" />, 420)}</State>
        <State label="Hovered: remove" wide>{box(<ImportRow name="Common Kit" kind="library" hover />, 420)}</State>
        <State label="With roots" wide>{box(<ImportRow name="Ember Guild" kind="catalogue" roots />, 420)}</State>
        <State label="Just added, unsaved" wide>{box(<ImportRow name="Siege Works" kind="library" added />, 420)}</State>
      </div>
    ),
  },
  "sg2b.column-row": {
    wide: true,
    render: () => (
      <div className="cg-stack">
        <State label="A column" wide>{box(<ColumnRow column={fighterColumns[0]} />, 640)}</State>
        <State label="Selected (handle shown)" wide>{box(<ColumnRow column={fighterColumns[2]} selected />, 640)}</State>
        <State label="Default value type, the text flag" wide>{box(<ColumnRow column={{ key: "effect", name: "Effect", type: "str", flags: ["text"] }} />, 640)}</State>
        <State label="Hidden, with a format rule" wide>{box(<ColumnRow column={{ key: "rank", name: "Rank", type: "num", flags: ["hidden"], extra: "1 format rule" }} />, 640)}</State>
      </div>
    ),
  },
};
