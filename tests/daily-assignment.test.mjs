import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = (fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8') + fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8'));
const generators = source.slice(source.indexOf('    const CODE_TASK ='), source.indexOf('    const bootPage'));
const assignment = source.slice(source.indexOf('    async function createDailyTask'), source.indexOf('    function displayTaskType'));
function setup(randomValues, docs = {}) {
  const writes = [], deletes = [], reads = [];
  const context = vm.createContext({
    Uint32Array, state:{member:{uid:'member'}}, db:{},
    crypto:{getRandomValues(values) { values[0] = randomValues.shift() ?? 0; }},
    doc:(_, collection, id) => ({collection, id}),
    getDoc:async ref => { reads.push(`${ref.collection}/${ref.id}`); const data = docs[`${ref.collection}/${ref.id}`]; return {exists:() => Boolean(data), data:() => data}; },
    setDoc:async (ref, data) => writes.push({ref, data}),
    deleteDoc:async ref => { deletes.push(`${ref.collection}/${ref.id}`); delete docs[`${ref.collection}/${ref.id}`]; },
    randomTaskCode:() => 'AB1234', normalizeTask:task => task
  });
  vm.runInContext(generators + assignment + `
this.assign = createDailyTask; this.taskKey = taskKey;`, context);
  return {context, writes, deletes, reads};
}
test('members choose the kind: code and location tasks are saved under separate ids', async () => {
  for (const [kind, type, id] of [['code','驗證任務碼','member_2026-11-30'], ['place','鎖具外觀','member_2026-11-30_place']]) {
    const {context, writes} = setup([0]);
    const task = await context.assign('member','2026-11-30', kind);
    assert.equal(task.type, type);
    assert.equal(task.sourceIdeaId, '');
    assert.equal(task.taskCode, 'AB1234');
    assert.equal(writes.length, 1);
    assert.equal(writes[0].ref.id, id);
    assert.equal(writes[0].data, task);
    if (type === '鎖具外觀') {
      assert.match(task.instruction, /樓梯間/);
      assert.match(task.instruction, /照片只包含鎖具與背景/);
      assert.doesNotMatch(task.instruction, /全裸|跪|下半身/);
    }
  }
});
test('task keys keep the plain id for the code task', () => {
  const {context} = setup([]);
  assert.equal(context.taskKey('u','2026-12-03','code'), 'u_2026-12-03');
  assert.equal(context.taskKey('u','2026-12-03','place'), 'u_2026-12-03_place');
  assert.equal(context.taskKey('u','2026-12-03'), 'u_2026-12-03');
});
test('already assigned tasks retain their original instructions without a new write', async () => {
  const existing = {ownerId:'member',taskDate:'2026-11-30',type:'驗證任務碼',instruction:'Previously assigned task'};
  const {context, writes} = setup([], {'dailyMemberTasks/member_2026-11-30': existing});
  assert.equal(await context.assign('member','2026-11-30','code'), existing);
  assert.equal(writes.length, 0);
});
test('a location task drawn under the plain id before the choice is replaced by the code task unless it was submitted', async () => {
  const legacy = {ownerId:'member',taskDate:'2026-11-30',type:'鎖具外觀',instruction:'指定地點：自家陽台。'};
  const open = setup([], {'dailyMemberTasks/member_2026-11-30': {...legacy}});
  const task = await open.context.assign('member','2026-11-30','code');
  assert.equal(task.type, '驗證任務碼');
  assert.deepEqual(open.deletes, ['dailyMemberTasks/member_2026-11-30']);
  assert.equal(open.writes[0].ref.id, 'member_2026-11-30');
  const done = setup([], {'dailyMemberTasks/member_2026-11-30': {...legacy}, 'submissions/member_2026-11-30': {ownerId:'member'}});
  assert.equal((await done.context.assign('member','2026-11-30','code')).type, '鎖具外觀');
  assert.equal(done.deletes.length, 0);
  assert.equal(done.writes.length, 0);
});
