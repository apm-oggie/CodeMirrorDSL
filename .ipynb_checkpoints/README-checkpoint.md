# CodeMirror 6 DSL Syntax Highlighter for JupyterLab

A complete working example of a custom CodeMirror 6 syntax highlighting extension
for a domain-specific language (DSL), integrated as a JupyterLab plugin.

---

## What This Project Does

1. **Defines a simple DSL** called "MatLang" — a fictional material modeling language
2. **Builds a CodeMirror 6 mode** that tokenizes and highlights MatLang syntax
3. **Packages it as a JupyterLab extension** that plugs into the editor
4. **Implements cell write-protection** — cells that have been executed are locked

---

## Project Structure

```
codemirror-dsl-project/
│
├── src/
│   ├── matlang.grammar.js      # The DSL grammar/tokenizer (lezer-style)
│   ├── matlang-highlight.js    # CodeMirror 6 highlight rules
│   ├── cell-protection.js      # Write-protection for executed cells
│   └── index.js                # JupyterLab plugin entry point
│
├── extension/
│   └── plugin.js               # Full JupyterLab plugin bundle
│
├── notebook-demo/
│   └── demo.html               # Standalone browser demo (no Jupyter needed)
│
└── README.md
```

---

## The DSL: MatLang

MatLang is a **declarative** material modeling language. Example:

```matlang
# Define a material
material Steel {
  density: 7850 kg/m3
  youngs_modulus: 200 GPa
  poisson_ratio: 0.3
}

# Run an analysis
analyze tensile_test {
  material: Steel
  temperature: 300 K
  load: 500 MPa
}
```

Because it is **declarative**, re-running a cell makes no sense —
once `material Steel` is defined, re-defining it is meaningless.
This is why write-protection is needed.

---

## Key Concepts You Must Understand

### 1. CodeMirror 6 Language Mode
A CM6 "mode" = a StreamParser or a full Lezer grammar.
For custom DSLs, StreamParser is simpler and sufficient.

### 2. HighlightStyle
Maps token types → CSS classes → colors in the editor.

### 3. JupyterLab Extension
A JupyterLab plugin is a JS object with:
- `id`: unique string
- `autoStart`: true
- `activate(app)`: function called when Jupyter loads your plugin

### 4. Write Protection
Track which cells have been executed (via kernel messages),
then set the CodeMirror editor to `readOnly: true` for those cells.
