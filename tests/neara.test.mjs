import test from 'node:test';
import assert from 'node:assert/strict';
import {encodePassword} from '../server/auth.mjs';
import neara,{signupInput} from '../netlify/functions/neara.mjs';
process.env.ADMIN_PASSWORD_HASH=encodePassword('unit-test-password');
const post=(path,body,origin='https://example.com')=>new Request('https://example.com'+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(body)});
const good={name:'王小明',email:'Wang.Ming@gmail.com',phone:'0912-345-678',reason:'媽媽一個人住，擔心她跌倒。',lang:'zh'};

test('valid sign-ups are normalised',()=>{
 const d=signupInput(good);
 assert.equal(d.email,'wang.ming@gmail.com');assert.equal(d.name,'王小明');assert.equal(d.lang,'zh');
 assert.equal(signupInput({...good,name:'尤瑪·達陸',lang:'xx'}).lang,'en');
});
test('each field is validated',()=>{
 for(const [field,value] of [['name','Ming'],['name','王'],['email','a@yahoo.com'],['email','x@gmail.com.evil.io'],['phone','12'],['phone','0912<script>'],['reason','hi']])
  assert.throws(()=>signupInput({...good,[field]:value}),e=>e.field===field,`${field}=${value}`);
});
test('invalid input is rejected with the failing field, before any storage access',async()=>{
 const res=await neara(post('/api/neara/signup',{...good,email:'someone@hotmail.com'}));
 assert.equal(res.status,400);assert.equal((await res.json()).field,'email');
});
test('cross-site posts are refused and bots in the honeypot are dropped silently',async()=>{
 assert.equal((await neara(post('/api/neara/signup',good,'https://evil.example'))).status,403);
 assert.equal((await neara(post('/api/neara/signup',{...good,website:'http://spam'}))).status,201);
});
test('listing and deleting sign-ups require the admin session',async()=>{
 assert.equal((await neara(new Request('https://example.com/api/neara/signups'))).status,401);
 assert.equal((await neara(post('/api/neara/delete',{key:'signups/x'}))).status,401);
});
