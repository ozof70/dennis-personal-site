// Neara sign-ups (/neara). Two public forms: the free waitlist and the home-trial application.
// Reading and deleting entries need the admin session.
import {getStore} from '@netlify/blobs';
import {randomUUID} from 'node:crypto';
import {json,sameOrigin,validSession} from '../../server/auth.mjs';
import {surveyInput} from '../../server/survey-schema.mjs';

const store=()=>getStore({name:'neara-pilot',consistency:'strong'});
const PREFIX={pilot:'signups/',waitlist:'waitlist/',survey:'survey/'};
const keyPattern=/^(signups|waitlist|survey)\/[0-9TZ:.-]+_[a-f0-9-]{36}$/;
const clean=v=>typeof v==='string'?v.normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim():'';
const bad=field=>Object.assign(Error(field),{field});
const EMAIL=/^[^\s@<>"']{1,64}@[^\s@<>"']+\.[a-z]{2,24}$/i;
const PHONE=v=>/^\+?\d{8,15}$/.test(v.replace(/[\s()-]/g,''));
const oneOf=(v,list,field)=>{if(!list.includes(v))throw bad(field);return v;};

// UTM parameters captured on the visitor's landing page, kept short and plain.
export function utmInput(u){
 const out={};
 if(u&&typeof u==='object')for(const k of ['utm_source','utm_medium','utm_campaign','utm_content','utm_term']){const v=clean(u[k]).slice(0,80);if(v&&/^[\w.\-~%+ ]+$/.test(v))out[k]=v;}
 return out;
}

export function pilotInput(body){
 const name=clean(body.name),email=clean(body.email).toLowerCase(),phone=clean(body.phone),reason=clean(body.reason);
 if(name.length<1||name.length>40)throw bad('name');
 if(email.length>120||!EMAIL.test(email))throw bad('email');
 if(phone.length>20||!PHONE(phone))throw bad('phone');
 if(reason.length<5||reason.length>1000)throw bad('reason');
 const lang=['en','zh','ja'].includes(body.lang)?body.lang:'en';
 return {name,email,phone,reason,lang,utm:utmInput(body.utm)};
}
export const signupInput=pilotInput; // kept for older callers

export function waitlistInput(body){
 const name=clean(body.name),email=clean(body.email).toLowerCase(),phone=clean(body.phone),note=clean(body.note);
 if(name.length<1||name.length>30)throw bad('name');
 if(email.length>120||!EMAIL.test(email))throw bad('email');
 if(phone&&(phone.length>20||!PHONE(phone)))throw bad('phone');
 if(note.length>500)throw bad('note');
 return {
  name,email,phone,note,
  elder:oneOf(body.elder,['yes','no'],'elder'),
  hardware:oneOf(body.hardware,['basic','kit','software','undecided','none'],'hardware'),
  terms:['2026-12-17','2026-12-24'].includes(body.terms)?body.terms:'', // pages cached before 24 Dec still send the old version
  subscription:oneOf(body.subscription,['light','guardian','sw_basic','sw_standard','sw_facility','none','undecided'],'subscription'),
  homeTest:oneOf(body.homeTest,['yes','maybe','no'],'homeTest'),
  lang:['en','zh','ja'].includes(body.lang)?body.lang:'en',
  utm:utmInput(body.utm),
 };
}

async function listAll(prefix,type){
 const out=[];
 for await(const page of store().list({prefix,paginate:true})){
  const items=await Promise.all(page.blobs.map(async b=>({key:b.key,type,...(await store().get(b.key,{type:'json'}))})));
  out.push(...items.filter(i=>i.id));
 }
 return out.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}

export default async function(req){
 const path=new URL(req.url).pathname;
 try{
  const form=path==='/api/neara/signup'?'pilot':path==='/api/neara/waitlist'?'waitlist':path==='/api/neara/survey'?'survey':null;
  if(form){
   if(req.method!=='POST')return json({error:'Method not allowed'},405);
   if(!sameOrigin(req))return json({error:'Forbidden'},403);
   const raw=await req.text();if(Buffer.byteLength(raw)>6000)return json({error:'Request too large'},413);
   const body=JSON.parse(raw);
   if(clean(body.website))return json({ok:true},201);            // honeypot: quietly drop bots
   let data;try{data=form==='pilot'?pilotInput(body):form==='waitlist'?waitlistInput(body):{answers:surveyInput(body),lang:['en','zh','ja'].includes(body.lang)?body.lang:'en',utm:utmInput(body.utm),name:'—'};}catch(e){if(e.field)return json({error:'invalid',field:e.field},400);throw e;}
   const createdAt=new Date().toISOString(),id=randomUUID();
   await store().setJSON(`${PREFIX[form]}${createdAt}_${id}`,{id,...data,createdAt});
   return json({ok:true},201);
  }
  if(!validSession(req))return json({error:'請先登入 / Please sign in'},401);
  if(path==='/api/neara/signups'&&req.method==='GET'){
   const [signups,waitlist,survey]=await Promise.all([listAll(PREFIX.pilot,'pilot'),listAll(PREFIX.waitlist,'waitlist'),listAll(PREFIX.survey,'survey')]);
   return json({signups,waitlist,survey});
  }
  if(path==='/api/neara/delete'&&req.method==='POST'){
   if(!sameOrigin(req))return json({error:'Forbidden'},403);
   const {key}=await req.json();if(typeof key!=='string'||!keyPattern.test(key))return json({error:'Invalid'},400);
   await store().delete(key);return json({deleted:true});
  }
  return json({error:'Not found'},404);
 }catch(error){console.error('Neara request failed:',error.name);return json({error:'暫時無法完成，請稍後再試 / Please try again later'},500);}
}
export const config={path:['/api/neara/signup','/api/neara/waitlist','/api/neara/survey','/api/neara/signups','/api/neara/delete'],rateLimit:{windowLimit:20,windowSize:60,aggregateBy:['ip','domain'],action:'rate_limit'}};
