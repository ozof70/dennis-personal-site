// Anonymous first-party traffic counter for /neara. No cookies, no personal data:
// each record is a page or event name, the referring site, campaign tags and a per-tab session id.
// The admin dashboard reads aggregated numbers from /api/neara/stats.
import {getStore} from '@netlify/blobs';
import {randomUUID} from 'node:crypto';
import {json,sameOrigin,validSession} from '../../server/auth.mjs';

const store=()=>getStore({name:'neara-traffic',consistency:'strong'});
const EVENTS=new Set(['pageview','view_pricing','select_plan','survey_open','survey_open_external','survey_start','survey_complete','waitlist_submit','pilot_submit',
 'cta_join_nav','cta_pricing_hero','cta_waitlist_hero','cta_survey','cta_waitlist','cta_home_trial']);
const text=(v,max)=>typeof v==='string'?v.replace(/[^\w./:%+\-~ ]/g,'').slice(0,max):'';

export function trackInput(b){
 if(!b||typeof b!=='object'||!EVENTS.has(b.name))throw Error('invalid');
 const path=text(b.path,120);if(!path.startsWith('/neara'))throw Error('invalid');
 let ref='';try{if(b.ref)ref=new URL(b.ref).hostname.slice(0,80);}catch{}
 const utm={};for(const k of ['utm_source','utm_medium','utm_campaign']){const v=text(b.utm?.[k],60);if(v)utm[k]=v;}
 const sid=/^[a-z0-9]{8,32}$/.test(b.sid||'')?b.sid:'';
 const plan=['basic','kit','light','guardian'].includes(b.plan)?b.plan:undefined;
 return {name:b.name,path,ref,utm,sid,plan};
}

// Aggregate raw records into what the dashboard shows.
export function aggregate(records,days,now=Date.now()){
 const since=now-days*864e5,dayKey=t=>new Date(t+8*36e5).toISOString().slice(0,10); // Taiwan days
 const byDay={},pages={},sources={},events={},sessions=new Set(),funnel={visit:new Set(),pricing:new Set(),plan:new Set(),survey:new Set(),surveyDone:new Set(),signup:new Set()};
 for(let i=days-1;i>=0;i--)byDay[dayKey(now-i*864e5)]={views:0,visitors:new Set()};
 let views=0;
 for(const r of records){
  const t=Date.parse(r.at);if(!(t>=since))continue;
  const d=byDay[dayKey(t)];const sid=r.sid||r.id;
  events[r.name]=(events[r.name]||0)+1;
  if(r.name==='pageview'){
   views++;sessions.add(sid);funnel.visit.add(sid);
   if(d){d.views++;d.visitors.add(sid);}
   pages[r.path]=(pages[r.path]||0)+1;
   const src=r.utm?.utm_source?`${r.utm.utm_source}${r.utm.utm_medium?' / '+r.utm.utm_medium:''}`:(r.ref&&!/dennis-tw\.com$/.test(r.ref)?r.ref:'(direct)');
   sources[src]=(sources[src]||0)+1;
  }
  if(r.name==='view_pricing'||r.path.startsWith('/neara/pricing'))funnel.pricing.add(sid);
  if(r.name==='select_plan')funnel.plan.add(sid);
  if(r.name==='survey_open'||r.name==='survey_open_external'||r.name==='survey_start')funnel.survey.add(sid);
  if(r.name==='survey_complete')funnel.surveyDone.add(sid);
  if(r.name==='waitlist_submit'||r.name==='pilot_submit')funnel.signup.add(sid);
 }
 const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,15);
 return {
  days,views,visitors:sessions.size,
  series:Object.entries(byDay).map(([day,v])=>({day,views:v.views,visitors:v.visitors.size})),
  pages:top(pages),sources:top(sources),events:top(events),
  funnel:Object.fromEntries(Object.entries(funnel).map(([k,s])=>[k,s.size])),
 };
}

export default async function(req){
 const path=new URL(req.url).pathname;
 try{
  if(path==='/api/neara/track'){
   if(req.method!=='POST')return json({error:'Method not allowed'},405);
   if(!sameOrigin(req))return json({error:'Forbidden'},403);
   const raw=await req.text();if(Buffer.byteLength(raw)>2000)return json({error:'Request too large'},413);
   let rec;try{rec=trackInput(JSON.parse(raw));}catch{return json({error:'invalid'},400);}
   if(/bot|crawl|spider|preview|headless/i.test(req.headers.get('user-agent')||''))return json({ok:true},202);
   const at=new Date().toISOString(),id=randomUUID().slice(0,8);
   await store().setJSON(`ev/${at.slice(0,10)}/${at}_${id}`,{...rec,id,at});
   return json({ok:true},202);
  }
  if(path==='/api/neara/stats'&&req.method==='GET'){
   if(!validSession(req))return json({error:'請先登入 / Please sign in'},401);
   const days=Math.min(90,Math.max(1,parseInt(new URL(req.url).searchParams.get('days'))||30));
   const records=[];
   for(let i=0;i<=days;i++){
    const day=new Date(Date.now()-i*864e5).toISOString().slice(0,10);
    for await(const page of store().list({prefix:`ev/${day}/`,paginate:true}))
     records.push(...await Promise.all(page.blobs.map(b=>store().get(b.key,{type:'json'}))));
   }
   return json(aggregate(records.filter(Boolean),days));
  }
  return json({error:'Not found'},404);
 }catch(error){console.error('Neara tracking failed:',error.name);return json({error:'暫時無法完成 / Please try again later'},500);}
}
export const config={path:['/api/neara/track','/api/neara/stats'],rateLimit:{windowLimit:120,windowSize:60,aggregateBy:['ip','domain'],action:'rate_limit'}};
