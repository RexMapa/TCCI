import { handleUpload } from '@vercel/blob/client';
import { database,requireOrigin,readBody,requireAdmin,HttpError,failure } from '../lib/admin.js';
export const types={jpg:'image/jpeg',png:'image/png',webp:'image/webp',mp4:'video/mp4',webm:'video/webm'};
export function createUploadHandler(getSql=database,uploadHandler=handleUpload) { return async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  try {
    if(req.method!=='POST') { res.setHeader('Allow','POST'); throw new HttpError(405,'Method not allowed.'); }
    const body=readBody(req);
    if(!process.env.BLOB_READ_WRITE_TOKEN) throw new HttpError(503,'Connect a public Vercel Blob store and enable BLOB_READ_WRITE_TOKEN.');
    const result=await uploadHandler({body,request:req,
      onBeforeGenerateToken:async pathname=>{
        requireOrigin(req);
        const sql=getSql(); await requireAdmin(req,sql);
        if(!/^testimonials\/[a-f0-9-]{36}\.(jpg|png|webp|mp4|webm)$/.test(pathname)) throw new HttpError(400,'Unsupported upload filename.');
        const ext=pathname.split('.').pop();
        const mediaType=['mp4','webm'].includes(ext)?'video':'image';
        return {allowedContentTypes:[types[ext]],maximumSizeInBytes:mediaType==='video'?100*1024*1024:10*1024*1024,
          validUntil:Date.now()+60*60*1000,addRandomSuffix:false,allowOverwrite:false,
          tokenPayload:JSON.stringify({pathname,mediaType})};
      },
      // The SDK verifies the Blob callback signature before invoking this function.
      // No browser session is expected on this server-to-server callback.
      onUploadCompleted:async ({blob,tokenPayload})=>{
        const payload=JSON.parse(tokenPayload || '{}');
        if(payload.pathname!==blob.pathname || !['image','video'].includes(payload.mediaType)) throw new Error('Invalid upload callback');
        const sql=getSql();
        await sql`INSERT INTO testimonial_uploads(pathname,url,media_type) VALUES(${blob.pathname},${blob.url},${payload.mediaType}) ON CONFLICT(pathname) DO NOTHING`;
      }
    });
    return res.status(200).json(result);
  } catch(error) { return failure(res,error); }
}; }
export default createUploadHandler();
