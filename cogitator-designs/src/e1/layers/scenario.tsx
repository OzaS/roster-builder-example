import { ArrowRight, Check, CircleAlert, FilePen, FileText, FlaskConical, FolderOpen, Lock, Play, RotateCcw, Save, X } from "lucide-react";
import type { ReactNode } from "react";
import { DiagIcon } from "../../glyphs";
import { CodeHead, CodeView } from "../editor/code";
import type { RunSel, RunUnit } from "./data";
import { yamlClasses } from "./yaml";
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

/**
 * SG2b-D round 2 (SB12b, Proposal): the scenario file edited in the text view. `edit`: unsaved edits there (the runner
 * compares with the saved file; Save over waits); `error`: the last ⌘S was refused (the runner keeps the saved scenario);
 * `saved`: ⌘S checked and saved the edits and the runner re-read the scenario.
 */
export type ScenarioFileState = "edit" | "error" | "saved";
const UNSAVED_WHY = "The file has unsaved edits in the text view: save them (⌘S) or revert them first, so Save over doesn't write over them";

/** The scenario strip under the configuration row: the file, how it was rebuilt, each expectation expected beside now. */
export function ScenarioStrip({ onSelect, onSaveOver, onClose, onFile, file }: { onSelect?: (uid: string) => void; onSaveOver?: () => void; onClose?: () => void; onFile?: () => void; file?: ScenarioFileState }) {
  const rows = file === "saved" ? expectations.map((e) => ({ ...e, expected: e.now })) : expectations;
  const differ = rows.filter((e) => e.expected !== e.now).length;
  const unsaved = file === "edit" || file === "error";
  return (
    <section className="cg-sc-strip" aria-label="Scenario">
      <header className="cg-sc-head">
        <FlaskConical size={14} className="cg-sc-mark" />
        <button type="button" className="cg-sc-file mono" onClick={onFile} title={file ? "Show the scenario file in the text view" : "Show the scenario file (read-only)"}>{SCENARIO_FILE}</button>
        <span className="d-spacer" />
        <button type="button" className="d-btn sm primary" onClick={onSaveOver} disabled={unsaved} title={unsaved ? UNSAVED_WHY : "Write the roster's results now as this scenario's expectations (asks first)"}><Save size={12} />Save over scenario…</button>
        <button type="button" className="d-icon sm" onClick={onClose} aria-label="Close the scenario" title="Close the scenario: the roster stays, the expectations go"><X size={13} /></button>
      </header>
      {file === "edit" ? <p className="cg-sc-note"><FilePen size={13} /><span><strong>Unsaved edits in the text view.</strong> The runner compares with the saved file; ⌘S checks the edits, saves them and re-reads the scenario here. Save over waits until then.</span></p> : null}
      {file === "error" ? <p className="cg-sc-note bad"><CircleAlert size={13} /><span><strong>The save was refused:</strong> line {ERR_LINE} names no entry of Iron Wardens. The runner keeps the saved scenario; the edits stay in the text view.</span></p> : null}
      {file === "saved" ? <p className="cg-sc-note"><Check size={13} className="cg-sc-ok" /><span><strong>Re-read from the file just now:</strong> the expectations saved in the text view.</span></p> : null}
      <div className="cg-sc-table" role="table" aria-label="Expectations">
        <div className="cg-sc-row head" role="row"><span role="columnheader" /><span role="columnheader">Expectation</span><span role="columnheader">Expected</span><span role="columnheader">Now</span></div>
        {rows.map((e) => {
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
      {differ || !file ? <p className="cg-sc-foot"><X size={12} className="cg-sc-x" /><span>{differ} of {expectations.length} expectations differ <span className="d-muted">· 3 steps rebuilt by name · judged on the dataset alone · compared again on every reload</span></span></p>
        : <p className="cg-sc-foot"><Check size={12} className="cg-sc-ok" /><span>All {rows.length} expectations pass <span className="d-muted">· 3 steps rebuilt by name · judged on the dataset alone · compared again on every reload</span></span></p>}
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

/* ---------- SG2b-D round 2 (SB12b, Proposal): the scenario file editable in the text view ---------- */

/** The scenario after hand edits: the expectations for the captain's new cost (what Save over would write). */
export const scenarioEditLines = scenarioLines.map((l) => (l.startsWith("      points:") ? "      points: { total: 110, Warden Captain: 50, Warden Squad: 60 }" : l));
const EDIT_LINE = scenarioEditLines.findIndex((l) => l.startsWith("      points:")) + 1;
const EDIT_COL = scenarioEditLines[EDIT_LINE - 1].indexOf("50") + 2;
/** …and a misspelt entry name in the first step: the save is refused. */
export const scenarioErrorLines = scenarioEditLines.map((l) => (l === "  - add: { entry: Warden Captain }" ? "  - add: { entry: Warden Captian }" : l));
const ERR_LINE = scenarioErrorLines.indexOf("  - add: { entry: Warden Captian }") + 1;
const ERR_FROM = scenarioErrorLines[ERR_LINE - 1].indexOf("Warden Captian");

/**
 * The test scenario open in the text view, editable: YAML colours, its own status line (YAML · test scenario), checked on
 * save (⌘S): it must parse as YAML, be a scenario (the test-set format, without `data:`) and name only entries, a faction
 * and a force the dataset has. A save that fails is refused: the error shows at its line as the text view shows errors
 * (underline, gutter icon, the note under the line, the status line), the file on disk stays as it was and the edits stay
 * unsaved. A save that passes writes the file and the runner re-reads the open scenario.
 */
export function ScenarioFileEdit({ state, onPage, onFix, onRevert }: { state: ScenarioFileState; onPage?: () => void; onFix?: () => void; onRevert?: () => void }) {
  const error = state === "error";
  const lines = state === "saved" ? scenarioEditLines : error ? scenarioErrorLines : scenarioEditLines;
  const caret = error ? { line: ERR_LINE, col: ERR_FROM + "Warden Captian".length } : { line: EDIT_LINE, col: EDIT_COL };
  const where = error ? "save refused" : state === "edit" ? "edited" : "saved just now";
  return (
    <div className="cg-split-text cg-rn-text" aria-label="Scenario file">
      <CodeHead path={SCENARIO_FILE} where={where}>
        {state === "saved" ? null : <button type="button" className="d-ghost sm" onClick={onRevert} title="Discard the edits: back to the saved file"><RotateCcw size={12} />Revert</button>}
        <button type="button" className="d-ghost sm" onClick={onPage}>Page</button>
      </CodeHead>
      <CodeView lines={lines} highlight={yamlClasses} caret={caret} label={`${SCENARIO_FILE}, YAML, editable`}
        marks={error ? [{ id: "unknown-entry", line: ERR_LINE, from: ERR_FROM, to: ERR_FROM + "Warden Captian".length, kind: "error" }] : []}
        inline={error ? { [ERR_LINE]: (
          <p><DiagIcon kind="error" size={13} /><strong>Not saved</strong><span className="mono">unknown entry</span><span>Iron Wardens has no entry named “Warden Captian”; the runner rebuilds a scenario’s roster by name. Closest: Warden Captain.</span>
            <button type="button" className="d-btn sm" onClick={onFix}>Change to Warden Captain</button></p>
        ) } : undefined} />
      <footer className="cg-code-status">
        {error ? <><span className="cg-code-count"><DiagIcon kind="error" size={12} />1</span><span className="cg-status-err" title="The file on disk is unchanged; the edits stay here">Not saved</span></>
          : state === "edit" ? <span title="Checked on save: parses as YAML, is a test scenario, names only entries the dataset has">Unsaved · ⌘S checks and saves</span> : <span>Saved · re-read by the runner</span>}
        <span className="d-spacer" />
        <span>Ln {caret.line}, Col {caret.col + 1}</span>
        <span>YAML · test scenario</span>
      </footer>
    </div>
  );
}
