import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {makeSnapshot,canonical,seedSQL} from '../scripts/snapshot.mjs';
import worker from '../dist/server/index.js';
const archive=JSON.parse(await fs.readFile(new URL('../data/archive.json',import.meta.url),'utf8'));
const {proof,bytes}=makeSnapshot(archive);
const origin='https://archive.test';
const req=(path,body,user='owner',headers={})=>new Request(origin+path,{method:body===undefined?'GET':'POST',headers:{...(user?{'oai-authenticated-user-id':user}:{}),...(body===undefined?{}:{origin,'Content-Type':'application/json'}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
const env={SNOWFLAKE_ACCOUNT_HOST:'example-org-account.snowflakecomputing.com',SNOWFLAKE_PAT:'fake-test-pat',SNOWFLAKE_DATABASE:'ARCHIVE',SNOWFLAKE_SCHEMA:'PUBLIC',SNOWFLAKE_WAREHOUSE:'COMPUTE_WH',SNOWFLAKE_ROLE:'ARCHIVE_READ'};
const grouped=new Map();for(const e of archive){const key=JSON.stringify([e.category,e.date]);grouped.set(key,(grouped.get(key)||0)+1)}
const snowData=[...grouped].map(([key,count])=>[...JSON.parse(key),String(count)]);
const snowResponse=data=>new Response(JSON.stringify({resultSetMetaData:{numRows:data.length,partitionInfo:[{rowCount:data.length}]},data}));
const memoId='MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
// Valid-length base58 encodings for fixtures, not on-chain signatures.
const signature='1'.repeat(64),signer='1'.repeat(32);
const tx=(extra={})=>({meta:{err:null},transaction:{signatures:[signature],message:{accountKeys:[{pubkey:signer,signer:true}],instructions:[{programId:memoId,parsed:proof.memo}]}},slot:123,blockTime:1700000000,...extra});
const rpc=result=>new Response(JSON.stringify({jsonrpc:'2.0',id:1,result}));
const B58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function encode58(bytes){
 let num=0n;for(const b of bytes)num=(num<<8n)+BigInt(b);
 let s='';while(num>0n){s=B58[Number(num%58n)]+s;num/=58n;}
 for(const b of bytes){if(b!==0)break;s='1'+s}
 return s;
}
test('canonical snapshot stable, exact downloadable byte hash, seed SQL references it',async()=>{
 assert.equal(canonical({b:2,a:1}),'{"a":1,"b":2}');
 assert.equal(makeSnapshot(archive).proof.sha256,proof.sha256);
 assert.notEqual(makeSnapshot([...archive].reverse()).proof.sha256,proof.sha256);
 const r=await worker.fetch(req('/archive-snapshot.json'));assert.equal(r.headers.get('content-type'),'application/json; charset=utf-8');
 assert.equal(createHash('sha256').update(await r.text(),'utf8').digest('hex'),proof.sha256);
 assert.equal(await fs.readFile(new URL('../dist/static/archive-snapshot.json',import.meta.url),'utf8'),bytes);
 assert.match(seedSQL(archive,proof),new RegExp(proof.sha256));assert.match(seedSQL(archive,proof),/MERGE INTO BTC_ARCHIVE_ENTRIES/);
});
test('Snowflake missing config and rejected unauthenticated request',async()=>{
 let r=await worker.fetch(req('/api/snowflake/status'));assert.equal((await r.json()).reason,'missing_config');
 assert.equal((await worker.fetch(req('/api/snowflake/analytics',{},null),env)).status,401);
 assert.equal((await worker.fetch(req('/api/snowflake/analytics',{},'u',{origin:'https://other.test'}),env)).status,403);
 assert.equal((await worker.fetch(req('/api/snowflake/analytics',{}),{})).status,503);
});
test('Snowflake host and identifiers strictly validated',async()=>{
 let r=await worker.fetch(req('/api/snowflake/status'),{...env,SNOWFLAKE_ACCOUNT_HOST:'evil.snowflakecomputing.com.evil.test'});assert.equal((await r.json()).reason,'invalid_config');
 r=await worker.fetch(req('/api/snowflake/status'),{...env,SNOWFLAKE_SCHEMA:'PUBLIC; DROP TABLE X'});assert.equal((await r.json()).reason,'invalid_config');
});
test('Snowflake fixed scoped aggregate query authenticates and matches local group counts',async(t)=>{
 const f=t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://example-org-account.snowflakecomputing.com/api/v2/statements');
  assert.equal(options.headers.Authorization,'Bearer fake-test-pat');
  const b=JSON.parse(options.body);assert.match(b.statement,/SELECT CATEGORY, PERIOD_LABEL, COUNT\(\*\)/);assert.match(b.statement,new RegExp(proof.sha256));assert.doesNotMatch(b.statement,/DROP|malicious/i);assert.equal(b.role,'ARCHIVE_READ');
  return snowResponse(snowData);
 });
 const r=await worker.fetch(req('/api/snowflake/analytics',{statement:'malicious'},'snow1'),env);assert.equal(r.status,200);const out=await r.json();assert.equal(out.source,'snowflake');assert.equal(out.total,archive.length);assert.equal(out.snapshot,proof.sha256);assert.doesNotMatch(JSON.stringify(out),/fake-test-pat/);
 const cached=await worker.fetch(req('/api/snowflake/analytics',{},'snow2'),env);assert.equal((await cached.json()).cached,true);assert.equal(f.mock.callCount(),1);
});
test('Snowflake incomplete/mismatched rows are rejected',async(t)=>{
 t.mock.method(globalThis,'fetch',async()=>snowResponse(snowData.slice(0,-1)));
 const r=await worker.fetch(req('/api/snowflake/analytics',{},'snow3'),{...env,SNOWFLAKE_DATABASE:'OTHER'});assert.equal(r.status,502);assert.equal((await r.json()).error,'snowflake_unavailable');
});
test('Solana verifier rejects malformed signatures, unknown networks and cross-origin requests',async()=>{
 assert.equal((await worker.fetch(req('/api/solana/verify',{network:'devnet',signature:'not-a-signature'}))).status,400);
 assert.equal((await worker.fetch(req('/api/solana/verify',{network:'https://evil.test',signature}))).status,400);
 assert.equal((await worker.fetch(req('/api/solana/verify',{network:'devnet',signature},null))).status,401);
 assert.equal((await worker.fetch(req('/api/solana/verify',{network:'devnet',signature},'u',{origin:'https://other.test'}))).status,403);
});
test('Solana finalized parsed memo verification and signer match',async(t)=>{
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'https://api.devnet.solana.com');const x=JSON.parse(options.body);assert.equal(x.method,'getTransaction');assert.equal(x.params[1].commitment,'finalized');assert.equal(x.params[1].encoding,'jsonParsed');
  return rpc(tx());
 });
 const r=await worker.fetch(req('/api/solana/verify',{network:'devnet',signature,expectedSigner:signer},'v1'));const out=await r.json();assert.equal(out.verified,true);assert.equal(out.signerMatched,true);assert.equal(out.slot,123);assert.equal(out.snapshot,proof.sha256);
});
test('Solana verifies raw recognized memo program base58 data',async(t)=>{
 const response=tx();response.transaction.message.instructions=[{programId:memoId,data:encode58(new TextEncoder().encode(proof.memo))}];
 t.mock.method(globalThis,'fetch',async()=>rpc(response));
 const r=await worker.fetch(req('/api/solana/verify',{network:'mainnet-beta',signature},'v2'));assert.equal((await r.json()).verified,true);
});
test('Solana wrong memo or spoofed program cannot verify',async(t)=>{
 const response=tx();response.transaction.message.instructions=[{programId:'FakeProgram',parsed:proof.memo},{programId:memoId,parsed:proof.memo+'-changed'}];
 t.mock.method(globalThis,'fetch',async()=>rpc(response));
 const out=await (await worker.fetch(req('/api/solana/verify',{network:'devnet',signature},'v3'))).json();assert.equal(out.verified,false);assert.equal(out.reason,'memo_mismatch');
});
test('Solana missing, failed or signer mismatched transaction cannot verify',async(t)=>{
 let result=null;const f=t.mock.method(globalThis,'fetch',async()=>rpc(result));
 let r=await worker.fetch(req('/api/solana/verify',{network:'devnet',signature},'v4'));assert.equal((await r.json()).reason,'not_found');
 result=tx({meta:{err:{InstructionError:[0,'Custom']}}});r=await worker.fetch(req('/api/solana/verify',{network:'devnet',signature},'v4'));assert.equal((await r.json()).reason,'failed_or_invalid');
 result=tx();result.transaction.message.accountKeys=[];r=await worker.fetch(req('/api/solana/verify',{network:'devnet',signature,expectedSigner:signer},'v4'));assert.equal((await r.json()).reason,'signer_mismatch');assert.equal(f.mock.callCount(),3);
});
test('Solana RPC error never reports verified',async(t)=>{
 t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify({jsonrpc:'2.0',error:{code:-32005,message:'node unavailable'}})));
 const r=await worker.fetch(req('/api/solana/verify',{network:'devnet',signature},'v5'));assert.equal(r.status,502);assert.equal((await r.json()).error,'solana_unavailable');
});
