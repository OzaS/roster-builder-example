import { ChevronDown } from "lucide-react";
import type { ConceptProps } from "../shared";
import { budget, Chip, countSections, flattenUnits } from "./uxShared";

/*
 * Roster analytics, Next track, phone only (phone redraw round 3, PRD-B2c; Proposal, not approved).
 * Three directions to choose from, switched by ?analyticsOption=a|b|c (default B, the recommended one).
 * A · Labelled chart: a larger, stronger radar with each value at its axis; roster figures as a two-line summary above it.
 * B · Figures first: open points as the hero figure with a meter, then the other figures, the profile as a meter list.
 * C · Chart beside its values: titled sections, a compact radar with its values listed beside it, roster figures 2 × 2.
 * All three keep the analysis queue rows quieter (one line, muted) so the stats lead. Styles: next-phone-analytics.css.
 */
export type AnalyticsOption = "a" | "b" | "c";

export const ANALYTICS_DEFAULT: AnalyticsOption = "b";

export function analyticsOption(): AnalyticsOption {
  const value = new URLSearchParams(location.search).get("analyticsOption");
  return value === "a" || value === "b" || value === "c" ? value : ANALYTICS_DEFAULT;
}

const PROFILE = [
  { label: "Speed/Agility", value: 64 },
  { label: "Toughness", value: 56 },
  { label: "Swarm", value: 78 },
  { label: "Damage", value: 68 },
  { label: "Micro", value: 42 },
];

/* Clockwise from the top; the label sits outside its vertex on this side. */
const AXES = [
  { angle: -90, side: "top" },
  { angle: -18, side: "right" },
  { angle: 54, side: "bottom" },
  { angle: 126, side: "bottom" },
  { angle: 198, side: "left" },
] as const;

const QUEUE = ["Damage by range band", "Objective control forecast", "Deployment footprint"];

const fmt = (n: number) => n.toLocaleString("en-US");

function point(radius: number, angle: number) {
  const r = (Math.PI / 180) * angle;
  return { x: Math.cos(r) * radius, y: Math.sin(r) * radius };
}

/* The radar on a -100..100 plane: four quiet rings, axes, the filled shape with its outline and a dot per value. */
function RadarPlot() {
  const ring = (scale: number) => AXES.map((a) => point(100 * scale, a.angle)).map((p) => `${p.x},${p.y}`).join(" ");
  const shape = AXES.map((a, i) => point(PROFILE[i].value, a.angle));
  return (
    <svg className="nxa-svg" viewBox="-100 -100 200 200" role="img" aria-label={`Roster profile: ${PROFILE.map((p) => `${p.label} ${p.value}`).join(", ")}`}>
      {[0.25, 0.5, 0.75].map((s) => <polygon key={s} points={ring(s)} className="nxa-ring" />)}
      <polygon points={ring(1)} className="nxa-ring outer" />
      {AXES.map((a) => { const p = point(100, a.angle); return <line key={a.angle} x1={0} y1={0} x2={p.x} y2={p.y} className="nxa-spoke" />; })}
      <polygon points={shape.map((p) => `${p.x},${p.y}`).join(" ")} className="nxa-shape" />
      {shape.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={5} className="nxa-dot" />)}
    </svg>
  );
}

function RosterPicker({ props }: { props: ConceptProps }) {
  return (
    <button type="button" className="ux-select-field">
      <span>
        <strong>{props.roster.name}</strong>
        <small>{props.roster.system} · {props.roster.faction}</small>
      </span>
      <ChevronDown size={16} />
    </button>
  );
}

function AnalysisQueue() {
  return (
    <section className="ux-tools-panel nx-analytics-queue">
      <div className="ux-lookup-title"><strong>Analysis queue</strong></div>
      {QUEUE.map((item) => (
        <button key={item} type="button" className="ux-source-row">
          <span><strong>{item}</strong></span>
          <Chip tone="neutral">Soon</Chip>
        </button>
      ))}
    </section>
  );
}

function figures(props: ConceptProps) {
  const b = budget(props.roster);
  return {
    units: flattenUnits(props.roster).length,
    detachments: props.roster.forces.length,
    sections: countSections(props.roster),
    open: props.roster.pointsLimit - props.roster.pointsUsed,
    b,
  };
}

