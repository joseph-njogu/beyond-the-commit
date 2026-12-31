'use strict';
const $ = s => document.querySelector(s);
const DEFAULT_GITHUB_USER = 'joseph-njogu';
const esc = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const entries=ARCHIVE_ENTRIES;
const projects=[
{title:'Security operations portal',category:'Backend',icon:'▣',description:'A role-aware backend for incident reporting, investigations, attendance and business data.',ids:['portal','jwt'],tags:['Django','PostgreSQL','REST']},
{title:'Insurance platform',category:'Backend',icon:'◇',description:'Role-based insurance workflows and customer API boundaries.',ids:['insurance'],tags:['Django','RBAC','REST']},
{title:'Cloud infrastructure',category:'Reliability',icon:'⌁',description:'Managed Kubernetes operations, deployment reliability and resource optimization.',ids:['eviction','rollout','access'],tags:['AWS','Kubernetes','Tekton']},
{title:'Search security',category:'Security',icon:'▧',description:'Securing search service communication, authentication and dependent workloads.',ids:['tls'],tags:['Elasticsearch','TLS']},
{title:'Service observability',category:'Reliability',icon:'▥',description:'A monitoring foundation built around availability and meaningful Kubernetes signals.',ids:['monitoring'],tags:['Prometheus','Helm','Kubernetes']},
{title:'Deployment standardization',category:'Delivery',icon:'⎇',description:'A proof of concept for repeatable, script-driven deployment automation.',ids:['delivery'],tags:['CI/CD','GitHub Actions']},
{title:'Layered API protection',category:'Security',icon:'⊕',description:'Edge rate limiting plus authenticated application quotas, designed for distributed workloads.',ids:['quota'],tags:['Django','Redis','AWS']}
];
const failures=[
{entry:'eviction',title:'Build pods evicted under disk pressure',cause:'Node ephemeral-storage pressure and unreserved build storage.',response:'Investigated actual consumption, node capacity and resource requests; planned sizing and placement improvements.'},
{entry:'rollout',title:'Rollout exceeded its progress deadline',cause:'A progress deadline that did not match application startup behavior.',response:'Inspected rollout state and readiness, then evaluated a realistic deadline.'},
{entry:'access',title:'Cluster access unexpectedly denied',cause:'Cloud permissions and cluster access configuration did not align.',response:'Separated identity, cluster authentication and RBAC checks to isolate the access issue.'},
{entry:'tls',title:'Secure import automation failed',cause:'Dependent automation encountered authentication errors while security controls were being introduced.',response:'Reviewed service credentials, roles and TLS connectivity alongside the primary service configuration.'},
{entry:'insurance',title:'API documentation hit permission errors',cause:'Schema inspection invoked views without the authenticated user context those views expected.',response:'Investigated defensive querysets and schema-generation paths.'}
];
const categories=['All','Backend','Reliability','Security','Delivery'];
const labels={overview:'Overview',timeline:'Timeline',projects:'Projects',failures:'Failure archive',analytics:'GitHub analytics',insights:'Archive analytics',verify:'Verify archive',assistant:'Ask my 2026',reflections:'Reflection studio',capsule:'Time capsule'};
let view='overview',filter='All',githubState=null,capsule={reflection:'',goals:'',date:'2027-12-31'};
try{capsule={...capsule,...JSON.parse(localStorage.getItem('btc-capsule')||'{}')}}catch{}
const tags=items=>'<div class="tags">'+items.map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</div>';
const intro=(label,title,desc)=>'<div class="page-intro"><div class="eyebrow">'+label+'</div><h1>'+title+'</h1><p>'+desc+'</p></div>';
const button=(id,label='Read entry')=>'<button class="btn open-entry" data-id="'+id+'">'+label+'</button>';
const filterBar=()=>'<div class="filters" aria-label="Filter archive">'+categories.map(c=>'<button class="chip '+(c===filter?'active':'')+'" data-filter="'+c+'" aria-pressed="'+(c===filter)+'">'+c+'</button>').join('')+'</div>';
function overview(){const counts=categories.slice(1).map(c=>[c,entries.filter(e=>e.category===c).length]);return '<section class="hero"><div class="hero-copy"><div class="eyebrow">JOSEPH NJOGU · YEAR IN REVIEW</div><h1>Beyond the<br><span>Commit.</span></h1><p>2026, written in code, infrastructure, unexpected failures and lessons that outlast the deploy.</p><div class="buttons"><a class="btn primary" href="#timeline">Explore the timeline</a><a class="btn" href="#projects">View projects</a></div></div><div class="terminal" aria-label="Archive summary"><div class="terminal-head"><i></i><i></i><i></i><span>2026 / journal</span></div><div class="terminal-body"><div class="command">$ git log --year=2026</div><div class="comment"># The story is more than commits.</div><br><div><span class="accent">+</span> build systems that hold up</div><div><span class="accent">+</span> learn from production failures</div><div><span class="accent">+</span> design for security and scale</div><div><span class="accent">+</span> make delivery repeatable</div><br><div class="command">$ next --year=2027 <span class="cursor"></span></div></div></div></section><div class="stats">'+[['▣','Project areas',projects.length,'Documented in this archive'],['⌁','Milestones',entries.length,'From available records'],['⚠','Failure reflections',failures.length,'Problems worth revisiting'],['⎇','GitHub activity','—','@'+DEFAULT_GITHUB_USER+' · See analytics']].map(s=>'<article class="stat"><div class="label">'+s[1]+' <span class="accent">'+s[0]+'</span></div><strong>'+s[2]+'</strong><small>'+s[3]+'</small></article>').join('')+'</div><div class="section-head"><div><h2>Engineering journal</h2><p>Highlights from the documented year</p></div><a class="link" href="#timeline">Full timeline</a></div><div class="overview-grid"><article class="panel"><h3>Recent entries</h3>'+entries.slice(-4).reverse().map(e=>'<div class="mini-event"><div class="date">'+e.date.toUpperCase()+'</div><div><button class="result open-entry" style="padding:0;border:0" data-id="'+e.id+'"><b>'+e.title+'</b><small>'+e.category+' · '+e.tags.join(' / ')+'</small></button></div></div>').join('')+'</article><article class="panel"><h3>What I worked on</h3><p>Distribution of documented milestones by engineering focus.</p><div class="stack-bars">'+counts.map(([c,n])=>'<div class="bar-row"><span>'+c+'</span><div class="bar"><i style="width:'+n/entries.length*100+'%"></i></div><span class="bar-count">'+n+'</span></div>').join('')+'</div><div class="notice">These are archive entry counts, not coding activity or productivity metrics.</div></article></div>'}
function timeline(){return intro('THE JOURNAL','Engineering timeline','A chronological view of the work documented in 2026. Dates use the available month or period, not invented days.')+filterBar()+'<div class="timeline">'+entries.filter(e=>filter==='All'||e.category===filter).map(e=>'<article class="panel event"><div class="date">'+e.date+' 2026</div><div><span class="eyebrow">'+e.category+'</span><h3>'+e.title+'</h3><p>'+e.text+'</p>'+tags(e.tags)+'<div style="margin-top:14px">'+button(e.id)+'</div></div></article>').join('')+'</div>'}
function projectView(){return intro('THE WORK','Project showcase','From backend architecture to cloud reliability — explore the engineering areas represented in the archive.')+filterBar()+'<div class="cards">'+projects.filter(p=>filter==='All'||p.category===filter).map(p=>'<article class="panel project"><div class="project-icon">'+p.icon+'</div><div class="eyebrow">'+p.category+'</div><h3>'+p.title+'</h3><p>'+p.description+'</p>'+tags(p.tags)+'<div class="bottom"><small class="muted">'+p.ids.length+' related '+(p.ids.length===1?'entry':'entries')+'</small><button class="btn open-project" data-project="'+projects.indexOf(p)+'">View project</button></div></article>').join('')+'</div>'}
function failureView(){return intro('THE LESSONS','Failure archive','Not every deployment goes to plan. These cases capture what went wrong, the response and the engineering lesson.')+'<div class="cards">'+failures.map(f=>{let e=entries.find(x=>x.id===f.entry);return '<article class="panel failure"><span class="eyebrow">'+e.date+' · '+e.category+'</span><h3>'+f.title+'</h3><p><b>Problem:</b> '+f.cause+'</p><p><b>Response:</b> '+f.response+'</p><div class="lesson"><b>Lesson:</b> '+e.lesson+'</div><div style="margin-top:13px">'+button(e.id,'Related entry')+'</div></article>'}).join('')+'</div>'}
function analytics(){return intro('THE SIGNALS','GitHub analytics','Explore Joseph’s publicly indexed 2026 GitHub activity. No private repositories or fabricated data are included.')+'<article class="panel"><h3>GitHub profile</h3><p>Default profile: <a class="link" href="https://github.com/joseph-njogu" target="_blank" rel="noopener">@joseph-njogu</a>. You can also inspect another public username. No access token needed.</p><form id="githubForm"><label for="githubUser">GitHub username</label><div class="form-row"><input id="githubUser" required pattern="[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})" maxlength="39" placeholder="e.g. octocat" value="'+esc(githubState?.user||DEFAULT_GITHUB_USER)+'"><button class="btn primary" type="submit">Load public data</button></div></form><div id="githubResults">'+(githubState?githubState.html:'<div class="notice">Fetching the default public GitHub profile. Activity counts remain unavailable until a successful request.</div>')+'</div></article><article class="panel" style="margin-top:18px"><h3>About these figures</h3><p>GitHub Search API counts cover public indexed commits, pull requests and issues dated in 2026. They may be incomplete; they are not the private contribution calendar. Search limits or API errors are surfaced instead of replaced with zero.</p></article>'}
async function github(user){let results=$('#githubResults');const loading='<div class="notice">Fetching public profile and 2026 indexed activity…</div>';results.innerHTML=loading;githubState={user,html:loading};const api=async path=>{let r=await fetch('https://api.github.com'+path,{headers:{Accept:'application/vnd.github+json'}});if(!r.ok)throw Error(r.status===403||r.status===429?'GitHub rate limit or access restriction. Try again later.':r.status===404?'GitHub username not found.':'GitHub returned HTTP '+r.status);return r.json()};const search=async(kind,q)=>{let d=await api('/search/'+kind+'?per_page=1&q='+encodeURIComponent(q));return d.incomplete_results?String(d.total_count)+'*':String(d.total_count)};try{const profile=await api('/users/'+encodeURIComponent(user));const date='2026-01-01..2026-12-31';const resultsList=await Promise.allSettled([search('commits','author:'+user+' committer-date:'+date+' is:public'),search('issues','author:'+user+' type:pr created:'+date+' is:public'),search('issues','author:'+user+' type:issue created:'+date+' is:public')]);let html='<div class="notice">Public profile: <a class="link" target="_blank" rel="noopener" href="https://github.com/'+encodeURIComponent(user)+'">'+esc(profile.login)+'</a> · Retrieved '+esc(new Date().toLocaleString())+'</div><div class="analytics-grid">'+resultsList.map((r,i)=>'<div class="stat"><div class="label">'+['Indexed commits','Pull requests created','Issues created'][i]+'</div><strong>'+esc(r.status==='fulfilled'?r.value:'—')+'</strong><small>'+esc(r.status==='fulfilled'?'Public search · 2026':r.reason.message)+'</small></div>').join('')+'</div><p>* GitHub reports incomplete results for marked counts.</p>';githubState={user,html};if(view==='analytics')$('#githubResults').innerHTML=html}catch(err){let html='<div class="notice error">'+esc(err.message==='Failed to fetch'?'Could not reach GitHub from this browser. Check network access and retry.':err.message)+'</div>';githubState={user,html};if(view==='analytics')$('#githubResults').innerHTML=html}}
let chat=[{role:'assistant',mode:'local',text:'Welcome. Ask about a project, challenge or lesson from this archive. I can find relevant entries and summarize their documented details.',sources:[]}];
let aiStatus=null, aiStatusLoading=false, aiMode='local', aiBusy=false, reflectionBusy=false, reflectionDraft=null, reflectionTheme='year', questionDraft='';
// The public API origin is build-time configuration, never a secret. Demo access
// is kept only in memory and sent exclusively to that configured HTTPS origin.
const apiOrigin=typeof BTC_API_ORIGIN==='string'?BTC_API_ORIGIN:'';
const connectedDemo=Boolean(apiOrigin)||(typeof BTC_PRODUCTION!=='undefined'&&BTC_PRODUCTION===true);
let demoToken='',demoChecking=false,accessEpoch=0;
const integrationURL=p=>new URL(apiOrigin?'/api/'+p:'api/'+p,apiOrigin||document.baseURI).href;
const aiEndpoint=p=>integrationURL('ai/'+p);
function apiFetch(url,options={}){
 const headers={...(options.headers||{})};
 if(demoToken)headers.Authorization='Bearer '+demoToken;
 return fetch(url,{...options,headers,redirect:'error',credentials:apiOrigin?'omit':'same-origin'});
}
async function unlockDemo(){
 if(demoChecking)return;
 const input=$('#demoToken'),message=$('#demoMessage'),candidate=input.value.trim();
 if(!/^[a-f0-9]{64}$/.test(candidate)){message.textContent='Enter the 64-character demo access code.';return}
 demoChecking=true;message.textContent='Checking access…';
 try{
  const res=await fetch(integrationURL('demo/status'),{headers:{Accept:'application/json',Authorization:'Bearer '+candidate},redirect:'error',credentials:'omit',signal:AbortSignal.timeout(6000)});
  const result=await res.json();
  if(!res.ok||!result.configured||!result.authenticated)throw Error('Demo access rejected or backend not configured.');
  demoToken=candidate;input.value='';message.textContent='Connected. Live features are available when provider credentials are configured.';
  $('#liveAccess').textContent='Live access ✓';$('#lockDemo').hidden=false;
  resetProviderStatus();
 }catch{message.textContent='Could not unlock live integrations. Check your code and backend deployment.'}
 finally{demoChecking=false}
}
function resetProviderStatus(){
 accessEpoch++;aiStatus=null;aiMode='local';snowState=null;snowResult=null;aiStatusLoading=false;snowChecking=false;
 if(view==='assistant'||view==='reflections'||view==='insights')render();
}
function lockDemo(){
 demoToken='';$('#demoToken').value='';$('#demoMessage').textContent='Live integrations locked.';
 $('#liveAccess').textContent='Live access';$('#lockDemo').hidden=true;resetProviderStatus();
}
async function checkAI(){
 if(aiStatusLoading||aiStatus)return;
 aiStatusLoading=true;const epoch=accessEpoch;
 try{let r=await apiFetch(aiEndpoint('status'),{headers:{Accept:'application/json'},signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error();const payload=await r.json();if(epoch!==accessEpoch)return;aiStatus=payload;if(typeof aiStatus.configured!=='boolean')throw Error();if(aiStatus.configured)aiMode='gemini';}
 catch{if(epoch===accessEpoch)aiStatus={configured:false,reason:'unavailable'}}
 finally{if(epoch===accessEpoch){aiStatusLoading=false;if(view==='assistant'||view==='reflections')render()}}
}
function aiStatusLabel(){
 if(!aiStatus)return 'Checking Gemini availability…';
 if(aiStatus.configured)return 'Gemini configured · connection tested on generation';
 if(aiStatus.reason==='missing_key')return 'Gemini not configured · local mode available';
 if(aiStatus.reason==='authentication_required')return 'Gemini requires live access · local mode available';
 return 'Gemini endpoint unavailable · local mode available';
}
function sourceLinks(ids){
 return ids?.length?'<div class="ai-sources"><span class="eyebrow">ARCHIVE SOURCES</span>'+ids.map(id=>{const e=entries.find(x=>x.id===id);return e?'<button class="chip open-entry" data-id="'+esc(id)+'">'+esc(e.title)+'</button>':''}).join('')+'</div>':'';
}
function modeControls(){
 return '<div class="ai-toolbar"><div><span class="ai-status '+(aiStatus?.configured?'ready':'')+'">'+esc(aiStatusLabel())+'</span><p class="ai-note">Gemini sends your question and the sanitized archive to Google. Local mode stays in this browser. Private capsule notes are never included.</p></div><div class="mode-toggle" role="group" aria-label="Assistant mode"><button class="chip ai-mode '+(aiMode==='local'?'active':'')+'" data-mode="local" '+(aiBusy||reflectionBusy?'disabled':'')+' aria-pressed="'+(aiMode==='local')+'">Local</button><button class="chip ai-mode '+(aiMode==='gemini'?'active':'')+'" data-mode="gemini" '+(!aiStatus?.configured||aiBusy||reflectionBusy?'disabled':'')+' aria-pressed="'+(aiMode==='gemini')+'">Gemini</button></div></div>';
}
function assistant(){
 return intro('ARCHIVE INTELLIGENCE','Ask my 2026','Explore engineering decisions, challenges and lessons from the year. Answers are grounded in the archive, with source entries you can open.')+
 '<article class="panel ai-panel">'+modeControls()+
 '<div id="chatLog" class="chat-log" role="log" aria-live="polite">'+chat.map(m=>'<div class="bubble '+(m.role==='user'?'user':'assistant')+'"><strong>'+(m.role==='user'?'YOU':m.mode==='gemini'?'GEMINI · ARCHIVE ANSWER':'LOCAL · ARCHIVE RETRIEVAL')+'</strong><div class="message-text">'+esc(m.text)+'</div>'+sourceLinks(m.sources)+'</div>').join('')+(aiBusy?'<div class="bubble assistant"><strong>GEMINI</strong>Generating a grounded answer…</div>':'')+'</div>'+
 '<div class="suggestions">'+['What went wrong with Kubernetes?','How was search secured?','What did I learn about delivery?','Summarize my year'].map(q=>'<button class="chip question" data-question="'+esc(q)+'" '+(aiBusy?'disabled':'')+'>'+esc(q)+'</button>').join('')+'</div><form id="askForm"><label for="question">Ask about your engineering year</label><div class="form-row"><input id="question" placeholder="What did I learn about reliability?" required maxlength="600" value="'+esc(questionDraft)+'" '+(aiBusy?'disabled':'')+'><button class="btn primary" type="submit" '+(aiBusy?'disabled':'')+'>'+(aiBusy?'Working…':'Ask archive')+'</button><button class="btn" type="button" id="clearChat" '+(aiBusy?'disabled':'')+'>Clear</button></div></form></article>'+
 '<article class="panel ai-cta"><div><div class="eyebrow">REFLECTION STUDIO</div><h3>Turn documented work into a reflection</h3><p>Create a draft from the year or a selected engineering theme.</p></div><a class="btn" href="#reflections">Open studio</a></article>';
}
function localAnswer(q){
 const words=q.toLowerCase().match(/[a-z0-9]+/g)||[];const ignore=new Set(['what','how','why','when','did','the','a','i','my','was','were','about','with','and','in','of','to','2026','learn','learned','you','which','this','me','tell','is','from','went','wrong']);
 const keys=words.filter(w=>w.length>2&&!ignore.has(w));let matches=entries.map(e=>({e,score:keys.reduce((s,w)=>{let key=w.replace(/s$/,'');return s+((e.title+' '+e.tags.join(' ')+' '+e.category).toLowerCase().includes(key)?3:0)+((e.text+' '+e.detail+' '+e.lesson).toLowerCase().includes(key)?1:0)},0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3);
 if(/summari[sz]e|overview|whole year|year in review/.test(q.toLowerCase()))matches=['Backend','Reliability','Security','Delivery'].map(c=>({e:entries.findLast(e=>e.category===c)})).filter(x=>x.e);
 return {answer:matches.length?matches.map(({e})=>e.title+' ('+e.date+' 2026)\n'+e.text+'\nLesson: '+e.lesson).join('\n\n'):'I could not find a documented entry matching your question. Try Kubernetes, security, Django, monitoring, JWT or CI/CD.',sourceIds:matches.map(({e})=>e.id),mode:'local'};
}
async function requestAI(path,body){
 let r=await apiFetch(aiEndpoint(path),{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(26000)});
 let data=await r.json();if(!r.ok||data.mode!=='gemini'||typeof data.answer!=='string'||!Array.isArray(data.sourceIds))throw Error(data.message||'Gemini is unavailable.');
 return data;
}
function updateChat(){
 if(view==='assistant'){render();const log=$('#chatLog');if(log)log.scrollTop=log.scrollHeight}
}
async function respond(q){
 q=q.trim();if(!q||aiBusy||q.length>600)return;questionDraft='';chat.push({role:'user',text:q});
 if(aiMode==='gemini'&&aiStatus?.configured){
  aiBusy=true;updateChat();
  try{let data=await requestAI('ask',{question:q});chat.push({role:'assistant',mode:'gemini',text:data.answer,sources:data.sourceIds})}
  catch{let local=localAnswer(q);chat.push({role:'assistant',mode:'local',text:'Gemini was unavailable. Here is a local retrieval answer instead.\n\n'+local.answer,sources:local.sourceIds})}
  finally{aiBusy=false;updateChat()}
 }else{let local=localAnswer(q);chat.push({role:'assistant',mode:'local',text:local.answer,sources:local.sourceIds});updateChat()}
 if(view==='assistant')$('#question')?.focus();
}
function localReflection(scope){
 let e=scope==='year'?entries.filter((x,i)=>i===entries.findIndex(y=>y.category===x.category)):entries.filter(x=>x.category===scope);
 return {mode:'local',answer:'Reflection outline — '+(scope==='year'?'2026':scope)+'\n\n'+e.map(x=>x.title+'\n'+x.lesson).join('\n\n')+'\n\nConsider for 2027: Which of these lessons would you carry into your next project, and what evidence would show progress?',sourceIds:e.map(x=>x.id)};
}
function reflections(){
 const scopes=[['year','Full year'],['Backend','Backend'],['Reliability','Reliability'],['Security','Security'],['Delivery','Delivery']];
 return intro('REFLECTION STUDIO','What did 2026 teach you?','Create an evidence-based draft from your archived engineering work. Review and personalize it before saving anything.')+
 '<article class="panel ai-panel">'+modeControls()+'<h3>Choose your reflection focus</h3><div class="reflection-themes">'+scopes.map(([id,label])=>'<button class="chip reflection-theme '+(reflectionTheme===id?'active':'')+'" data-theme="'+id+'" aria-pressed="'+(reflectionTheme===id)+'" '+(reflectionBusy?'disabled':'')+'>'+label+'</button>').join('')+'</div><button class="btn primary" id="generateReflection" '+(reflectionBusy?'disabled':'')+'>'+(reflectionBusy?'Generating…':aiMode==='gemini'?'Generate reflection with Gemini':'Build local reflection outline')+'</button>'+
 '<div id="reflectionOutput" aria-live="polite">'+(reflectionDraft?'<div class="reflection-draft"><div class="eyebrow">'+(reflectionDraft.mode==='gemini'?'GEMINI-GENERATED DRAFT · REVIEW REQUIRED':'LOCAL OUTLINE · NOT AI GENERATED')+'</div><div class="message-text">'+esc(reflectionDraft.answer)+'</div>'+sourceLinks(reflectionDraft.sourceIds)+'<div class="buttons"><button class="btn" id="copyReflection">Copy draft</button><button class="btn primary" id="useReflection">Review in time capsule</button></div><small id="reflectionFeedback" role="status"></small></div>':reflectionBusy?'<div class="notice">Preparing a reflection from the archive…</div>':'<div class="notice">Select a theme and create a reflection draft.</div>')+'</div></article>';
}
async function generateReflection(){
 if(reflectionBusy)return;const scope=reflectionTheme;reflectionDraft=null;
 if(aiMode==='gemini'&&aiStatus?.configured){
  reflectionBusy=true;render();
  try{reflectionDraft=await requestAI('reflection',{scope})}
  catch{reflectionDraft=localReflection(scope);reflectionDraft.answer='Gemini was unavailable. A local outline is shown instead.\n\n'+reflectionDraft.answer}
  finally{reflectionBusy=false;if(view==='reflections')render()}
 }else{reflectionDraft=localReflection(scope);if(view==='reflections')render()}
}
function capsuleView(){return intro('THE FUTURE','Digital time capsule','Preserve a reflection for the next chapter. Personal notes stay on this browser unless you export them.')+'<div class="capsule-grid"><article class="panel capsule-letter"><div class="eyebrow">A REFLECTION PROMPT FOR 2026</div><h2>Dear future me,</h2><p>Look back at the work behind the commits: the designs, the incidents, the debugging sessions, and the choices that made systems more reliable.</p><p>What did this year teach you about building securely, owning a system and staying curious when something breaks?</p><blockquote>What will you build differently in 2027?</blockquote><p>— A note to complete in your own words.</p></article><article class="panel"><h3>Your private capsule</h3><form id="capsuleForm"><label for="reflection">What I learned in 2026</label><textarea id="reflection" rows="5" placeholder="Write a reflection…" maxlength="5000">'+esc(capsule.reflection)+'</textarea><label for="goals" style="margin-top:15px">What I want to do next</label><textarea id="goals" rows="4" placeholder="Your hopes for 2027…" maxlength="5000">'+esc(capsule.goals)+'</textarea><label for="revisit" style="margin-top:15px">Revisit date (a reminder for you)</label><input type="date" id="revisit" value="'+esc(capsule.date)+'" style="width:100%"><div class="buttons" style="margin-top:16px"><button class="btn primary" type="submit">Save locally</button><button class="btn" type="button" id="exportCapsule">Export capsule</button></div><div id="capsuleStatus" role="status"></div></form></article></div>'}
function collectCapsule(){return {reflection:$('#reflection').value,goals:$('#goals').value,date:$('#revisit').value}}
function showEntry(id){const e=entries.find(x=>x.id===id);if(!e)return;$('#detailContent').innerHTML='<div class="eyebrow">'+e.date+' 2026 · '+e.category+'</div><h2>'+e.title+'</h2><p>'+e.text+'</p><p>'+e.detail+'</p>'+tags(e.tags)+'<div class="lesson"><b>Engineering takeaway:</b> '+e.lesson+'</div>';if(!$('#detailDialog').open)$('#detailDialog').showModal()}
function showProject(i){let p=projects[i];$('#detailContent').innerHTML='<div class="eyebrow">'+p.category+'</div><h2>'+p.title+'</h2><p>'+p.description+'</p>'+tags(p.tags)+'<h3>Related milestones</h3>'+p.ids.map(id=>{let e=entries.find(x=>x.id===id);return '<button class="result open-entry" data-id="'+id+'">'+e.title+'<small>'+e.date+' 2026</small></button>'}).join('');$('#detailDialog').showModal()}
let snowState=null,snowChecking=false,snowBusy=false,snowResult=null,snowError='',insightFilter='All',proofBusy=false,proofResult=null,proofError='',proofForm={network:'devnet',signature:'',signer:''},localFileResult='';
const localRows=()=>{const counts=new Map();for(const e of entries){const k=JSON.stringify([e.category,e.date]);counts.set(k,(counts.get(k)||0)+1)}return [...counts].map(([k,count])=>{const [category,period]=JSON.parse(k);return{category,period,count}})};
const chartsOrder=['Backend','Reliability','Security','Delivery'];
const periodOrder=[...new Set(entries.map(e=>e.date))];
async function checkSnow(){
 if(snowChecking||snowState)return;snowChecking=true;const epoch=accessEpoch;
 try{const r=await apiFetch(integrationURL('snowflake/status'),{headers:{Accept:'application/json'},signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error();const payload=await r.json();if(epoch!==accessEpoch)return;snowState=payload;if(typeof snowState.configured!=='boolean')throw Error()}
 catch{if(epoch===accessEpoch)snowState={configured:false,reason:'endpoint_unavailable'}}
 finally{if(epoch===accessEpoch){snowChecking=false;if(view==='insights')render()}}
}
function snowLabel(){
 if(!snowState)return 'Checking warehouse configuration…';
 if(snowState.configured)return snowResult?'Snowflake snapshot retrieved':'Snowflake configured · query not yet run';
 if(snowState.reason==='missing_config')return 'Snowflake credentials not configured';
 if(snowState.reason==='authentication_required')return 'Snowflake requires live access';
 if(snowState.reason==='invalid_config')return 'Snowflake configuration is invalid';
 return 'Snowflake server endpoint not available';
}
function aggregate(rows,key,values){return values.map(v=>({label:v,count:rows.filter(r=>r[key]===v).reduce((sum,r)=>sum+r.count,0)}))}
function breakdownBars(values,total){return '<div class="insight-bars">'+values.map(({label,count})=>'<div class="insight-row"><span>'+esc(label)+'</span><div class="insight-track"><i style="width:'+(total?count/total*100:0)+'%"></i></div><b>'+count+'</b></div>').join('')+'</div>'}
function insights(){
 const raw=snowResult?.rows||localRows(),rows=raw.filter(x=>insightFilter==='All'||x.category===insightFilter),total=rows.reduce((a,b)=>a+b.count,0);
 const cats=aggregate(rows,'category',chartsOrder),periods=aggregate(rows,'period',periodOrder);
 return intro('ARCHIVE ANALYTICS','The work behind the year','Explore the distribution of your documented engineering milestones. These are archive entry counts, not GitHub contributions or measures of productivity.')+
 '<article class="panel integration-panel"><div class="integration-header"><div class="integration-symbol snow-symbol">❄</div><div><div class="eyebrow">SNOWFLAKE SQL API</div><h3>Warehouse snapshot</h3><p class="integration-status">'+esc(snowLabel())+'</p></div><button class="btn '+(snowState?.configured?'primary':'')+'" id="loadSnow" '+(!snowState?.configured||snowBusy?'disabled':'')+'>'+(snowBusy?'Querying…':snowResult?'Refresh Snowflake':'Query Snowflake')+'</button></div><p>When configured, Snowflake aggregates the same versioned archive dataset. Local counts remain available without credentials.</p><div class="buttons"><a class="btn" href="snowflake-seed.sql" download="snowflake-seed.sql">Download seed SQL</a><a class="btn" href="#verify">View snapshot fingerprint</a></div>'+(snowError?'<div class="notice error">'+esc(snowError)+'</div>':'')+'</article>'+
 '<div class="section-head"><div><h2>Archive distribution</h2><p>'+esc(snowResult?'Source: Snowflake SQL API · '+(snowResult.cached?'cached query':'live query')+' · '+new Date(snowResult.checkedAt).toLocaleString():'Source: Local curated archive · not Snowflake query results')+'</p></div></div>'+
 '<div class="filters">'+['All',...chartsOrder].map(c=>'<button class="chip insights-filter '+(insightFilter===c?'active':'')+'" data-insight="'+c+'" aria-pressed="'+(insightFilter===c)+'">'+c+'</button>').join('')+'</div>'+
 '<div class="stats insight-stats"><article class="stat"><div class="label">Entries in view</div><strong>'+total+'</strong><small>'+esc(insightFilter==='All'?'All documented milestones':insightFilter)+'</small></article><article class="stat"><div class="label">Engineering themes</div><strong>'+cats.filter(x=>x.count>0).length+'</strong><small>Represented in selected entries</small></article><article class="stat"><div class="label">Documented periods</div><strong>'+periods.filter(x=>x.count>0).length+'</strong><small>Approximate date labels</small></article></div>'+
 '<div class="overview-grid insight-grid"><article class="panel"><h3>By engineering theme</h3>'+breakdownBars(cats,total)+'</article><article class="panel"><h3>By documented period</h3><p>Periods reflect the recorded precision of each milestone, including multi-month work.</p>'+breakdownBars(periods,total)+'</article></div>'+
 '<article class="panel" style="margin-top:18px"><h3>Theme × period</h3><div class="matrix-wrap"><table class="matrix"><thead><tr><th scope="col">Theme</th>'+periodOrder.map(p=>'<th scope="col">'+esc(p)+'</th>').join('')+'<th scope="col">Total</th></tr></thead><tbody>'+chartsOrder.map(c=>{const v=periodOrder.map(p=>rows.filter(x=>x.category===c&&x.period===p).reduce((n,x)=>n+x.count,0));return '<tr><th scope="row">'+c+'</th>'+v.map(n=>'<td class="'+(n?'matrix-filled':'')+'">'+n+'</td>').join('')+'<td><b>'+v.reduce((n,x)=>n+x,0)+'</b></td></tr>'}).join('')+'</tbody></table></div></article>';
}
async function loadSnow(){
 if(snowBusy||!snowState?.configured)return;snowBusy=true;snowError='';render();
 try{const r=await apiFetch(integrationURL('snowflake/analytics'),{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:'{}',signal:AbortSignal.timeout(24000)});const data=await r.json();if(!r.ok||data.source!=='snowflake'||data.snapshot!==ARCHIVE_PROOF.sha256||!Array.isArray(data.rows))throw Error(data.message||'Warehouse query unavailable.');snowResult=data}
 catch(err){snowResult=null;snowError=err.message||'Warehouse query unavailable. Using local counts.'}
 finally{snowBusy=false;if(view==='insights')render()}
}
const proofReasons={not_found:'The transaction was not found at finalized commitment on this network.',failed_or_invalid:'The transaction failed or returned invalid transaction metadata.',memo_mismatch:'The transaction does not contain the exact archive memo.',signer_mismatch:'The memo matches, but the expected signer was not found.'};
function verification(){
 const proof=ARCHIVE_PROOF;
 return intro('ARCHIVE INTEGRITY','Verify the archive','Generate an integrity proof for the curated 2026 snapshot. The hash is real and reproducible; an on-chain anchor is verified only after a matching finalized Solana transaction is found.')+
 '<div class="proof-layout"><article class="panel integration-panel"><div class="integration-header"><div class="integration-symbol sol-symbol">≋</div><div><div class="eyebrow">SHA-256 FINGERPRINT</div><h3>Archive snapshot</h3></div></div><div class="proof-code"><span>SHA-256 · '+proof.entryCount+' entries</span><code>'+esc(proof.sha256)+'</code></div><div class="proof-code"><span>Exact Solana memo</span><code>'+esc(proof.memo)+'</code></div><div class="buttons"><button class="btn" id="copyMemo">Copy memo</button><a class="btn" href="archive-snapshot.json" download="archive-snapshot.json">Download snapshot</a><a class="btn" href="archive-proof.json" download="archive-proof.json">Download proof manifest</a></div><p id="memoStatus" role="status"></p><p>'+esc(proof.scope)+'</p><div class="local-file"><label for="proofFile">Check an exported snapshot locally</label><input type="file" id="proofFile" accept=".json,application/json"><div id="localFileStatus" role="status">'+esc(localFileResult)+'</div></div></article>'+
 '<article class="panel integration-panel"><div class="eyebrow">SOLANA MEMO VERIFIER</div><h3>Verify a transaction</h3><p>Paste a signature from a transaction containing the exact memo above. Devnet is suitable for a demonstration. No wallet access or transaction submission occurs here.</p><form id="verifyForm"><label for="proofNetwork">Network</label><select id="proofNetwork" '+(proofBusy?'disabled':'')+'><option value="devnet" '+(proofForm.network==='devnet'?'selected':'')+'>Devnet (test network)</option><option value="mainnet-beta" '+(proofForm.network==='mainnet-beta'?'selected':'')+'>Mainnet</option></select><label for="proofSignature" style="margin-top:15px">Transaction signature</label><input id="proofSignature" required maxlength="88" autocomplete="off" placeholder="Base58 transaction signature" value="'+esc(proofForm.signature)+'" '+(proofBusy?'disabled':'')+'><label for="proofSigner" style="margin-top:15px">Expected signer public address (optional)</label><input id="proofSigner" maxlength="44" autocomplete="off" placeholder="Public wallet address only" value="'+esc(proofForm.signer)+'" '+(proofBusy?'disabled':'')+'><button class="btn primary" style="margin-top:18px" type="submit" '+(proofBusy?'disabled':'')+'>'+(proofBusy?'Checking finalized transaction…':'Verify on Solana')+'</button></form>'+
 '<div id="proofResult" role="status">'+(proofError?'<div class="notice error">'+esc(proofError)+'</div>':proofResult?proofResult.verified?'<div class="notice"><b>Finalized memo matches this archive.</b><p>Network: '+esc(proofResult.network)+' · Slot '+esc(proofResult.slot)+'</p><p>'+(proofResult.signerMatched?'Expected signer matched.':'Signer identity was not independently established.')+'</p><a class="link" target="_blank" rel="noopener" href="https://explorer.solana.com/tx/'+encodeURIComponent(proofResult.signature)+(proofResult.network==='devnet'?'?cluster=devnet':'')+'">Open Solana Explorer</a></div>':'<div class="notice error">'+esc(proofReasons[proofResult.reason]||'Proof did not verify.')+'</div>':'<div class="notice">No on-chain proof verified yet. Your fingerprint is available above.</div>')+'</div></article></div>'+
 '<article class="panel" style="margin-top:18px"><h3>What this proof establishes</h3><p>A successful verification establishes that the exact SHA-256 fingerprint appears in a successful finalized transaction on the selected network. It does not prove personal authorship, certify the archive facts, or guarantee permanent availability of Devnet history. Keep the snapshot and transaction signature together.</p></article>';
}
async function verifyProof(){
 if(proofBusy)return;proofForm={network:$('#proofNetwork').value,signature:$('#proofSignature').value.trim(),signer:$('#proofSigner').value.trim()};proofBusy=true;proofResult=null;proofError='';render();
 try{const r=await apiFetch(integrationURL('solana/verify'),{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({network:proofForm.network,signature:proofForm.signature,expectedSigner:proofForm.signer}),signal:AbortSignal.timeout(18000)});const data=await r.json();if(!r.ok||typeof data.verified!=='boolean')throw Error(data.message||'Verification did not complete.');proofResult=data}
 catch(err){proofError=err.message&&err.message!=='Failed to fetch'?err.message:'Verification endpoint unavailable. Try the server-backed site when available.'}
 finally{proofBusy=false;if(view==='verify')render()}
}
async function checkLocalFile(file){
 if(!file)return;if(file.size>2000000){localFileResult='File too large; choose the downloaded archive snapshot.';}else{
 try{const bytes=await file.arrayBuffer(),hash=await crypto.subtle.digest('SHA-256',bytes);const hex=Array.from(new Uint8Array(hash)).map(v=>v.toString(16).padStart(2,'0')).join('');localFileResult=hex===ARCHIVE_PROOF.sha256?'Exact byte-level match for the current snapshot.':'Fingerprint differs from the current snapshot. This may be another revision or a re-formatted file.'}
 catch{localFileResult='Local hashing is unavailable in this browser.'}}
 if($('#localFileStatus'))$('#localFileStatus').textContent=localFileResult;
}

function render(){let v=location.hash.slice(1);if(labels[v]&&v!==view){view=v;filter='All'}document.title=labels[view]+' | Beyond the Commit';$('#breadcrumb').textContent=labels[view];document.querySelectorAll('nav a').forEach(a=>{a.classList.toggle('active',a.dataset.view===view);if(a.dataset.view===view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});$('#view').innerHTML=({overview,timeline,projects:projectView,failures:failureView,analytics,insights,verify:verification,assistant,reflections,capsule:capsuleView}[view])();document.body.classList.remove('mobile-open');if(view==='analytics'&&!githubState)github(DEFAULT_GITHUB_USER);if((view==='assistant'||view==='reflections')&&!aiStatus&&!aiStatusLoading)checkAI();if(view==='insights'&&!snowState&&!snowChecking)checkSnow()}
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);$('#view').focus({preventScroll:true})});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.filter){filter=b.dataset.filter;render()}else if(b.classList.contains('open-entry')){if($('#searchDialog').open)$('#searchDialog').close();showEntry(b.dataset.id)}else if(b.classList.contains('open-project'))showProject(Number(b.dataset.project));else if(b.classList.contains('insights-filter')){insightFilter=b.dataset.insight;render()}else if(b.id==='loadSnow')loadSnow();else if(b.id==='copyMemo'){navigator.clipboard.writeText(ARCHIVE_PROOF.memo).then(()=>{if($('#memoStatus'))$('#memoStatus').textContent='Memo copied.'}).catch(()=>{if($('#memoStatus'))$('#memoStatus').textContent='Select and copy the memo text above.'})}else if(b.classList.contains('question'))respond(b.dataset.question);else if(b.classList.contains('ai-mode')){aiMode=b.dataset.mode;render()}else if(b.classList.contains('reflection-theme')){reflectionTheme=b.dataset.theme;reflectionDraft=null;render()}else if(b.id==='generateReflection')generateReflection();else if(b.id==='clearChat'){chat=[{role:'assistant',mode:'local',text:'Ask a new question about your archive.',sources:[]}];questionDraft='';render()}else if(b.id==='copyReflection'){navigator.clipboard.writeText(reflectionDraft.answer).then(()=>{if($('#reflectionFeedback'))$('#reflectionFeedback').textContent='Copied.'}).catch(()=>{if($('#reflectionFeedback'))$('#reflectionFeedback').textContent='Copy unavailable; select and copy the draft text.'})}else if(b.id==='useReflection'){capsule={...capsule,reflection:(capsule.reflection?capsule.reflection+'\n\n':'')+reflectionDraft.answer};location.hash='capsule';}else if(b.id==='exportCapsule'){let data=collectCapsule();const blob=new Blob([JSON.stringify({archive:'Beyond the Commit',year:2026,...data},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='beyond-the-commit-capsule.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}});
document.addEventListener('input',e=>{if(e.target.id==='question')questionDraft=e.target.value});
document.addEventListener('change',e=>{if(e.target.id==='proofFile')checkLocalFile(e.target.files[0])});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='githubForm')github($('#githubUser').value.trim());else if(e.target.id==='verifyForm')verifyProof();else if(e.target.id==='askForm')respond($('#question').value.trim());else if(e.target.id==='capsuleForm'){capsule=collectCapsule();try{localStorage.setItem('btc-capsule',JSON.stringify(capsule));$('#capsuleStatus').innerHTML='<div class="notice">Saved on this browser. Export a copy for long-term preservation.</div>'}catch{$('#capsuleStatus').innerHTML='<div class="notice error">Browser storage unavailable. Export your notes instead.</div>'}}});
function search(){let q=$('#globalSearch').value.trim().toLowerCase();let results=entries.filter(e=>!q||[e.title,e.text,e.detail,e.lesson,e.category,...e.tags].join(' ').toLowerCase().includes(q));$('#searchResults').innerHTML=results.length?results.map(e=>'<button class="result open-entry" data-id="'+e.id+'">'+e.title+'<small>'+e.date+' · '+e.category+'</small></button>').join(''):'<p class="empty">No matching entries.</p>'}
function openSearch(){$('#searchDialog').showModal();$('#globalSearch').value='';search();$('#globalSearch').focus()}
if(connectedDemo){
 $('#liveAccess').hidden=false;
 $('#liveAccess').onclick=()=>{$('#demoDialog').showModal();$('#demoToken').focus()};
 $('#closeDemo').onclick=()=>{$('#demoToken').value='';$('#demoDialog').close()};
 $('#demoForm').onsubmit=e=>{e.preventDefault();unlockDemo()};
 $('#lockDemo').onclick=lockDemo;
}
$('#searchBtn').onclick=openSearch;$('#closeSearch').onclick=()=>$('#searchDialog').close();$('#closeDetail').onclick=()=>$('#detailDialog').close();$('#globalSearch').oninput=search;$('#menu').onclick=()=>document.body.classList.toggle('mobile-open');document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!$('#searchDialog').open)openSearch()}if(e.key==='Escape')document.body.classList.remove('mobile-open')});render();
