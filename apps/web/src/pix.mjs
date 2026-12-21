import {QRLocal} from './qr-vendor.mjs';
export function crc16(s){let c=0xffff;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=(c&0x8000)?((c<<1)^0x1021)&0xffff:(c<<1)&0xffff;}return c.toString(16).toUpperCase().padStart(4,'0');}
export function pixPayload(cfg,cents,txid){
 if(!cfg.key||!cfg.recipient||!cfg.city)throw Error('Pix is not configured. No payment is possible.');
 if(!Number.isSafeInteger(cents)||cents<=0||!/^[A-Za-z0-9]{1,25}$/.test(txid))throw Error('Invalid payment reference.');
 const ascii=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\x20-\x7e]/g,'').toUpperCase();
 const tlv=(id,v)=>{if(!/^[\x20-\x7e]*$/.test(v)||v.length>99)throw Error('Invalid Pix field.');return id+String(v.length).padStart(2,'0')+v;};
 const base=tlv('00','01')+tlv('26',tlv('00','br.gov.bcb.pix')+tlv('01',cfg.key))+tlv('52','0000')+tlv('53','986')+tlv('54',(cents/100).toFixed(2))+tlv('58','BR')+tlv('59',ascii(cfg.recipient).slice(0,25))+tlv('60',ascii(cfg.city).slice(0,15))+tlv('62',tlv('05',txid))+'6304';
 return base+crc16(base);
}
export function drawQR(payload,canvas){const qr=new QRLocal(0,1);qr.addData(payload);qr.make();const n=qr.getModuleCount(),scale=5;canvas.width=canvas.height=(n+8)*scale;const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle='#111';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))c.fillRect((x+4)*scale,(y+4)*scale,scale,scale);}
