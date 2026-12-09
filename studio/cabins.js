// Empty cabins opened from the FLEXA site (Kabinler page) with ?kabin=<id>. Ids match site-yeni/src/i18n/kabinler.ts.
const m=(id,size,x,z,o={})=>({id,kind:'module',size,x,z,level:0,rotation:0,floor:'oak',walls:{front:{type:'glass'},back:{type:'glass'},left:{type:'glass'},right:{type:'glass'}},...o});
const d=(hostId,doorType,offset=0)=>({id:hostId+'-door',kind:'door',hostId,face:'front',doorType,offset,hinge:'right',size:480,x:0,z:0,level:0,rotation:0});
export const CABINS={
 '240':{name:'FLEXA 240',items:()=>[m('c1',240,0,0),d('c1','slide',-50)]},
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
 'court-roof':{name:'FLEXA Court Roof',items:()=>[m('c1',600,-420,120,{rotation:90}),m('c2',240,-420,-300),m('c3',600,0,-300),m('c4',240,420,-300),m('c5',600,420,120,{rotation:270}),d('c3','slide')]},
 'loft-corner':{name:'FLEXA Loft Corner',items:()=>[m('c1',600,300,120,{rotation:270}),m('c2',240,300,-300),m('c3',600,-120,-300),d('c1','slide'),d('c3','slide')]},
 'iki-katli':{name:'İki katlı kurulum',items:()=>[m('c1',480,0,120),m('c2',480,0,-120),m('c3',480,0,-120,{level:1,walls:{front:{type:'glass',split:true},back:{type:'glass'},left:{type:'glass'},right:{type:'glass'}}}),m('c4',480,0,120,{level:1,floor:'deck',walls:Object.fromEntries(['front','back','left','right'].map(f=>[f,{type:'railing'}]))}),d('c1','slide2'),d('c3','slide2'),{id:'c-stairs',kind:'stairs',size:480,x:295,z:362.5,level:0,rotation:0}]}};
const deck=(id,z)=>m(id,480,0,z,{level:1,floor:'deck',walls:Object.fromEntries(['front','back','left','right'].map(f=>[f,{type:'railing'}]))});
CABINS.terrace={name:'FLEXA Terrace',items:()=>[m('c1',480,0,120),m('c2',480,0,-120),deck('c3',120),deck('c4',-120),d('c1','slide2'),{id:'c-stairs',kind:'stairs',size:480,x:295,z:362.5,level:0,rotation:0}]};
// FLEXA Loft kaldırıldı (kullanıcı 2026-12-09); iki-katli şablonu duruyor
export function cabinItems(id){return Object.hasOwn(CABINS,id)?CABINS[id].items():null;}
