export const catalog = Object.freeze([
  ['A little help',6000],['Wardrobe truce',10000],['Half the bed',15000],['Extra photo storage',20000],['Marriage survival course',25000],['Dinner without checking the price',35000],['Groceries for married life',50000],['VIP buffet access',75000],['Blessed contribution',100000],['Honeymoon investor',200000]
].map(([name,cents],i)=>Object.freeze({id:i+1,name,cents})));
export const money = c => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(c/100);
export const uuid = () => crypto.randomUUID().replaceAll('-','');
export const validCode = c => typeof c==='string' && /^[a-f0-9]{32}$/.test(c);
export const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
export const matchesName = (group,name) => { const query=normalize(name).split(/\s+/).filter(Boolean); return query.length>0 && group.nomes.some(n=>{const tokens=normalize(n).split(/\s+/);return query.every(t=>tokens.includes(t));}); };
export function validateAnswers(group,answers) {
  if(!Array.isArray(answers)||answers.length!==group.nomes.length||!answers.every(s=>['confirmado','recusado'].includes(s)))throw Error('Choose a response for every guest.');
  return answers;
}
export function newGroup(name,names) {
  name=name.trim(); names=names.map(n=>n.trim());
  if(!name||name.length>100||!names.length||names.length>50||names.some(n=>!n||n.length>100)) throw Error('Enter a group name and 1–50 guest names (max 100 characters each).');
  const codigo=uuid(), now=new Date().toISOString();
  const membros=names.map(nome=>({id:uuid(),nome,tipo:'Adulto',status:'pendente',respondidoEm:null}));
  return {id:uuid(),nome:name,nomeNormalizado:normalize(name),lado:'Ambos',observacoes:'',codigo,membros,criadoEm:now,atualizadoEm:now};
}
export const publicGroup = g => ({ids:g.membros.map(m=>m.id),nomes:g.membros.map(m=>m.nome),respostas:g.membros.map(m=>m.status),respondidoEm:null});
export function newGift(code,group,person,itemId) {
  if(!validCode(code)||!Number.isInteger(person)||person< -1||person>=group.nomes.length)throw Error('Invalid invitation or guest.');
  const item=catalog.find(x=>x.id===itemId);if(!item)throw Error('Unknown item.');
  const txid='TP'+uuid().slice(0,22);
  return {id:code+'_'+txid,codigo:code,txid,pessoa:person,membroRef:person===-1?'todos':group.ids[person],nomes:[...group.nomes],presenteId:item.id,valorCentavos:item.cents,status:'pendente'};
}
export const slotOf=g=>g.codigo+'_'+g.membroRef+'_'+g.presenteId;
export const donor=g=>g.pessoa===-1?g.nomes.join(' & '):g.nomes[g.pessoa];
export function giftChange(g,status,cents=0) {
  const allowed={pendente:['informado','recebido','cancelado'],informado:['recebido','cancelado'],recebido:['pendente'],cancelado:['pendente']};
  if(!allowed[g.status]?.includes(status))throw Error('Invalid status transition.');
  if(status==='recebido'&&(!Number.isSafeInteger(cents)||cents<=0))throw Error('Enter the actual received amount in cents.');
  return {status,recebidoCentavos:status==='recebido'?cents:0};
}
export function totals(groups,gifts) {
  const responses=groups.flatMap(g=>g.respostas);
  return {guests:responses.length,yes:responses.filter(x=>x==='confirmado').length,no:responses.filter(x=>x==='recusado').length,pending:responses.filter(x=>x==='pendente').length,received:gifts.filter(g=>g.status==='recebido').reduce((s,g)=>s+(g.recebidoCentavos||0),0),expected:gifts.filter(g=>['pendente','informado'].includes(g.status)).reduce((s,g)=>s+g.valorCentavos,0)};
}
