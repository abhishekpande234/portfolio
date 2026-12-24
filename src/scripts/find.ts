import { esc } from './util';
import type { Block } from './pages';

export type Hit = { block: Block; at: number; len: number };
export const matches = (all: Block[], re: RegExp): Hit[] => all.flatMap((block) => { const m = re.exec(block.text); return m ? [{ block, at: m.index, len: m[0].length }] : []; });

/** The words around a match, cut at whole words. */
export function snippet({ block: { text }, at, len }: Hit, room: number) {
  const before = at > room ? text.slice(at - room, at).replace(/^\S*\s/, '… ') : text.slice(0, at), rest = text.slice(at + len);
  return `${esc(before)}<mark>${esc(text.slice(at, at + len))}</mark>${esc(rest.length > 90 ? rest.slice(0, 90).replace(/\s\S*$/, ' …') : rest)}`;
}
