// Snuggle Sync's ordering rule, copied from the app's own TypeScript port
// (backend/functions/src/canvas/internal/compactionAlgorithm.ts) with the fields this demo does not use left out.
// `npm run test:rules` checks it against the fixture the Dart and TypeScript versions share.

export type Stroke = { strokeId: string; canvasEpoch: number; clientSequence: number; startedAtServer?: number; startedAtClient: number };
export type CanvasEvent = { type: string; canvasEpoch: number; clientSequence: number; targetStrokeId?: string };

export function resolveVisibleStrokes<T extends Stroke>(p: { strokes: T[]; events: CanvasEvent[]; currentEpoch: number }): T[] {
  // 1. Only this canvas's epoch counts. "Clear" starts a new one.
  const strokes = p.strokes.filter((s) => s.canvasEpoch === p.currentEpoch);

  // 2. The latest undo or redo decides whether a stroke is hidden.
  const latest = new Map<string, CanvasEvent>();
  for (const e of p.events) {
    if (e.canvasEpoch !== p.currentEpoch || e.type === 'clear' || !e.targetStrokeId) continue;
    const seen = latest.get(e.targetStrokeId);
    if (!seen || e.clientSequence > seen.clientSequence) latest.set(e.targetStrokeId, e);
  }

  // 3. Server time, then sequence, then id: the same order on every phone.
  return strokes
    .filter((s) => latest.get(s.strokeId)?.type !== 'undo')
    .sort((a, b) =>
      (a.startedAtServer ?? a.startedAtClient) - (b.startedAtServer ?? b.startedAtClient) ||
      a.clientSequence - b.clientSequence ||
      (a.strokeId < b.strokeId ? -1 : a.strokeId > b.strokeId ? 1 : 0));
}
