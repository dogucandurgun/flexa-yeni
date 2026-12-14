// Empty cabins opened from the FLEXA site (Kabinler page) with ?kabin=<id>. Ids match site-yeni/src/i18n/kabinler.ts.
const m=(id,size,x,z,o={})=>({id,kind:'module',size,x,z,level:0,rotation:0,floor:'oak',walls:{front:{type:'glass'},back:{type:'glass'},left:{type:'glass'},right:{type:'glass'}},...o});
const cati=(id,size,x,z,o={})=>m(id,size,x,z,{level:1,floor:'oak',walls:Object.fromEntries(['front','back','left','right'].map(f=>[f,{type:'railing'}])),...(o.open?{}:{pergola:true}),...o});
const st=(id,x,z,rotation)=>({id,kind:'stairs',size:480,x,z,level:0,rotation});
const d=(hostId,doorType,offset=0)=>({id:hostId+'-door',kind:'door',hostId,face:'front',doorType,offset,hinge:'right',size:480,x:0,z:0,level:0,rotation:0});
export const CABINS={
 '240':{name:'FLEXA 240',items:()=>[m('c1',240,0,0)]},
 '480':{name:'FLEXA 480',items:()=>[m('c1',480,0,0),d('c1','slide2')]},
 '600':{name:'FLEXA 600',items:()=>[m('c1',600,0,0),d('c1','slide')]},
 'yan-yana':{name:'Yan yana kurulum',items:()=>[m('c1',480,0,120),m('c2',480,0,-120),d('c1','slide2')]},
 'avlulu':{name:'Avlulu kurulum',items:()=>[m('c1',480,-240,-360),m('c2',480,240,-360),m('c3',480,-360,0,{rotation:90}),m('c4',480,360,0,{rotation:270}),d('c3','slide2'),d('c4','slide2')]},
 // The terrace is a module with railing walls; the upper cabin keeps its own glass front (split) and opens onto it.
 // 2026-12-09: sitenin yeni kabin adları (site-yeni/src/i18n/kabinler.ts; render/kabin_web.py yerleşimleri: Studio x = Blender x, z = −Blender y)
 'duo-480':{name:'FLEXA Duo 480',items:()=>[m('c1',480,0,120),m('c2',480,0,-120),d('c1','slide2')]},
 'duo-600':{name:'FLEXA Duo 600',items:()=>[m('c1',600,0,120),m('c2',600,0,-120),d('c1','slide')]},
 'line-720':{name:'FLEXA Line 720',items:()=>[m('c1',480,-120,0),m('c2',240,240,0),d('c1','slide2')]},
 'line-840':{name:'FLEXA Line 840',items:()=>[m('c1',600,-120,0),m('c2',240,300,0),d('c1','slide')]},
 // Court (2026-12-09): Court Roof düzeni 480'lerle — yanlarda dönük 480, köşelerde 240, arkada 480; kapılar yanlardaki 480'lerin avluya bakan yüzünde
 'court':{name:'FLEXA Court',items:()=>[m('c1',480,-360,120,{rotation:90}),m('c2',240,-360,-240),m('c3',480,0,-240),m('c4',240,360,-240),m('c5',480,360,120,{rotation:270}),d('c1','slide2'),d('c5','slide2')]},
 // Court Roof: arka sıranın (240 + 600 + 240) üstü açık, korkuluklu teras; arkada sahanlıkta buluşan iki merdiven (tasarımcının KABINLER.skp'si, 2026-12-14)
 'court-roof':{name:'FLEXA Court Roof',items:()=>[m('c1',600,-420,120,{rotation:90}),m('c2',240,-420,-300),m('c3',600,0,-300),m('c4',240,420,-300),m('c5',600,420,120,{rotation:270}),cati('t2',240,-420,-300,{open:true,floor:'pvc'}),cati('t3',600,0,-300,{open:true,floor:'pvc'}),cati('t4',240,420,-300,{open:true,floor:'pvc'}),st('s1',232.5,-475,90),st('s2',-232.5,-475,270)]},
 // Loft Corner: L planın tamamının üstünde pergolalı teras, sağda dış merdiven (aynı dosya)
 'loft-corner':{name:'FLEXA Loft Corner',items:()=>[m('c1',600,300,120,{rotation:270}),m('c2',240,300,-300),m('c3',600,-120,-300),cati('t1',600,300,120,{rotation:270}),cati('t2',240,300,-300),cati('t3',600,-120,-300),st('s1',475,-187.5,0),d('c1','slide'),d('c3','slide')]},
 'iki-katli':{name:'İki katlı kurulum',items:()=>[m('c1',480,0,120),m('c2',480,0,-120),m('c3',480,0,-120,{level:1,walls:{front:{type:'glass',split:true},back:{type:'glass'},left:{type:'glass'},right:{type:'glass'}}}),m('c4',480,0,120,{level:1,floor:'oak',pergola:true,walls:Object.fromEntries(['front','back','left','right'].map(f=>[f,{type:'railing'}]))}),d('c1','slide2'),d('c3','slide2'),{id:'c-stairs',kind:'stairs',size:480,x:295,z:362.5,level:0,rotation:0}]}};
