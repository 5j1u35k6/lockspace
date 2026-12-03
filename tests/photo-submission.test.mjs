import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = (fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8') + fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8'));
const photoCode = html.slice(html.indexOf('    let photoRevision ='), html.indexOf('    const FEED_PAGE_SIZE'));
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes,no) => { resolve=yes; reject=no; });
  return {promise,resolve,reject};
}
function harness() {
  const uid='member', date='2026-11-29', user={uid,profile:{displayName:'member'}};
  const preview={removeAttribute(){}},frame={hidden:true,classList:{add(){frame.hidden=true;},remove(){frame.hidden=false;}}};
  const consent={checked:false}, button={}, form={elements:[consent,button],reset(){consent.checked=false;},setAttribute(){},querySelector:()=>button};
  const nodes={photoPreview:preview,previewFrame:frame,uploadConsent:consent,upload:form};
  const state={member:user,dailyTask:{ownerId:uid,taskDate:date,taskCode:'123456'},previewUrl:''};
  const dbWrites=[],badgeSyncs=[];let error='',dashboardCalls=0,taskCalls=0,changeAccount;
  const ctx={auth:{currentUser:user},state,taskViewRevision:0,feedLoadedAt:10,readCount:0,
    document:{getElementById:id=>nodes[id]},onAuthStateChanged:(a,cb)=>{changeAccount=cb;},
    db:{},doc:(_,c,id)=>id,taskKey:(u,d,k)=>`${u}_${d}${k==='place'?'_place':''}`,memberDate:()=>date,recordStreak:async(...args)=>{badgeSyncs.push(args);},formatTaskCode:x=>x,serverTimestamp:()=>date,
    watermark:async file=>({full:'image:'+file.name,preview:'small:'+file.name}),setDoc:async(id,data)=>{dbWrites.push({id,data});},
    // One batch = submission + full photo; commit goes through setDoc so tests can fail or delay it.
    writeBatch:()=>{const ops=[];return {set:(id,data)=>ops.push({id,data}),commit:()=>ctx.setDoc(ops[0].id,ops[0].data,ops)};},
    hideError(){error='';},showError(_,message){error=message;},rememberOwnSubmission(){},renderDashboard(){dashboardCalls++;},openTask(){taskCalls++;}};
  vm.runInNewContext(photoCode+'\nthis.choose=choosePhoto;this.submit=submitPreview;photoTaskId="member_2026-11-29";',ctx);
  const pick=(name='first')=>ctx.choose({name,type:'image/png',size:100});
  const submit=()=>ctx.submit({preventDefault(){}});
  return {ctx,state,consent,frame,pick,submit,dbWrites,badgeSyncs,changeAccount,get error(){return error;},get taskCalls(){return taskCalls;},get dashboardCalls(){return dashboardCalls;}};
}
test('replacing a photo invalidates the old preview and consent, including overlapping decodes',async()=>{
  const h=harness();await h.pick();h.consent.checked=true;
  const old=deferred();h.ctx.watermark=f=>f.name==='slow'?old.promise:Promise.reject(Error('invalid'));
  const slow=h.pick('slow');await h.pick('broken');old.resolve('obsolete');await slow;
  assert.equal(h.state.previewUrl,'');assert.equal(h.frame.hidden,true);assert.equal(h.consent.checked,false);assert.match(h.error,/換一張/);
});
test('old-account photo and write completions cannot populate or navigate a new account',async()=>{
  const h=harness();await h.pick();h.consent.checked=true;
  const save=deferred(),decode=deferred();h.ctx.setDoc=()=>save.promise;h.ctx.watermark=()=>decode.promise;
  const writing=h.submit(),choosing=h.pick('later');
  h.ctx.auth.currentUser=h.state.member={uid:'other'};h.changeAccount();
  save.resolve();decode.resolve('obsolete');await Promise.all([writing,choosing]);
  assert.equal(h.state.previewUrl,'');assert.equal(h.frame.hidden,true);assert.equal(h.dashboardCalls,0);
});
test('a failed write retains the chosen photo for retry and a double submit only writes once',async()=>{
  const h=harness();await h.pick();h.consent.checked=true;
  h.ctx.setDoc=async()=>{throw Error('offline');};await h.submit();
  assert.equal(h.state.previewUrl,'image:first');assert.equal(h.consent.checked,true);assert.match(h.error,/照片已保留/);
  const save=deferred();let calls=0;h.ctx.setDoc=()=>{calls++;return save.promise;};
  assert.equal(h.badgeSyncs.length,0);
  const one=h.submit(),two=h.submit();save.resolve();await Promise.all([one,two]);assert.equal(calls,1);assert.equal(h.dashboardCalls,1);
  assert.deepEqual(h.badgeSyncs,[['member','2026-11-29']]);
});
test('a photo for yesterday cannot be saved under today’s submission',async()=>{
  const h=harness();await h.pick();h.consent.checked=true;h.ctx.memberDate=()=> '2026-11-30';
  await h.submit();assert.equal(h.dbWrites.length,0);assert.equal(h.taskCalls,1);assert.match(h.error,/日期已更新/);
});
