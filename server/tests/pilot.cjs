if(process.env.BASE_URL && !/^http:\/\/(localhost|127\.0\.0\.1):8000\/api\/v1\/?$/.test(process.env.BASE_URL)) throw new Error('Destructive tests are local-only');
/** Additional pilot workflow integration tests. Local-only, destructive: resets demo state in finally. */
const assert=require('node:assert/strict');
const BASE=process.env.BASE_URL||'http://127.0.0.1:8000/api/v1';
async function call(path,method='GET',body,token){const r=await fetch(BASE+path,{method,headers:{Accept:'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)});return {status:r.status,data:await r.json().catch(()=>({}))};}
async function expect(path,status,method='GET',body,token){const r=await call(path,method,body,token);assert.equal(r.status,status,`${method} ${path} expected ${status}, got ${r.status} ${JSON.stringify(r.data)}`);return r.data;}
async function login(email,password='Demo123!'){return (await expect('/auth/login',201,'POST',{email,password})).access_token;}
(async()=>{
 const admin=await login('admin@demo.test');
 try{
  const email=`pilot-${Date.now()}@example.test`;
  const registered=await expect('/auth/register',201,'POST',{email,name:'Pilot Investor',password:'SecurePilot2026!',role:'INVESTOR'});
  assert.equal(registered.user.ekyc_verified,false);
  const investor=await login(email,'SecurePilot2026!');
  await expect('/pitches/feed',403,'GET',undefined,investor);
  await expect(`/admin/investors/${registered.user.id}/verification`,200,'PATCH',{verified:true},admin);
  const feed=await expect('/pitches/feed',200,'GET',undefined,investor);
  assert.ok(feed.length>0);assert.ok(!JSON.stringify(feed).includes('Công thức lên men'));
  await expect('/me/profile',200,'PATCH',{name:'Pilot Investor Updated'},investor);
  await expect('/pitches/ST-8821/save',201,'POST',undefined,investor);
  assert.equal((await expect('/investors/me/saved',200,'GET',undefined,investor)).length,1);
  await expect('/pitches/ST-8821/save',200,'DELETE',undefined,investor);
  assert.equal((await expect('/investors/me/saved',200,'GET',undefined,investor)).length,0);
  const request=await expect('/pitches/ST-8821/access-requests',201,'POST',undefined,investor);
  assert.equal(request.status,'PENDING');
  assert.ok((await expect('/investors/me/access-requests',200,'GET',undefined,investor)).length>=1);
  await expect(`/access-requests/${request.id}/withdraw`,201,'POST',undefined,investor);
  await expect('/pitches/ST-8821/details',403,'GET',undefined,investor);
  const ticket=await expect('/support/tickets',201,'POST',{subject:'Yêu cầu hỗ trợ thử nghiệm',description:'Cần trợ giúp về hồ sơ đã gửi.'},investor);
  await expect(`/support/tickets/${ticket.id}`,200,'GET',undefined,investor);
  await expect(`/support/tickets/${ticket.id}`,403,'GET',undefined,await login('hai@demo.test'));
  await expect(`/support/tickets/${ticket.id}`,200,'PATCH',{status:'RESOLVED',note:'Đã xử lý trong thử nghiệm'},admin);
  const notifications=await expect('/notifications',200,'GET',undefined,investor);
  assert.ok(notifications.some(n=>n.title.includes('hỗ trợ')));
  await expect('/notifications/read-all',200,'PATCH',undefined,investor);
  assert.equal((await expect('/notifications/unread',200,'GET',undefined,investor)).unread,0);
  const overview=await expect('/dashboard/summary',200,'GET',undefined,admin);
  assert.ok(overview.users>=7);
  assert.ok((await expect('/admin/users',200,'GET',undefined,admin)).length>=7);
  const dealLedger=await expect('/deals/ESC-904/ledger',200,'GET',undefined,await login('hai@demo.test'));
  assert.equal(dealLedger[0].entries.reduce((sum,e)=>sum+e.signed_minor,0),0);
  console.log('[PASS] Pilot workflows: registration, verification, profile, saved, access, tickets, notifications, admin, balanced ledger');
 } finally {
  await expect('/demo/reset',201,'POST',undefined,admin);
  console.log('[INFO] Demo seed restored.');
 }
})().catch(err=>{console.error('[FAIL]',err);process.exitCode=1});
