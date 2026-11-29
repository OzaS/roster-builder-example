import type { E1Screen } from "../types";
import { ModulePageScreen, modulePageStates } from "./ModulePage";
import { NewModuleScreen, newModuleStates } from "./NewModule";
import { ProfileTypeScreen, profileTypeStates } from "./ProfileType";

/**
 * SG2b-D design pass (Proposal, 2026-11-28; worker A): the New module sheet, a module page's header facts, the profile
 * type page. The Use rows and the reference picker are states of `e1-editor-page-edits`. Data: the X0 synthetic dataset
 * Lantern Marches, with an invented second library (Siege Works) and the new catalogue (Salt Reavers).
 */
export const sg2bScreens: E1Screen[] = [
  {
    id: "sg2b-new-module",
    group: "Modules and types (SG2b)",
    title: "New module",
    item: "cg-sg2b-new-module",
    platforms: ["mac", "windows"],
    summary:
      "Proposal (SG2b-D, A4 and Q4). A dataset gets a second catalogue or a library here, never a second system. New Module… is in the File menu after New Dataset… (no key of its own: ⌘N is New Entry's, ⇧⌘N New Dataset's), in the ⌘K palette (“module”, “catalogue”, “library”) and on a + at the end of the sidebar's Sources heading. The sheet opens over the editor in the New dataset sheet's look: Kind (Catalogue / Library, one line each), Name (focused; written as the text pack's `module:` name) and Key (follows the name until edited; the module key and its folder), Imports (optional: the libraries a catalogue imports, those every catalogue imports now checked) or, for a library, Imported by (optional: the catalogues whose headers get its import), the system it belongs to (the dataset's one system, not a choice), “Creates <key>/ with 2 files” and the files with what each holds, Create ↵ (disabled until the name and the key are valid, the reason in its tooltip and under the files) and Cancel Esc. A key that a module or a folder of the dataset already has turns Key red and says which; nothing is written over. Create writes the two files and opens the new module empty (the e1-editor-empty look: the list says so and offers New entry, the page shows the module text so far); a toast offers Undo, and Edit › Undo New Module (⌘Z) removes the files again, one undo step. Round 2 (2026-11-28, SA1b): sheet-prefixed and taken-prefixed derive the key from the parent's: the system's key and a hyphen as a fixed, muted prefix of Key and only the part after it typed; the whole key is the header key, the folder and what other modules write before `:entry`.",
    states: newModuleStates,
    tryIt: [
      { what: "Name and key", how: "type a name: the key follows it until you edit the key; type a key a module or a folder has (tide-compact, test): Key turns red and Create stays off." },
      { what: "Kind", how: "switch Catalogue / Library: Imports becomes Imported by, and the file list names the headers that change." },
      { what: "Create or cancel", how: "Create ↵ opens the new module empty (Undo in the toast brings the editor back); Cancel or Esc closes the sheet without writing anything." },
    ],
    render: ({ mode, platform, state, interactive }) => <NewModuleScreen key={`${state}-${platform}`} mode={mode} platform={platform} state={state} interactive={interactive} />,
  },
  {
    id: "sg2b-module-page",
    group: "Modules and types (SG2b)",
    title: "A module's page: its header facts",
    item: "cg-sg2b-module-page",
    summary:
      "Proposal (SG2b-D, A5). A module's own page (its name in the crumbs, the header's statements) shows the header facts as a properties block, like an entry page's: Kind and key; Name (the text pack's module: name, with its pack); System (the system it belongs to as a mention, the revision it declares, and the system's revision now beside it); Revision (its own); Imports, one row per imported module (a mention, library or catalogue, a roots check: its root entries offered here too, and × on hover to remove the line); Add import… under them; the files. Add import… opens a picker of the dataset's modules, libraries first: one already imported is checked and off, one that imports this module back says it would make a cycle; ↵ adds the line, ⌥↵ adds it with roots; the new row is marked until saved. Removing an import that references use asks first, naming how many references it breaks, with Show them. Under the facts: the root entries (the force's choices) and the top level's / menu, which gains Root use (a link at the top level: root use) and Profile type; Root use opens the reference picker for what a force can offer.",
    states: modulePageStates,
    render: ({ mode, platform, state, interactive }) => <ModulePageScreen key={`${state}-${platform}`} mode={mode} platform={platform} state={state} interactive={interactive} />,
  },
  {
    id: "sg2b-profile-type",
    group: "Modules and types (SG2b)",
    title: "A profile type's page: its columns",
    item: "cg-sg2b-profile-type",
    summary:
      "Proposal (SG2b-D, F1 and Q10). The page of a profile type: Kind and key, Name (from the text pack), how many profiles use it (a backlinks button, ⇧F12, and the modules). Its columns as an aligned table without grid lines: a drag handle (on hover), the key, the name from the text pack, the value type (str muted as the default, num, roll, dice, dist, list), the flags (text, hidden, kind) and the default and format rules. A line says every profile of the type is kept in step, with the count. Add column opens a new row in the selection tint (key focused, name, value type, the text and hidden checks; ↵ adds it at the end, Esc cancels) and says what it writes: an empty cell at the end of every profile's row and the name in the text pack. A column's menu (right-click or ⇧F10): Move up ⌥↑, Move down ⌥↓ (or drag the handle), Rename key… F2, Remove column…; each moves every row's cells with it. Removing a column that profiles fill asks first (how many profiles in which modules, whether an effect names it, the files that change; one undo step). Under the columns, the first profiles of the type with the change marked (a new column tinted, a column that goes flagged), and Show all in a table view. Profile type is a top-level row of the / menu (the module page's top-slash state).",
    states: profileTypeStates,
    render: ({ mode, platform, state, interactive }) => <ProfileTypeScreen key={`${state}-${platform}`} mode={mode} platform={platform} state={state} interactive={interactive} />,
  },
];
