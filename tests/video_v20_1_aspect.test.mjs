import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../frontend/src/styles/video-learning.css',import.meta.url),'utf8');
test('miniaturas mantêm o quadro original, inclusive em hover',()=>{
 assert.match(css,/\.vl-thumb img\{[^}]*object-fit:contain/);
 assert.doesNotMatch(css,/\.vl-thumb:hover img\{[^}]*transform:scale/);
});
test('mídia ocupa a caixa do player sem expandir a grade por dimensões intrínsecas',()=>{
 assert.match(css,/\.vl-player\{position:relative;[^}]*aspect-ratio:16\/9/);
 assert.match(css,/\.vl-player video,\.vl-player iframe\{position:absolute;inset:0;[^}]*object-fit:contain;object-position:center/);
 assert.match(css,/\.vl-player\.vertical\{aspect-ratio:9\/16;width:min\(100%,390px,38\.25vh\)/);
});
