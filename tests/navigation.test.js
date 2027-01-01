import test from 'node:test';
import assert from 'node:assert/strict';
import {lessonIdFromHash,filterLessons,groupLessons} from '../src/navigation.js';
import mechanics from '../src/lessons/mechanics.js';
import energy from '../src/lessons/energy.js';
import heat from '../src/lessons/heat.js';
import waves from '../src/lessons/waves.js';
const lessons=[...mechanics,...energy,...heat,...waves];
test('ホームが初期画面で、従来の各講リンクは維持される',()=>{
 for(const h of ['', '#', '#home', '#40', '#foo', '#13.5'])assert.equal(lessonIdFromHash(h,lessons),null);
 for(const l of lessons){assert.equal(lessonIdFromHash('#'+l.id,lessons),l.id);assert.equal(lessonIdFromHash('#lesson-'+l.id,lessons),l.id);}
});
test('ホーム：全27講を分野別に分類し、検索・絞り込みできる',()=>{
 assert.equal(filterLessons(lessons).length,27);
 const groups=groupLessons(lessons);assert.deepEqual([...groups.keys()],['力と運動','仕事とエネルギー','熱','波']);
 assert.deepEqual([...groups.values()].map(ls=>ls.length),[9,7,4,7]);
 assert.deepEqual(filterLessons(lessons,'','１８ 浮力').map(l=>l.id),[18]);
 assert.deepEqual(filterLessons(lessons,'力と運動','運動方程式').map(l=>l.id),[19,20,21]);
 assert.deepEqual(filterLessons(lessons,'波','自由端反射').map(l=>l.id),[39]);
 assert.equal(filterLessons(lessons,'熱','浮力').length,0);
});
