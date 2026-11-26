import { createHmac, randomUUID } from 'node:crypto';

const limits = { first_name: 120, email_address: 254, phone_number: 40,
  destination: 100, client_nationality: 100, client_education: 200,
  client_occupation: 200, source_page: 200 };

export function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid form data.');
  const data = {};
  for (const [key, max] of Object.entries(limits)) {
    const value = body[key] ?? '';
    if (typeof value !== 'string' || value.length > max || /[\x00-\x1f\x7f]/.test(value)) {
      throw new Error(`Please check ${key.replaceAll('_', ' ')} (maximum ${max} characters).`);
    }
    data[key] = value.trim();
  }
  if (!data.first_name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email_address)) {
    throw new Error('Please enter your name and a valid email address.');
  }
  if (data.source_page && !/^\/[a-zA-Z0-9/_.-]*$/.test(data.source_page)) throw new Error('Invalid source page.');
  data.source_page ||= '/';
  data.email_address = data.email_address.toLowerCase();
  if (body.request_id && (typeof body.request_id !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.request_id))) {
    throw new Error('Invalid request identifier. Please reload the page.');
  }
  data.id = body.request_id || randomUUID();
  return data;
}

// All interpolations are bound SQL parameters by the Neon tagged-template driver.
// One statement atomically enforces the per-client limit before saving the inquiry.
export async function saveInquiry(sql, data, clientHash) {
  const rows = await sql`
    WITH rate AS (
      INSERT INTO public.inquiry_rate_limits (client_hash, window_start, attempts)
      VALUES (${clientHash}, now(), 1)
      ON CONFLICT (client_hash) DO UPDATE SET
        window_start = CASE WHEN inquiry_rate_limits.window_start <= now() - interval '10 minutes'
          THEN now() ELSE inquiry_rate_limits.window_start END,
        attempts = CASE WHEN inquiry_rate_limits.window_start <= now() - interval '10 minutes'
          THEN 1 ELSE LEAST(inquiry_rate_limits.attempts + 1, 1000000) END
      RETURNING attempts
    ), saved AS (
      INSERT INTO public.inquiries (id, first_name, email_address, phone_number, destination,
        client_nationality, client_education, client_occupation, source_page)
      SELECT ${data.id}::uuid, ${data.first_name}, ${data.email_address}, ${data.phone_number},
        ${data.destination}, ${data.client_nationality}, ${data.client_education},
        ${data.client_occupation}, ${data.source_page}
      FROM rate WHERE attempts <= 5
      ON CONFLICT (id) DO NOTHING
      RETURNING id
    )
    SELECT attempts FROM rate
  `;
  return rows[0].attempts <= 5;
}

export function createHandler({ save, databaseUrl = () => process.env.DATABASE_URL }) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    const json = (status, body) => res.status(status).json(body);
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return json(405, { error: 'Use POST to submit an inquiry.' });
    }
    const type = (req.headers['content-type'] || '').split(';')[0].trim();
    if (!['application/json', 'application/x-www-form-urlencoded'].includes(type)) {
      return json(415, { error: 'Unsupported form format.' });
    }
    // Browser requests must come from this deployment. No CORS access is granted.
    if (req.headers.origin) {
      try {
        if (new URL(req.headers.origin).host !== req.headers.host) return json(403, { error: 'Invalid request origin.' });
      } catch { return json(403, { error: 'Invalid request origin.' }); }
    }
    if (Number(req.headers['content-length']) > 16384) return json(413, { error: 'Form is too large.' });
    let body = req.body;
    try {
      if (typeof body === 'string' || Buffer.isBuffer(body)) {
        if (Buffer.byteLength(body) > 16384) return json(413, { error: 'Form is too large.' });
        body = type === 'application/json' ? JSON.parse(body.toString()) : Object.fromEntries(new URLSearchParams(body.toString()));
      }
      if (Buffer.byteLength(JSON.stringify(body) || '') > 16384) return json(413, { error: 'Form is too large.' });
    } catch { return json(400, { error: 'Invalid form data.' }); }
    if (body?.website) return json(400, { error: 'Unable to accept this submission.' });
    let data;
    try { data = validate(body); } catch (error) { return json(400, { error: error.message }); }
    const connection = databaseUrl();
    if (!connection) return json(503, { error: 'The contact form is temporarily unavailable. Please contact us by phone or WhatsApp.' });
    try {
      const ip = req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
      const hash = createHmac('sha256', connection).update(String(ip)).digest('hex');
      const saved = await save(data, hash, connection);
      if (!saved) {
        res.setHeader('Retry-After', '600');
        return json(429, { error: 'Too many submissions. Please try again in 10 minutes.' });
      }
      if (type === 'application/x-www-form-urlencoded') {
        res.statusCode = 303;
        res.setHeader('Location', '/success');
        return res.end();
      }
      return json(201, { ok: true });
    } catch {
      // Do not log personal form fields or database credentials.
      console.error('Inquiry database write failed. Check DATABASE_URL and database/schema.sql.');
      return json(503, { error: 'Your inquiry could not be saved. Please try again, or contact us by phone or WhatsApp.' });
    }
  };
}
