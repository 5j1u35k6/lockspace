import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../admin.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('    async function deleteMember('), html.indexOf('    function proofContextMatches'));
test('member deletion signals pending immediately, deduplicates clicks, and queries only related records', async () => {
  let resolveRead;
  const pending = new Promise(resolve => { resolveRead = resolve; });
  let reads = 0, deleted = 0, writes = 0;
  const queries = [];
  const context = vm.createContext({
    operationLocks:new Set(), confirm:()=>true, prompt:()=>' spam account ', auth:{currentUser:{uid:'boss',email:'boss@members.lockspace.app'}}, writesSeen:[], db:{}, allMembers:[{id:'member'}],
    setTimeout, clearTimeout, Promise, Map, Set, adminMessage(){}, updateOperationButtons(){},
    updateMemberSummary(){}, renderMembers(){}, loadSection:async()=>true,
    collection:(_,name)=>({name}), where:(field,op,value)=>({field,op,value}),
    query:(ref,filter)=>{ queries.push({name:ref.name,...filter}); return ref; },
    doc:(_,name,id)=>({path:name+'/'+id}), getDoc:()=>{reads++;return pending;},
    getDocs:async()=>({docs:[]}), setDoc:async(ref,data)=>{writes++;context.writesSeen.push(data);}, deleteDoc:async()=>{deleted++;},
  });
  vm.runInContext(source+'\nthis.remove = deleteMember;', context);
  const button = {disabled:false, textContent:'刪除',setAttribute(){},removeAttribute(){}};
  const removal = context.remove('member',button);
  assert.equal(button.textContent,'刪除中…');
  assert.equal(button.disabled,true);
  await context.remove('member',button);
  assert.equal(reads,1);
  assert.equal(queries.length,7); // incl. full-size submission photos
  assert.ok(queries.every(query => query.op==='==' && query.value==='member'));
  resolveRead({exists:()=>true,data:()=>({username:'fixture'})});
  await removal;
  assert.equal(writes,1);
  assert.equal(deleted,9); // birth proof, lock-wearing proof, private birth date, recovery key, preferences, streak, push subscription, invite link pointer, referral record
  assert.equal(context.allMembers.length,1); // stays listed under 已停用
  assert.equal(context.allMembers[0].deleted,true);
  const record = context.writesSeen[0].deactivation;
  assert.equal(record.method,'admin-delete'); assert.equal(record.byUid,'boss'); assert.equal(record.byName,'boss'); assert.equal(record.reason,'spam account');
  assert.equal(context.operationLocks.size,0);
});

test('admin member list shows deactivated accounts under their own filter', () => {
  assert.match(html, /<option value="deleted">已停用<\/option>/);
  assert.match(html, /id="deactivated"/);
  assert.match(html, /if \(member\.deleted === true\) return "deleted";/);
  assert.match(html, /status === "all" \? member\.deleted !== true/);
});

test('deactivated rows explain how and why, and offer a typed-name permanent delete', () => {
  assert.match(html, /function deactivatedRow\(/);
  assert.match(html, /當時未記錄操作者/);
  assert.match(html, /data-remove-account=/);
  assert.match(html, /setDoc\(doc\(db, "accountDeletions", id\), request\)/);
  assert.match(html, /typed\.trim\(\)\.toLowerCase\(\) !== String\(member\.username/);
});

test('permanent delete can start the job right away with a browser-only GitHub key', () => {
  assert.match(html, /actions\/workflows\/password-resets\.yml\/dispatches/);
  assert.match(html, /localStorage\.getItem\(REMOVAL_KEY\)/);
  assert.match(html, /id="removalKeyButton"/);
});
