import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { validate, saveInquiry } from '../lib/inquiries.js';

test('PostgreSQL schema, persistence, duplicate retries, rate limit and window reset', async () => {
  const db = new PGlite();
  try {
    const schema = readFileSync(new URL('../database/schema.sql',import.meta.url),'utf8');
    await db.exec(schema);
    await db.exec(schema); // Re-running setup must preserve records and remain valid.
    const sql = async (strings,...params) => {
      const query=strings.reduce((text,part,i)=>text+(i?`$${i}`:'')+part,'');
      return (await db.query(query,params)).rows;
    };
    const data=validate({first_name:"O'Brien",email_address:'test@example.com',destination:'Canada'});
    assert.equal(await saveInquiry(sql,data,'test-client'),true);
    assert.equal(await saveInquiry(sql,data,'test-client'),true);
    let rows=(await db.query('SELECT * FROM inquiries')).rows;
    assert.equal(rows.length,1); assert.equal(rows[0].destination,'Canada'); assert.equal(rows[0].first_name,"O'Brien");
    for(let i=0;i<3;i++) assert.equal(await saveInquiry(sql,validate({first_name:'Test',email_address:'test@example.com'}),'test-client'),true);
    assert.equal(await saveInquiry(sql,validate({first_name:'Blocked',email_address:'test@example.com'}),'test-client'),false);
    assert.equal((await db.query('SELECT * FROM inquiries')).rows.length,4);
    await db.exec("UPDATE inquiry_rate_limits SET window_start = now() - interval '11 minutes'");
    assert.equal(await saveInquiry(sql,validate({first_name:'Allowed',email_address:'test@example.com'}),'test-client'),true);
    assert.equal((await db.query('SELECT * FROM inquiries')).rows.length,5);
  } finally { await db.close(); }
});
