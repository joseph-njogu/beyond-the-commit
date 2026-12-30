// Read-only Snowflake and Solana integrations. Built into the worker entry point.
const SNOW_KEYS=['SNOWFLAKE_ACCOUNT_HOST','SNOWFLAKE_PAT','SNOWFLAKE_DATABASE','SNOWFLAKE_SCHEMA','SNOWFLAKE_WAREHOUSE','SNOWFLAKE_ROLE'];
const MEMO_PROGRAM='MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
const MEMO_PROGRAM_LEGACY='Memo1UhkJRfHyvLMcVucJwxXeuD728EqVDDwQDxFMNo';
const PROGRAMS=new Set([MEMO_PROGRAM,MEMO_PROGRAM_LEGACY]);
const BASE58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const SOLANA_NETWORKS={devnet:'https://api.devnet.solana.com', 'mainnet-beta':'https://api.mainnet-beta.solana.com'};
let snowCache=null,snowInFlight=null;
function localBreakdown(){
 const grouped=new Map();
 for(const e of ARCHIVE){const key=JSON.stringify([e.category,e.date]);grouped.set(key,(grouped.get(key)||0)+1)}
 return [...grouped].map(([key,count])=>{let [category,period]=JSON.parse(key);return {category,period,count}}).sort((a,b)=>a.category.localeCompare(b.category)||a.period.localeCompare(b.period));
}
function snowConfig(env){
 const missing=SNOW_KEYS.filter(k=>!env[k]);
 if(missing.length)return {valid:false,reason:'missing_config',missing};
 const host=env.SNOWFLAKE_ACCOUNT_HOST;
 const ident=/^[A-Za-z_][A-Za-z0-9_$]{0,254}$/;
 if(typeof host!=='string'||!/^([a-z0-9][a-z0-9-]*\.)+snowflakecomputing\.com$/i.test(host)||!SNOW_KEYS.slice(2).every(k=>typeof env[k]==='string'&&ident.test(env[k])))return {valid:false,reason:'invalid_config',missing:[]};
 return {valid:true,host,db:env.SNOWFLAKE_DATABASE.toUpperCase(),schema:env.SNOWFLAKE_SCHEMA.toUpperCase(),warehouse:env.SNOWFLAKE_WAREHOUSE.toUpperCase(),role:env.SNOWFLAKE_ROLE.toUpperCase()};
}
function validateSnowRows(result){
 if(!result||!Array.isArray(result.data)||!result.resultSetMetaData||result.resultSetMetaData.numRows!==result.data.length||result.resultSetMetaData.partitionInfo?.length!==1)throw Error('incomplete');
 // Only one small, fully returned result partition is accepted.
 const rows=result.data.map(row=>{
  if(!Array.isArray(row)||row.length!==3||typeof row[0]!=='string'||typeof row[1]!=='string'||typeof row[2]!=='string'||!/^\d+$/.test(row[2]))throw Error('bad row');
  const count=Number(row[2]);if(!Number.isSafeInteger(count)||count<1||count>ARCHIVE.length)throw Error('bad count');
  return {category:row[0],period:row[1],count};
 }).sort((a,b)=>a.category.localeCompare(b.category)||a.period.localeCompare(b.period));
 if(JSON.stringify(rows)!==JSON.stringify(localBreakdown()))throw Error('snapshot mismatch');
 return rows;
}
async function snowQuery(env,c){
 const endpoint='https://'+c.host+'/api/v2/statements';
 const auth={'Authorization':'Bearer '+env.SNOWFLAKE_PAT,'X-Snowflake-Authorization-Token-Type':'PROGRAMMATIC_ACCESS_TOKEN','Content-Type':'application/json','Accept':'application/json'};
 // A fixed, read-only query; no SQL or connection input from the visitor.
 const statement="SELECT CATEGORY, PERIOD_LABEL, COUNT(*) AS ENTRY_COUNT FROM "+c.db+"."+c.schema+".BTC_ARCHIVE_ENTRIES WHERE SNAPSHOT_SHA256 = '"+ARCHIVE_PROOF.sha256+"' GROUP BY CATEGORY, PERIOD_LABEL ORDER BY CATEGORY, PERIOD_LABEL";
 const signal=AbortSignal.timeout(20000);
 let r=await fetch(endpoint,{method:'POST',headers:auth,redirect:'error',signal,body:JSON.stringify({statement,timeout:15,database:c.db,schema:c.schema,warehouse:c.warehouse,role:c.role})});
 if(r.status===202){
  let pending=await r.json(),handle=pending.statementHandle;
  if(typeof handle!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(handle))throw Error('bad handle');
  for(let i=0;i<5;i++){
   await new Promise(resolve=>setTimeout(resolve,600));
   r=await fetch(endpoint+'/'+encodeURIComponent(handle),{headers:auth,redirect:'error',signal});
   if(r.status!==202)break;
  }
 }
 if(r.status!==200)throw Error('upstream');
 const rows=validateSnowRows(await r.json());
 return {source:'snowflake',snapshot:ARCHIVE_PROOF.sha256,total:rows.reduce((a,b)=>a+b.count,0),rows,checkedAt:new Date().toISOString(),comparison:'Archive group counts match this snapshot'};
}
async function cachedSnowQuery(env,c){
 const key=[c.host,c.db,c.schema,c.warehouse,c.role,ARCHIVE_PROOF.sha256].join('|');
 if(snowCache?.key===key&&Date.now()<snowCache.until)return {...snowCache.value,cached:true};
 if(snowInFlight?.key===key)return snowInFlight.promise;
 const promise=snowQuery(env,c).then(value=>{snowCache={key,until:Date.now()+300000,value};return value}).finally(()=>{if(snowInFlight?.key===key)snowInFlight=null});
 snowInFlight={key,promise};return promise;
}
function decode58(value,max=256){
 if(typeof value!=='string'||value.length<1||value.length>max)throw Error('invalid base58');
 let bytes=[0],zeroes=0;
 for(const ch of value){let n=BASE58.indexOf(ch);if(n<0)throw Error('invalid base58');
  for(let i=0;i<bytes.length;i++){let v=bytes[i]*58+n;bytes[i]=v&255;n=v>>8;}
  while(n){bytes.push(n&255);n>>=8}
 }
 while(zeroes<value.length&&value[zeroes]==='1')zeroes++;
 const significant=bytes.length===1&&bytes[0]===0?[]:bytes.reverse();
 return Uint8Array.from([...Array(zeroes).fill(0),...significant]);
}
function validSignature(sig){try{return decode58(sig,88).length===64}catch{return false}}
function validAddress(addr){try{return decode58(addr,44).length===32}catch{return false}}
function memoFrom(instruction){
 if(!PROGRAMS.has(instruction?.programId))return null;
 if(typeof instruction.parsed==='string')return instruction.parsed;
 if(typeof instruction.parsed?.memo==='string')return instruction.parsed.memo;
 if(typeof instruction.data==='string'){try{return new TextDecoder('utf-8',{fatal:true}).decode(decode58(instruction.data,256))}catch{return null}}
 return null;
}
async function verifySolana(network,signature,expectedSigner){
 const endpoint=SOLANA_NETWORKS[network];
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},redirect:'error',signal:AbortSignal.timeout(14000),body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getTransaction',params:[signature,{encoding:'jsonParsed',commitment:'finalized',maxSupportedTransactionVersion:0}]})});
 if(!response.ok)throw Error('upstream');
 const payload=await response.json();
 if(payload.error||!Object.hasOwn(payload,'result'))throw Error('rpc');
 const tx=payload.result;
 if(tx===null)return {verified:false,reason:'not_found',network,signature};
 if(tx.meta?.err!==null||tx.transaction?.signatures?.[0]!==signature||!Number.isSafeInteger(tx.slot)||tx.slot<0)return {verified:false,reason:'failed_or_invalid',network,signature};
 const msg=tx.transaction?.message;
 if(!Array.isArray(msg?.instructions)||!Array.isArray(msg?.accountKeys))throw Error('malformed transaction');
 const signers=msg.accountKeys.filter(k=>k?.signer===true&&validAddress(k.pubkey)).map(k=>k.pubkey);
 const matched=msg.instructions.some(i=>memoFrom(i)===ARCHIVE_PROOF.memo);
 if(!matched)return {verified:false,reason:'memo_mismatch',network,signature};
 if(expectedSigner&&!signers.includes(expectedSigner))return {verified:false,reason:'signer_mismatch',network,signature};
 return {verified:true,network,signature,snapshot:ARCHIVE_PROOF.sha256,slot:tx.slot,blockTime:Number.isSafeInteger(tx.blockTime)?tx.blockTime:null,signers,signerMatched:expectedSigner?true:null,commitment:'finalized'};
}
