import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import handler from '../api/inquiries.js';
import admin from '../api/admin.js';
import testimonials from '../api/testimonials.js';
import upload from '../api/upload.js';
const routes={'/api/inquiries':handler,'/api/admin':admin,'/api/testimonials':testimonials,'/api/upload':upload};
const root = resolve('public');
const mime = { '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.xml':'application/xml' };
http.createServer(async (req,res) => {
  res.status = code => { res.statusCode=code; return res; };
  res.json = body => { res.setHeader('Content-Type','application/json'); res.end(JSON.stringify(body)); };
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (routes[pathname]) {
      const chunks=[]; let length=0;
      for await (const chunk of req) {
        length += chunk.length;
        if (length > 32768) { res.status(413).json({error:'Form is too large.'}); return; }
        chunks.push(chunk);
      }
      req.body=Buffer.concat(chunks).toString();
      return await routes[pathname](req,res);
    }
    let file = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (!file.startsWith(root+sep)) { res.status(403).end(); return; }
    if (!extname(file)) file += '.html';
    const body=await readFile(file);
    res.setHeader('Content-Type',mime[extname(file).toLowerCase()] || 'application/octet-stream');
    res.end(body);
  } catch { res.status(404).end('Not found'); }
}).listen(3000, '127.0.0.1', () => console.log('TCCI: http://localhost:3000'));
