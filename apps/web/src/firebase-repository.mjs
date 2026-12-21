import {newGroup,publicGroup,newGift,slotOf,validateAnswers,giftChange,uuid} from './domain.mjs';
export async function firebaseRepository(config) {
 const base='https://www.gstatic.com/firebasejs/13.5.1/';
 const [app,a,f]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
 const firebase=app.initializeApp(config),auth=a.getAuth(firebase),db=f.getFirestore(firebase);
 await a.setPersistence(auth,a.inMemoryPersistence);
 const ref=(c,id)=>f.doc(db,c,id);
 const doc=async(c,id)=>{const s=await f.getDocFromServer(ref(c,id));return s.exists()?{id:s.id,...s.data()}:null;};
 async function admin(){if(!auth.currentUser)throw Error('Sign in first.');const d=await doc('administradores',auth.currentUser.uid);if(!d?.ativo)throw Error('Administrator access required.');}
 return {
  mode:'firebase',
  async login(email,password){try{let r=await a.signInWithEmailAndPassword(auth,email,password);await admin();return r.user;}catch(e){await a.signOut(auth);throw e;}},
  async logout(){await a.signOut(auth);},
  async group(code){return doc('rsvp',code);},
  async respond(code,answers){await f.runTransaction(db,async t=>{const r=ref('rsvp',code),s=await t.get(r);if(!s.exists())throw Error('Invitation not found.');t.update(r,{respostas:validateAnswers(s.data(),answers),respondidoEm:f.serverTimestamp()});});},
  async createGift(code,person,item){let group=await doc('rsvp',code);if(!group)throw Error('Invitation not found.');const g=newGift(code,group,person,item),{id,...data}=g;
   return f.runTransaction(db,async t=>{const lock=ref('presenteLocks',slotOf(g)),l=await t.get(lock);if(l.exists()){let old=await t.get(ref('presentes',l.data().giftId));if(old.exists()&&['pendente','informado'].includes(old.data().status))return {id:old.id,...old.data()};}
    t.set(ref('presentes',id),{...data,criadoEm:f.serverTimestamp()});t.set(lock,{codigo:code,membroRef:g.membroRef,presenteId:item,giftId:id,atualizadoEm:f.serverTimestamp()});return g;});},
  async inform(id){const r=ref('presentes',id);await f.runTransaction(db,async t=>{const s=await t.get(r);if(!s.exists())throw Error('Gift not found.');if(s.data().status==='pendente')t.update(r,{status:'informado',informadoEm:f.serverTimestamp()});else if(!['informado','recebido'].includes(s.data().status))throw Error('Gift closed.');});},
  async addGroup(name,names){await admin();const g=newGroup(name,names),{id,...data}=g;let b=f.writeBatch(db);b.set(ref('convites',id),data);b.set(ref('rsvp',g.codigo),publicGroup(g));await b.commit();return g;},
  subscribe(fn,onError){let cache={}, collections=['convites','rsvp','presentes','historicoPresentes'];let stops=collections.map(c=>f.onSnapshot(f.collection(db,c),s=>{cache[c]=s.docs.map(d=>({id:d.id,...d.data()}));if(collections.every(k=>k in cache)){let byCode=new Map(cache.rsvp.map(x=>[x.id,x]));fn({groups:cache.convites.map(g=>({...g,...(byCode.get(g.codigo)||publicGroup(g)),id:g.id})),gifts:cache.presentes,history:cache.historicoPresentes});}},onError));return()=>stops.forEach(s=>s());},
  async changeGift(id,status,cents){await admin();await f.runTransaction(db,async t=>{let r=ref('presentes',id),s=await t.get(r);if(!s.exists())throw Error('Gift not found.');const g=s.data(),change=giftChange(g,status,cents),uid=auth.currentUser.uid;
    if(status==='pendente'){let l=await t.get(ref('presenteLocks',slotOf(g)));if(l.exists()&&l.data().giftId!==id)throw Error('A newer order exists.');}
    t.update(r,{...change,confirmadoEm:status==='recebido'?f.serverTimestamp():null,alteradoEm:f.serverTimestamp(),alteradoPor:uid});
    t.set(ref('historicoPresentes',uuid()),{giftId:id,acao:status,statusAnterior:g.status,valorAnterior:g.recebidoCentavos||0,valorNovo:change.recebidoCentavos,criadoEm:f.serverTimestamp(),criadoPor:uid});});},
  async resetDemo(){throw Error('Bulk reset is disabled in cloud mode.');}
 };
}
