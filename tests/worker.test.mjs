import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
const origin='https://archive.test';
const request=(path,body,user='owner',opts={})=>new Request(origin+path,{method:body===undefined?'GET':'POST',headers:{...(user?{'oai-authenticated-user-id':user}:{}),...(body===undefined?{}:{'content-type':'application/json','origin':origin}),...opts},...(body===undefined?{}:{body:JSON.stringify(body)})});
const configured={GEMINI_API_KEY:'test-secret',GEMINI_MODEL:'gemini-helium'};
const response=(answer,ids)=>new Response(JSON.stringify({status:'completed',steps:[{type:'thought',content:[{type:'text',text:'not output'}]},{type:'model_output',content:[{type:'text',text:JSON.stringify({answer,source_ids:ids})}]}]}));
test('assets and all archive data are served without secrets',async()=>{
 const a=await worker.fetch(request('/'));assert.equal(a.status,200);const h=await a.text();assert.match(h,/archive-data.js/);assert.match(h,/Reflection/);assert.doesNotMatch(h,/test-secret/);
 const d=await worker.fetch(request('/archive-data.js'));assert.match(await d.text(),/Engineering a security operations backend/);
 assert.equal((await worker.fetch(request('/api/not-real'))).status,404);
});
test('missing key is explicit, no provider call',async()=>{
 const r=await worker.fetch(request('/api/ai/status'));assert.deepEqual(await r.json(),{configured:false,model:'gemini-helium',reason:'missing_key'});
 assert.equal((await worker.fetch(request('/api/ai/ask',{question:'What changed?'}))).status,503);
});
test('authentication and cross-origin enforcement',async()=>{
 assert.equal((await worker.fetch(request('/api/ai/ask',{question:'What changed?'},null),configured)).status,401);
 assert.equal((await worker.fetch(request('/api/ai/ask',{question:'What changed?'},'wrong'),{...configured,AI_ALLOWED_USER_ID:'owner'})).status,401);
 assert.equal((await worker.fetch(request('/api/ai/ask',{question:'What changed?'},'owner',{origin:'https://evil.test'}),configured)).status,403);
});
test('validates question and scope',async()=>{
 assert.equal((await worker.fetch(request('/api/ai/ask',{question:' '},'validation'),configured)).status,400);
 assert.equal((await worker.fetch(request('/api/ai/ask',{question:'x'.repeat(601)},'validation'),configured)).status,400);
 assert.equal((await worker.fetch(request('/api/ai/reflection',{scope:'private'},'validation'),configured)).status,400);
 assert.equal((await worker.fetch(request('/api/ai/ask',{question:'valid',extra:'x'.repeat(5000)},'validation'),configured)).status,400);
});
test('Gemini request includes only archive and question; secret remains server side',async(t)=>{
 const stub=t.mock.method(globalThis,'fetch',async(url,opts)=>{
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions');
  assert.equal(opts.headers['x-goog-api-key'],'test-secret');
  const body=JSON.parse(opts.body);assert.equal(body.store,false);assert.equal(body.model,'gemini-helium');
  const prompt=JSON.parse(body.input);assert.equal(prompt.question,'What was the TLS work?');assert.equal(prompt.archive.length,10);
  assert.doesNotMatch(body.input,/private capsule content|test-secret/);
  assert.ok(body.response_format.schema.properties.source_ids.items.enum.includes('tls'));
  return response('The archive documents authentication and TLS work.',['tls']);
 });
 const r=await worker.fetch(request('/api/ai/ask',{question:'What was the TLS work?',capsule:'private capsule content'},'askuser'),configured);
 assert.equal(r.status,200);assert.deepEqual(await r.json(),{answer:'The archive documents authentication and TLS work.',sourceIds:['tls'],mode:'gemini',model:'gemini-helium'});assert.equal(stub.mock.callCount(),1);
});
test('theme reflection uses only matching archive entries',async(t)=>{
 t.mock.method(globalThis,'fetch',async(url,opts)=>{const input=JSON.parse(JSON.parse(opts.body).input);assert.equal(input.action,'reflection');assert.ok(input.archive.length>0);assert.ok(input.archive.every(x=>x.category==='Reliability'));return response('Reflection draft: validate readiness and resource capacity.',['eviction','rollout']);});
 const r=await worker.fetch(request('/api/ai/reflection',{scope:'Reliability'},'reflectuser'),configured);assert.equal(r.status,200);assert.deepEqual((await r.json()).sourceIds,['eviction','rollout']);
});
test('rejects hallucinated source IDs and provider failure',async(t)=>{
 t.mock.method(globalThis,'fetch',async()=>response('Unverified claim',['does-not-exist']));
 let r=await worker.fetch(request('/api/ai/ask',{question:'What happened?'},'badsource'),configured);assert.equal(r.status,502);assert.equal((await r.json()).error,'provider_unavailable');
});
test('handles provider 429 without leaking diagnostics',async(t)=>{
 t.mock.method(globalThis,'fetch',async()=>new Response('test-secret',{status:429}));
 let r=await worker.fetch(request('/api/ai/ask',{question:'What happened?'},'throttled'),configured);assert.equal(r.status,502);assert.doesNotMatch(await r.text(),/test-secret/);
});
test('best-effort per-isolate rate limiting',async(t)=>{
 t.mock.method(globalThis,'fetch',async()=>response('Documented.',['tls']));
 for(let n=0;n<5;n++)assert.equal((await worker.fetch(request('/api/ai/ask',{question:'TLS?'},'ratelimit'),configured)).status,200);
 assert.equal((await worker.fetch(request('/api/ai/ask',{question:'TLS?'},'ratelimit'),configured)).status,429);
});
