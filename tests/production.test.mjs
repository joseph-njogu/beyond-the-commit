import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{ProviderQuota} from '../dist/server/production.js';
const token='a'.repeat(64), base='https://archive.example.workers.dev', pages='https://joseph-njogu.github.io';
const baseEnv={BTC_DEMO_TOKEN:token,BTC_FRONTEND_ORIGIN:pages,GEMINI_API_KEY:'test-key'};
function req(path,{method='GET',origin,auth,body,spoof,headers={}}={}){
 const h={...headers,...(origin?{Origin:origin}:{}),...(auth?{Authorization:'Bearer '+auth}:{}),...(spoof?{'oai-authenticated-user-id':'owner'}:{})};
 if(body!==undefined)h['Content-Type']='application/json';
 return new Request(base+path,{method,headers:h,...(body!==undefined?{body:JSON.stringify(body)}:{})});
}
function quotaBinding(status=204){
 let calls=0;return {idFromName:()=> 'global',get:()=>({fetch:async()=>{calls++;return new Response(null,{status})}}),get calls(){return calls}};
}
test('public standalone archive loads without secrets and marks demo-enabled frontend',async()=>{
 const env={...baseEnv,PROVIDER_QUOTA:quotaBinding()};
 const html=await worker.fetch(req('/'),env);assert.equal(html.status,200);assert.match(await html.text(),/Beyond the Commit/);
 const data=await worker.fetch(req('/archive-data.js'),env);const source=await data.text();assert.match(source,/BTC_PRODUCTION = true/);assert.ok(!source.includes(token));assert.ok(!source.includes('test-key'));
});
test('spoofed Sites identity and wrong code do not grant access',async()=>{
 const quota=quotaBinding(),env={...baseEnv,PROVIDER_QUOTA:quota};
 const status=await worker.fetch(req('/api/ai/status',{spoof:true}),env);assert.equal((await status.json()).configured,false);
 const denied=await worker.fetch(req('/api/ai/ask',{method:'POST',origin:base,spoof:true,auth:'b'.repeat(64),body:{question:'Hello'}}),env);
 assert.equal(denied.status,401);assert.equal(quota.calls,0);
});
test('demo status and provider configuration reflect authorized bearer',async()=>{
 const env={...baseEnv,PROVIDER_QUOTA:quotaBinding()};
 let r=await worker.fetch(req('/api/demo/status',{origin:pages}),env);assert.deepEqual(await r.json(),{configured:true,authenticated:false});
 r=await worker.fetch(req('/api/demo/status',{origin:pages,auth:token}),env);assert.deepEqual(await r.json(),{configured:true,authenticated:true});assert.equal(r.headers.get('Access-Control-Allow-Origin'),pages);
 r=await worker.fetch(req('/api/ai/status',{origin:pages,auth:token}),env);assert.equal((await r.json()).configured,true);
});
test('cross-origin preflight allows only the configured origin and headers',async()=>{
 const env={...baseEnv,PROVIDER_QUOTA:quotaBinding()};
 const headers={'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'authorization,content-type'};
 let r=await worker.fetch(req('/api/ai/ask',{method:'OPTIONS',origin:pages,headers}),env);assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),pages);
 r=await worker.fetch(req('/api/ai/ask',{method:'OPTIONS',origin:'https://evil.example',headers}),env);assert.equal(r.status,403);assert.equal(r.headers.get('Access-Control-Allow-Origin'),null);
 r=await worker.fetch(req('/api/ai/ask',{method:'POST',origin:'https://evil.example',auth:token,body:{question:'Hi'}}),env);assert.equal(r.status,403);
});
test('authorized cross-origin request reaches core without forwarding demo bearer',async()=>{
 const quota=quotaBinding(),env={...baseEnv,PROVIDER_QUOTA:quota};const original=globalThis.fetch;let upstream=0;
 globalThis.fetch=async(url,opts)=>{upstream++;assert.equal(opts.headers['x-goog-api-key'],'test-key');assert.equal(opts.headers.Authorization,undefined);assert.ok(!opts.body.includes(token));return Response.json({status:'completed',steps:[{type:'model_output',content:[{type:'text',text:JSON.stringify({answer:'Documented work',source_ids:['portal']})}]}]})};
 try{
  const r=await worker.fetch(req('/api/ai/ask',{method:'POST',origin:pages,auth:token,body:{question:'What did I build?'}}),env);
  assert.equal(r.status,200);assert.equal((await r.json()).mode,'gemini');assert.equal(quota.calls,1);assert.equal(upstream,1);
 }finally{globalThis.fetch=original}
});
test('missing durable quota or exhausted budget fails closed before any provider request',async()=>{
 for(const [binding,expected] of [[undefined,503],[quotaBinding(429),429],[quotaBinding(500),503]]){
  const r=await worker.fetch(req('/api/ai/ask',{method:'POST',origin:pages,auth:token,body:{question:'Hello'}}),{...baseEnv,PROVIDER_QUOTA:binding});
  assert.equal(r.status,expected);
 }
});
test('persistent quota shares limits across object recreation and resets minute/day counters',async()=>{
 const data=new Map(),storage={transaction:async fn=>fn({get:async k=>data.get(k),put:async(k,v)=>data.set(k,v)})};
 let obj=new ProviderQuota({storage});
 const call=kind=>obj.fetch(new Request('https://quota.internal/'+kind,{method:'POST'}));
 for(let i=0;i<5;i++)assert.equal((await call('gemini')).status,204);
 obj=new ProviderQuota({storage});
 assert.equal((await call('gemini')).status,429);
 assert.equal((await call('snowflake')).status,204);
 const current=Math.floor(Date.now()/86400000), minute=Math.floor(Date.now()/60000);
 data.set('quota:gemini',{day:current,dayCount:60,minute:minute-1,minCount:0});
 assert.equal((await call('gemini')).status,429);
 data.set('quota:gemini',{day:current-1,dayCount:60,minute:minute-1,minCount:5});
 assert.equal((await call('gemini')).status,204);
});
