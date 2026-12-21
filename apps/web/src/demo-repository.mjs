import {newGroup,publicGroup,newGift,slotOf,validateAnswers,giftChange} from './domain.mjs';
export const SAMPLE_CODE='00000000000000000000000000000001';
const KEY='eventflow-demo-v1';
export function initialState(){
 const group=newGroup('Fern family',['Alex Fern','Jamie Fern']);group.codigo=SAMPLE_CODE;
 const second=newGroup('Morgan family',['Casey Morgan']);second.codigo='00000000000000000000000000000002';
 return {groups:[group,second],rsvp:{[group.codigo]:publicGroup(group),[second.codigo]:publicGroup(second)},gifts:[],locks:{},history:[]};
}
// Local-only demonstration: deliberately not a security boundary.
export function demoRepository(storage=localStorage,events=globalThis){
 let listeners=new Set();
 function read(){let raw=storage.getItem(KEY);if(!raw){raw=JSON.stringify(initialState());storage.setItem(KEY,raw);}return JSON.parse(raw);}
 function write(s){storage.setItem(KEY,JSON.stringify(s));for(const f of listeners)f();}
 const now=()=>new Date().toISOString();
 const update=fn=>{let s=read(),res=fn(s);write(s);return res;};
 events.addEventListener?.('storage',e=>{if(e.key===KEY)for(const f of listeners)f();});
 return {
  mode:'demo',
  async login(){return {email:'demo@example.invalid'};},async logout(){},
  async group(code){return read().rsvp[code]||null;},
  async respond(code,answers){return update(s=>{const g=s.rsvp[code];if(!g)throw Error('Unknown invitation.');g.respostas=validateAnswers(g,answers);g.respondidoEm=now();});},
  async createGift(code,person,item){return update(s=>{const group=s.rsvp[code];if(!group)throw Error('Unknown invitation.');const g=newGift(code,group,person,item);const old=s.gifts.find(x=>x.id===s.locks[slotOf(g)]);if(old&&['pendente','informado'].includes(old.status))return old;g.criadoEm=now();s.gifts.push(g);s.locks[slotOf(g)]=g.id;return g;});},
  async inform(id){return update(s=>{const g=s.gifts.find(g=>g.id===id);if(!g)throw Error('Unknown gift.');if(g.status==='pendente'){g.status='informado';g.informadoEm=now();}else if(!['informado','recebido'].includes(g.status))throw Error('Gift is closed.');});},
  async addGroup(name,names){return update(s=>{let g=newGroup(name,names);s.groups.push(g);s.rsvp[g.codigo]=publicGroup(g);return g;});},
  subscribe(fn){const publish=()=>{const s=read();fn({groups:s.groups.map(g=>({...g,...s.rsvp[g.codigo]})),gifts:s.gifts,history:s.history});};listeners.add(publish);publish();return()=>listeners.delete(publish);},
  async changeGift(id,status,cents){return update(s=>{let g=s.gifts.find(x=>x.id===id);if(!g)throw Error('Unknown gift.');const old=g.status;if(status==='pendente'&&s.locks[slotOf(g)]!==id)throw Error('A newer order exists.');Object.assign(g,giftChange(g,status,cents),{alteradoEm:now()});s.history.unshift({giftId:id,acao:status,statusAnterior:old,valorNovo:g.recebidoCentavos,criadoEm:now()});});},
  async resetDemo(){return update(s=>{for(const g of Object.values(s.rsvp)){g.respostas=g.nomes.map(()=> 'pendente');g.respondidoEm=null;}s.gifts=[];s.locks={};s.history=[];});}
 };
}
