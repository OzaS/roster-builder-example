import { Check, ChevronLeft, ChevronRight, Code2, FileText, FlaskConical, Focus, Minus, Play, X } from "lucide-react";
import type { ReactNode } from "react";
import { WinCaption } from "../../frames";
import { DiagIcon } from "../../glyphs";
import { layout } from "../../language/layout";
import type { Mode } from "../editor/shell";
import { ProgressRow, type StepStatus } from "../start/parts";
import { checkResults, checkSteps } from "./data";
import { ClassRow, CommandLine, EditorBehind, Facts, Head } from "./common";
import "./tests.css";

/**
 * SG2b-D Proposal (Q2, J6): Run checks gets a fifth step, Tests, after the export check. It runs the dataset's `test/*.yaml`
 * scenarios as `augur dklpo test --with <layers>` does (the dataset's own scenarios judged on the dataset alone, a layer's
 * with the layers) and says N passed / M failed. Its row in the result leads into the results list in the same popover:
 * each scenario with pass or fail, the configuration that judges it and its file; a failed one shows the step and the
 * expectations that differ, expected beside actual; Open in runner per scenario. Static starting states.
 */

export type TestsState = "tests-passed" | "tests-failed" | "tests-none" | "tests-not-run" | "tests-windows" | "tests-large";
export const testsStates: { id: TestsState; title: string }[] = [
  { id: "tests-passed", title: "SG2b-D: fifth step Tests, 4 passed" },
  { id: "tests-failed", title: "SG2b-D: a scenario fails, its results open" },
  { id: "tests-none", title: "SG2b-D: no test scenarios" },
  { id: "tests-not-run", title: "SG2b-D: Tests not run (the dataset has errors)" },
  { id: "tests-windows", title: "SG2b-D: results open, Windows" },
  { id: "tests-large", title: "SG2b-D: results open, large text" },
];

export type Scenario = { id: string; file: string; owner?: string; judged: "dataset alone" | "with layers"; status: "pass" | "fail"; steps: number };
export const scenarios: Scenario[] = [
  { id: "captain-halberd", file: "test/captain-halberd.yaml", judged: "dataset alone", status: "fail", steps: 3 },
  { id: "squad-points", file: "test/squad-points.yaml", judged: "dataset alone", status: "pass", steps: 4 },
  { id: "warband-252", file: "test/warband-252.yaml", judged: "dataset alone", status: "pass", steps: 9 },
  { id: "ice-guard", file: "frost-content/test/ice-guard.yaml", owner: "Frost Wardens", judged: "with layers", status: "pass", steps: 3 },
];

const COMMAND = "augur dklpo check ~/Datasets/demo-skirmish --with house-rules --with frost-wardens && augur dklpo export bsdata ~/Datasets/demo-skirmish --dry-run --exact && augur dklpo test ~/Datasets/demo-skirmish --with house-rules --with frost-wardens";

/** The Tests row of a check run: like a class row, it leads into the results list. */
export function TestsRow({ passed, failed, none, notRun, onOpen }: { passed: number; failed: number; none?: boolean; notRun?: boolean; onOpen?: () => void }) {
  if (none) {
    return (
      <div className="cg-ts-row zero" role="note">
        <FlaskConical size={14} /><span className="cg-tl-class-n num">0</span><span>Tests</span>
        <span className="cg-ts-rowend">No test scenarios. Save one from the runner</span>
      </div>
    );
  }
  if (notRun) {
    return (
      <div className="cg-ts-row zero" role="note">
        <FlaskConical size={14} /><span className="cg-tl-class-n num">–</span><span>Tests not run</span>
        <span className="cg-ts-rowend">4 scenarios wait for a dataset without errors</span>
      </div>
    );
  }
  return (
    <button type="button" className={`cg-ts-row${failed ? " failed" : ""}`} onClick={onOpen} title="Show each scenario's result">
      <FlaskConical size={14} /><span className="cg-tl-class-n num">{passed + failed}</span><span>Tests</span>
      <span className="cg-ts-rowend">
        {failed ? <span className="cg-ts-fail"><X size={13} />{failed} failed</span> : null}
        <span className="cg-ts-pass"><Check size={13} />{passed} passed</span>
        <ChevronRight size={14} className="cg-ts-go" />
      </span>
    </button>
  );
}

/** One expectation that differs: the step's expectation kind and key, expected beside actual. */
function Mismatch({ what, expected, actual }: { what: ReactNode; expected: string; actual: string }) {
  return (
    <div className="cg-ts-mm" role="row">
      <span role="cell" className="cg-ts-mm-what">{what}</span>
      <span role="cell" className="num cg-ts-mm-exp">{expected}</span>
      <span role="cell" className="num cg-ts-mm-act">{actual}</span>
    </div>
  );
}

