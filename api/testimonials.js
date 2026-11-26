import { database,failure,HttpError } from '../lib/admin.js';
export function createTestimonialsHandler(getSql=database) { return async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  try {
    if(req.method!=='GET') { res.setHeader('Allow','GET'); throw new HttpError(405,'Method not allowed.'); }
    const sql=getSql();
    const items=await sql`SELECT t.id,t.name,t.destination,t.description,t.year,u.url AS media_url,u.media_type
      FROM testimonials t LEFT JOIN testimonial_uploads u ON t.media_path=u.pathname
      WHERE t.published=true ORDER BY t.year DESC,t.created_at DESC`;
    return res.status(200).json({items});
  } catch(error) { return failure(res,error); }
}; }
export default createTestimonialsHandler();
