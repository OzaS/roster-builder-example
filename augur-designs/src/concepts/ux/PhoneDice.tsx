import { useState, type ReactNode } from "react";
import { ArrowLeft, Dice5, Minus, Plus, RotateCcw } from "lucide-react";
import type { ConceptProps } from "../shared";
import { PreviewState } from "./SourceJobs";

/*
 * Dice simulator, redesigned (Next track, Proposal `dice-simulator-redesign`, replaces `dice-simulator`; user 2026-12-03:
 * "needs a better design, a real redesign"). Generic dice vocabulary only (DEC-001).
 *
 * Direction A (built): the result reads at the top, the pool is composed in a dock at the bottom, Roll is the last button
 * (thumb reach). The pool is three controls: sides as chips, the dice count and "success on N+" as steppers. A roll shows
 * the successes as the headline, the dice sorted highest first with the hits filled, and a per-face count. Reroll is its
 * own declared action ("Reroll 2 misses"). Recent rolls are an open list; tapping one rolls it again.
 * Directions B and C are review sketches only (`&diceOption=b|c` in a gallery link), not gallery screens.
 */

export const DICE_SIDES = [3, 4, 6, 8, 10, 12, 20] as const;
type DicePreview = "before" | "after" | "many";
type Pool = { count: number; sides: number; target: number };
type Roll = { pool: Pool; dice: number[]; rerolled?: number };
type HistoryItem = { pool: Pool; successes: number; total: number; note?: string };

const ROLL_AFTER: Roll = { pool: { count: 6, sides: 6, target: 4 }, dice: [6, 2, 5, 4, 1, 6] };
const ROLL_MANY: Roll = { pool: { count: 20, sides: 6, target: 4 }, dice: [6, 3, 5, 1, 4, 6, 2, 5, 4, 3, 6, 1, 5, 4, 2, 3, 5, 4, 2, 1] };
const EARLIER: HistoryItem[] = [
  { pool: { count: 2, sides: 12, target: 7 }, successes: 1, total: 15 },
  { pool: { count: 4, sides: 3, target: 2 }, successes: 3, total: 8, note: "Rerolled 1 miss" },
];

const poolName = (pool: Pool) => `${pool.count}d${pool.sides}`;
const hits = (roll: Roll) => roll.dice.filter((value) => value >= roll.pool.target).length;
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const rollDie = (sides: number) => 1 + Math.floor(Math.random() * sides);
/** The expected successes of a pool: count × the chance of one die meeting the target. */
const expected = (pool: Pool) => pool.count * Math.max(0, pool.sides - pool.target + 1) / pool.sides;
const historyOf = (roll: Roll): HistoryItem => ({ pool: roll.pool, successes: hits(roll), total: sum(roll.dice), note: roll.rerolled ? `Rerolled ${roll.rerolled} ${roll.rerolled === 1 ? "miss" : "misses"}` : undefined });

export function DiceSimulatorNext({ props }: { props: ConceptProps }) {
  const option = new URLSearchParams(location.search).get("diceOption");
  if (option === "b") return <DiceOptionB props={props} />;
  if (option === "c") return <DiceOptionC props={props} />;
  return <DiceOptionA props={props} />;
}

function startOf(preview: DicePreview): { pool: Pool; roll: Roll | null; history: HistoryItem[] } {
  if (preview === "before") return { pool: ROLL_AFTER.pool, roll: null, history: [] };
  const roll = preview === "many" ? ROLL_MANY : ROLL_AFTER;
  return { pool: roll.pool, roll, history: [historyOf(roll), ...EARLIER] };
}