/* A · Labelled chart */
function OptionA({ props }: { props: ConceptProps }) {
  const f = figures(props);
  return (
    <>
      <div className="nxa-summary" aria-label="Roster figures">
        <p className="nxa-points"><b>{fmt(Math.abs(f.open))}</b> {f.open < 0 ? "points over" : "points open"}<small> of {fmt(f.b.limit)}</small></p>
        <p className="nxa-figline">
          <span><b>{f.units}</b> units</span>
          <span><b>{f.detachments}</b> detachments</span>
          <span><b>{f.sections}</b> sections</span>
        </p>
      </div>
      <div className="nxa-radar">
        <div className="nxa-plot">
          <RadarPlot />
          {AXES.map((a, i) => {
            const p = point(50, a.angle);
            return (
              <span key={a.angle} className={`nxa-axis ${a.side}`} style={{ left: `${50 + p.x}%`, top: `${50 + p.y}%` }} aria-hidden="true">
                <small>{PROFILE[i].label}</small>
                <strong>{PROFILE[i].value}</strong>
              </span>
            );
          })}
        </div>
      </div>
    </>
  );
}

/* B · Figures first */
function OptionB({ props }: { props: ConceptProps }) {
  const f = figures(props);
  return (
    <>
      <div className="nxb-hero">
        <strong>{fmt(Math.abs(f.open))}</strong>
        <span>
          <b>{f.open < 0 ? "points over" : "points open"}</b>
          <small>{fmt(f.b.used)} of {fmt(f.b.limit)} used</small>
        </span>
      </div>
      <div className={`nxb-meter ${f.b.over ? "over" : ""}`} role="meter" aria-label="Points used" aria-valuemin={0} aria-valuemax={f.b.limit} aria-valuenow={f.b.used}>
        <i style={{ width: `${f.b.percent}%` }} />
      </div>
      <div className="nxb-figs">
        <span><strong>{f.units}</strong><small>Units</small></span>
        <span><strong>{f.detachments}</strong><small>Detachments</small></span>
        <span><strong>{f.sections}</strong><small>Sections</small></span>
      </div>
      <section className="nxb-profile" aria-label="Profile">
        <div className="ux-lookup-title"><strong>Profile</strong></div>
        {PROFILE.map((p) => (
          <div key={p.label} className="nxb-row">
            <span>{p.label}</span>
            <strong>{p.value}</strong>
            <i aria-hidden="true"><b style={{ width: `${p.value}%` }} /></i>
          </div>
        ))}
      </section>
    </>
  );
}

/* C · Chart beside its values */
function OptionC({ props }: { props: ConceptProps }) {
  const f = figures(props);
  const sorted = [...PROFILE].sort((x, y) => y.value - x.value);
  return (
    <>
      <section className="nxc-section" aria-label="Profile">
        <h3 className="nxc-title">Profile</h3>
        <p className="nxc-insight">Strongest in {sorted[0].label}, weakest in {sorted[sorted.length - 1].label}</p>
        <div className="nxc-split">
          <div className="nxc-plot"><RadarPlot /></div>
          <dl className="nxc-list">
            {PROFILE.map((p) => (
              <div key={p.label} className={p.label === sorted[0].label ? "top" : undefined}>
                <dt>{p.label}</dt>
                <dd>{p.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section className="nxc-section" aria-label="Roster">
        <h3 className="nxc-title">Roster</h3>
        <div className="nxc-figs">
          <span><strong>{f.units}</strong><small>units</small></span>
          <span><strong>{f.detachments}</strong><small>detachments</small></span>
          <span><strong>{f.sections}</strong><small>sections</small></span>
          <span><strong>{fmt(Math.abs(f.open))}</strong><small>{f.open < 0 ? "points over" : "points open"}</small></span>
        </div>
      </section>
    </>
  );
}

/** The Next body of the Roster analytics page (the header stays in CodexWorkbench). */
export function RosterAnalyticsNext({ props }: { props: ConceptProps }) {
  const option = analyticsOption();
  return (
    <div className={`ux-wb-home-body ux-tool-page nx-analytics opt-${option}`}>
      <RosterPicker props={props} />
      {option === "a" ? <OptionA props={props} /> : option === "b" ? <OptionB props={props} /> : <OptionC props={props} />}
      <AnalysisQueue />
    </div>
  );
}
