const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {loadTs}=require('./load-ts.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function setup(){
 let refreshes=0,token='old',valid='old',failRefresh=false,refreshDelay=5,loginCount=0;
 let protectedRequests=0;
 const fake={isAxiosError:e=>e?.isAxiosError===true,create(){
  let request=async c=>c,success=r=>r,failure=e=>Promise.reject(e);
  const client=async config=>{
   config={...config,headers:config.headers??{set(k,v){this[k]=v;}}};
   try{config=await request(config);let data;
    if(config.url==='/auth/login'){loginCount++;token=valid='login-'+loginCount;data={accessToken:token,user:{id:token}};}
    else if(config.url==='/auth/refresh'){refreshes++;await wait(refreshDelay);if(failRefresh)throw err(config,401);token=valid='fresh-'+refreshes;data={accessToken:token};}
    else if(config.url==='/auth/logout'){valid='logged-out';data={};}
    else {protectedRequests++;const sent=config.headers.Authorization;await wait(2);if(sent!==`Bearer ${valid}`)throw err(config,401);data={id:valid};}
    return success({data,config});
   }catch(e){return failure(e);}
  };
  client.interceptors={request:{use(fn){request=fn;}},response:{use(a,b){success=a;failure=b;}}};
  client.get=url=>client({url});client.post=(url,data)=>client({url,data});return client;
 }};
 function err(config,status){return Object.assign(new Error('http error'),{isAxiosError:true,response:{status},config});}
 const lib=loadTs(path.join(__dirname,'../lib/api.ts'),{axios:fake});
 return {lib,expire:()=>valid='expired',fail:()=>failRefresh=true,get refreshes(){return refreshes;},get protectedRequests(){return protectedRequests;},delay:n=>refreshDelay=n};
}
test('simultaneous initial and expired requests refresh once each',async()=>{
 const s=setup();await Promise.all([s.lib.authAPI.getMe(),s.lib.authAPI.getMe(),s.lib.authAPI.getMe()]);assert.equal(s.refreshes,1);s.expire();await Promise.all([s.lib.authAPI.getMe(),s.lib.authAPI.getMe(),s.lib.authAPI.getMe()]);assert.equal(s.refreshes,2);
});
test('401 from refresh is not looped',async()=>{
 const s=setup();s.fail();await assert.rejects(s.lib.authAPI.getMe());assert.equal(s.refreshes,1);assert.equal(s.protectedRequests,0);
});
test('logout during refresh invalidates old request',async()=>{
 const s=setup();s.delay(20);const request=s.lib.authAPI.getMe();const checked=assert.rejects(request);await wait(2);await s.lib.authAPI.logout();await checked;assert.equal(s.protectedRequests,0);
});
test('login during refresh does not replay old request using new identity',async()=>{
 const s=setup();s.delay(20);const request=s.lib.authAPI.getMe();const checked=assert.rejects(request);await wait(2);const data=await s.lib.authAPI.login('a@example.test','password');await checked;assert.equal(s.protectedRequests,0);assert.equal((await s.lib.authAPI.getMe()).id,data.user.id);
});
