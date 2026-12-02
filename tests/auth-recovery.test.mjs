import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=(fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8') + fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8'));
const fn=html.slice(html.indexOf('    function cachedPageUsable('),html.indexOf('    // Restoring sign-in takes a moment'));
test('member read failure preserves the session and offers a retry',async()=>{
  const nodes={memberHeroTitle:{},memberChip:{},feed:{replaceChildren(){}},memberLoadStatus:{textContent:''},retryMemberButton:{hidden:true,classList:{add(){nodes.retryMemberButton.hidden=true;},remove(){nodes.retryMemberButton.hidden=false;}}}};
  let signouts=0;
  const ctx=vm.createContext({state:{member:{uid:'u'}},authRevision:0,homeNavigation:{reset(){}},readReturnCache:()=>null,renderVerificationGate(){},bootPage:{},dashboardPage:{},app:{},showOnly(){},document:{getElementById:id=>nodes[id]},db:{},doc(){},readMemberProfile:async()=>{throw new Error('offline');},withTimeout:p=>p,auth:{},signOut:()=>{signouts++;}});
  vm.runInContext(fn+'\nthis.handle=handleAuthState;',ctx);
  await ctx.handle({uid:'u'});
  assert.equal(signouts,0);assert.equal(nodes.retryMemberButton.hidden,false);assert.match(nodes.memberLoadStatus.textContent,/登入仍保留/);
});
for (const [page, bundle] of [['index.html','firebase-12.3.0.min.js'], ['admin.html','firebase-admin-12.3.0.min.js']]) {
  test(page + ' SDK provides every imported API', async () => {
    const sdk = await import('../vendor/' + bundle);
    const source = fs.readFileSync(new URL('../' + (page === 'index.html' ? 'app.js' : page), import.meta.url), 'utf8');
    const imports = [...source.matchAll(/import \{([^}]+)\} from "([^"]+)"/g)]
      .filter(([, , path]) => path.split('?')[0] === './vendor/' + bundle)
      .flatMap(([, names]) => names.split(',').map(name => name.trim().split(/\s+as\s+/)[0]));
    assert.ok(imports.length > 15);
    for (const name of imports) assert.ok(name in sdk, name);
  });
}
test('restored page appears before member read, keeps navigation available during validation',async()=>{
 let resolveRead;const pending=new Promise(r=>resolveRead=r);const shown=[];
 const nodes=new Proxy({}, {get:(o,k)=>o[k] ||= {textContent:'',classList:{add(){},remove(){}}}});
 const dashboard={inert:false},boot={};let renders=0,cleared=false;
 const ctx=vm.createContext({state:{},authRevision:0,homeNavigation:{reset(){}},readReturnCache:()=>({member:{uid:'u',profile:{displayName:'Cached'},verification:{status:'approved'}},posts:[{id:'p'}],reviewSummaries:[]}),
 clearReturnCache:()=>cleared=true,reviewReady:new Set(),feedHasSnapshot:false,feedLoadedAt:0,dashboardPage:dashboard,bootPage:boot,
 showOnly:p=>shown.push(p),renderFeed:()=>renders++,renderVerificationGate(){},restoreHomeNotices(){},checkRecoveryReminder(){},showKnownRecoveryReminder(){},memberVerified:()=>true,setGreeting:(id,name,suffix)=>{nodes[id].textContent=name+suffix;},document:{getElementById:id=>nodes[id]},db:{},doc(){},app:{},readMemberProfile:()=>pending,withTimeout:p=>p,
 auth:{},signOut:async()=>{},});
 vm.runInContext(fn+'\nthis.handle=handleAuthState;',ctx);
 const result=ctx.handle({uid:'u'});
 assert.equal(shown[0],dashboard);assert.equal(dashboard.inert,false);assert.equal(renders,1);
 resolveRead({exists:()=>true,data:()=>({deleted:true})});await result;assert.equal(cleared,true);
});
test('an old cached page without a verification status is not painted',async()=>{
 const shown=[];const nodes=new Proxy({}, {get:(o,k)=>o[k] ||= {textContent:'',classList:{add(){},remove(){}},replaceChildren(){}}});
 const dashboard={},boot={};let renders=0;
 const ctx=vm.createContext({state:{},authRevision:0,homeNavigation:{reset(){}},readReturnCache:()=>({member:{uid:'u',profile:{displayName:'Cached'}},posts:[],reviewSummaries:[]}),
 reviewReady:new Set(),dashboardPage:dashboard,bootPage:boot,showOnly:p=>shown.push(p),renderFeed:()=>renders++,renderVerificationGate(){},restoreHomeNotices(){throw Error('must not restore');},checkRecoveryReminder(){},showKnownRecoveryReminder(){},
 memberVerified:()=>false,setGreeting(){},document:{getElementById:id=>nodes[id]},readMemberProfile:()=>new Promise(()=>{}),withTimeout:p=>p,app:{}});
 vm.runInContext(fn+'\nthis.handle=handleAuthState;',ctx);
 ctx.handle({uid:'u'});
 assert.equal(shown[0],dashboard);assert.equal(ctx.state.member,undefined);assert.equal(renders,0);
});
