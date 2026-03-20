// ============================================================
// FILE: src/index.js
// ============================================================
// This is the ENTRY POINT of the JupyterLab extension.
//
// A JupyterLab extension is just a JavaScript plugin object.
// JupyterLab has a plugin system (similar to VS Code extensions).
// When Jupyter starts, it loads all registered plugins and
// calls their `activate()` function.
//
// REQUIRED FIELDS:
//   id        — unique string, convention: "package:plugin-name"
//   autoStart — if true, activate() is called automatically
//   requires  — array of tokens for services you need injected
//   activate  — function(app, ...services) => void
// ============================================================

// JupyterLab core imports
import { JupyterFrontEnd, JupyterFrontEndPlugin } from "@jupyterlab/application";
import { INotebookTracker } from "@jupyterlab/notebook";
import { IEditorServices } from "@jupyterlab/codeeditor";

// CodeMirror 6 imports
import { EditorView }    from "@codemirror/view";
import { EditorState }   from "@codemirror/state";
import { lineNumbers, highlightActiveLine } from "@codemirror/view";
import { history, defaultKeymap } from "@codemirror/commands";
import { keymap } from "@codemirror/view";

// Our own DSL modules
import { matLang }      from "./matlang.grammar.js";
import { matLangTheme } from "./matlang-highlight.js";
import { setupCellProtection } from "./cell-protection.js";

// ── 1. DEFINE THE PLUGIN OBJECT ───────────────────────────────
const matLangPlugin = {
  // Unique ID for this plugin — must be globally unique in Jupyter
  id: "matlang-extension:plugin",

  // Start automatically when JupyterLab loads
  autoStart: true,

  // Services we need JupyterLab to inject into activate().
  // INotebookTracker = tracks all open notebook panels.
  requires: [INotebookTracker],

  // ── 2. THE ACTIVATE FUNCTION ───────────────────────────────
  // Called once by JupyterLab when the extension loads.
  // `app`     = the JupyterFrontEnd application instance
  // `tracker` = INotebookTracker — lets us know when notebooks open
  activate(app, tracker) {
    console.log("[MatLang Extension] Activating...");

    // ── 3. LISTEN FOR NEW NOTEBOOKS ────────────────────────
    // tracker.widgetAdded fires every time a notebook is opened.
    // `panel` is the NotebookPanel (the whole notebook UI).
    tracker.widgetAdded.connect((_, panel) => {
      console.log(`[MatLang] New notebook opened: ${panel.title.label}`);

      // Wait until the notebook is fully loaded/restored
      panel.revealed.then(() => {

        // ── 4. APPLY LANGUAGE MODE TO ALL EXISTING CELLS ───
        applyMatLangToNotebook(panel);

        // ── 5. LISTEN FOR NEW CELLS BEING ADDED ────────────
        // content.model.cells.changed fires when cells are
        // added, removed, or moved in the notebook.
        panel.content.model?.cells.changed.connect(() => {
          applyMatLangToNotebook(panel);
        });

        // ── 6. SET UP CELL WRITE-PROTECTION ────────────────
        setupCellProtection(panel);
      });
    });

    console.log("[MatLang Extension] Ready.");
  }
};

// ── 7. APPLY MATLANG TO ALL CELLS IN A NOTEBOOK ──────────────
// Iterates over every cell widget and patches its CodeMirror
// editor to use the MatLang language mode + highlight theme.
// ─────────────────────────────────────────────────────────────
function applyMatLangToNotebook(panel) {
  const cells = panel.content.widgets; // array of cell widgets

  cells.forEach((cell, index) => {
    // We only patch code cells (not markdown cells)
    if (cell.model.type !== "code") return;

    // Get the CodeMirror 6 EditorView from the cell
    // JupyterLab 4.x stores it at cell.editor.editor
    const editorView = cell.editor?.editor;
    if (!(editorView instanceof EditorView)) return;

    // Dispatch a transaction to ADD our extensions to the editor.
    // We use `appendConfig` to ADD without replacing existing setup.
    editorView.dispatch({
      effects: EditorState.appendConfig.of([
        matLang,        // our StreamLanguage (tokenizer)
        matLangTheme,   // our HighlightStyle (colors)
      ])
    });

    console.log(`[MatLang] Applied to cell ${index}`);
  });
}

// ── 8. EXPORT THE PLUGIN ──────────────────────────────────────
// JupyterLab's extension loader looks for a DEFAULT export
// that is either a plugin object or an array of plugin objects.
export default matLangPlugin;

// ─────────────────────────────────────────────────────────────
// HOW JUPYTERLAB LOADS THIS:
//
// 1. You run: jupyter labextension develop . --overwrite
// 2. JupyterLab reads package.json → finds the extension entry
// 3. On startup, JupyterLab imports this file
// 4. Finds the default export (matLangPlugin)
// 5. Calls activate(app, tracker)
// 6. Your extension is live!
// ─────────────────────────────────────────────────────────────
