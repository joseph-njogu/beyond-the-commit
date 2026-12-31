import fs from 'node:fs/promises';
import {makeSnapshot,seedSQL} from './snapshot.mjs';
const root = new URL('../', import.meta.url);
const read = p => fs.readFile(new URL(p, root), 'utf8');
const archive = JSON.parse(await read('data/archive.json'));
const {bytes,proof}=makeSnapshot(archive);
const files = ['index.html','styles.css','app.js'];
let publicApiOrigin='';
if(process.env.BTC_API_ORIGIN){
 const u=new URL(process.env.BTC_API_ORIGIN);
 if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('BTC_API_ORIGIN must be an HTTPS origin with no path, credentials, query or fragment');
 publicApiOrigin=u.origin;
}
const assets = Object.fromEntries(await Promise.all(files.map(async file=>['/'+file,await read('public/'+file)])));
assets['/archive-data.js'] = 'const ARCHIVE_ENTRIES = '+JSON.stringify(archive)+';\nconst ARCHIVE_PROOF = '+JSON.stringify(proof)+';\nconst BTC_API_ORIGIN = '+JSON.stringify(publicApiOrigin)+';\n';
assets['/archive-snapshot.json'] = bytes;
assets['/archive-proof.json'] = JSON.stringify(proof,null,2)+'\n';
assets['/snowflake-seed.sql'] = seedSQL(archive,proof);
await fs.rm(new URL('dist/',root), {recursive:true,force:true});
await fs.mkdir(new URL('dist/static/',root),{recursive:true});
for(const [url,text] of Object.entries(assets)) await fs.writeFile(new URL('dist/static'+url,root),text);
await fs.mkdir(new URL('dist/server/',root),{recursive:true});
await fs.writeFile(new URL('dist/server/index.js',root),'const ARCHIVE = '+JSON.stringify(archive)+';\nconst ARCHIVE_PROOF = '+JSON.stringify(proof)+';\nconst ASSETS = '+JSON.stringify(assets)+';\n'+await read('worker/integrations.js')+'\n'+await read('worker/index.js'));
await fs.writeFile(new URL('dist/server/production.js',root),await read('worker/production.js'));
try {
 const manifest=await read('.openai/hosting.json');
 await fs.mkdir(new URL('dist/.openai/',root),{recursive:true});
 await fs.writeFile(new URL('dist/.openai/hosting.json',root),manifest);
} catch(e) { if(e.code!=='ENOENT') throw e; }
console.log('Built static archive and self-contained Cloudflare Worker ('+archive.length+' entries).');
