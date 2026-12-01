import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = (fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8') + fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8'));
const generators = source.slice(source.indexOf('    const CODE_TASK ='), source.indexOf('    const bootPage'));
const assignment = source.slice(source.indexOf('    async function createDailyTask'), source.indexOf('    function displayTaskType'));
function setup(randomValues, existing = null) {
  const writes = [];
  const context = vm.createContext({
    Uint32Array, state:{member:{uid:'member'}}, db:{},
    crypto:{getRandomValues(values) { values[0] = randomValues.shift() ?? 0; }},
    doc:(_, collection, id) => ({collection, id}),
    getDoc:async () => ({exists:() => Boolean(existing), data:() => existing}),
    setDoc:async (ref, data) => writes.push({ref, data}),
    randomTaskCode:() => 'AB1234', normalizeTask:task => task
  });
  vm.runInContext(generators + assignment + `
this.assign = createDailyTask;`, context);
  return {context, writes};
}
test('new assignments draw only a code or a device photo and persist the selected instructions', async () => {
  for (const [random, type] of [[0,'驗證任務碼'], [1,'鎖具外觀']]) {
    const {context, writes} = setup([random, 0]);
    const task = await context.assign('member','2026-11-30');
    assert.equal(task.type, type);
    assert.equal(task.sourceIdeaId, '');
    assert.equal(task.taskCode, 'AB1234');
    assert.equal(writes.length, 1);
    assert.equal(writes[0].data, task);
    if (type === '鎖具外觀') {
      assert.match(task.instruction, /樓梯間/);
      assert.match(task.instruction, /照片只包含鎖具與背景/);
      assert.doesNotMatch(task.instruction, /全裸|跪|下半身/);
    }
  }
});
test('already assigned tasks retain their original instructions without a new write', async () => {
  const existing = {ownerId:'member',taskDate:'2026-11-30',type:'用戶提供',instruction:'Previously assigned task'};
  const {context, writes} = setup([], existing);
  assert.equal(await context.assign('member','2026-11-30'), existing);
  assert.equal(writes.length, 0);
});
