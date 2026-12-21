import {readFile,mkdir,cp,writeFile,rm} from 'node:fs/promises';
import {resolve} from 'node:path';
let env={};
try{env=Object.fromEntries((await readFile('.env','utf8')).split(/\r?\n/).filter(l=>l.trim()&&!l.startsWith('#')&&l.includes('=')).map(l=>{const i=l.indexOf('=');return [l.slice(0,i).trim(),l.slice(i+1).trim()];}));}catch(e){if(e.code!=='ENOENT')throw e;}
const get=k=>process.env[k]??env[k]??'';
let mode=get('APP_MODE')||'demo';if(!['demo','firebase'].includes(mode))throw Error('APP_MODE must be demo or firebase');
const firebase={apiKey:get('FIREBASE_API_KEY'),authDomain:get('FIREBASE_AUTH_DOMAIN'),projectId:get('FIREBASE_PROJECT_ID'),appId:get('FIREBASE_APP_ID')};
let pix={key:get('PIX_KEY'),recipient:get('PIX_RECIPIENT'),city:get('PIX_CITY')};
if(mode==='firebase'&&Object.values(firebase).some(v=>!v))throw Error('Configure the four Firebase fields in .env.');
if(mode==='demo'){pix={key:'',recipient:'',city:''};for(const k of Object.keys(firebase))firebase[k]='';}
await rm('dist',{recursive:true,force:true});await mkdir('dist',{recursive:true});await cp('apps/web','dist',{recursive:true});
await writeFile('dist/src/runtime-config.mjs','export const config = '+JSON.stringify({mode,firebase,pix},null,2)+';\n');
console.log('Built '+mode+' in '+resolve('dist'));
