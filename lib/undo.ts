import { create } from "zustand";
import type { EntityTable, IDType } from "dexie";

/**
 * Delete now, offer Undo (§7.36) — in place of "Delete …? This can't be
 * undone." browser dialogs. Apple's Agency principle: forgiveness for slips
 * beats a confirmation that people learn to click through.
 *
 * The record really is deleted at once (and syncs as deleted); Undo puts the
 * exact same row back — same id, files and all — with `put`. Only the most
 * recent deletion can be undone: a new one replaces the toast, and the old
 * deletion stands, which is what it would have done anyway.
 */

export interface UndoToast {
  id: number;
  message: string;
  undo: () => Promise<void> | void;
}

interface UndoState {
  toast: UndoToast | null;
  show: (message: string, undo: UndoToast["undo"]) => void;
  dismiss: (id?: number) => void;
}

let seq = 0;

export const useUndo = create<UndoState>((set, get) => ({
  toast: null,
  show: (message, undo) => set({ toast: { id: ++seq, message, undo } }),
  dismiss: (id) => {
    if (id === undefined || get().toast?.id === id) set({ toast: null });
  },
}));

/** Show an Undo toast from anywhere (not only from components). */
export const offerUndo = (message: string, undo: UndoToast["undo"]) =>
  useUndo.getState().show(message, undo);

/**
 * Delete one row and offer to put it back. `label` names it in the toast
 * ("Certificate deleted").
 */
export async function deleteWithUndo<T extends { id: number }>(
  table: EntityTable<T, "id">,
  id: IDType<T, "id">,
  label: string,
): Promise<void> {
  const row = await table.get(id);
  if (!row) return;
  await table.delete(id);
  offerUndo(`${label} deleted`, async () => {
    await table.put(row);
  });
}