/** A scenario's result row: status edge and icon, its id, the file, the configuration that judges it; the failed one open. */
export function ScenarioRow({ s, open, platform }: { s: Scenario; open?: boolean; platform: "mac" | "windows" }) {
  const runKey = platform === "windows" ? "Ctrl+Alt+R" : "⌥⌘R";
  return (
    <div className={`cg-ts-sc ${s.status === "fail" ? "edge-error" : "edge-ok"}${open ? " open" : ""}`} role="listitem">
      <p className="cg-ts-sc-head">
        {s.status === "fail" ? <X size={14} className="cg-ts-x" /> : <Check size={14} className="cg-ts-ok" />}
        <strong className="mono">{s.id}</strong>
        {s.owner ? <span className="cg-ts-owner">{s.owner}</span> : null}
        <span className="d-spacer" />
        <span className="d-muted cg-ts-judged">{s.judged}</span>
      </p>
      <p className="cg-ts-sc-file"><span className="mono">{s.file}</span><span className="d-muted">{s.steps} steps</span>
        {open ? null : <button type="button" className="d-ghost sm cg-ts-hoveronly" title={`Open ${s.id} in the runner: its roster rebuilt, its expectations beside the results (${runKey})`}><Play size={12} />Open in runner</button>}
      </p>
      {open ? (
        <>
          <p className="cg-ts-sc-msg"><DiagIcon kind="error" size={13} />Step 3 of 3: 2 expectations differ</p>
          <div className="cg-ts-mms" role="table" aria-label="Expectations that differ">
            <div className="cg-ts-mm head" role="row"><span role="columnheader">points</span><span role="columnheader">Expected</span><span role="columnheader">Actual</span></div>
            <Mismatch what="total" expected="107" actual="110" />
            <Mismatch what="Warden Captain" expected="47" actual="50" />
          </div>
          <p className="cg-ts-same d-muted"><Minus size={12} />As expected: Warden Squad 60 · diagnostics none</p>
          <p className="cg-tl-actions">
            <button type="button" className="d-btn sm primary" title={`Open captain-halberd in the runner: its roster rebuilt by name, its expectations beside the results (${runKey})`}><Play size={12} />Open in runner<kbd>{platform === "windows" ? "Enter" : "↵"}</kbd></button>
            <button type="button" className="d-btn sm" title="Show the scenario file in the text view (read-only)"><FileText size={12} />Show the file</button>
            <span className="d-muted cg-ts-with">with layers: fails the same</span>
          </p>
        </>
      ) : null}
    </div>
  );
}

