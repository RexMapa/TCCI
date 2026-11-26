import { build } from 'esbuild';
await build({entryPoints:['src/admin.js'],bundle:true,format:'esm',target:'es2022',outfile:'public/assets/js/admin.bundle.js',minify:true});
await import('./check-site.mjs');
