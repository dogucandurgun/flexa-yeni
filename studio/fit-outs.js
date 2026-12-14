// Ready systems: a complete fit-out that belongs to one module (module.fit). The model is a GLB whose nodes are
// grouped into packs; packs can be switched on and off. Systems open from the FLEXA site with ?sistem=<id>&u=d<bits>;
// pack order matches the site (site-yeni/src/lib/sistem-uyarla.ts). `solid` footprints (module cm) block the walk mode.
const p=(id,name,solid=[],nodes=['p-'+id])=>({id,name,nodes,...(solid.length?{solid}:{})});
export const FITS={
 kafe:{name:'FLEXA Kafe',size:480,front:'none',packs:[
  p('banko','Servis bankosu',[[-216,-34,43,105]],['p-tezgah']),{...p('vitrin','Pasta vitrini',[[-34,146,26,105]]),off:['p-duz'],offNeeds:0},
  p('kahve','Kahve köşesi',[[-218,223,-112,-53]]),p('raf','Duvar rafları'),p('kasa','Kasa bankosu',[[146,231,36,105]]),
  {...p('tavan','Ahşap tavan ve sarkıtlar',[],['p-tavan','p-sarkit']),ceiling:true},p('duvar','Seramik arka duvar')]},
 magaza:{name:'FLEXA Mağaza',size:600,front:'glass',door:30,packs:[
  p('raf','Giyim rafları',[[-279,97,-110,-60]]),p('masa','Sergi masası',[[-186,-34,-20,87]]),p('kasa','Kasa bankosu',[[122,252,-70,-11]]),p('ust','Duvar rafları'),
  p('manken','Mankenler',[[-276,-223,35,100],[212,265,48,100]]),p('duvar','Beton görünümlü duvar')]},
 market:{name:'FLEXA Market',size:600,front:'glass',door:0,packs:[
  p('raf','Ürün rafları',[[-266,256,-107,-66]]),p('sogutucu','Soğutucular',[[-285,-232,-84,98]]),p('kasa','Ödeme noktası',[[88,150,10,100]])]},
 ofis:{name:'FLEXA Ofis',size:600,front:'glass',door:0,packs:[
  p('maket','Maket masası',[[-70,42,-39,40]]),p('masa1','Görüşme masası 1',[[-244,-74,-44,44]]),p('masa2','Görüşme masası 2',[[47,216,-44,44]]),p('pano','Kat planı panosu'),{...p('isik','Sarkıt aydınlatma'),ceiling:true}]},
 lounge:{name:'FLEXA Lounge',size:480,front:'glass',door:120,packs:[
  p('koltuk','Koltuk',[[-215,-129,-67,107]]),p('puf','Puflar',[[-91,-4,19,104],[23,106,19,104]]),p('sehpa','Orta sehpa',[[-78,15,-31,23]]),p('tv','TV ünitesi',[[-111,113,-112,-66]]),p('ikram','İkram dolabı',[[114,222,-105,-56]]),p('hali','Halı')]},
 deneyim:{name:'FLEXA Deneyim',size:480,front:'glass',door:0,packs:[
  p('sergi','Sergi platformu',[[-125,126,-65,66]]),p('stand','Ürün standı',[[-227,-166,-112,-51]]),p('kiosk','Dijital kiosk',[[169,199,-77,-43]]),p('ekran','Görsel duvar'),{...p('isik','Raylı spotlar'),ceiling:true}]}};