export function TestsChecksScreen({ mode, state = "tests-passed", interactive }: { mode: Mode; state?: string; interactive: boolean }) {
  const s = (testsStates.some((x) => x.id === state) ? state : "tests-passed") as TestsState;
  const platform = s === "tests-windows" ? "windows" : "mac";
  const k = (mac: string, win: string) => (platform === "windows" ? win : mac);
  const failedRun = s === "tests-failed" || s === "tests-windows" || s === "tests-large";
  const results = failedRun;
  const notRun = s === "tests-not-run";
  const none = s === "tests-none";
  const outcome = notRun ? checkResults.failed : checkResults.passed;

  const testsStep: { status: StepStatus; count: string } = notRun ? { status: "waiting", count: "not run: the dataset has errors" }
    : none ? { status: "done", count: "no scenarios in test/" }
    : failedRun ? { status: "failed", count: "4 scenarios · 3 passed, 1 failed" }
    : { status: "done", count: "4 scenarios · 4 passed" };
  const counts: Record<string, string> = { parse: "31 files · 412 KB", compile: "5 modules · 2 layers · 1 patch", lower: "alone and with 2 layers · logic hash compared", export: "5 documents · dry run, exact" };
  const steps = (
    <div className="cg-tl-steps">
      {checkSteps.map((x) => <ProgressRow key={x.id} status="done" label={x.label} count={counts[x.id]} />)}
      <ProgressRow status={testsStep.status} label="Tests" count={testsStep.count} />
    </div>
  );

  let status: ReactNode;
  let foot: ReactNode;
  if (notRun) { status = <><DiagIcon kind="error" size={14} />2 errors · 14:22</>; foot = <><span className="d-dot cg-dot-err" />Checked 14:22 · 2 errors</>; }
  else if (failedRun) { status = <><X size={14} className="cg-err" />1 test failed · 14:22</>; foot = <><span className="d-dot cg-dot-err" />Checked 14:22 · 1 test failed</>; }
  else { status = <><Check size={14} className="d-ok" />Complete · 14:22</>; foot = <><span className="d-dot" />Checked 14:22 · complete</>; }

  const top = (
    <>
      <button type="button" className="d-ghost cg-tl-checkbtn" aria-expanded aria-haspopup="dialog" title={`Run checks on the dataset and its layers (${k("⌘⇧C", "Ctrl+Shift+C")})`}>{status}<kbd>{k("⌘⇧C", "Ctrl+Shift+C")}</kbd></button>
      <button type="button" className="d-ghost" title="Focus mode: hide the sidebar"><Focus size={14} />Focus{platform === "windows" ? null : <kbd>{k("⌘.", "Ctrl+.")}</kbd>}</button>
      <button type="button" className="d-ghost" title="Show the DKLPO text beside the page"><Code2 size={14} />Source{platform === "windows" ? null : <kbd>{k("⌘⌥U", "Ctrl+Alt+U")}</kbd>}</button>
      <button type="button" className="d-ghost" title="Run a roster against the dataset"><Play size={14} />Run{platform === "windows" ? null : <kbd>{k("⌘R", "Ctrl+R")}</kbd>}</button>
      {platform === "windows" ? <WinCaption /> : null}
    </>
  );

  const summary = (
    <>
      <p className={`cg-tl-result ${notRun ? "error" : failedRun ? "error" : "ok"}`}>
        {notRun ? <><DiagIcon kind="error" size={15} />Incomplete: 2 errors</> : failedRun ? <><X size={15} />Complete, 1 test failed</> : <><Check size={15} />Complete: no errors</>}
        <span className="d-muted">{notRun ? "1.4 s" : "2.1 s"} · today 14:22</span>
      </p>
      <div className="cg-tl-classes" role="group" aria-label="Results by class">
        {outcome.counts.map((c) => <ClassRow key={c.kind} kind={c.kind} n={c.n} codes={c.codes} />)}
        <TestsRow passed={failedRun ? 3 : 4} failed={failedRun ? 1 : 0} none={none} notRun={notRun} />
      </div>
      {none ? (
        <p className="cg-ts-none">
          <span className="d-muted">A scenario is a roster with its expected results: build one in the runner, then Save as test… writes it to <span className="mono">test/</span>.</span>
          <button type="button" className="d-btn sm" title={`Open the runner (${k("⌘R", "Ctrl+R")})`}><Play size={12} />Open the runner<kbd>{k("⌘R", "Ctrl+R")}</kbd></button>
        </p>
      ) : null}
      {notRun ? <p className="cg-tl-note">Tests run on a dataset without errors, as <code>augur dklpo test</code> does: fix the 2 errors and run checks again.</p> : null}
      <Head note="what this run looked at">Checked</Head>
      <Facts rows={[
        { label: "Dataset", value: <>Demo Skirmish 3.2.0<span className="d-muted">lenient profile · 5 modules</span></> },
        { label: "Layers", value: <>House rules 1.0.0, Frost Wardens 0.3.0<span className="d-muted">Draft points is off: not checked</span></> },
        { label: "Export", value: <>XML data files<span className="d-muted">the dataset alone · dry run, exact: 5 documents</span></> },
        { label: "Tests", value: none ? <>None<span className="d-muted">no test/ folder in the dataset or its layers</span></> : <>test/ of the dataset (3) and of Frost Wardens (1)<span className="d-muted">the dataset's judged alone, a layer's with the layers</span></> },
      ]} />
    </>
  );

  const list = (
    <>
      <div className="cg-ts-back">
        <button type="button" className="d-ghost sm" title="Back to the check run (Esc)"><ChevronLeft size={14} />Check run</button>
        <span className="cg-ts-title">Tests<span className="d-muted">1 of 4 failed · 14:22</span></span>
      </div>
      <div className="cg-ts-list" role="list" aria-label="Scenario results">
        {scenarios.map((x) => <ScenarioRow key={x.id} s={x} open={x.status === "fail"} platform={platform} />)}
      </div>
      <p className="cg-tl-note">Each scenario runs on the dataset alone and with the layers; the configuration on the right judges it, the other is shown for information when it differs.</p>
    </>
  );

  const popover = (
    <section className={`cg-tl-runpop${results ? " cg-ts-pop" : ""}`} style={{ width: s === "tests-large" ? layout.pageMin + 120 : layout.pageMin }} role="dialog" aria-label="Check run">
      <header className="cg-tl-pophead">
        <strong>Check run</strong>
        <span className="d-spacer" />
        <button type="button" className="d-icon sm" aria-label="Close the check run" title="Close (Esc)"><X size={14} /></button>
      </header>
      {results ? list : <>{steps}{summary}</>}
      <footer className="cg-tl-popfoot">
        {results
          ? <button type="button" className="d-btn primary" title="Run the scenarios again (the checks before them too)"><Play size={13} />Run tests again</button>
          : <button type="button" className="d-btn primary" title={`Show every diagnostic of the dataset (${k("⌘⇧U", "Ctrl+Shift+U")})`}>Open the inbox<kbd>{k("⌘⇧U", "Ctrl+Shift+U")}</kbd></button>}
        <button type="button" className="d-btn"><Play size={13} />Run again</button>
      </footer>
      <CommandLine command={COMMAND} />
    </section>
  );

  return (
    <EditorBehind mode={mode} interactive={interactive} top={top} foot={foot} updates={notRun ? 10 : 4} platform={platform} large={s === "tests-large"}
      popover={<>{popover}</>} />
  );
}

