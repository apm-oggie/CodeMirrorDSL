// ============================================================
// FILE: src/matlang-highlight.js
// ============================================================
// This file defines HOW each token TYPE looks visually.
//
// In CodeMirror 6, there are two layers:
//   1. The TOKENIZER (grammar.js) → says WHAT something IS
//   2. The HIGHLIGHT STYLE (this file) → says HOW it LOOKS
//
// HighlightStyle.define() maps `tags.X` → CSS properties.
// The `tags` object comes from @lezer/highlight and has
// standard tag names: keyword, comment, string, number, etc.
// ============================================================

import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";

// ── 1. DEFINE THE COLOUR THEME ────────────────────────────────
// Each entry has:
//   tag:   which token type this applies to
//   color: CSS color
//   fontWeight / fontStyle: optional CSS
// ─────────────────────────────────────────────────────────────
export const matLangHighlightStyle = HighlightStyle.define([
  {
    tag: tags.keyword,          // material, analyze, simulate...
    color: "#0066cc",
    fontWeight: "bold"
  },
  {
    tag: tags.comment,          // # this is a comment
    color: "#888888",
    fontStyle: "italic"
  },
  {
    tag: tags.number,           // 7850, 200, 0.3
    color: "#e07000"
  },
  {
    tag: tags.string,           // "quoted strings"
    color: "#2a9d3f"
  },
  {
    tag: tags.propertyName,     // density, youngs_modulus...
    color: "#4488bb"
  },
  {
    tag: tags.typeName,         // Steel, Concrete (material names)
    color: "#6600aa",
    fontWeight: "bold"
  },
  {
    tag: tags.bracket,          // { }
    color: "#333333",
    fontWeight: "bold"
  },
  {
    tag: tags.operator,         // :
    color: "#cc0000"
  },
  // "unit" is a custom tag — we use tags.unit if it exists,
  // otherwise fall back to tags.atom
  {
    tag: tags.atom,             // kg, GPa, MPa, K...
    color: "#008080"
  }
]);

// ── 2. WRAP IN syntaxHighlighting() ──────────────────────────
// syntaxHighlighting() turns a HighlightStyle into a CM6
// Extension — the format the editor's `extensions` array accepts.
export const matLangTheme = syntaxHighlighting(matLangHighlightStyle);

// ─────────────────────────────────────────────────────────────
// HOW THIS CONNECTS TO THE GRAMMAR:
//
// grammar.js returns string tag names like "keyword", "comment".
// CM6 internally maps those strings → tags.keyword, tags.comment.
// HighlightStyle then maps tags.keyword → { color: "#0066cc" }.
// The editor renders the CSS. Simple chain!
// ─────────────────────────────────────────────────────────────
