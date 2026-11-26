import { neon } from '@neondatabase/serverless';
import { createHandler, saveInquiry } from '../lib/inquiries.js';

export default createHandler({
  save: (data, hash, connection) => saveInquiry(neon(connection), data, hash)
});
