import type { SynClass } from "../editor/syntax";

/**
 * SG2b-D round 2 (SB12b, Proposal): a small YAML highlighter for a test scenario open in the text view (not the DKLPO
 * highlighter). Same syntax tokens, YAML roles: mapping keys as keywords, plain and quoted text as strings, numbers and
 * true / false / null as numbers, `- : { } [ ] ,` as punctuation, comments muted. A name the scenario resolves against the
 * dataset by name (a faction, a force, an entry: capitalised text, as the runner's Save as test writes them) is drawn in
 * the reference colour, so it reads as a reference, as a key does in DKLPO. Not a parser.
 */
const lexer = /(#.*$)|("[^"]*"|'[^']*')|([{}[\],]|^\s*-(?=\s|$))|([^{}[\],:#\s][^{}[\],:#]*?)(?=\s*:(?:\s|$))|(:)|([^{}[\],:#\s][^{}[\],:#]*)|(\s+)/g;

const isName = (text: string) => /^[A-Z]/.test(text.trim());

export function yamlClasses(line: string): SynClass[] {
  const out: SynClass[] = [];
  for (const m of line.matchAll(lexer)) {
    const [text, comment, quoted, punct, key, colon, plain] = m;
    let c: SynClass = "";
    if (comment) c = "com";
    else if (quoted) c = "str";
    else if (punct || colon) c = "punct";
    else if (key) c = isName(key) ? "ref" : "kw";
    else if (plain) {
      const v = plain.trim();
      c = /^-?\d+(\.\d+)?$/.test(v) || /^(true|false|null|~)$/.test(v) ? "num" : isName(v) ? "ref" : "str";
    }
    for (let i = 0; i < text.length; i += 1) out.push(text[i] === " " && c !== "com" && c !== "str" && c !== "ref" ? "" : c);
  }
  return out;
}
