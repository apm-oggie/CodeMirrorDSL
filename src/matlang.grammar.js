// ============================================================
// FILE: src/matlang.grammar.js
// ============================================================
// This is the TOKENIZER for our DSL called "MatLang".
//
// A tokenizer reads raw text character by character and decides:
// "this word is a keyword", "this is a number", "this is a comment" etc.
//
// CodeMirror 6 uses a StreamParser interface for custom languages.
// The `token(stream, state)` function is called for each token.
// It must return a TAG NAME (string) or null.
// ============================================================

import { StreamLanguage, StringStream } from "@codemirror/language";
import { tags } from "@lezer/highlight";

// ── 1. DEFINE YOUR DSL KEYWORDS ──────────────────────────────
// These are the reserved words in MatLang.
// Think of these like "if/else/for" in JavaScript.
const KEYWORDS = ["material", "analyze", "simulate", "import", "export", "define"];
const BUILTINS = ["density", "youngs_modulus", "poisson_ratio", "temperature", "load", "material"];
const UNITS    = ["kg", "m3", "GPa", "MPa", "K", "Pa", "mm", "cm"];

// ── 2. THE STREAM PARSER ──────────────────────────────────────
// CodeMirror calls token() on every piece of text.
// `stream` is like a cursor moving through the line.
// `state`  is your own object to track things between tokens.
//
// Return values map to highlight tags:
//   "keyword"   → blue/purple (material, analyze...)
//   "comment"   → grey       (# this is a comment)
//   "number"    → orange     (7850, 200, 0.3...)
//   "string"    → green      ("some string")
//   "unit"      → teal       (kg, GPa, MPa...)
//   "typeName"  → bold       (Steel, Concrete... — material names)
//   null        → default colour
// ─────────────────────────────────────────────────────────────
export const matLangStreamParser = {
  // Called once per line to initialise state.
  startState() {
    return {
      inBlock: false,   // are we inside { ... } ?
      inString: false,  // are we inside "..." ?
    };
  },

  // Called for every token on every line.
  // Must advance `stream` past the token it recognises.
  token(stream, state) {

    // ── Skip whitespace (return null = no highlighting) ──
    if (stream.eatSpace()) return null;

    // ── COMMENTS: lines starting with # ──────────────────
    // `match` tries to match a regex at current position.
    // `skipToEnd` moves cursor to end of line.
    if (stream.match(/#/)) {
      stream.skipToEnd();
      return "comment"; // → grey italic in editor
    }

    // ── STRINGS: "double quoted" ──────────────────────────
    if (stream.match(/"/)) {
      state.inString = true;
      while (!stream.eol()) {         // eol = end of line
        if (stream.next() === '"') {  // next() reads one char
          state.inString = false;
          break;
        }
      }
      return "string"; // → green in editor
    }

    // ── NUMBERS (with optional decimal) ───────────────────
    // match() with a regex tries to consume it from current pos
    if (stream.match(/\d+(\.\d+)?/)) {
      return "number"; // → orange in editor
    }

    // ── WORDS: keywords, builtins, units, identifiers ─────
    // eat a whole word (letters, digits, underscores)
    if (stream.match(/[\w_]+/)) {
      const word = stream.current(); // get what was just consumed

      if (KEYWORDS.includes(word))  return "keyword";   // → blue
      if (BUILTINS.includes(word))  return "propertyName"; // → light blue
      if (UNITS.includes(word))     return "unit";       // → teal
      // If next char is { it's a block name like "Steel {"
      if (stream.peek() === " " || stream.peek() === "{") {
        // Check if this looks like a Type name (starts with capital)
        if (/^[A-Z]/.test(word)) return "typeName";    // → bold
      }
      return null; // default — no special colour
    }

    // ── BRACES ────────────────────────────────────────────
    if (stream.match("{")) { state.inBlock = true;  return "bracket"; }
    if (stream.match("}")) { state.inBlock = false; return "bracket"; }

    // ── COLON (property separator) ────────────────────────
    if (stream.match(":")) return "operator";

    // ── Anything else: skip one char, no highlight ─────────
    stream.next();
    return null;
  }
};

// ── 3. WRAP IN A CodeMirror 6 StreamLanguage ─────────────────
// StreamLanguage.define() takes your parser and returns a
// proper CM6 Language object that the editor understands.
export const matLang = StreamLanguage.define(matLangStreamParser);

// ─────────────────────────────────────────────────────────────
// WHY StreamParser AND NOT A LEZER GRAMMAR?
//
// Lezer grammars are more powerful (full parse trees, error recovery)
// but require a separate build step and .grammar files.
// StreamParser is simpler, pure JS, perfect for a custom DSL
// where you control the whole language design.
// For production VRE language tooling, you'd use Lezer.
// ─────────────────────────────────────────────────────────────
