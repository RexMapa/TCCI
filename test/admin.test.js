import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { createAdminHandler } from '../api/admin.js';
import { createTestimonialsHandler } from '../api/testimonials.js';
import { createUploadHandler } from '../api/upload.js';
import { validateTestimonial } from '../lib/admin.js';

const password='local-test-only-admin-password';
const form={name:'Test Client',destination:'Canada',description:'A client story',year:2026,published:false,media_path:null};
function request(body,cookie='',extras={}) { return {method:body?'POST':'GET',url:'/api/admin',headers:{host:'localhost:3000',origin:'http://localhost:3000','content-type':'application/json',cookie},body,socket:{remoteAddress:'127.0.0.1'},...extras}; }
async function call(handler,req){
  const res={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(c){this.statusCode=c;return this;},json(data){this.body=data;return this;}};
  await handler(req,res);return res;
}
test('admin authentication, CRUD, publication, migration safety, uploads and logout',async()=>{
  process.env.ADMIN_PASSWORD=password;process.env.BLOB_READ_WRITE_TOKEN='vercel_blob_rw_teststore_testsecret';
  const db=new PGlite();
  const sql=async(strings,...params)=>(await db.query(strings.reduce((text,part,i)=>text+(i?`$${i}`:'')+part,''),params)).rows;
  const admin=createAdminHandler(()=>sql),publicApi=createTestimonialsHandler(()=>sql);
  const schema=readFileSync(new URL('../database/admin.sql',import.meta.url),'utf8');
  try{
    await db.exec(schema);await db.exec(schema);
    assert.equal((await db.query('SELECT * FROM testimonials')).rows.length,48);
    assert.equal((await call(admin,request())).statusCode,401);
    assert.equal((await call(admin,request({action:'save',...form}))).statusCode,401);
    assert.equal((await call(admin,request({action:'login',password:'wrong'}))).statusCode,401);
    const signed=await call(admin,request({action:'login',password}));assert.equal(signed.statusCode,200);
    const cookie=signed.headers['Set-Cookie'].split(';')[0];assert.match(signed.headers['Set-Cookie'],/HttpOnly; SameSite=Strict/);
    const badOrigin=request({action:'save',...form},cookie);badOrigin.headers.origin='https://evil.example';
    assert.equal((await call(admin,badOrigin)).statusCode,403);
    const saved=await call(admin,request({action:'save',...form},cookie));assert.equal(saved.statusCode,200);const id=saved.body.id;
    let publicRows=(await call(publicApi,request())).body.items;assert.equal(publicRows.some(x=>x.id===id),false);
    assert.equal((await call(admin,request({action:'save',id,...form,published:true},cookie))).statusCode,200);
    publicRows=(await call(publicApi,request())).body.items;assert.equal(publicRows.some(x=>x.id===id),true);
    assert.equal((await call(admin,request({action:'save',id,...form,media_path:'https://evil.example/file'},cookie))).statusCode,400);

    const path='testimonials/ee718935-7cb6-49bf-b974-bcb527be8fa6.mp4';let policy;
    const tokenHandler=createUploadHandler(()=>sql,async options=>{policy=await options.onBeforeGenerateToken(path);return {clientToken:'test-token'};});
    assert.equal((await call(tokenHandler,request({type:'blob.generate-client-token'}))).statusCode,401);
    assert.equal((await call(tokenHandler,request({type:'blob.generate-client-token'},cookie))).statusCode,200);
    assert.equal(policy.maximumSizeInBytes,100*1024*1024);assert.deepEqual(policy.allowedContentTypes,['video/mp4']);assert.equal(policy.allowOverwrite,false);
    // The real SDK must reject an unsigned completion event before touching the database.
    const realUpload=createUploadHandler(()=>sql);
    const forged=await call(realUpload,request({type:'blob.upload-completed',payload:{blob:{pathname:path}}}));
    assert.notEqual(forged.statusCode,200);assert.equal((await db.query('SELECT * FROM testimonial_uploads')).rows.length,0);
    // Simulate a verified completion after the SDK signature gate.
    const completed=createUploadHandler(()=>sql,async options=>{await options.onUploadCompleted({blob:{pathname:path,url:'https://test.public.blob.vercel-storage.com/'+path},tokenPayload:policy.tokenPayload});return {ok:true};});
    assert.equal((await call(completed,request({type:'blob.upload-completed'}))).statusCode,200);
    assert.equal((await call(admin,request({action:'save',id,...form,published:true,media_path:path},cookie))).statusCode,200);
    assert.equal((await call(publicApi,request())).body.items.find(x=>x.id===id).media_type,'video');

    assert.equal((await call(admin,request({action:'delete',id},cookie))).statusCode,200);
    assert.equal((await call(publicApi,request())).body.items.some(x=>x.id===id),false);
    const original=(await db.query('SELECT id FROM testimonials LIMIT 1')).rows[0].id;
    await db.query('DELETE FROM testimonials WHERE id=$1',[original]);await db.exec(schema);
    assert.equal((await db.query('SELECT id FROM testimonials WHERE id=$1',[original])).rows.length,0);
    assert.equal((await call(admin,request({action:'logout'},cookie))).statusCode,200);
    assert.equal((await call(admin,request(undefined,cookie))).statusCode,401);
    const expired=await call(admin,request({action:'login',password}));const expiredCookie=expired.headers['Set-Cookie'].split(';')[0];
    await db.exec("UPDATE admin_sessions SET expires_at=now()-interval '1 second'");
    assert.equal((await call(admin,request(undefined,expiredCookie))).statusCode,401);
    for(let i=0;i<10;i++)await call(admin,request({action:'login',password:'bad'}));
    assert.equal((await call(admin,request({action:'login',password}))).statusCode,429);
  }finally{await db.close();delete process.env.ADMIN_PASSWORD;delete process.env.BLOB_READ_WRITE_TOKEN;}
});
test('testimonial validation preserves text without accepting unsafe media references',()=>{
  assert.equal(validateTestimonial({...form,description:'<script>alert(1)</script>'}).description,'<script>alert(1)</script>'); // Browser renders with textContent.
  for(const bad of [{...form,year:1999},{...form,name:''},{...form,published:'yes'},{...form,description:'x'.repeat(2001)},{...form,media_path:'javascript:alert(1)'}])assert.throws(()=>validateTestimonial(bad));
});
