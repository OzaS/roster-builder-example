import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { PageTitle } from './DesktopPages';
import { PreviewStates } from './DesktopSourceFlows';

/*
 * Dice simulator on the desktop (Next track, Proposal `desktop-dice-simulator`, a variant of the Tools page; user 2026-12-03:
 * "needs a better design, a real redesign"; 2026-12-05: horizontal space is cheap on the desktop). The phone redesign's
 * structure (Proposal `dice-simulator-redesign`): the pool is three controls (sides, dice, success on N+), a roll reads as
 * the successes headline, the dice highest first with the hits filled and a count per face, Reroll is its own declared
 * action, recent rolls roll again. On the desktop the three parts sit side by side instead of stacked: the pool on the
 * left (Roll at its foot, Space), the result in the middle at full size, recent rolls on the right. Generic dice
 * vocabulary only (DEC-001).
 */

const SIDES = [3, 4, 6, 8, 10, 12, 20] as const;
type Preview = 'before' | 'after' | 'many';
type Pool = { count: number; sides: number; target: number };
type Roll = { pool: Pool; dice: number[]; rerolled?: number };
type HistoryItem = { pool: Pool; successes: number; total: number; note?: string };

const ROLL_AFTER: Roll = { pool: { count: 6, sides: 6, target: 4 }, dice: [6, 2, 5, 4, 1, 6] };
const ROLL_MANY: Roll = { pool: { count: 20, sides: 6, target: 4 }, dice: [6, 3, 5, 1, 4, 6, 2, 5, 4, 3, 6, 1, 5, 4, 2, 3, 5, 4, 2, 1] };
const EARLIER: HistoryItem[] = [
  { pool: { count: 2, sides: 12, target: 7 }, successes: 1, total: 15 },
  { pool: { count: 4, sides: 3, target: 2 }, successes: 3, total: 8, note: 'Rerolled 1 miss' },
  { pool: { count: 10, sides: 6, target: 5 }, successes: 4, total: 37 },
];

const poolName = (pool: Pool) => `${pool.count}d${pool.sides}`;
const hits = (roll: Roll) => roll.dice.filter(v => v >= roll.pool.target).length;
const sum = (values: number[]) => values.reduce((t, v) => t + v, 0);
const rollDie = (sides: number) => 1 + Math.floor(Math.random() * sides);
/** The expected successes of a pool: count × the chance of one die meeting the target. */
const expected = (pool: Pool) => pool.count * Math.max(0, pool.sides - pool.target + 1) / pool.sides;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const historyOf = (roll: Roll): HistoryItem => ({ pool: roll.pool, successes: hits(roll), total: sum(roll.dice), note: roll.rerolled ? `Rerolled ${plural(roll.rerolled, 'miss', 'misses')}` : undefined });

function startOf(preview: Preview): { pool: Pool; roll: Roll | null; history: HistoryItem[] } {
  if (preview === 'before') return { pool: ROLL_AFTER.pool, roll: null, history: [] };
  const roll = preview === 'many' ? ROLL_MANY : ROLL_AFTER;
  return { pool: roll.pool, roll, history: [historyOf(roll), ...EARLIER] };
}

