// ============================================================
// FILE: src/cell-protection.js
// ============================================================
// This module handles WRITE-PROTECTION for executed cells.
//
// WHY IS THIS NEEDED?
// MatLang is a DECLARATIVE language. This means:
//   - You declare facts: "material Steel has density 7850"
//   - Running a cell AGAIN would re-declare the same fact
//   - This is pointless (unlike Python where you might
//     re-run a cell to update a variable)
//
// SOLUTION: Once a cell is executed, lock its editor to
// readOnly mode so the user cannot accidentally re-run it.
//
// HOW IT WORKS IN JUPYTER:
// 1. Listen to the kernel's "execute_reply" messages
// 2. When a cell is executed, find its CodeMirror editor
// 3. Dispatch a CM6 transaction that sets readOnly: true
// ============================================================

import { EditorState } from "@codemirror/state";
import { EditorView }  from "@codemirror/view";

// ── 1. TRACK WHICH CELLS ARE EXECUTED ────────────────────────
// We store cell IDs in a Set so we never lock the same cell twice.
const executedCells = new Set();

// ── 2. THE MAIN FUNCTION: lockCell(editorView) ────────────────
// Takes a CodeMirror EditorView and makes it read-only.
//
// In CM6, you change editor settings by dispatching a TRANSACTION
// with a `reconfigure` effect. You cannot just set properties —
// everything goes through immutable state transactions.
// ─────────────────────────────────────────────────────────────
export function lockCell(editorView) {
  if (!editorView) return;

  // EditorView.updateListener is just for reading.
  // To CHANGE a setting we use reconfigure():
  editorView.dispatch({
    effects: EditorView.reconfigure.of([
      // readOnly compartment — prevents any typing
      EditorState.readOnly.of(true),

      // Optional: visually dim the cell to show it's locked
      EditorView.editorAttributes.of({
        style: "opacity: 0.75; background: #f8f8f8;",
        title: "This cell has been executed and is locked (declarative DSL)"
      })
    ])
  });
}

// ── 3. UNLOCK A CELL (for reset/debug purposes) ───────────────
export function unlockCell(editorView) {
  if (!editorView) return;

  editorView.dispatch({
    effects: EditorView.reconfigure.of([
      EditorState.readOnly.of(false),
      EditorView.editorAttributes.of({
        style: "",
        title: ""
      })
    ])
  });
}

// ── 4. JUPYTER INTEGRATION HOOK ───────────────────────────────
// This is how you wire it into JupyterLab's notebook model.
//
// `notebook`    = NotebookPanel from @jupyterlab/notebook
// `sessionContext` = session that talks to the kernel
//
// JupyterLab emits signals (like events) when things happen.
// We listen to the kernel's `iopubMessage` signal.
// ─────────────────────────────────────────────────────────────
export function setupCellProtection(notebookPanel) {
  const { sessionContext, content } = notebookPanel;

  // Listen to ALL messages from the kernel's IOPub channel.
  // IOPub is the broadcast channel — kernel sends outputs here.
  sessionContext.session?.kernel?.iopubMessage.connect((_, msg) => {

    // We only care about "execute_input" messages.
    // This fires RIGHT WHEN a cell starts executing.
    // msg.header.msg_type tells us what kind of message it is.
    if (msg.header.msg_type !== "execute_input") return;

    // The execution count tells us WHICH execution this was.
    // msg.content.execution_count is a number like 1, 2, 3...
    const execCount = msg.content.execution_count;

    // Find the cell that was just executed.
    // In JupyterLab, cells are tracked by execution count.
    const cells = content.widgets; // array of cell widgets
    const cell = cells.find(c =>
      c.model.executionCount === execCount
    );

    if (!cell) return;
    const cellId = cell.model.id;

    // Don't lock the same cell twice
    if (executedCells.has(cellId)) return;
    executedCells.add(cellId);

    // Get the CodeMirror EditorView from the cell.
    // In JupyterLab 4.x: cell.editor.editor is the CM6 EditorView
    const editorView = cell.editor?.editor;
    if (editorView instanceof EditorView) {
      lockCell(editorView);
      console.log(`[MatLang] Cell ${cellId} locked after execution.`);
    }
  });

  console.log("[MatLang] Cell protection active for this notebook.");
}

// ─────────────────────────────────────────────────────────────
// KEY CONCEPT: WHY TRANSACTIONS?
//
// CodeMirror 6 is built around IMMUTABLE STATE.
// The editor never mutates — instead, each change creates
// a new EditorState via a Transaction.
// This makes undo/redo, collaboration, and plugins much safer.
//
// dispatch({ effects: ... }) = "please apply these changes"
// The editor decides if/how to apply them.
// ─────────────────────────────────────────────────────────────
