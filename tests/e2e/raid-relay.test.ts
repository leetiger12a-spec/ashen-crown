// 252 raid.test.ts 를 직접 길 없이 중계만으로 다시
process.env.AC_PATH = 'relay';
await import('./raid.test.ts');
