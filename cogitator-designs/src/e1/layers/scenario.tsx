import { ArrowRight, Check, FileText, FlaskConical, FolderOpen, Lock, Play, Save, X } from "lucide-react";
import type { ReactNode } from "react";
import type { RunSel, RunUnit } from "./data";
import "./scenario.css";

/**
 * SG2b-D Proposal (J5, J7, Q3): test scenarios in the runner. The runner's start lists the dataset's scenarios (and a
 * layer's) with their last result and Open scenario…; opening one rebuilds its roster from its steps by name and shows
 * its expectations against the roster's results now, pass or fail per expectation, live with every reload. Save over
 * scenario… writes the roster's results as the new expectations after a confirmation that lists what changes (old → new).
 * The scenario file opens read-only in the text view. Every value from the tokens; classes `cg-sc-*`.
 */

export const SCENARIO_FILE = "test/captain-halberd.yaml";

/** The scenario's text, as Save as test writes it (`saveAsScenario`): steps by name, then one expect step. */
export const scenarioLines = [
  "# Saved from the dataset runner: runs on the dataset under test, so `data:` is left out.",
  "id: captain-halberd",
  "roster: { faction: Iron Wardens, force: Warband, limit: 500 }",
  "steps:",
  "  - add: { entry: Warden Captain }",
  "  - add: { entry: Warden Squad }",
  "  - expect:",
  "      points: { total: 107, Warden Captain: 47, Warden Squad: 60 }",
  "      diagnostics: []",
];

/** The roster the scenario's steps rebuild: the captain with his default halberd, a squad at its 5 wardens. */
export const scenarioRoster = (): RunSel[] => [
  { uid: "c1", unit: "iron-wardens:warden-captain", values: { captain: 1, weapon: "halberd" } },
  { uid: "c2", unit: "iron-wardens:warden-squad", values: { warden: 5, weapon: "spear", "command-banner": 0 } },
];

/** Judged on the dataset alone (the scenario is the dataset's): the squad's base cost, without House rules. */
export const scenarioCatalogue = (cat: RunUnit[]): RunUnit[] => cat.map((u) => (u.id === "iron-wardens:warden-squad" ? { ...u, cost: 20 } : u));

type Expect = { kind: string; key: string; expected: string; now: string; sel?: string };
export const expectations: Expect[] = [
  { kind: "points", key: "total", expected: "107", now: "110" },
  { kind: "points", key: "Warden Captain", expected: "47", now: "50", sel: "c1" },
  { kind: "points", key: "Warden Squad", expected: "60", now: "60", sel: "c2" },
  { kind: "diagnostics", key: "", expected: "none", now: "none" },
];

/** The scenario strip under the configuration row: the file, how it was rebuilt, each expectation expected beside now. */
export function ScenarioStrip({ onSelect, onSaveOver, onClose, onFile }: { onSelect?: (uid: string) => void; onSaveOver?: () => void; onClose?: () => void; onFile?: () => void }) {
  const differ = expectations.filter((e) => e.expected !== e.now).length;
  return (
    <section className="cg-sc-strip" aria-label="Scenario">
      <header className="cg-sc-head">
        <FlaskConical size={14} className="cg-sc-mark" />
        <button type="button" className="cg-sc-file mono" onClick={onFile} title="Show the scenario file (read-only)">{SCENARIO_FILE}</button>
        <span className="d-spacer" />
        <button type="button" className="d-btn sm primary" onClick={onSaveOver} title="Write the roster's results now as this scenario's expectations (asks first)"><Save size={12} />Save over scenario…</button>
        <button type="button" className="d-icon sm" onClick={onClose} aria-label="Close the scenario" title="Close the scenario: the roster stays, the expectations go"><X size={13} /></button>
      </header>
      <div className="cg-sc-table" role="table" aria-label="Expectations">
        <div className="cg-sc-row head" role="row"><span role="columnheader" /><span role="columnheader">Expectation</span><span role="columnheader">Expected</span><span role="columnheader">Now</span></div>
        {expectations.map((e) => {
          const ok = e.expected === e.now;
          const body = (
            <>
              <span role="cell">{ok ? <Check size={13} className="cg-sc-ok" /> : <X size={13} className="cg-sc-x" />}</span>
              <span role="cell" className="cg-sc-what"><span className="mono">{e.kind}</span>{e.key ? <span>{e.key}</span> : null}</span>
              <span role="cell" className="num cg-sc-exp">{e.expected}</span>
              <span role="cell" className={`num cg-sc-now${ok ? "" : " bad"}`}>{e.now}</span>
            </>
          );
          return e.sel
            ? <button key={e.kind + e.key} type="button" role="row" className={`cg-sc-row${ok ? "" : " differs"}`} onClick={() => onSelect?.(e.sel!)} title={`Select ${e.key} in the roster`}>{body}</button>
            : <div key={e.kind + e.key} role="row" className={`cg-sc-row${ok ? "" : " differs"}`}>{body}</div>;
        })}
      </div>
      <p className="cg-sc-foot"><X size={12} className="cg-sc-x" /><span>{differ} of {expectations.length} expectations differ <span className="d-muted">· 3 steps rebuilt by name · judged on the dataset alone · compared again on every reload</span></span></p>
    </section>
  );
}

