// İç mekân ürünleri: tasarımcının Koleksiyon modellerinden (kullanıcı 2026-12-14). Modeller assets/ic/<id>.glb, menü resimleri <id>.webp
// (site deposu render/ic_urun.py, ic_urun_kart.py). Ölçüler cm; w = x, d = z, ön yüz +z. Renk ve doku tasarımcının, değişmez.
export const INTERIOR_UNITS={
 kanepe:{name:'Kanepe',w:174,d:86,h:77.5,group:'Oturma'},
 koltuk:{name:'Koltuk',w:78,d:76,h:73,group:'Oturma'},
 armut:{name:'Armut koltuk',w:86.5,d:82.5,h:65,group:'Oturma'},
 sandalye:{name:'Sandalye',w:54.5,d:54.5,h:86.5,group:'Oturma'},
 bistro:{name:'Bistro masa, 3 tabure',w:124,d:122,h:85,group:'Masa ve sehpa'},
 toplanti:{name:'Toplantı masası, 4 sandalye',w:170,d:146.5,h:86.5,group:'Masa ve sehpa'},
 calisma:{name:'Çalışma masası',w:145,d:85,h:81,group:'Masa ve sehpa'},
 sehpa:{name:'Yuvarlak sehpa',w:76.5,d:76.5,h:43.5,group:'Masa ve sehpa'},
 'orta-sehpa':{name:'Orta sehpa',w:92.5,d:54.5,h:39.5,group:'Masa ve sehpa'},
 servis:{name:'Servis bankosu',w:182,d:62.5,h:92,group:'Servis'},
 kasa:{name:'Kasa bankosu',w:86,d:67.5,h:103,group:'Servis'},
 karsilama:{name:'Karşılama bankosu',w:130,d:55.5,h:103,group:'Servis'},
 vitrin:{name:'Pasta vitrini',w:180.5,d:78,h:123,group:'Servis'},
 tezgah:{name:'Arka tezgâh',w:189,d:59.5,h:99.5,group:'Servis'},
 icecek:{name:'Soğuk içecek dolabı',w:184.5,d:59,h:254.5,group:'Servis'},
 minibar:{name:'Mini barlı dolap',w:108,d:49.5,h:90,group:'Servis'},
 dolap:{name:'Raflı dolap',w:139,d:41,h:253.5,group:'Sergi'},
 sergi:{name:'Sergi masası',w:152,d:89,h:38,group:'Sergi'},
 stand:{name:'Ürün standı',w:61.5,d:60.5,h:140,group:'Sergi'},
 kiosk:{name:'Dijital kiosk',w:30,d:33.5,h:130,group:'Sergi'},
 tv:{name:'TV ünitesi',w:224,d:46.5,h:181.5,group:'Sergi'},
 bitki:{name:'Saksı bitki',w:49.5,d:57.5,h:114.5,group:'Tamamlayıcı'},
 'buyuk-bitki':{name:'Büyük bitki',w:87,d:77.5,h:159,group:'Tamamlayıcı'},
 hali:{name:'Yuvarlak halı',w:177.5,d:177.5,h:1.5,group:'Tamamlayıcı',flat:true}   // üstüne eşya konur, üstünde yürünür
};
// Önceki çizim ürünleri → en yakın gerçek ürün (eski kayıtlar)
export const UNIT_ESKI={counter:'kasa',table:'orta-sehpa',chair:'sandalye',stool:'sandalye',shelf:'stand',sofa:'kanepe',display:'karsilama',planter:'bitki'};
export const INTERIOR_BASE=.6;
export function unitId(unit){return Object.hasOwn(INTERIOR_UNITS,unit)?unit:Object.hasOwn(UNIT_ESKI,unit)?UNIT_ESKI[unit]:'servis';}
export function interiorSpec(item){return INTERIOR_UNITS[unitId(item.unit)];}