// Terrace: pergola yalnız arka modülün üstünde, ön modülün çatısı açık teras; merdiven arka terasa çıkar (tasarımcının KABINLER.skp'si, 2026-12-14)
CABINS.terrace={name:'FLEXA Terrace',items:()=>[m('c1',480,0,120),m('c2',480,0,-120),cati('c3',480,0,120,{open:true}),cati('c4',480,0,-120),d('c1','slide2'),st('c-stairs',295,115,0)]};
// FLEXA Loft kaldırıldı (kullanıcı 2026-12-09); iki-katli şablonu duruyor
export function cabinItems(id){return Object.hasOwn(CABINS,id)?CABINS[id].items():null;}

// Kabinler sayfasındaki seçimler bağlantıyla gelir (site-yeni/src/scripts/sistem.ts): p=a-on-2:kayan+a-on-3,b-arka-1:lambri · z=zemin · i=ışık · b=bant.
// Modül harfi sırası = buradaki c1, c2 … ; p hiç yoksa kabin sitedeki başlangıç hâliyle, boş p kapısız tam cam açılır.
const YUZ={on:'front',arka:'back',sol:'left',sag:'right'},TIP={cam:'glass',acik:'none',kapi:'glass',sandvic:'sandvic',lambri:'lambri',panjur:'panjur','panjur-siyah':'panjur-siyah',lightbox:'lightbox',videowall:'videowall'};
const ZEMIN={'beyaz-mese':'oak','mese-parke':'parke',pvc:'pvc'},BANT={siyah:'#141414',beyaz:'#EEEBE5',kum:'#C8B492',orman:'#2F4A3A',gece:'#1F3A5F',kiremit:'#A4472A',sari:'#F2B300'};
const adet=(size,face)=>face==='left'||face==='right'?2:size/120;
export function applyPanels(items,code){
 const mods=items.filter(o=>o.kind==='module'&&!(o.level>0)),list=new Map(),doors=[];
 for(const part of String(code).split(',')){
  const x=/^(?:([a-h])-)?(on|arka|sol|sag)-(\d):([a-z-]+)(?:[+ ]((?:[a-h]-)?(?:on|arka|sol|sag)-\d))?$/.exec(part);if(!x)continue;
  const host=mods[x[1]?x[1].charCodeAt(0)-97:0],face=YUZ[x[2]];if(!host)continue;const n=adet(host.size,face),k=Number(x[3]);if(k<1||k>n)continue;
  const i=face==='left'||face==='right'?n-k:k-1,at=q=>-n*60+60+120*q;   // sitede yan yüzler önden arkaya numaralı, Studio'da yerel eksen arkadan öne
  if(x[4]==='kayan'){const cift=!!x[5];doors.push({id:`${host.id}-door-${face}-${k}`,kind:'door',hostId:host.id,face,doorType:cift?'slide2':'slide',offset:cift?at(i)+60:at(i),hinge:'right',size:480,x:0,z:0,level:0,rotation:0});continue;}
  if(!Object.hasOwn(TIP,x[4]))continue;
  if(x[4]==='kapi'){doors.push({id:`${host.id}-door-${face}-${k}`,kind:'door',hostId:host.id,face,doorType:'single',offset:at(i),hinge:'right',size:480,x:0,z:0,level:0,rotation:0});continue;}
  const key=host.id+' '+face;if(!list.has(key))list.set(key,{host,face,tipler:Array(n).fill('glass')});list.get(key).tipler[i]=TIP[x[4]];
 }
 for(const {host,face,tipler} of list.values())host.walls={...host.walls,[face]:tipler.every(t=>t===tipler[0])?{type:tipler[0]}:{type:'glass',panels:tipler.map(type=>({type}))}};
 return [...items.filter(o=>o.kind!=='door'),...doors];
}
export function cabinProject(id,q){
 let items=cabinItems(id);if(!items)return null;const p=q?.get('p'),z=ZEMIN[q?.get('z')],b=q?.get('b')||'',i=q?.get('i'),ozel=/^ozel-([0-9a-f]{6})$/i.exec(b);
 if(p!==null&&p!==undefined)items=applyPanels(items,p);
 if(z)items=items.map(o=>o.kind==='module'&&(o.floor||'oak')==='oak'?{...o,floor:z}:o);
 return {items,band:ozel?'#'+ozel[1]:BANT[b]||BANT.siyah,light:['ray','gomme','yok'].includes(i)?i:'ray'};   // sitede ray spot açık başlar
}
