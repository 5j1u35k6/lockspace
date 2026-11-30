import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const page = fs.readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
const loadTasks = page.slice(page.indexOf('    async function loadTasks()'), page.indexOf('    function renderTasks()'));
const snapshot = (id, value) => ({ id, exists: () => value !== undefined, data: () => value });

async function loadQueue(reports, submissions = {}) {
  const taskReads = [];
  const context = vm.createContext({
    allTasks: [], allReports: [], queueLoaded: {}, db: {},
    renderTasks() {}, updateWorkSummary() {},
    collection(db, name) { return name; },
    doc(db, name, id) { assert.equal(name, 'submissions'); return id; },
    getDocs: async name => {
      assert.equal(name, 'reports');
      return { docs: reports.map((submissionId, i) => snapshot(String(i), { submissionId })) };
    },
    getDoc: async id => { taskReads.push(id); return snapshot(id, submissions[id]); },
  });
  await vm.runInContext(loadTasks + '\nloadTasks()', context);
  return { tasks: Array.from(context.allTasks), taskReads };
}

test('empty reports queue does not fetch submission documents', async () => {
  const { tasks, taskReads } = await loadQueue([]);
  assert.equal(tasks.length, 0);
  assert.deepEqual(taskReads, []);
});

test('report queue reads each reported task once and preserves rows whose task was removed', async () => {
  const { tasks, taskReads } = await loadQueue(['A', 'removed', 'A'], {
    A: { createdAt: '2026-11-29', displayName: 'Example', imageDataUrl: 'fixture image' },
    unreported: { displayName: 'Unreported' }
  });
  assert.deepEqual(taskReads, ['A', 'removed']);
  assert.equal(tasks[0].displayName, 'Example');
  assert.equal('imageDataUrl' in tasks[0], false);
  assert.equal(tasks[1].missing, true);
});