export function DesktopDiceSimulator() {
  const [preview, setPreview] = useState<Preview>('after');
  const [state, setState] = useState(() => startOf('after'));
  const { pool, roll, history } = state;
  const changed = roll !== null && (roll.pool.count !== pool.count || roll.pool.sides !== pool.sides || roll.pool.target !== pool.target);
  const shown = roll && !changed ? roll : null;
  const misses = shown ? shown.dice.filter(v => v < shown.pool.target).length : 0;
  const setPool = (next: Partial<Pool>) => setState(current => {
    const merged = { ...current.pool, ...next };
    return { ...current, pool: { ...merged, count: Math.min(50, Math.max(1, merged.count)), target: Math.max(2, Math.min(merged.target, merged.sides)) } };
  });
  const doRoll = (from: Pool = pool) => setState(current => {
    const next: Roll = { pool: from, dice: Array.from({ length: from.count }, () => rollDie(from.sides)) };
    return { pool: from, roll: next, history: [historyOf(next), ...current.history].slice(0, 12) };
  });
  const reroll = () => setState(current => {
    if (!current.roll) return current;
    const target = current.roll.pool.target;
    const count = current.roll.dice.filter(v => v < target).length;
    if (!count) return current;
    const next: Roll = { ...current.roll, dice: current.roll.dice.map(v => v < target ? rollDie(current.roll!.pool.sides) : v), rerolled: count };
    return { ...current, roll: next, history: [historyOf(next), ...current.history.slice(1)] };
  });
  // Keys while the page has focus: Space rolls, R rerolls the misses, ↑ / ↓ change the dice (inputs keep their keys).
  const keys = useRef({ doRoll, reroll, setPool, pool });
  keys.current = { doRoll, reroll, setPool, pool };
  const pageRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('button, input, select, textarea')) return;
      if (e.key === ' ') { e.preventDefault(); keys.current.doRoll(); }
      else if (e.key === 'r' || e.key === 'R') keys.current.reroll();
      else if (e.key === 'ArrowUp') { e.preventDefault(); keys.current.setPool({ count: keys.current.pool.count + 1 }); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); keys.current.setPool({ count: keys.current.pool.count - 1 }); }
    };
    page.addEventListener('keydown', onKey);
    return () => page.removeEventListener('keydown', onKey);
  }, []);
  return <main className="dtp-page nxd-dice" ref={pageRef} tabIndex={-1}>
    <PageTitle>Dice simulator</PageTitle>
    <section className="nxd-dice-pool" aria-label="Dice pool">
      <h2 className="nxd-dice-head">Dice simulator</h2>
      <div className="nxd-dice-field"><span id="nxd-dice-sides">Sides</span>
        <div className="nxd-dice-sides" role="radiogroup" aria-labelledby="nxd-dice-sides">{SIDES.map(s => <button key={s} type="button" role="radio" aria-checked={pool.sides === s} className={pool.sides === s ? 'on' : ''} onClick={() => setPool({ sides: s })}>d{s}</button>)}</div>
      </div>
      <Stepper label="Dice" value={String(pool.count)} hint="↑ ↓" minusDisabled={pool.count <= 1} plusDisabled={pool.count >= 50} onMinus={() => setPool({ count: pool.count - 1 })} onPlus={() => setPool({ count: pool.count + 1 })} />
      <Stepper label="Success on" value={`${pool.target}+`} minusDisabled={pool.target <= 2} plusDisabled={pool.target >= pool.sides} onMinus={() => setPool({ target: pool.target - 1 })} onPlus={() => setPool({ target: pool.target + 1 })} />
      <p className="nxd-dice-chance">Each die succeeds {Math.round(Math.max(0, pool.sides - pool.target + 1) / pool.sides * 100)} % of the time · expected {expected(pool).toFixed(1)} successes</p>
      <div className="nxd-dice-actions">
        <button type="button" className="dtp-btn primary nxd-dice-roll" onClick={() => doRoll()}>Roll {poolName(pool)}<kbd>Space</kbd></button>
        <button type="button" className="dtp-btn" disabled={!shown || misses === 0} title={!shown ? 'Roll first' : misses === 0 ? 'No misses to reroll' : 'Reroll the dice that missed (R)'} onClick={reroll}>{shown && misses > 0 ? `Reroll ${plural(misses, 'miss', 'misses')}` : 'Reroll misses'}<kbd>R</kbd></button>
      </div>
      <PreviewStates items={([['before', 'Before a roll'], ['after', 'After a roll'], ['many', '20 dice']] as const).map(([id, label]) => ({ label, active: preview === id, run: () => { setPreview(id); setState(startOf(id)); } }))} />
    </section>
    <section className="nxd-dice-result" aria-label="Result" aria-live="polite">
      {shown ? <>
        <div className="nxd-dice-headline"><strong>{hits(shown)}</strong><span><b>{hits(shown) === 1 ? 'success' : 'successes'}</b><small>{poolName(shown.pool)} · success on {shown.pool.target}+ · total {sum(shown.dice)}{shown.rerolled ? ` · ${shown.rerolled} rerolled` : ''}</small></span></div>
        <DieRow dice={shown.dice} target={shown.pool.target} />
        <FaceCounts dice={shown.dice} sides={shown.pool.sides} target={shown.pool.target} />
        <p className="nxd-dice-note">Expected {expected(shown.pool).toFixed(1)} successes · highest {Math.max(...shown.dice)} · lowest {Math.min(...shown.dice)}</p>
      </> : <>
        <div className="nxd-dice-headline empty"><span><b>{roll ? 'Pool changed' : 'No roll yet'}</b><small>{poolName(pool)}, success on {pool.target}+. Roll when ready (Space).</small></span></div>
        <DieRow dice={Array.from({ length: pool.count }, () => 0)} target={pool.target} />
      </>}
    </section>
    <section className="nxd-dice-recent" aria-label="Recent rolls">
      <h3>Recent</h3>
      {history.length ? <div className="nxd-dice-history">{history.map((item, index) => <button key={`${index}-${poolName(item.pool)}`} type="button" className="dtp-row nxd-dice-hist" title="Roll this pool again" aria-label={`Roll ${poolName(item.pool)}, success on ${item.pool.target}+, again`} onClick={() => doRoll(item.pool)}>
        <span><strong>{poolName(item.pool)} · {item.pool.target}+</strong><small>{plural(item.successes, 'success', 'successes')} · total {item.total}{item.note ? ` · ${item.note}` : ''}</small></span><RotateCcw size={15} aria-hidden="true" />
      </button>)}</div> : <p className="nxd-dice-empty">Rolls you make are listed here. Choose one to roll it again.</p>}
    </section>
  </main>;
}

