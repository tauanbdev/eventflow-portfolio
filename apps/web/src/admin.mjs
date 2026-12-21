import {$,node,btn,run,status,stateName} from './ui.mjs';
import {catalog,money,donor,totals,normalize} from './domain.mjs';
import {repository} from './repository.mjs';
import {responsePercentages} from './presentation.mjs';
const repo=await repository();let stop=null,snapshot={groups:[],gifts:[],history:[]};
$('mode').textContent=repo.mode==='demo'?'Demo workspace · local synthetic data':'Cloud workspace · authenticated operations';
$('demoLogin').hidden=repo.mode!=='demo';$('loginForm').hidden=repo.mode==='demo';$('reset').hidden=repo.mode!=='demo';
const err=e=>$('status').textContent=e.message;
async function login(email,password){await repo.login(email,password);$('login').hidden=true;$('dashboard').hidden=false;$('logout').hidden=false;stop=repo.subscribe(s=>{snapshot=s;render();},err);}
$('demoLogin').onclick=()=>run($('demoLogin'),()=>login(),err);
$('loginForm').onsubmit=e=>{e.preventDefault();run(e.submitter,async()=>{try{await login($('email').value,$('password').value);}finally{$('password').value='';}},err);};
$('logout').onclick=()=>run($('logout'),async()=>{stop?.();stop=null;await repo.logout();$('dashboard').hidden=true;$('logout').hidden=true;$('login').hidden=false;},err);
$('filter').oninput=()=>render();
$('attendanceFilter').onchange=()=>render();
$('addGroup').onsubmit=e=>{e.preventDefault();run(e.submitter,async()=>{await repo.addGroup($('groupName').value,$('groupMembers').value.split('\n').filter(n=>n.trim()));e.target.reset();$('status').textContent='Invitation created.';},err);};
$('reset').onclick=()=>run($('reset'),async()=>{if(prompt('Clear demo responses and gifts while keeping guests? Type RESET.')!=='RESET')return;await repo.resetDemo();$('status').textContent='Demo reset.';},err);
function render(){
 const {groups,gifts,history}=snapshot,t=totals(groups,gifts);
 $('metrics').replaceChildren(...[['Guests',t.guests],['Attending',t.yes],['Pending RSVP',t.pending],['Received',money(t.received)],['Declined',t.no],['Gift intents',gifts.length],['Awaiting reconciliation',money(t.expected)],['Families',groups.length]].map(([k,v])=>{let e=node('div','','metric');e.append(node('span',k),node('b',String(v)));return e;}));
 const percentages=responsePercentages(t);$('responseRate').textContent=(t.guests?Math.round((t.yes+t.no)*100/t.guests):0)+'% answered';
 $('attendanceBar').replaceChildren(...percentages.map((percent,i)=>{const segment=node('div','','segment segment-'+i);segment.style.width=percent+'%';return segment;}));
 $('attendanceLabels').replaceChildren(...[['Attending',t.yes],['Declined',t.no],['Pending',t.pending]].map(([label,value],i)=>{const el=node('span','','legend legend-'+i);el.append(node('i'),node('b',String(value)),node('span',label));return el;}));
 $('guests').replaceChildren();let filter=normalize($('filter').value),attendance=$('attendanceFilter').value;
 for(const g of groups)g.nomes.forEach((n,i)=>{if(!normalize(n+' '+g.nome).includes(filter)||(attendance&&g.respostas[i]!==attendance))return;let tr=node('tr'),name=node('td');name.append(node('strong',n),node('div',g.nome,'muted'));let st=node('td');st.append(status(g.respostas[i]));let link=node('td');const u=new URL('./index.html',location.href);u.hash='invite='+g.codigo;let a=node('a','Open ↗','secondary');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';link.append(a,btn('Copy',async()=>navigator.clipboard.writeText(u.href)));tr.append(name,st,link);$('guests').append(tr);});
 $('giftRows').replaceChildren();if(!gifts.length)$('giftRows').append(node('p','No gifts yet. Open a guest invitation to start.'));
 for(const g of gifts){let row=node('article','','giftrow'),detail=node('div'),actions=node('div','','actions');detail.append(node('strong',donor(g)+' · '+(catalog.find(x=>x.id===g.presenteId)?.name||'Gift')),node('p',money(g.status==='recebido'?g.recebidoCentavos:g.valorCentavos)),status(g.status));
 if(['pendente','informado'].includes(g.status))actions.append(btn('Confirm received',async()=>{let raw=prompt('Enter the ACTUAL amount received in BRL. Check bank statement first.',(g.valorCentavos/100).toFixed(2));if(raw===null)return;if(!/^\d+(?:[.,]\d{1,2})?$/.test(raw.trim()))throw Error('Invalid amount.');await repo.changeGift(g.id,'recebido',Math.round(Number(raw.replace(',','.'))*100));},'primary'));
 if(!['recebido','cancelado'].includes(g.status))actions.append(btn('Cancel record',async()=>{if(confirm('Cancel this intent? No bank refund is performed.'))await repo.changeGift(g.id,'cancelado',0);},'danger'));
 if(['recebido','cancelado'].includes(g.status))actions.append(btn('Reopen',async()=>{if(confirm('Reopen this record?'))await repo.changeGift(g.id,'pendente',0);}));
 row.append(detail,actions);$('giftRows').append(row);}
 $('audit').replaceChildren();if(!history.length)$('audit').append(node('p','No transitions yet.'));
 for(const h of [...history].sort((a,b)=>String(b.criadoEm?.seconds||b.criadoEm).localeCompare(String(a.criadoEm?.seconds||a.criadoEm))).slice(0,20))$('audit').append(node('p',stateName(h.statusAnterior)+' → '+stateName(h.acao)+' · '+money(h.valorNovo||0)+' · ref '+h.giftId.slice(-10)));
}
