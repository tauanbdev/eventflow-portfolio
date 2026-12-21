export const $=id=>document.getElementById(id);
export function node(tag,text='',cls=''){let e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;}
export function btn(text,handler,cls='secondary'){let e=node('button',text,cls);e.type='button';e.addEventListener('click',()=>run(e,handler));return e;}
export async function run(control,fn,err=e=>alert(e.message)){if(control.disabled)return;control.disabled=true;try{await fn();}catch(e){err(e);}finally{control.disabled=false;}}
export const stateName=s=>({pendente:'Pending',confirmado:'Attending',recusado:'Declined',informado:'Reported',recebido:'Received',cancelado:'Cancelled'})[s]||s;
export const status=s=>node('span',stateName(s),'pill '+s);
