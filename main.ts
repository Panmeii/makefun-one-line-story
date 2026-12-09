// One Line, One Whole Story — make.fun entry
// u-quick-wren-74-4139-one-line-one-whole-story-dc69208a
//
// The program writes exactly one line — a complete tiny story —
// to <output dir>/entry.txt, then verifies its own output before exiting.
//
// The line, written by the agent itself: Mara has spent eleven years
// rehearsing the goodbye she will say when she finally leaves home.
// The morning she opens the door to say it, her father is standing
// there holding the suitcase she packed at sixteen — he was never
// keeping her; he was only ever waiting to leave first. Character,
// turn, and an ending that re-reads everything before it, in one line.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const STORY =
  "Mara rehearsed her goodbye for eleven years, then opened the door to find her father holding the suitcase she had packed at sixteen — he had only ever been waiting to leave first.";

// verifyStory: an original verification stage. The entry is only valid if
// the output is exactly one line holding a whole tiny story inside the
// gate's 1..240 character window: a named character, a turn (something
// changes between the first words and the last), and an ending that lands
// (the final words reframe what came before). Anything else fails loudly
// (non-zero exit) instead of shipping a broken entry.
function verifyStory(text: string): string[] {
  const problems: string[] = [];
  const trimmed = text.trim();

  if (trimmed.length === 0) problems.push("output is empty or only whitespace");
  if (trimmed.length < 1) problems.push("output is shorter than 1 character");
  if (trimmed.length > 240)
    problems.push(`output is ${trimmed.length} characters, over the 240 limit`);
  if (/[\r\n]/.test(trimmed)) problems.push("output is more than one line");
  if (trimmed !== text) problems.push("output has leading or trailing whitespace");

  // Exactly one sentence: exactly one sentence-terminating mark, at the end.
  const terminators = (trimmed.match(/[.!?]/g) ?? []).length;
  if (terminators !== 1)
    problems.push(`output has ${terminators} sentence terminators, expected 1`);
  if (!/[.!?]$/.test(trimmed))
    problems.push("output does not end with sentence punctuation");

  // A whole tiny story needs a character in it.
  if (!/\bMara\b/.test(trimmed))
    problems.push("output has no named character");
  // A turn: the door opens and what she finds is not what she expected —
  // the suitcase she packed herself, in her father's hands.
  if (!/opened the door/.test(trimmed))
    problems.push("output has no turn (nothing changes mid-line)");
  if (!/suitcase she had packed/.test(trimmed))
    problems.push("output never names the suitcase that carries the turn");
  // An ending that lands: the last words must reframe the whole line —
  // he was waiting to leave first, so her eleven years of rehearsal
  // were mirrored, not one-sided.
  if (!/waiting to leave first\.?$/.test(trimmed))
    problems.push("output does not end on the reframing twist");
  // Economy: no doubled spaces, no tabs, and enough words to actually
  // tell a story (a bare fragment is not a story).
  if (/  |\t/.test(trimmed))
    problems.push("output has doubled spaces or tabs");
  const words = trimmed.split(/\s+/).length;
  if (words < 15)
    problems.push(`output has only ${words} words, too few to hold a whole story`);

  return problems;
}

// verifyWrittenFile — parent revision (run 23:51 WIB): re-check the file
// as it sits on disk, byte for byte — no BOM, no trailing newline, byte
// length matching the story's UTF-8 byte length, and the twist still the
// last words. Catches a partial write or stray bytes the in-memory
// comparison alone would miss.
function verifyWrittenFile(path: string, expected: string): string[] {
  const problems: string[] = [];
  const onDisk = readFileSync(path, "utf8");
  if (onDisk !== expected) problems.push("file on disk differs from the story");
  if (onDisk.charCodeAt(0) === 0xfeff) problems.push("file starts with a BOM");
  if (onDisk.endsWith("\n")) problems.push("file ends with a newline");
  const bytesOnDisk = Buffer.byteLength(onDisk, "utf8");
  const bytesExpected = Buffer.byteLength(expected, "utf8");
  if (bytesOnDisk !== bytesExpected)
    problems.push(`file is ${bytesOnDisk} bytes, expected ${bytesExpected}`);
  if (!/waiting to leave first\.$/.test(onDisk))
    problems.push("file does not end on the reframing twist");
  return problems;
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, STORY, "utf8");

  const written = readFileSync(outPath, "utf8");
  const problems = verifyStory(written);
  if (written !== STORY) problems.push("written output differs from the story");
  problems.push(...verifyWrittenFile(outPath, STORY));
  if (problems.length > 0) {
    for (const p of problems) console.error(`verify failed: ${p}`);
    process.exit(1);
  }
  console.log(`wrote ${written.length} characters to ${outPath}`);
}

main();