/** The runner's start with the dataset's scenarios: each with its last result, the layer that owns it, and Open scenario…. */
export function ScenarioStartList({ onOpen }: { onOpen?: () => void }) {
  const rows: { file: string; id: string; owner?: string; result: "pass" | "fail"; note: string }[] = [
    { file: "test/captain-halberd.yaml", id: "captain-halberd", result: "fail", note: "Iron Wardens · 2 selections · failed at 14:22" },
    { file: "test/squad-points.yaml", id: "squad-points", result: "pass", note: "Iron Wardens · 1 selection · passed at 14:22" },
    { file: "test/warband-252.yaml", id: "warband-252", result: "pass", note: "Iron Wardens · 4 selections · passed at 14:22" },
    { file: "frost-content/test/ice-guard.yaml", id: "ice-guard", owner: "Frost Wardens", result: "pass", note: "Frost Wardens · with layers · passed at 14:22" },
  ];
  return (
    <>
      <p className="cg-rn-h2">Test scenarios<span className="d-muted cg-sc-h2note">4 in test/ · results from the last Run checks</span></p>
      <div className="cg-rn-recent cg-sc-list" role="list">
        {rows.map((r, i) => (
          <button key={r.file} type="button" role="listitem" className={`cg-rn-addrow cg-sc-startrow${i === 0 ? " is-hover" : ""}`} onClick={i === 0 ? onOpen : undefined} title={`Open ${r.id}: its roster rebuilt by name, its expectations beside the results`}>
            {r.result === "pass" ? <Check size={14} className="cg-sc-ok" /> : <X size={14} className="cg-sc-x" />}
            <span className="cg-rn-name"><span className="mono">{r.file}</span><small>{r.note}</small></span>
            {i === 0 ? <span className="cg-sc-open"><Play size={12} />Open</span> : <span />}
          </button>
        ))}
        <button type="button" className="cg-rn-addrow"><FolderOpen size={14} /><span className="cg-rn-name">Open scenario…<small>a scenario file from anywhere; it runs on this dataset</small></span><kbd>⇧⌥⌘O</kbd></button>
      </div>
    </>
  );
}

/** Save over the scenario: what changes (old → new), what stays, then Cancel / Save over. A sheet over the runner. */
export function SaveOver({ onCancel, onSave }: { onCancel?: () => void; onSave?: () => void }) {
  const changes = expectations.filter((e) => e.expected !== e.now);
  const stays = expectations.filter((e) => e.expected === e.now);
  return (
    <div className="cg-scrim cg-rn-scrim">
      <div className="cg-dialog sheet cg-rn-save cg-sc-save" role="dialog" aria-label="Save over the scenario">
        <div className="cg-dialog-main">
          <span className="cg-dialog-icon info"><Save size={16} /></span>
          <div>
            <h2>Save over captain-halberd?</h2>
            <p className="cg-dialog-target">{SCENARIO_FILE}</p>
            <div className="cg-dialog-body">
              <p>The roster's results now become the scenario's expectations. These {changes.length} change:</p>
              <div className="cg-sc-changes" role="table" aria-label="Expectations that change">
                {changes.map((e) => (
                  <div key={e.kind + e.key} className="cg-sc-change" role="row">
                    <span role="cell" className="cg-sc-what"><span className="mono">{e.kind}</span>{e.key ? <span>{e.key}</span> : null}</span>
                    <span role="cell" className="num cg-sc-old">{e.expected}</span>
                    <ArrowRight size={13} className="cg-sc-arrow" aria-label="becomes" />
                    <span role="cell" className="num cg-sc-new">{e.now}</span>
                  </div>
                ))}
              </div>
              <p className="d-muted">Stay as they are: {stays.map((e) => `${e.kind}${e.key ? ` ${e.key}` : ""} ${e.expected}`).join(" · ")}. Steps: unchanged (the roster is the one the steps build).</p>
              <p className="d-muted">The file is written anew as Save as test writes it; its id and description stay, comments added by hand don't.</p>
            </div>
          </div>
        </div>
        <div className="cg-dialog-actions">
          <button type="button" className="d-btn cg-dialog-left">Save as a new scenario…</button>
          <button type="button" className="d-btn" onClick={onCancel}>Cancel<kbd>Esc</kbd></button>
          <button type="button" className="d-btn primary" onClick={onSave}><Save size={13} />Save over<kbd>↵</kbd></button>
        </div>
      </div>
    </div>
  );
}

/** The read-only note at the top of a scenario file in the text view. */
export function ScenarioFileNote({ children }: { children?: ReactNode }) {
  return (
    <p className="cg-sc-filenote" role="note">
      <Lock size={13} />
      <span><strong>Read-only here.</strong> A scenario changes through the runner: open it, change the roster, then Save over scenario. {children}</span>
      <button type="button" className="d-btn sm"><FileText size={12} />Open in another editor</button>
    </p>
  );
}
