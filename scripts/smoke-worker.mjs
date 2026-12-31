const u=new URL(process.env.BTC_API_ORIGIN);
if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('Expected an HTTPS origin.');
const api=p=>new URL('/api/'+p,u.origin);
const request=async(path,authorized=false)=>{
 const r=await fetch(api(path),{headers:{Accept:'application/json',...(authorized?{Authorization:'Bearer '+process.env.BTC_DEMO_TOKEN}:{})},redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('Unexpected status for '+path+': '+r.status);
 return r.json();
};
const locked=await request('demo/status');
if(!locked.configured||locked.authenticated)throw Error('Unexpected anonymous status.');
const unlocked=await request('demo/status',true);
if(!unlocked.configured||!unlocked.authenticated)throw Error('Demo access not configured.');
for(const endpoint of ['ai/status','snowflake/status']){
 if((await request(endpoint)).configured)throw Error('Anonymous provider status unexpectedly enabled.');
 if(!(await request(endpoint,true)).configured)throw Error(endpoint+' is not configured.');
}
console.log('Backend reachable; anonymous access restricted and authorized configuration present. No live provider calls were made.');