function DiceOptionA({ props }: { props: ConceptProps }) {
  const [preview, setPreview] = useState<DicePreview>("after");
  const [state, setState] = useState(() => startOf("after"));
  const { pool, roll, history } = state;
  const changed = roll !== null && (roll.pool.count !== pool.count || roll.pool.sides !== pool.sides || roll.pool.target !== pool.target);
  const misses = roll && !changed ? roll.dice.filter((value) => value < roll.pool.target).length : 0;
  const setPool = (next: Partial<Pool>) => setState((current) => {
    const merged = { ...current.pool, ...next };
    return { ...current, pool: { ...merged, target: Math.min(merged.target, merged.sides) } };
  });
  const doRoll = (from: Pool = pool) => setState((current) => {
    const next: Roll = { pool: from, dice: Array.from({ length: from.count }, () => rollDie(from.sides)) };
    return { pool: from, roll: next, history: [historyOf(next), ...current.history].slice(0, 8) };
  });
  const reroll = () => setState((current) => {
    if (!current.roll) return current;
    const target = current.roll.pool.target;
    const count = current.roll.dice.filter((value) => value < target).length;
    const next: Roll = { ...current.roll, dice: current.roll.dice.map((value) => value < target ? rollDie(current.roll!.pool.sides) : value), rerolled: count };
    return { ...current, roll: next, history: [historyOf(next), ...current.history.slice(1)] };
  });
  return (
    <>
      <DiceHeader props={props} />
      <div className="ux-wb-home-body ux-tool-page ux-dx-page">
        <PreviewState value={preview} options={[["before", "Before a roll"], ["after", "After a roll"], ["many", "20 dice"]]} onChange={(value) => { setPreview(value); setState(startOf(value)); }} />
        <section className="ux-dx-result" aria-live="polite" aria-label="Result">
          {roll && !changed ? (
            <>
              <div className="ux-dx-headline">
                <strong>{hits(roll)}</strong>
                <span><b>{hits(roll) === 1 ? "success" : "successes"}</b><small>{poolName(roll.pool)} · {roll.pool.target}+ · total {sum(roll.dice)}{roll.rerolled ? ` · ${roll.rerolled} rerolled` : ""}</small></span>
              </div>
              <DieRow dice={roll.dice} target={roll.pool.target} />
              <FaceCounts dice={roll.dice} sides={roll.pool.sides} target={roll.pool.target} />
              <small className="ux-dx-note">Expected {expected(roll.pool).toFixed(1)} successes</small>
            </>
          ) : (
            <>
              <div className="ux-dx-headline empty">
                <span><b>{roll ? "Pool changed" : "No roll yet"}</b><small>{poolName(pool)}, success on {pool.target}+. Set the pool below, then Roll.</small></span>
              </div>
              <DieRow dice={Array.from({ length: pool.count }, () => 0)} target={pool.target} />
              <small className="ux-dx-note">Expected {expected(pool).toFixed(1)} successes</small>
            </>
          )}
        </section>
        <div className="ux-result-label">Recent</div>
        {history.length ? (
          <div className="ux-dx-history">
            {history.map((item, index) => <HistoryRow key={`${index}-${poolName(item.pool)}`} item={item} onRepeat={() => doRoll(item.pool)} />)}
          </div>
        ) : <small className="ux-dx-history-empty">Rolls you make are listed here. Tap one to roll it again.</small>}
      </div>
      <DiceDock pool={pool} onPool={setPool} misses={misses} rolled={roll !== null && !changed} onRoll={() => doRoll()} onReroll={reroll} />
    </>
  );
}

function DiceHeader({ props }: { props: ConceptProps }) {
  return (
    <header className="ux-wb-top ux-wb-home-top reversed">
      <button type="button" className="ux-icon-btn" aria-label="Back to tools" onClick={() => props.onNavigate("tools")}><ArrowLeft size={18} /></button>
      <div className="ux-wb-title"><strong>Dice simulator</strong></div>
    </header>
  );
}

/** The dice, highest first: a hit is filled in the accent colour, a miss is quiet; 0 draws an empty slot (before a roll). */
export function DieRow({ dice, target }: { dice: number[]; target: number }) {
  const sorted = [...dice].sort((a, b) => b - a);
  return (
    <div className={`ux-dx-dice ${dice.length > 12 ? "many" : ""}`} role="list" aria-label={dice[0] ? "Dice, highest first" : `${dice.length} dice, not rolled`}>
      {sorted.map((value, index) => value
        ? <span key={index} role="listitem" className={`ux-dx-die ${value >= target ? "hit" : ""}`} aria-label={`${value}${value >= target ? ", success" : ""}`}>{value}</span>
        : <span key={index} role="listitem" className="ux-dx-die slot" aria-hidden />)}
    </div>
  );
}

