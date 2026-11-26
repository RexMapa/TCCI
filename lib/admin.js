import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { neon } from '@neondatabase/serverless';

export class HttpError extends Error { constructor(status, message) { super(message); this.status=status; } }
export function database() {
  if (!process.env.DATABASE_URL) throw new HttpError(503,'Database is not configured. Set DATABASE_URL and run the SQL setup.');
  return neon(process.env.DATABASE_URL);
}
export function adminPassword() {
  const password=process.env.ADMIN_PASSWORD;
  if (!password || password.length<16) throw new HttpError(503,'Set ADMIN_PASSWORD to a unique password of at least 16 characters in Vercel.');
  return password;
}
export function passwordMatches(value,password) {
  if(typeof value!=='string' || value.length>512) return false;
  return timingSafeEqual(createHash('sha256').update(value).digest(),createHash('sha256').update(password).digest());
}
export function tokenHash(token) { return createHmac('sha256',adminPassword()).update(token).digest('hex'); }
export function sessionToken(req) { return (req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith('tcci_admin='))?.slice(11) || ''; }
export function requireOrigin(req) {
  let origin;
  try { origin=new URL(req.headers.origin); } catch { throw new HttpError(403,'This request must come from the admin page.'); }
  if(origin.host!==req.headers.host || !['http:','https:'].includes(origin.protocol)) throw new HttpError(403,'Invalid request origin.');
}
export function readBody(req) {
  if(!(req.headers['content-type']||'').startsWith('application/json')) throw new HttpError(415,'JSON is required.');
  let body=req.body;
  if(Number(req.headers['content-length'])>32768) throw new HttpError(413,'Request is too large.');
  try {
    if(typeof body==='string' || Buffer.isBuffer(body)) body=JSON.parse(body.toString());
    if(!body || typeof body!=='object' || Array.isArray(body)) throw new Error();
    if(Buffer.byteLength(JSON.stringify(body))>32768) throw new HttpError(413,'Request is too large.');
    return body;
  } catch(error) { if(error instanceof HttpError) throw error; throw new HttpError(400,'Invalid JSON.'); }
}
export async function requireAdmin(req,sql) {
  const token=sessionToken(req);
  if(!/^[a-f0-9]{64}$/.test(token)) throw new HttpError(401,'Please sign in.');
  const rows=await sql`SELECT token_hash FROM admin_sessions WHERE token_hash=${tokenHash(token)} AND expires_at>now()`;
  if(!rows.length) throw new HttpError(401,'Your session expired. Please sign in again.');
}
export function setCookie(req,res,token,age=28800) {
  const secure=process.env.VERCEL || req.headers['x-forwarded-proto']==='https';
  res.setHeader('Set-Cookie',`tcci_admin=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure?'; Secure':''}`);
}
export async function login(req,res,sql,password) {
  const configured=adminPassword();
  const ip=String(req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown');
  const key=createHmac('sha256',configured).update(ip).digest('hex');
  const rows=await sql`INSERT INTO admin_login_limits(client_hash,window_start,attempts) VALUES(${key},now(),1)
    ON CONFLICT(client_hash) DO UPDATE SET
    attempts=CASE WHEN admin_login_limits.window_start<now()-interval '15 minutes' THEN 1 ELSE LEAST(admin_login_limits.attempts+1,10000) END,
    window_start=CASE WHEN admin_login_limits.window_start<now()-interval '15 minutes' THEN now() ELSE admin_login_limits.window_start END RETURNING attempts`;
  if(rows[0].attempts>10) { res.setHeader('Retry-After','900'); throw new HttpError(429,'Too many sign-in attempts. Try again in 15 minutes.'); }
  if(!passwordMatches(password,configured)) throw new HttpError(401,'Incorrect password.');
  const token=randomBytes(32).toString('hex');
  await sql`DELETE FROM admin_sessions WHERE expires_at<now()`;
  await sql`INSERT INTO admin_sessions(token_hash,expires_at) VALUES(${tokenHash(token)},now()+interval '8 hours')`;
  setCookie(req,res,token);
}
export function validateTestimonial(body) {
  const result={};
  for(const [key,max] of Object.entries({name:120,destination:120,description:2000})) {
    if(typeof body[key]!=='string' || body[key].length>max || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(body[key])) throw new HttpError(400,`Check ${key} (maximum ${max} characters).`);
    result[key]=body[key].trim();
  }
  if(!result.name) throw new HttpError(400,'A client name is required.');
  if(!Number.isInteger(body.year) || body.year<2000 || body.year>2100) throw new HttpError(400,'Enter a year between 2000 and 2100.');
  if(typeof body.published!=='boolean') throw new HttpError(400,'Invalid publication setting.');
  if(body.media_path!==null && (typeof body.media_path!=='string' || !/^testimonials\/[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$/.test(body.media_path))) throw new HttpError(400,'Invalid uploaded media.');
  return {...result,year:body.year,published:body.published,media_path:body.media_path};
}
export function validId(id) { if(typeof id!=='string' || !/^[a-f0-9-]{36}$/.test(id)) throw new HttpError(400,'Invalid testimonial ID.'); return id; }
export function failure(res,error) {
  if(!(error instanceof HttpError)) console.error('TCCI admin request failed; check database migrations and environment configuration.');
  return res.status(error.status || 503).json({error:error instanceof HttpError ? error.message : 'Unable to complete the request. Check the database and storage setup, then retry.'});
}