// 2026-12-02: the designer's other furnished units. door: sliding door on the front (opening onto the shop floor).
const q=(name,size,packs,door)=>({name,size,front:'glass',door:0,doorType:door||(size===240?'slide':'slide2'),...(size===240?{door:-50}:{}),packs});
Object.assign(FITS,{
 cicekci:q('FLEXA Çiçekçi',480,[p('raf','Bitki rafları'),p('saksi','Saksılar'),p('tezgah','Hazırlık tezgâhı')]),
 showroom:q('FLEXA Showroom',600,[p('arac','Araç sergisi'),{...p('isik','Raylı spotlar'),ceiling:true}]),
 atolye:q('FLEXA Atölye',480,[p('masa','Çalışma masası'),p('oturma','Oturma köşesi'),p('raf','Duvar rafları'),p('duvar','Ahşap arka duvar'),{...p('isik','Raylı spotlar'),ceiling:true}]),
 lansman:q('FLEXA Lansman',480,[p('urun','Ürün duvarı'),p('kaide','Sergi kaideleri'),p('oturma','Oturma'),p('grafik','Grafik duvar'),{...p('isik','Raylı spotlar'),ceiling:true}]),
 etkinlik:q('FLEXA Etkinlik',600,[p('puf','Puflar'),p('grafik','Grafik duvar')]),
 kahve:q('FLEXA Kahve',240,[p('tezgah','Servis tezgâhı'),p('makine','Kahve makineleri'),p('raf','Raflar')]),
 bilgi:q('FLEXA Bilgi',240,[p('oturma','Oturma'),p('bitki','Bitki'),p('ekran','Ekran')]),
 karsilama:q('FLEXA Karşılama',240,[p('oturma','Oturma'),p('raf','Raf'),p('ekran','Ekran')]),
 vitrin:q('FLEXA Vitrin',240,[p('urun','Ürün duvarı'),p('kavanoz','Kavanozlar'),p('grafik','Grafik'),p('hali','Zemin kaplaması')]),
 // 2026-12-09: tasarımcının KOLEKSIYONSAHNE konseptleri (site-yeni render/koleksiyon_web.py); Studio yalnız p-* paketlerini kullanır (gövde Studio'nun modülü)
 bekleme:q('FLEXA Bekleme',240,[p('oturma','Oturma'),p('raf','Raf'),p('grafik','Grafik'),p('klima','Klima')]),
 bakkal:q('FLEXA Bakkal',600,[p('raf','Raflar ve kasa'),p('urun','Ürünler'),p('tabela','Tabelalar ve grafik')],'slide'),
 calisma:q('FLEXA Çalışma Odası',480,[p('oturma','Oturma köşesi'),p('masa','Çalışma masası'),p('raf','Duvar rafları'),p('bitki','Bitkiler'),p('grafik','Grafik duvar')]),
 // iki 480 yan yana + üstte teras (korkuluklu güverte) ve dış merdiven; model iki modülün ortasına göre çizildi → ön modülden 120 cm geri
 'kafe-teras':{...q('FLEXA Teras Kafe',480,[p('tezgah','Servis tezgâhı'),p('oturma','Oturma'),p('teras','Teras mobilyası'),p('saksi','Saksılar'),p('duvar','Duvar kaplamaları')]),hostZ:120,dz:-120}});
// 2026-12-10: Koleksiyon tasarımcının yeni SketchUp modelleriyle (site-yeni render/koleksiyon_web.py, assets/3d/sistem/<id>.glb). Paket sırası sitedekiyle
// birebir (lib/sistem-uyarla.ts donanim) — ?u=d<bit> aynen taşınır. Eski magaza / market / lounge / lansman tanımlarının yerini alır.
Object.assign(FITS,{
 'kafe-kiosk':q('FLEXA Kafe Kiosk',480,[p('banko','Servis bankosu'),p('vitrin','Pasta vitrini'),p('kasa','Kasa bankosu'),p('kahve','Kahve köşesi'),p('raf','Duvar rafları'),p('menu','Menü panosu'),{...p('tavan','Ahşap tavan'),ceiling:true},p('duvar','Tuğla arka duvar')]),
 'kafe-mini':q('FLEXA Kafe Mini',240,[p('banko','Servis bankosu'),p('kahve','Kahve köşesi'),p('raf','Duvar rafları'),p('menu','Menü panosu'),p('kaplama','Ahşap duvar kaplaması')]),
 'kafe-cati':{...q('FLEXA Çatı Kafe',480,[p('banko','Servis bankosu'),p('vitrin','Pasta vitrini'),p('kasa','Kasa bankosu'),p('kahve','Kahve köşesi'),p('raf','Duvar rafları'),p('menu','Menü panosu'),p('oturma','Bar tabureleri'),p('teras','Teras mobilyası'),p('saksi','Saksılar'),{...p('tavan','Ahşap tavan'),ceiling:true},p('duvar','Tuğla arka duvar')]),hostZ:120,dz:-120},
 magaza:q('FLEXA Mağaza',600,[p('raf','Askılı raf sistemi'),p('ust','Duvar rafları'),p('masa','Sergi masaları'),p('kasa','Kasa bankosu'),p('kaide','Sergi kaideleri'),p('duvar','Beton görünümlü duvar')]),
 market:q('FLEXA Market',600,[p('sogutucu','Soğuk içecek dolabı'),p('elektronik','Elektronik reyonu'),p('atistirmalik','Atıştırmalık reyonu'),p('bakim','Oto bakım reyonu'),p('sag','Yan duvar dolabı'),p('kasa','Kasa bankosu')]),
 supurge:q('FLEXA Süpürge Deneyimi',240,[p('sergi','Ürün sergi duvarı'),p('test','Deneme zemini')]),
 klima:q('FLEXA Klima Deneyimi',240,[p('urun','Klima'),p('oturma','Koltuk'),p('sehpa','Sehpa ve aksesuarlar'),p('ekran','Tanıtım ekranı'),p('bitki','Bitki'),p('hali','Halı')]),
 hava:q('FLEXA Hava Deneyimi',240,[p('oturma','Koltuk'),p('sehpa','Sehpa'),p('ekran','Tanıtım ekranı'),p('bitki','Bitki'),p('hali','Halı')]),
 lansman:q('FLEXA Lansman Vitrini',480,[p('sahne','Sergi platformu'),p('stand','Ürün standı'),p('kiosk','Dijital kiosk'),p('grafik','Grafik duvar'),{...p('spot','Raylı spotlar'),ceiling:true}]),
 lounge:q('FLEXA Lounge',480,[p('koltuk','Kanepe'),p('puf','Puflar'),p('sehpa','Orta sehpa'),p('tv','TV ünitesi'),p('dolap','Yan dolap'),p('hali','Halı')]),
 gorusme:q('FLEXA Mobil Müşteri Görüşme Alanı',600,[p('masa1','Görüşme masası 1'),p('masa2','Görüşme masası 2'),p('banko','Karşılama bankosu'),{...p('lamba','Sarkıt lambalar'),ceiling:true}]),
 // 2026-12-14: tasarımcının Ofis-480'i
 'musteri-karsilama':q('FLEXA Müşteri Karşılama Alanı',480,[p('koltuk','Koltuklar'),p('sehpa','Sehpa'),p('masa','Çalışma masası'),p('sandalye','Sandalyeler'),p('ekran','Duvar ekranı'),p('raf','Duvar rafları'),p('bitki','Bitki'),p('hali','Halı'),{...p('spot','Raylı spotlar'),ceiling:true},{...p('lamba','Sarkıt lamba'),ceiling:true}])});
