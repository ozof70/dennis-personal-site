import test from 'node:test';
import assert from 'node:assert/strict';
import {encodePassword} from '../server/auth.mjs';
import neara,{pilotInput,waitlistInput,utmInput} from '../netlify/functions/neara.mjs';
process.env.ADMIN_PASSWORD_HASH=encodePassword('unit-test-password');
const post=(path,body,origin='https://example.com')=>new Request('https://example.com'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)});
const pilot={name:'王小明',email:'Wang.Ming@Outlook.com',phone:'0912-345-678',reason:'媽媽一個人住，擔心她跌倒。',lang:'zh'};
const wait={terms:'2026-12-24',name:'小明',email:'ming@yahoo.com.tw',elder:'yes',hardware:'kit',subscription:'light',homeTest:'maybe',lang:'zh'};

test('home-trial applications accept any email provider and are normalised',()=>{
 const d=pilotInput(pilot);
 assert.equal(d.email,'wang.ming@outlook.com');assert.equal(d.lang,'zh');
 assert.equal(pilotInput({...pilot,name:'Ming Wang',lang:'xx'}).lang,'en');
});
test('home-trial fields are validated',()=>{
 for(const [field,value] of [['name',''],['email','not-an-email'],['email','a@b'],['phone','12'],['phone','0912<script>'],['reason','hi']])
  assert.throws(()=>pilotInput({...pilot,[field]:value}),e=>e.field===field,`${field}=${value}`);
});
test('waitlist needs only a nickname and email; phone is optional but checked',()=>{
 const d=waitlistInput(wait);
 assert.equal(d.phone,'');assert.equal(d.hardware,'kit');
 assert.equal(waitlistInput({...wait,phone:'0912 345 678'}).phone,'0912 345 678');
 for(const [field,value] of [['phone','abc'],['elder','maybe'],['hardware','gold'],['subscription','free'],['homeTest',''],['email','x']])
  assert.throws(()=>waitlistInput({...wait,[field]:value}),e=>e.field===field,`${field}=${value}`);
});
test('waitlist takes software plans and records only known versions of the terms',()=>{
 assert.equal(waitlistInput({...wait,hardware:'software',subscription:'sw_standard'}).subscription,'sw_standard');
 assert.equal(waitlistInput(wait).terms,'2026-12-24');
 assert.equal(waitlistInput({...wait,terms:'2026-12-17'}).terms,'2026-12-17');
 assert.equal(waitlistInput({...wait,terms:'made-up'}).terms,'');
});
test('UTM values are kept short and plain',()=>{
 assert.deepEqual(utmInput({utm_source:'facebook',utm_medium:'community',evil:'x',utm_campaign:'<script>'}),{utm_source:'facebook',utm_medium:'community'});
});
test('invalid input is rejected with the failing field, before any storage access',async()=>{
 const res=await neara(post('/api/neara/waitlist',{...wait,hardware:'gold'}));
 assert.equal(res.status,400);assert.equal((await res.json()).field,'hardware');
 assert.equal((await neara(post('/api/neara/signup',{...pilot,email:'bad'}))).status,400);
});
test('cross-site posts are refused and bots in the honeypot are dropped silently',async()=>{
 assert.equal((await neara(post('/api/neara/waitlist',wait,'https://evil.example'))).status,403);
 assert.equal((await neara(post('/api/neara/signup',{...pilot,website:'http://spam'}))).status,201);
});
test('listing and deleting entries require the admin session',async()=>{
 assert.equal((await neara(new Request('https://example.com/api/neara/signups'))).status,401);
 assert.equal((await neara(post('/api/neara/delete',{key:'waitlist/x'}))).status,401);
});

import {surveyInput,SURVEY} from '../server/survey-schema.mjs';
test('survey: only consent and the 65+ question are required; unknown options are rejected',()=>{
 assert.deepEqual(surveyInput({consent:true,answers:{elder65:'yes'}}),{elder65:'yes'});
 const full=surveyInput({consent:true,answers:{elder65:'no',features:['fall','alert','fall'],hardware:'kit',comment:'  很好  ',extra:'x'}});
 assert.deepEqual(full,{elder65:'no',features:['fall','alert'],hardware:'kit',comment:'很好'});
 assert.throws(()=>surveyInput({consent:false,answers:{elder65:'yes'}}),e=>e.field==='consent');
 assert.throws(()=>surveyInput({consent:true,answers:{}}),e=>e.field==='elder65');
 assert.throws(()=>surveyInput({consent:true,answers:{elder65:'yes',hardware:'gold'}}),e=>e.field==='hardware');
 assert.throws(()=>surveyInput({consent:true,answers:{elder65:'yes',features:'fall'}}),e=>e.field==='features');
 assert.equal(SURVEY.filter(q=>q.type==='text').length,1);
});
test('survey endpoint rejects bad answers before storage and cross-site posts',async()=>{
 const r=await neara(post('/api/neara/survey',{consent:true,answers:{elder65:'maybe'}}));
 assert.equal(r.status,400);assert.equal((await r.json()).field,'elder65');
 assert.equal((await neara(post('/api/neara/survey',{consent:true,answers:{elder65:'yes'}},'https://evil.example'))).status,403);
});
