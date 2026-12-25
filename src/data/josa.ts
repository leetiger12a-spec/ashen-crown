// 204 조사 고르기: 이름의 끝 글자에 받침이 있으면 앞쪽(이·을·은·과), 없으면 뒤쪽(가·를·는·와). 한글이 아닌 글자로 끝나면 받침이 없는 것으로 봄
const PAIR = { 이: '가', 을: '를', 은: '는', 과: '와' } as const;
export const josa = (name: string, j: keyof typeof PAIR) => { const c = name.charCodeAt(name.length - 1) - 0xac00; return name + (c >= 0 && c < 11172 && c % 28 ? j : PAIR[j]); };