for(const [id,f] of Object.entries(FITS))f.model=`./assets/${id}.glb`;
export function cleanFit(value,size){const f=value&&Object.hasOwn(FITS,value.id)?FITS[value.id]:null;if(!f||f.size!==size)return null;return {id:value.id,packs:f.packs.map((_,i)=>Array.isArray(value.packs)?value.packs[i]!==false:true)};}
// Footprints (module coordinates, cm) that block the walk mode.
export function fitSolids(fit){const f=FITS[fit?.id];if(!f)return [];return f.packs.flatMap((p,i)=>fit.packs[i]||(p.off&&fit.packs[p.offNeeds])?p.solid||[]:[]);}
export function parseCode(id,code){const f=FITS[id],m=/^d([01]+)$/.exec(code||'');return m&&m[1].length===f.packs.length?[...m[1]].map(x=>x==='1'):f.packs.map(()=>true);}
// Cepheler (tasarımcının modelinden okundu, 2026-12-14): her yüzde panel sırası soldan sağa / arkadan öne
const C={type:'glass'},K={type:'sandvic'},LT={type:'lambri',ters:true},YAN={type:'sandvic',ic:'#8e3b04',dis:'ofis'};
const w4=(front,back,left,right)=>{const f=l=>Array.isArray(l)?{type:l[0].type,panels:l}:l;return {front:f(front),back:f(back),left:f(left),right:f(right)};};
FITS['musteri-karsilama'].walls=w4(C,[C,C,LT,LT],[{type:'panjur-siyah'},{type:'lightbox'}],[YAN,YAN]);FITS['musteri-karsilama'].band='#e19a03';
FITS.gorusme.walls=w4(C,[C,C,C,LT,LT],C,C);
FITS.market.walls=w4(C,K,K,K);
FITS.klima.band='#1b4364';
// Project items for a system opened from the site.
export function systemItems(id,code){
 const f=Object.hasOwn(FITS,id)?FITS[id]:null;if(!f)return null;
 const host={id:id+'-1',kind:'module',size:f.size,x:0,z:f.hostZ||0,level:0,rotation:0,floor:f.floor||'oak',walls:f.walls?JSON.parse(JSON.stringify(f.walls)):{front:{type:f.front},back:{type:'solid',color:'#e7e1d6'},left:{type:'glass'},right:{type:'glass'}},fit:{id,packs:parseCode(id,code)}};
 const door=f.door===undefined?[]:[{id:id+'-door',kind:'door',hostId:host.id,face:'front',doorType:f.doorType||'single',offset:f.door,hinge:'right',size:f.size,x:0,z:0,level:0,rotation:0}];
 if(id==='kafe-teras'||id==='kafe-cati'){const m=(i,z,o={})=>({id:id+'-'+i,kind:'module',size:480,x:0,z,level:0,rotation:0,floor:'oak',walls:{front:{type:'glass'},back:{type:'glass'},left:{type:'glass'},right:{type:'glass'}},...o}),rail=Object.fromEntries(['front','back','left','right'].map(k=>[k,{type:'railing'}]));
  return [host,...door,m(2,-120),m(3,120,{level:1,floor:'oak',walls:rail,...(id==='kafe-cati'?{open:true}:{pergola:true})}),m(4,-120,{level:1,floor:'oak',walls:rail,pergola:true}),{id:id+'-stairs',kind:'stairs',size:480,x:295,z:id==='kafe-cati'?115:362.5,level:0,rotation:0}];}
 return [host,...door];
}
