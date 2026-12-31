// 253 메인 퀘스트 사이에 새 것을 끼워 넣은 뒤, 옛 저장의 번호를 옮김. 이미 마친 것은 건너뛰고(보상 두 번 없음) 끼워 넣은 것은 처음부터 차례로 함
import type { QuestDef } from './content.ts';
/** i 번호 · c 진행 · v 표의 판(2 = 253) · sk 옛 것(add 아닌 것)을 앞에서부터 몇 개 마쳤나 · kc 하다 만 옛 것의 진행 */
export interface QuestAt { i: number; c: number; v?: number; sk?: number; kc?: number }
export const QV = 2;
type L = readonly Pick<QuestDef, 'add'>[];
/** 앞에서부터 i 앞까지의 옛 것 수 */
const olds = (Q: L, i: number) => { let n = 0; for (let j = 0; j < i && j < Q.length; j++) if (!Q[j].add) n++; return n; };
/** 이미 마친 옛 것이면 다음으로 */
export function skipOld(q: QuestAt, Q: L): QuestAt { while (q.sk && q.i < Q.length && !Q[q.i].add && olds(Q, q.i) < q.sk) q.i++; if (q.sk !== undefined && q.i < Q.length && !Q[q.i].add && olds(Q, q.i) === q.sk) { q.c = q.kc ?? q.c; delete q.sk; delete q.kc; } return q; }
export function fixQuest(q: QuestAt, Q: L): QuestAt {
  if ((q.v ?? 1) >= QV) return q; const a = Q.findIndex(x => x.add), all = olds(Q, Q.length); q.v = QV; if (a < 0 || q.i < a || q.i > all) return q;   // 아직 거기까지 안 갔으면 번호가 그대로
  if (q.i === a) { q.sk = a; q.kc = q.c; q.c = 0; return q; }
  q.sk = q.i; q.kc = q.c; q.i = a; q.c = 0; return q;
}
/** 마친 퀘스트 수(업적) */
export const questN = (q: QuestAt, Q: L) => q.i + (q.sk ? Math.max(0, q.sk - olds(Q, q.i)) : 0);
