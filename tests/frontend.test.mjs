import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
const data=await fs.readFile(new URL('../dist/static/archive-data.js',import.meta.url),'utf8');
const js=await fs.readFile(new URL('../dist/static/app.js',import.meta.url),'utf8');
function load(hash,provider={configured:false,reason:'missing_config'}){
 const nodes=new Map(),requests=[];
 const box={console,URL,AbortSignal,location:{hash},localStorage:{getItem:()=>null},window:{addEventListener(){}},document:{baseURI:'https://archive.test/',querySelector(s){if(!nodes.has(s))nodes.set(s,{innerHTML:'',textContent:'',focus(){}});return nodes.get(s)},querySelectorAll(){return []},addEventListener(){},body:{classList:{remove(){}}}},fetch:async url=>{requests.push(url);return{ok:true,json:async()=>provider}}};
 vm.createContext(box);vm.runInContext(data+'\n'+js,box);
 return {box,nodes,requests};
}
test('archive analytics renders local provenance and filters',async()=>{
 const {box,nodes,requests}=load('#insights');
 await new Promise(resolve=>setImmediate(resolve));
 const page=nodes.get('#view').innerHTML;assert.match(page,/Source: Local curated archive/);assert.match(page,/Snowflake credentials not configured/);assert.match(page,/Theme × period/);assert.match(page,/Entries in view<\/div><strong>10<\/strong>/);
 vm.runInContext("insightFilter='Security';render()",box);assert.match(nodes.get('#view').innerHTML,/Entries in view<\/div><strong>3<\/strong>/);assert.equal(requests.length,1);
});
test('proof page renders real digest and unverified chain status',()=>{
 const {nodes}=load('#verify');
 const page=nodes.get('#view').innerHTML;assert.match(page,/SHA-256/);assert.match(page,/No on-chain proof verified yet/);assert.match(page,/archive-snapshot.json/);assert.match(page,/Devnet/);
});

test('configured public frontend requests only the intended worker origin and holds demo token in memory',async()=>{
 const source=data.replace(/const BTC_API_ORIGIN = [^;]+;/,'const BTC_API_ORIGIN = "https://demo.workers.dev";');
 const nodes=new Map(),requests=[];
 const box={console,URL,AbortSignal,location:{hash:'#assistant'},localStorage:{getItem:()=>null},window:{addEventListener(){}},document:{baseURI:'https://joseph-njogu.github.io/beyond-the-commit/',querySelector(s){if(!nodes.has(s))nodes.set(s,{innerHTML:'',textContent:'',focus(){}});return nodes.get(s)},querySelectorAll(){return []},addEventListener(){},body:{classList:{remove(){}}}},fetch:async(url,opts)=>{requests.push({url,opts});return{ok:true,json:async()=>({configured:false,reason:'authentication_required'})}}};
 vm.createContext(box);vm.runInContext(source+'\n'+js,box);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(requests[0].url,'https://demo.workers.dev/api/ai/status');
 assert.equal(requests[0].opts.headers.Authorization,undefined);
 assert.equal(nodes.get('#liveAccess').hidden,false);
 vm.runInContext("demoToken='a'.repeat(64);apiFetch(aiEndpoint('status'))",box);
 assert.equal(requests.at(-1).opts.headers.Authorization,'Bearer '+'a'.repeat(64));
 assert.equal(requests.at(-1).opts.credentials,'omit');
});
