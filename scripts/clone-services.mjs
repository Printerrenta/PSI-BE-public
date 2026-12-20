import {readFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const services=JSON.parse(readFileSync(new URL('../services.json',import.meta.url),'utf8'));
function git(args,cwd){const r=spawnSync('git',args,{cwd,encoding:'utf8'});if(r.status!==0)throw new Error(r.stderr);return r.stdout.trim();}
for(const [name,s] of Object.entries(services)){
 if(!s.directory)continue;
 const path=resolve(root,s.directory);
 if(existsSync(path)){
  if(git(['remote','get-url','origin'],path)!==s.repository)throw new Error('Unexpected checkout '+path);
  if(git(['rev-parse','HEAD'],path)!==s.commit)
    throw new Error('Checkout differs from services.json: '+path+' (expected '+s.commit+'). No files changed.');
  console.log('Verified checkout: '+path);continue;
 }
 git(['clone',s.repository,path]);
 if(process.env.FR_SERVICE_BUNDLES){
  const bundle=resolve(process.env.FR_SERVICE_BUNDLES,'psi-'+name+'.bundle');
  if(existsSync(bundle)){
   git(['bundle','verify',bundle],path);
   git(['fetch','--no-tags',bundle,'HEAD'],path);
  }
 }
 git(['checkout','--detach',s.commit],path);
 console.log('Cloned release '+name+' at '+s.commit);
}
