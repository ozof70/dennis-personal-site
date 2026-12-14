import test from 'node:test';
import assert from 'node:assert/strict';
import {encodePassword} from '../server/auth.mjs';
import track,{trackInput,aggregate} from '../netlify/functions/neara-track.mjs';
process.env.ADMIN_PASSWORD_HASH=encodePassword('unit-test-password');
const post=(body,origin='https://example.com')=>new Request('https://example.com/api/neara/track',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)});

test('tracking accepts only known events on /neara pages and keeps no personal data',()=>{
 const r=trackInput({name:'pageview',path:'/neara/pricing/',ref:'https://l.facebook.com/x?y=1',utm:{utm_source:'facebook',utm_medium:'community',email:'a@b.c'},sid:'abc123xyz',extra:'x'});
 assert.deepEqual(r,{name:'pageview',path:'/neara/pricing/',ref:'l.facebook.com',utm:{utm_source:'facebook',utm_medium:'community'},sid:'abc123xyz',plan:undefined});
 assert.throws(()=>trackInput({name:'pageview',path:'/admin/'}));
 assert.throws(()=>trackInput({name:'delete_everything',path:'/neara/'}));
});
test('aggregate counts visitors, sources and the conversion funnel',()=>{
 const now=Date.parse('2026-12-14T04:00:00Z'),at='2026-12-14T03:00:00Z';
 const recs=[
  {name:'pageview',path:'/neara/',sid:'a',at,utm:{utm_source:'line',utm_medium:'referral'}},
  {name:'pageview',path:'/neara/pricing/',sid:'a',at},
  {name:'select_plan',path:'/neara/pricing/',sid:'a',at,plan:'kit'},
  {name:'survey_open',path:'/neara/survey/',sid:'a',at},
  {name:'pageview',path:'/neara/',sid:'b',at,ref:'www.google.com'},
  {name:'waitlist_submit',path:'/neara/reservation/',sid:'b',at},
  {name:'pageview',path:'/neara/',sid:'c',at:'2026-10-01T00:00:00Z'},
 ];
 const s=aggregate(recs,30,now);
 assert.equal(s.views,3);assert.equal(s.visitors,2);
 assert.deepEqual(s.funnel,{visit:2,pricing:1,plan:1,survey:1,surveyDone:0,signup:1});
 assert.deepEqual(Object.fromEntries(s.sources),{'line / referral':1,'(direct)':1,'www.google.com':1});
 assert.equal(s.series.length,30);assert.equal(s.series.at(-1).visitors,2);
});
test('cross-site tracking is refused, bad events rejected, stats need the admin session',async()=>{
 assert.equal((await track(post({name:'pageview',path:'/neara/'},'https://evil.example'))).status,403);
 assert.equal((await track(post({name:'nope',path:'/neara/'}))).status,400);
 assert.equal((await track(new Request('https://example.com/api/neara/stats'))).status,401);
});
