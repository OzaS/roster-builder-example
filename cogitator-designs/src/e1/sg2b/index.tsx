import type { E1Screen } from "../types";
import { NewModuleScreen, newModuleStates } from "./NewModule";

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
      "Proposal (SG2b-D, A4 and Q4). A dataset gets a second catalogue or a library here, never a second system. New Module… is in the File menu after New Dataset… (no key of its own: ⌘N is New Entry's, ⇧⌘N New Dataset's), in the ⌘K palette (“module”, “catalogue”, “library”) and on a + at the end of the sidebar's Sources heading. The sheet opens over the editor in the New dataset sheet's look: Kind (Catalogue / Library, one line each), Name (focused; written as the text pack's `module:` name) and Key (follows the name until edited; the module key and its folder), Imports (optional: the libraries a catalogue imports, those every catalogue imports now checked) or, for a library, Imported by (optional: the catalogues whose headers get its import), the system it belongs to (the dataset's one system, not a choice), “Creates <key>/ with 2 files” and the files with what each holds, Create ↵ (disabled until the name and the key are valid, the reason in its tooltip and under the files) and Cancel Esc. A key that a module or a folder of the dataset already has turns Key red and says which; nothing is written over. Create writes the two files and opens the new module empty (the e1-editor-empty look: the list says so and offers New entry, the page shows the module text so far); a toast offers Undo, and Edit › Undo New Module (⌘Z) removes the files again, one undo step.",
    states: newModuleStates,
    tryIt: [
      { what: "Name and key", how: "type a name: the key follows it until you edit the key; type a key a module or a folder has (tide-compact, test): Key turns red and Create stays off." },
      { what: "Kind", how: "switch Catalogue / Library: Imports becomes Imported by, and the file list names the headers that change." },
      { what: "Create or cancel", how: "Create ↵ opens the new module empty (Undo in the toast brings the editor back); Cancel or Esc closes the sheet without writing anything." },
    ],
    render: ({ mode, platform, state, interactive }) => <NewModuleScreen key={`${state}-${platform}`} mode={mode} platform={platform} state={state} interactive={interactive} />,
  },
];
