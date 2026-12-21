import {readdir,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
async function walk(dir){let result=[];for(const e of await readdir(dir,{withFileTypes:true})){let p=dir+'/'+e.name;if(e.isDirectory())result.push(...await walk(p));else result.push(p);}return result;}
const files=(await Promise.all(['apps','tests','tools','infra','docs'].map(walk))).flat();
for(const f of files.filter(f=>f.endsWith('.mjs'))){let r=spawnSync(process.execPath,['--check',f],{stdio:'inherit'});if(r.status!==0)process.exit(1);}
for(const f of files.filter(f=>/\.(mjs|cs|json|md|html|rules|ps1)$/.test(f))){
 const s=await readFile(f,'utf8');if(/AIza[\w-]{35}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----|[a-z0-9._%+-]+@gmail\.com/i.test(s))throw Error('Potential embedded credential/personal email in '+f);
}
console.log('Syntax and basic public-source secret scan passed.');