/** How many dice show each face: one column per face, the success faces in the accent colour. */
export function FaceCounts({ dice, sides, target }: { dice: number[]; sides: number; target: number }) {
  const counts = Array.from({ length: sides }, (_, index) => dice.filter((value) => value === index + 1).length);
  const top = Math.max(1, ...counts);
  const labelled = (face: number) => sides <= 12 || face === 1 || face % 5 === 0;
  return (
    <div className={`ux-dx-faces ${sides > 12 ? "dense" : ""}`} role="img" aria-label={`Count per face: ${counts.map((count, index) => `${index + 1}: ${count}`).join(", ")}`}>
      {counts.map((count, index) => (
        <span key={index} className={index + 1 >= target ? "hit" : ""}>
          <small>{count || ""}</small>
          <i style={{ height: `${Math.round((count / top) * 52)}px` }} />
          <b>{labelled(index + 1) ? index + 1 : ""}</b>
        </span>
      ))}
    </div>
  );
}

/** A − value + stepper with 44 pt buttons; the value reads as text between them. */
export function DiceStepper({ label, value, onMinus, onPlus, minusDisabled, plusDisabled }: { label: string; value: ReactNode; onMinus?: () => void; onPlus?: () => void; minusDisabled?: boolean; plusDisabled?: boolean }) {
  const id = `dx-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className="ux-dx-field">
      <span id={id}>{label}</span>
      <div className="ux-dx-stepper" role="group" aria-labelledby={id}>
        <button type="button" aria-label={`Fewer: ${label}`} disabled={minusDisabled} onClick={onMinus}><Minus size={18} /></button>
        <output>{value}</output>
        <button type="button" aria-label={`More: ${label}`} disabled={plusDisabled} onClick={onPlus}><Plus size={18} /></button>
      </div>
    </div>
  );
}

/** The pool and the actions, docked at the bottom: sides, dice and target, then Reroll and Roll (the last, widest button). */
export function DiceDock({ pool, onPool, misses, rolled, onRoll, onReroll }: { pool: Pool; onPool?: (pool: Partial<Pool>) => void; misses: number; rolled: boolean; onRoll?: () => void; onReroll?: () => void }) {
  return (
    <div className="ux-dx-dock" aria-label="Dice pool">
      <div className="ux-dx-sides" role="radiogroup" aria-label="Sides">
        {DICE_SIDES.map((sides) => <button key={sides} type="button" role="radio" aria-checked={pool.sides === sides} className={pool.sides === sides ? "on" : ""} onClick={() => onPool?.({ sides })}>d{sides}</button>)}
      </div>
      <div className="ux-dx-steppers">
        <DiceStepper label="Dice" value={pool.count} minusDisabled={pool.count <= 1} plusDisabled={pool.count >= 50} onMinus={() => onPool?.({ count: pool.count - 1 })} onPlus={() => onPool?.({ count: pool.count + 1 })} />
        <DiceStepper label="Success on" value={`${pool.target}+`} minusDisabled={pool.target <= 2} plusDisabled={pool.target >= pool.sides} onMinus={() => onPool?.({ target: pool.target - 1 })} onPlus={() => onPool?.({ target: pool.target + 1 })} />
      </div>
      <div className="ux-dx-actions">
        <button type="button" className="ux-dx-reroll" disabled={!rolled || misses === 0} onClick={onReroll} title={!rolled ? "Roll first" : misses === 0 ? "No misses to reroll" : undefined}>
          {rolled && misses > 0 ? `Reroll ${misses} ${misses === 1 ? "miss" : "misses"}` : "Reroll misses"}
        </button>
        <button type="button" className="ux-dx-roll" onClick={onRoll}>Roll {poolName(pool)}</button>
      </div>
    </div>
  );
}

function HistoryRow({ item, onRepeat }: { item: HistoryItem; onRepeat?: () => void }) {
  return (
    <button type="button" className="ux-nx-row ux-dx-hist" onClick={onRepeat} aria-label={`Roll ${poolName(item.pool)}, success on ${item.pool.target}+, again`}>
      <span className="ux-nx-row-main"><strong>{poolName(item.pool)} · {item.pool.target}+</strong><small>{item.successes} {item.successes === 1 ? "success" : "successes"} · total {item.total}{item.note ? ` · ${item.note}` : ""}</small></span>
      <RotateCcw size={17} aria-hidden />
    </button>
  );
}

/* ---------------------------------------------------------------- review sketches (not built) */

/** B · Quick pools: saved pools as chips at the top, big dice faces in a tray, one round Roll button at the bottom centre. */
function DiceOptionB({ props }: { props: ConceptProps }) {
  const many = new URLSearchParams(location.search).get("diceState") === "many";
  const roll = many ? ROLL_MANY : ROLL_AFTER;
  return (
    <>
      <DiceHeader props={props} />
      <div className="ux-wb-home-body ux-tool-page ux-dx-page ux-dxb">
        <div className="ux-result-label">Pools</div>
        <div className="ux-dxb-pools">
          {["1d6", "2d6", "6d6 · 4+", "20d6 · 4+", "1d20", "3d8"].map((name) => <button key={name} type="button" className={name === `${poolName(roll.pool)} · 4+` ? "on" : ""}>{name}</button>)}
          <button type="button" aria-label="New pool"><Plus size={16} /></button>
        </div>
        <div className={`ux-dxb-tray ${many ? "many" : ""}`}>{roll.dice.map((value, index) => <span key={index} className={value >= roll.pool.target ? "hit" : ""}>{value}</span>)}</div>
        <div className="ux-dxb-sum"><span><strong>{hits(roll)}</strong><small>successes</small></span><span><strong>{sum(roll.dice)}</strong><small>total</small></span><span><strong>{Math.max(...roll.dice)}</strong><small>highest</small></span></div>
      </div>
      <div className="ux-dxb-dock"><button type="button" className="ux-dx-reroll">Reroll misses</button><button type="button" className="ux-dxb-roll" aria-label={`Roll ${poolName(roll.pool)}`}><Dice5 size={30} /></button><button type="button" className="ux-dx-reroll">History</button></div>
    </>
  );
}

/** C · Per-face table: the pool as one line ("6d6, success on 4+") with steppers, the result as a table of faces, a log below. */
function DiceOptionC({ props }: { props: ConceptProps }) {
  const many = new URLSearchParams(location.search).get("diceState") === "many";
  const roll = many ? ROLL_MANY : ROLL_AFTER;
  const counts = Array.from({ length: roll.pool.sides }, (_, index) => roll.dice.filter((value) => value === index + 1).length).reverse();
  return (
    <>
      <DiceHeader props={props} />
      <div className="ux-wb-home-body ux-tool-page ux-dx-page ux-dxc">
        <div className="ux-dxc-line"><button type="button">{roll.pool.count}</button><span>d</span><button type="button">{roll.pool.sides}</button><span>success on</span><button type="button">{roll.pool.target}+</button></div>
        <button type="button" className="ux-dx-roll">Roll {poolName(roll.pool)}</button>
        <table className="ux-dxc-table">
          <thead><tr><th>Face</th><th>Dice</th><th /></tr></thead>
          <tbody>{counts.map((count, index) => { const face = roll.pool.sides - index; return <tr key={face} className={face >= roll.pool.target ? "hit" : ""}><td>{face}</td><td>{count}</td><td><i style={{ width: `${count * 18}px` }} /></td></tr>; })}</tbody>
        </table>
        <div className="ux-dxc-totals"><span>Successes <b>{hits(roll)}</b></span><span>Total <b>{sum(roll.dice)}</b></span><span>Expected <b>{expected(roll.pool).toFixed(1)}</b></span></div>
        <div className="ux-result-label">Log</div>
        {[historyOf(roll), ...EARLIER].map((item, index) => <small key={index} className="ux-dxc-log">{poolName(item.pool)} {item.pool.target}+ → {item.successes} {item.successes === 1 ? "success" : "successes"}, total {item.total}</small>)}
      </div>
    </>
  );
}
