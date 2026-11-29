import type { DSource } from "../../directions/direction-d-content";
import { x0Sources, x0Tables } from "../redundancy/data";

/**
 * SG2b-D design pass (Proposal, 2026-11-28): sample data. The X0 synthetic dataset "Lantern Marches" (the Battle Augur
 * docs' `docs/06 DKLPO Format/examples/x0/`, as the Redundancy screens use it), with two invented additions drawn only
 * here: a second library, Siege Works (so the Imports picker and the reference picker have a library that a faction
 * doesn't import yet), and the catalogue the New module sheet creates, Salt Reavers. Invented content only (DEC-001).
 */

export const DATASET = { name: "Lantern Marches", mark: "L", tables: x0Tables };
export const X0_DIR = "~/Datasets/lantern-marches";

export const siegeWorks: DSource = {
  id: "siege-works", name: "Siege Works", kind: "catalogue", tag: "library",
  groups: [{ label: "Units", rows: [{ id: "siege-works:siege-crew", name: "Siege Crew", kind: "unit", cost: 45 }] }, { label: "Upgrades", rows: [
    { id: "siege-works:scythe-blades", name: "Scythe Blades", kind: "upgrade", cost: 8 },
    { id: "siege-works:bolt-thrower", name: "Bolt Thrower", kind: "upgrade", cost: 25 },
    { id: "siege-works:iron-plating", name: "Iron Plating", kind: "upgrade", cost: 10 },
    { id: "siege-works:siege-ladder", name: "Siege Ladder", kind: "upgrade", cost: 5 },
  ] }],
};

/** X0's sources with Siege Works after Common Kit (both libraries together). */
export const sgSources: DSource[] = [x0Sources[0], x0Sources[1], siegeWorks, ...x0Sources.slice(2)];

/** The system's list with its profile types and cost types (the shared X0 list holds only a force and a rule). */
export const lanternMarches: DSource = {
  ...x0Sources[0],
  groups: [
    { label: "Cost types", rows: [{ id: "lantern-marches:pts", name: "pts", kind: "cost-type" }, { id: "lantern-marches:cmd", name: "Command", kind: "cost-type" }] },
    { label: "Profile types", rows: [{ id: "lantern-marches:fighter", name: "Fighter", kind: "profile-type" }, { id: "lantern-marches:weapon", name: "Weapon", kind: "profile-type" }, { id: "lantern-marches:ability", name: "Ability", kind: "profile-type" }] },
    ...x0Sources[0].groups,
  ],
};

/** The new catalogue right after Create: no entries yet. */
export const saltReavers: DSource = { id: "salt-reavers", name: "Salt Reavers", kind: "catalogue", tag: "new", groups: [] };
export const withSaltReavers: DSource[] = [...sgSources, saltReavers];

/** Ember Guild's list with its rules and shared upgrades (the shared X0 list holds only its units). */
export const emberGuild: DSource = (() => {
  const base = x0Sources.find((s) => s.id === "ember-guild")!;
  return {
    ...base,
    groups: [
      ...base.groups,
      { label: "Upgrades", rows: [{ id: "ember-guild:ember-blade", name: "Ember Blade", kind: "upgrade", cost: 6 }, { id: "ember-guild:signal-horn", name: "Signal Horn", kind: "upgrade", cost: 5 }] },
      { label: "Rules", rows: [{ id: "ember-guild:rally", name: "Rally", kind: "rule" }, { id: "ember-guild:forge-oath", name: "Forge Oath", kind: "rule" }] },
    ],
  };
})();

/** The modules a header can import, as the Imports picker lists them from Ember Guild. */
export type ImportChoice = { key: string; name: string; kind: "library" | "catalogue"; note: string; state?: "imported" | "cycle" | "self" };
export const importChoices: ImportChoice[] = [
  { key: "common-kit", name: "Common Kit", kind: "library", note: "2 rules, 6 upgrades, 2 units", state: "imported" },
  { key: "siege-works", name: "Siege Works", kind: "library", note: "1 unit, 4 upgrades" },
  { key: "tide-compact", name: "Tide Compact", kind: "catalogue", note: "9 units, a profile type" },
  { key: "moss-covenant", name: "Moss Covenant", kind: "catalogue", note: "8 units" },
  { key: "ash-lodge", name: "Ash Lodge", kind: "catalogue", note: "imports Ember Guild: a cycle", state: "cycle" },
];

/** Fighter's columns (X0's `fighter` with value types set, as an author would, to show them). */
export type Column = { key: string; name: string; type: "str" | "num" | "roll" | "dice" | "dist" | "list"; flags?: string[]; extra?: string };
export const fighterColumns: Column[] = [
  { key: "move", name: "Move", type: "dist" },
  { key: "skill", name: "Skill", type: "num" },
  { key: "toughness", name: "Toughness", type: "num" },
  { key: "wounds", name: "Wounds", type: "num", extra: "default 1" },
];
/** Profiles of type fighter in X0: 2 in Common Kit, 10 in Ember Guild, 9 in Tide Compact, 8 in Moss Covenant, 3 in Ash Lodge. */
export const FIGHTER_USES = { profiles: 32, modules: 5, rows: 32 };
export const fighterProfiles: { name: string; where: string; cells: string[] }[] = [
  { name: "Master", where: "Ember Guild · Forge Master", cells: ["5\"", "5", "4", "3"] },
  { name: "Levy", where: "Ember Guild · Levy Band", cells: ["5\"", "2", "3", "1"] },
  { name: "Sellsword", where: "Common Kit · Sellsword Band", cells: ["5\"", "3", "3", "1"] },
];

/** What the reference picker finds for “blade” from Forge Master's Master (model block), by module. */
export type RefHit = { name: string; kind: "upgrade" | "rule" | "unit" | "profile"; key: string; written: string; cost?: string; note?: string };
export const bladeHits: { module: string; role: string; hits: RefHit[] }[] = [
  { module: "Ember Guild", role: "this module", hits: [{ name: "Ember Blade", kind: "upgrade", key: "ember-guild:ember-blade", written: "ember-blade", cost: "6 pts" }] },
  { module: "Common Kit", role: "imported library", hits: [{ name: "Great Blade", kind: "upgrade", key: "common-kit:great-blade", written: "common-kit:great-blade", cost: "5 pts", note: "used in this block" }] },
];