function Stepper({ label, value, hint, onMinus, onPlus, minusDisabled, plusDisabled }: { label: string; value: string; hint?: string; onMinus: () => void; onPlus: () => void; minusDisabled?: boolean; plusDisabled?: boolean }) {
  const id = `nxd-dice-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return <div className="nxd-dice-field"><span id={id}>{label}{hint ? <kbd>{hint}</kbd> : null}</span>
    <div className="nxd-dice-stepper" role="group" aria-labelledby={id}>
      <button type="button" aria-label={`Fewer: ${label}`} title={`Fewer: ${label}`} disabled={minusDisabled} onClick={onMinus}><Minus size={15} /></button>
      <output>{value}</output>
      <button type="button" aria-label={`More: ${label}`} title={`More: ${label}`} disabled={plusDisabled} onClick={onPlus}><Plus size={15} /></button>
    </div>
  </div>;
}

/** The dice, highest first: a hit is filled in the accent colour, a miss is quiet; 0 draws an empty slot (before a roll). */
function DieRow({ dice, target }: { dice: number[]; target: number }) {
  const sorted = [...dice].sort((a, b) => b - a);
  return <div className={`nxd-dice-dice ${dice.length > 12 ? 'many' : ''}`} role="list" aria-label={dice[0] ? 'Dice, highest first' : `${dice.length} dice, not rolled`}>
    {sorted.map((v, i) => v ? <span key={i} role="listitem" className={`nxd-die ${v >= target ? 'hit' : ''}`} aria-label={`${v}${v >= target ? ', success' : ''}`}>{v}</span> : <span key={i} role="listitem" className="nxd-die slot" aria-hidden="true" />)}
  </div>;
}

/** How many dice show each face: one column per face, the success faces in the accent colour. */
function FaceCounts({ dice, sides, target }: { dice: number[]; sides: number; target: number }) {
  const counts = Array.from({ length: sides }, (_, i) => dice.filter(v => v === i + 1).length);
  const top = Math.max(1, ...counts);
  return <div className="nxd-dice-faces" role="img" aria-label={`Count per face: ${counts.map((c, i) => `${i + 1}: ${c}`).join(', ')}`}>
    {counts.map((c, i) => <span key={i} className={i + 1 >= target ? 'hit' : ''}><small>{c || ''}</small><i style={{ height: `${Math.round(c / top * 120)}px` }} /><b>{i + 1}</b></span>)}
  </div>;
}
