import { randomUUID } from 'node:crypto';
import { database,requireOrigin,readBody,requireAdmin,login,setCookie,sessionToken,tokenHash,validateTestimonial,validId,HttpError,failure } from '../lib/admin.js';

export function createAdminHandler(getSql=database) { return async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  try {
    if(!['GET','POST'].includes(req.method)) { res.setHeader('Allow','GET, POST'); throw new HttpError(405,'Method not allowed.'); }
    if(req.method==='POST') requireOrigin(req);
    const sql=getSql();
    const body=req.method==='POST' ? readBody(req) : null;
    if(body?.action==='login') { await login(req,res,sql,body.password); return res.status(200).json({ok:true}); }
    await requireAdmin(req,sql);
    if(req.method==='GET') {
      const items=await sql`SELECT t.*,u.url AS media_url,u.media_type FROM testimonials t LEFT JOIN testimonial_uploads u ON u.pathname=t.media_path ORDER BY t.year DESC,t.created_at DESC`;
      const uploads=await sql`SELECT * FROM testimonial_uploads ORDER BY created_at DESC LIMIT 100`;
      return res.status(200).json({items,uploads});
    }
    if(body.action==='logout') {
      await sql`DELETE FROM admin_sessions WHERE token_hash=${tokenHash(sessionToken(req))}`;
      setCookie(req,res,'',0); return res.status(200).json({ok:true});
    }
    if(body.action==='save') {
      const data=validateTestimonial(body);
      const id=body.id ? validId(body.id) : randomUUID();
      if(data.media_path) {
        const media=await sql`SELECT pathname FROM testimonial_uploads WHERE pathname=${data.media_path}`;
        if(!media.length) throw new HttpError(400,'The upload is not confirmed yet. Refresh the media list and try again.');
      }
      if(body.id) {
        const rows=await sql`UPDATE testimonials SET name=${data.name},destination=${data.destination},description=${data.description},year=${data.year},published=${data.published},media_path=${data.media_path},updated_at=now() WHERE id=${id}::uuid RETURNING id`;
        if(!rows.length) throw new HttpError(404,'This testimonial no longer exists.');
      } else {
        await sql`INSERT INTO testimonials(id,name,destination,description,year,published,media_path) VALUES(${id}::uuid,${data.name},${data.destination},${data.description},${data.year},${data.published},${data.media_path})`;
      }
      return res.status(200).json({ok:true,id});
    }
    if(body.action==='delete') {
      const rows=await sql`DELETE FROM testimonials WHERE id=${validId(body.id)}::uuid RETURNING id`;
      if(!rows.length) throw new HttpError(404,'This testimonial no longer exists.');
      return res.status(200).json({ok:true});
    }
    throw new HttpError(400,'Unknown action.');
  } catch(error) { return failure(res,error); }
}; }
export default createAdminHandler();
