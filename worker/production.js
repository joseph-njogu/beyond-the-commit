// Standalone Cloudflare entrypoint. Never trust client-supplied Sites identity.
import core from './index.js';

const ROUTES = new Map([
  ['/api/demo/status', ['GET', null]],
  ['/api/ai/status', ['GET', null]],
  ['/api/ai/ask', ['POST', 'gemini']],
  ['/api/ai/reflection', ['POST', 'gemini']],
  ['/api/snowflake/status', ['GET', null]],
  ['/api/snowflake/analytics', ['POST', 'snowflake']],
  ['/api/solana/verify', ['POST', 'solana']],
]);
const LIMITS = Object.freeze({
  gemini: { minute: 5, day: 60 },
  snowflake: { minute: 5, day: 30 },
  solana: { minute: 5, day: 100 }
});
const tokenPattern = /^[a-f0-9]{64}$/;
const json = (data, status=200) => new Response(JSON.stringify(data), {
  status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
});
const problem=(code,message,status)=>json({error:code,message},status);

function allowedOrigin(request, env) {
  const origin = request.headers.get('Origin');
  const own = new URL(request.url).origin;
  return origin && (origin === own || origin === env.BTC_FRONTEND_ORIGIN) ? origin : null;
}
function cors(response, origin) {
  if (!origin) return response;
  const headers = new Headers(response.headers);
  headers.set('Access-Control-Allow-Origin', origin);
  headers.set('Vary', 'Origin');
  headers.set('Cache-Control', 'no-store');
  return new Response(response.body, {status:response.status, headers});
}
async function hasToken(request, env) {
  const token = request.headers.get('Authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token || !tokenPattern.test(env.BTC_DEMO_TOKEN || '')) return false;
  const encoder = new TextEncoder();
  const [a,b] = await Promise.all([token,env.BTC_DEMO_TOKEN].map(t=>crypto.subtle.digest('SHA-256',encoder.encode(t))));
  let different=0;
  const aa=new Uint8Array(a), bb=new Uint8Array(b);
  for (let i=0;i<aa.length;i++) different |= aa[i]^bb[i];
  return different===0;
}

// One Durable Object per deployment. Fixed UTC windows, atomic persisted counters;
// count attempts before provider calls, including failures, and fail closed.
export class ProviderQuota {
  constructor(state) { this.storage=state.storage; }
  async fetch(request) {
    const kind=new URL(request.url).pathname.slice(1);
    if(request.method!=='POST'||!Object.hasOwn(LIMITS,kind)) return new Response(null,{status:400});
    const now=Date.now(), minute=Math.floor(now/60000), day=Math.floor(now/86400000);
    const allowed=await this.storage.transaction(async txn=>{
      const key='quota:'+kind;
      const old=await txn.get(key)||{};
      const minCount=old.minute===minute?old.minCount:0;
      const dayCount=old.day===day?old.dayCount:0;
      const max=LIMITS[kind];
      if(minCount>=max.minute||dayCount>=max.day)return false;
      await txn.put(key,{minute,day,minCount:minCount+1,dayCount:dayCount+1});
      return true;
    });
    return new Response(null,{status:allowed?204:429});
  }
}
async function takeQuota(env, kind) {
  if(!env.PROVIDER_QUOTA)return 503;
  try {
    const stub=env.PROVIDER_QUOTA.get(env.PROVIDER_QUOTA.idFromName('global-provider-budget-v1'));
    const response=await stub.fetch('https://quota.internal/'+kind,{method:'POST'});
    return response.status===204?204:response.status===429?429:503;
  } catch {return 503;}
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url), path=url.pathname;
    if(!path.startsWith('/api/')) {
      const res=await core.fetch(request,{});
      if(path==='/archive-data.js'&&request.method==='GET'&&res.ok) {
        const h=new Headers(res.headers);h.delete('Content-Length');
        return new Response((await res.text())+'\nconst BTC_PRODUCTION = true;\n',{status:200,headers:h});
      }
      return res;
    }
    const origin=allowedOrigin(request,env);
    const finish=r=>cors(r,origin);
    const rule=ROUTES.get(path);
    if(request.headers.has('Origin')&&!origin)return problem('origin','Origin is not allowed.',403);
    if(!rule)return finish(problem('not_found','Not found.',404));
    if(request.method==='OPTIONS') {
      if(!origin||request.headers.get('Access-Control-Request-Method')!==rule[0])return finish(problem('origin','Preflight rejected.',403));
      const requested=(request.headers.get('Access-Control-Request-Headers')||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);
      if(requested.some(h=>!['authorization','content-type','accept'].includes(h)))return finish(problem('origin','Preflight rejected.',403));
      return finish(new Response(null,{status:204,headers:{'Access-Control-Allow-Methods':rule[0],'Access-Control-Allow-Headers':'Authorization, Content-Type, Accept','Access-Control-Max-Age':'600'}}));
    }
    if(request.method!==rule[0])return finish(problem('method','Method not allowed.',405));
    if(request.method==='POST'&&(!origin||!request.headers.get('Content-Type')?.startsWith('application/json')))return finish(problem('origin','Allowed-origin JSON request required.',403));
    const authenticated=await hasToken(request,env);
    if(path==='/api/demo/status')return finish(json({configured:tokenPattern.test(env.BTC_DEMO_TOKEN||'')&&Boolean(env.PROVIDER_QUOTA),authenticated}));
    if(!authenticated) {
      if(path.endsWith('/status'))return finish(json({configured:false,reason:'authentication_required'}));
      return finish(problem('authentication_required','Unlock live integrations using your demo access code.',401));
    }
    if(rule[1]) {
      const status=await takeQuota(env,rule[1]);
      if(status!==204)return finish(problem(status===429?'rate_limited':'quota_unavailable',status===429?'Demo request limit reached. Try later.':'Live integrations are temporarily unavailable.',status));
    }
    // The core exclusively trusts this server-assigned identity. Do not forward user identity or bearer.
    const headers=new Headers(request.headers);
    headers.delete('oai-authenticated-user-id');
    headers.delete('Authorization');
    headers.set('oai-authenticated-user-id','btc-authorized-demo');
    if(request.method==='POST')headers.set('Origin',url.origin);
    const internal=new Request(request,{headers});
    return finish(await core.fetch(internal,{...env,AI_ALLOWED_USER_ID:'btc-authorized-demo'}));
  }
};
