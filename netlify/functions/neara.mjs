// Neara pilot sign-ups (/school1). Public POST to apply; reading and deleting need the admin session.
import {getStore} from '@netlify/blobs';
import {randomUUID} from 'node:crypto';
import {json,sameOrigin,validSession} from '../../server/auth.mjs';

const store=()=>getStore({name:'neara-pilot',consistency:'strong'});
const keyPattern=/^signups\/[0-9TZ:.-]+_[a-f0-9-]{36}$/;
const clean=v=>typeof v==='string'?v.normalize('NFC').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim():'';

export function signupInput(body){
 const name=clean(body.name),email=clean(body.email).toLowerCase(),phone=clean(body.phone),reason=clean(body.reason);
 if(!/^[㐀-鿿豈-﫿·・]{2,20}$/.test(name))throw Object.assign(Error('name'),{field:'name'});
 if(email.length>120||!/^[a-z0-9._%+-]+@(gmail|googlemail)\.com$/.test(email))throw Object.assign(Error('email'),{field:'email'});
 if(phone.length>20||!/^\+?\d{8,15}$/.test(phone.replace(/[\s()-]/g,'')))throw Object.assign(Error('phone'),{field:'phone'});
 if(reason.length<5||reason.length>1000)throw Object.assign(Error('reason'),{field:'reason'});
 const lang=['en','zh','ja'].includes(body.lang)?body.lang:'en';
 return {name,email,phone,reason,lang};
}

export default async function(req){
 const path=new URL(req.url).pathname;
 try{
  if(path==='/api/neara/signup'){
   if(req.method!=='POST')return json({error:'Method not allowed'},405);
   if(!sameOrigin(req))return json({error:'Forbidden'},403);
   const raw=await req.text();if(Buffer.byteLength(raw)>6000)return json({error:'Request too large'},413);
   const body=JSON.parse(raw);
   if(clean(body.website))return json({ok:true},201);            // honeypot: quietly drop bots
   let data;try{data=signupInput(body);}catch(e){if(e.field)return json({error:'invalid',field:e.field},400);throw e;}
   const createdAt=new Date().toISOString(),id=randomUUID();
   await store().setJSON(`signups/${createdAt}_${id}`,{id,...data,createdAt});
   return json({ok:true},201);
  }
  if(!validSession(req))return json({error:'請先登入 / Please sign in'},401);
  if(path==='/api/neara/signups'&&req.method==='GET'){
   const out=[];
   for await(const page of store().list({prefix:'signups/',paginate:true})){
    const items=await Promise.all(page.blobs.map(async b=>({key:b.key,...(await store().get(b.key,{type:'json'}))})));
    out.push(...items.filter(i=>i.id));
   }
   out.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
   return json({signups:out});
  }
  if(path==='/api/neara/delete'&&req.method==='POST'){
   if(!sameOrigin(req))return json({error:'Forbidden'},403);
   const {key}=await req.json();if(typeof key!=='string'||!keyPattern.test(key))return json({error:'Invalid'},400);
   await store().delete(key);return json({deleted:true});
  }
  return json({error:'Not found'},404);
 }catch(error){console.error('Neara request failed:',error.name);return json({error:'暫時無法完成，請稍後再試 / Please try again later'},500);}
}
export const config={path:['/api/neara/signup','/api/neara/signups','/api/neara/delete'],rateLimit:{windowLimit:20,windowSize:60,aggregateBy:['ip','domain'],action:'rate_limit'}};
