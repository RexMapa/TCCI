import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler, validate, saveInquiry } from '../lib/inquiries.js';

const valid = { first_name: 'Test Person', email_address: 'test@example.com', destination: 'Canada' };
async function call(body = valid, overrides = {}, options = {}) {
  const res = { headers: {}, statusCode: 200, setHeader(k,v) { this.headers[k]=v; },
    status(code) { this.statusCode=code; return this; }, json(body) { this.body=body; return this; }, end() {} };
  let saved;
  const handler = createHandler({ databaseUrl: () => 'test-connection',
    save: async data => { saved=data; return true; }, ...options });
  await handler({ method:'POST', headers:{'content-type':'application/json',host:'example.com'}, body, ...overrides },res);
  return { res, saved };
}
test('saves all assessment fields, trims name and normalizes email', async () => {
  const {res,saved}=await call({...valid, first_name:' Test Person ',email_address:'TEST@EXAMPLE.COM',client_education:'Degree'});
  assert.equal(res.statusCode,201); assert.equal(saved.destination,'Canada');
  assert.equal(saved.first_name,'Test Person'); assert.equal(saved.email_address,'test@example.com');
  assert.equal(saved.client_education,'Degree');
});
test('rejects missing/invalid values, objects and oversized fields', async () => {
  for (const body of [null,[],{}, {...valid,email_address:'invalid'}, {...valid, first_name:{}},
    {...valid,phone_number:'x'.repeat(41)}, {...valid,first_name:'bad\nname'}, {...valid,request_id:'bad'}]) {
    const {res,saved}=await call(body); assert.equal(res.statusCode,400); assert.equal(saved,undefined);
  }
});
test('does not report success without configuration or after a database failure', async () => {
  assert.equal((await call(valid,{}, {databaseUrl:()=>undefined})).res.statusCode,503);
  assert.equal((await call(valid,{}, {save:async()=>{throw new Error('private database details');}})).res.statusCode,503);
});
test('rejects GET, cross-origin posts, malformed JSON and oversized bodies',async()=>{
  assert.equal((await call(valid,{method:'GET'})).res.statusCode,405);
  assert.equal((await call(valid,{headers:{'content-type':'application/json',host:'example.com',origin:'https://evil.test'}})).res.statusCode,403);
  assert.equal((await call('{')).res.statusCode,400);
  assert.equal((await call('x'.repeat(17000))).res.statusCode,413);
});
test('spam and rate limits do not return success',async()=>{
  assert.equal((await call({...valid,website:'spam'})).res.statusCode,400);
  const {res}=await call(valid,{}, {save:async()=>false});
  assert.equal(res.statusCode,429); assert.equal(res.headers['Retry-After'],'600');
});
test('non-JavaScript form submissions redirect only after saving',async()=>{
  const {res,saved}=await call(new URLSearchParams(valid).toString(),{headers:{'content-type':'application/x-www-form-urlencoded',host:'example.com'}});
  assert.equal(res.statusCode,303); assert.equal(res.headers.Location,'/success'); assert.equal(saved.first_name,valid.first_name);
});
test('preserves retry UUID and passes SQL input as parameters',async()=>{
  const id='ea100d64-d15d-4492-a18d-bccfe05d75e0';
  const data=validate({...valid,first_name:"O'Brien; DROP TABLE inquiries;--",request_id:id});
  assert.equal(data.id,id);
  let query,params;
  await saveInquiry(async(strings,...values)=>{query=strings.join('?');params=values;return [{attempts:1}];},data,'hash');
  assert.ok(!query.includes(data.first_name)); assert.ok(params.includes(data.first_name));
  assert.match(query,/ON CONFLICT \(id\) DO NOTHING/);
});
