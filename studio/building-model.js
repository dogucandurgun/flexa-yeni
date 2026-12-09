import {INTERIOR_UNITS,interiorSpec} from './interior-units.js';
import {cleanFit} from './fit-outs.js';
// 2026-12-09: Studio, sitenin kabin detayıyla aynı ürünleri sunar (site-yeni/src/lib/kabin-ayar.ts): paneller tasarımcının kütüphanesinden (assets/paneller.glb).
export const WALL_TYPES={glass:'Cam',sandvic:'Sandviç',lambri:'Lambri',panjur:'Ahşap panjur','panjur-siyah':'Siyah panjur',lightbox:'Lightbox',videowall:'Videowall',none:'Panelsiz',railing:'Siyah korkuluk / trabzan'};
const WALL_ESKI={solid:'sandvic',wood:'lambri',vinyl:'lightbox',frosted:'glass'};   // eski kayıtlar
export const FLOORS={oak:'Beyaz meşe',parke:'Meşe parke',pvc:'PVC',deck:'Kompozit deck (WPC)'};
const FLOOR_ESKI={standard:'oak',walnut:'parke',concrete:'pvc',terrazzo:'pvc',carpet:'pvc',rubber:'pvc'};
export const LIGHTS={yok:'Yok',ray:'Ray spot',gomme:'Gömme spot'};
export const BANDS={'#141414':'Profil siyahı','#EEEBE5':'Kırık beyaz','#C8B492':'Kum','#2F4A3A':'Orman yeşili','#1F3A5F':'Gece mavisi','#A4472A':'Kiremit','#F2B300':'Atölye sarısı'};
export const FACES={front:'Ön',back:'Arka',left:'Sol',right:'Sağ'};
export function localFace(item,worldFace){const order=['front','right','back','left'];return order[(order.indexOf(worldFace)-Math.round((item.rotation||0)/90)+4)%4];}
export function worldFace(item,face){const order=['front','right','back','left'];return order[(order.indexOf(face)+Math.round((item.rotation||0)/90))%4];}
export function cleanWalls(value={}){return Object.fromEntries(Object.keys(FACES).map(face=>{const v=value?.[face]||{};return [face,{type:Object.hasOwn(WALL_TYPES,v.type)?v.type:WALL_ESKI[v.type]||'glass',color:/^#[a-f\d]{6}$/i.test(v.color||'')?v.color:null,text:typeof v.text==='string'?v.text.replace(/[\u0000-\u001f<>]/g,'').slice(0,64):'',image:typeof v.image==='string'&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(v.image)&&v.image.length<600000?v.image:null,split:v.split===true,imageSource:v.imageSource&&Number.isInteger(v.imageSource.w)&&Number.isInteger(v.imageSource.h)&&v.imageSource.w>0&&v.imageSource.h>0&&v.imageSource.w<=200000&&v.imageSource.h<=200000?{w:v.imageSource.w,h:v.imageSource.h}:null}];}));}
export function wallConfig(item,face){return cleanWalls(item.walls)[face];}
export const H=295,D=240,SIZES=[240,480,600],MAX_ITEMS=400,MAX_LEVEL=5;
export const clone=value=>JSON.parse(JSON.stringify(value));
export function attachAd(ad,host,face=ad.face||'front'){
 const side=worldFace(host,face),b=bounds(host),along=side==='front'||side==='back';
 return {...ad,kind:'ad',hostId:host.id,face,slot:ad.slot==='bottom'?'bottom':'top',wrap:ad.wrap!==false,size:host.size,span:along?b.maxX-b.minX:b.maxZ-b.minZ,x:along?host.x:side==='left'?b.minX:b.maxX,z:along?(side==='front'?b.maxZ:b.minZ):host.z,level:host.level,rotation:along?0:90};
}
// Kapılar panel yuvasına oturur (kullanıcı 2026-12-09): kapı ve tek kanat kayar kapı 1 panel, çift kanat kayar kapı 2 panel (PANEL = 120 cm)
export const PANEL=120;
export const DOOR_TYPES={single:{name:'Kapı',width:120},slide:{name:'Tek kanatlı kayar kapı',width:120,leaves:1},slide2:{name:'Çift kanatlı kayar kapı',width:240,leaves:2}};
// Sliding leaves run behind the wall panel next to the opening, so that stretch of wall has to stay free. Local extents along the wall, from the door's centre.
export const SLIDE_TRAVEL=102;
export const isSliding=door=>!!DOOR_TYPES[door?.doorType]?.leaves;
export function doorReach(door){const type=DOOR_TYPES[door.doorType]||DOOR_TYPES.single,half=type.width/2,run=type.leaves?SLIDE_TRAVEL+4:0;return type.leaves===2?[half+run,half+run]:type.leaves?(door.hinge==='left'?[half+run,half]:[half,half+run]):[half,half];}
// +1 when the wall's local direction (growing offset) follows the growing world coordinate, -1 when it runs against it.
export function wallSign(host,face){const a=(host.rotation||0)*Math.PI/180;return ['front','back'].includes(face)?(Math.cos(a)-Math.sin(a)>0?1:-1):(Math.sin(a)+Math.cos(a)>0?1:-1);}
export function attachDoor(door,host,face=door.face||'front',point=null){
 const type=Object.hasOwn(DOOR_TYPES,door.doorType)?door.doorType:'single',width=DOOR_TYPES[type].width,alongLocal=face==='front'||face==='back',half=(alongLocal?host.size:D)/2-8,angle=(host.rotation||0)*Math.PI/180;
 let offset=Number.isFinite(door.offset)?door.offset:0;if(point){const dx=point.x-host.x,dz=point.z-host.z;offset=alongLocal?dx*Math.cos(angle)-dz*Math.sin(angle):dx*Math.sin(angle)+dz*Math.cos(angle);}
 if(point&&DOOR_TYPES[type].leaves===1)door={...door,hinge:offset>0?'left':'right'};
 // panel ızgarası: kapının ortası, yüzün kenarından kapı genişliğinin yarısı + 120'nin katı; kayar kanadın yolu da yüzde kalmalı
 const L=alongLocal?host.size:D,yuvalar=h=>{const [bf,af]=doorReach({...door,doorType:type,hinge:h}),c=[];for(let i=0;i<=Math.round((L-width)/PANEL);i++){const x=-L/2+width/2+PANEL*i;if(x-bf>=-L/2-.5&&x+af<=L/2+.5)c.push(x);}return c;};
 let aday=yuvalar(door.hinge);if(!aday.length&&DOOR_TYPES[type].leaves===1){const h2=door.hinge==='left'?'right':'left',c2=yuvalar(h2);if(c2.length){door={...door,hinge:h2};aday=c2;}}
 if(aday.length)offset=aday.reduce((b,x)=>Math.abs(x-offset)<Math.abs(b-offset)?x:b,aday[0]);
 else{const [before,after]=doorReach({...door,doorType:type}),lo=before-half,hi=half-after;offset=lo>hi?0:Math.max(lo,Math.min(hi,Math.round(offset/5)*5));}
 const x=alongLocal?offset:face==='left'?-host.size/2:host.size/2,z=alongLocal?(face==='front'?D/2:-D/2):offset,side=worldFace(host,face);
 return {...door,kind:'door',hostId:host.id,face,doorType:type,offset,span:width,size:host.size,x:host.x+x*Math.cos(angle)+z*Math.sin(angle),z:host.z-x*Math.sin(angle)+z*Math.cos(angle),level:host.level,rotation:side==='front'||side==='back'?0:90};
}
export function doorOpenings(host,items){const walls=wallSegments(host,items);return items.filter(o=>o.kind==='door'&&o.hostId===host.id).map(o=>{const door=attachDoor(o,host),face=worldFace(host,door.face),along=face==='front'||face==='back',center=along?door.x:door.z;return {door,face,start:center-door.span/2,end:center+door.span/2,sign:wallSign(host,door.face)};}).filter(e=>walls[e.face].some(([a,b])=>e.start>=a&&e.end<=b));}
export function syncAds(items){return items.map(o=>{const host=items.find(h=>h.id===o.hostId&&h.kind==='module');return host&&o.kind==='ad'?attachAd(o,host,o.face):host&&o.kind==='door'?attachDoor(o,host,o.face):o;});}
export function dimensions(o){const w=['ad','door'].includes(o.kind)?(o.span||o.size||D):o.kind==='module'?o.size:o.kind==='stairs'?110:interiorSpec(o).w,d=o.kind==='door'?16:o.kind==='ad'?4:o.kind==='module'?D:o.kind==='stairs'?465:interiorSpec(o).d;return o.rotation%180?{w:d,d:w}:{w,d};}
export function bounds(o){const {w,d}=dimensions(o);return {minX:o.x-w/2,maxX:o.x+w/2,minZ:o.z-d/2,maxZ:o.z+d/2};}
export function overlap(a,b){const A=bounds(a),B=bounds(b);return Math.max(0,Math.min(A.maxX,B.maxX)-Math.max(A.minX,B.minX))*Math.max(0,Math.min(A.maxZ,B.maxZ)-Math.max(A.minZ,B.minZ));}
export function unionArea(rects){if(!rects.length)return 0;const xs=[...new Set(rects.flatMap(r=>[r.minX,r.maxX]))].sort((a,b)=>a-b);let result=0;for(let i=0;i<xs.length-1;i++){const x=(xs[i]+xs[i+1])/2,intervals=rects.filter(r=>r.minX<=x&&r.maxX>=x).map(r=>[r.minZ,r.maxZ]).sort((a,b)=>a[0]-b[0]);let length=0,end=-Infinity;for(const [a,b] of intervals){length+=Math.max(0,b-Math.max(a,end));end=Math.max(end,b);}result+=(xs[i+1]-xs[i])*length;}return result;}
export function coverage(o,supports){const b=bounds(o);const clipped=supports.map(s=>{const a=bounds(s);return {minX:Math.max(a.minX,b.minX),maxX:Math.min(a.maxX,b.maxX),minZ:Math.max(a.minZ,b.minZ),maxZ:Math.min(a.maxZ,b.maxZ)};}).filter(r=>r.maxX>r.minX&&r.maxZ>r.minZ);return unionArea(clipped);}
export function validateItem(o,items){if(o.kind==='door'){const host=items.find(h=>h.id===o.hostId&&h.kind==='module');if(!host||!Object.hasOwn(FACES,o.face)||!Object.hasOwn(DOOR_TYPES,o.doorType))return 'Kapıyı bir modülün duvarına bırakın.';const length=['front','back'].includes(o.face)?host.size:D,[before,after]=doorReach(o),at=o.offset||0;if(at-before<-length/2-.01||at+after>length/2+.01)return isSliding(o)?'Kayar kapının kanadı için yanında boş duvar gerekir. Bu duvara sığmıyor.':'Kapı bu duvara sığmıyor.';const attached=attachDoor(o,host),side=worldFace(host,o.face),center=['front','back'].includes(side)?attached.x:attached.z,[less,more]=wallSign(host,o.face)>0?[before,after]:[after,before];if(!wallSegments(host,items)[side].some(([a,b])=>center-less>=a-.01&&center+more<=b+.01))return 'Kapıyı dışarıya açılan kesintisiz bir duvara yerleştirin.';if(items.some(n=>n.kind==='door'&&n.id!==o.id&&n.hostId===o.hostId&&n.face===o.face&&(([b,a])=>n.offset-b<at+after+4&&n.offset+a>at-before-4)(doorReach(n))))return 'Giriş kapıları çakışıyor. Duvar üzerinde başka bir konum seçin.';return null;}if(o.kind==='ad'){const host=items.find(h=>h.id===o.hostId&&h.kind==='module');if(!host)return 'Reklam bandını bir konteynere bırakın.';if(!Object.hasOwn(FACES,o.face)||!['top','bottom'].includes(o.slot))return 'Geçersiz reklam yüzeyi.';if(items.some(n=>n.id!==o.id&&n.kind==='ad'&&n.hostId===o.hostId&&n.slot===o.slot&&(n.wrap!==false||o.wrap!==false||n.face===o.face)))return 'Bu bant alanında zaten reklam var. Mevcut bandı seçip düzenleyebilirsiniz.';return null;}if(!Number.isInteger(o.level)||o.level<0||o.level>MAX_LEVEL)return 'Bu önizlemede en fazla altı kat oluşturulabilir.';if(Math.abs(o.x)>2200||Math.abs(o.z)>2200)return 'Yerleşim çalışma alanının dışında.';if(o.kind==='module'&&!SIZES.includes(o.size))return 'Geçersiz modül boyu.';
const others=items.filter(x=>x.id!==o.id);if(o.kind!=='box'&&others.some(x=>x.kind!=='box'&&x.kind!=='ad'&&x.kind!=='door'&&x.level===o.level&&overlap(o,x)>1))return 'Parçalar aynı katta üst üste gelemez.';
if(o.kind==='box'){const s=others.filter(x=>x.kind==='module'&&x.level===o.level);const {w,d}=dimensions(o);if(coverage(o,s)<w*d-1)return 'İç mekân ünitesini bir modülün zeminine bırakın.';if(others.some(x=>x.kind==='box'&&x.level===o.level&&overlap(o,x)>1))return 'İç mekân üniteleri çakışıyor. Boş bir alana bırakın.';}
if((o.kind==='module'||o.kind==='stairs')&&o.level>0){const {w,d}=dimensions(o),below=others.filter(x=>x.kind==='module'&&x.level===o.level-1);if(coverage(o,below)<w*d-1)return 'Üst modülün altında kesintisiz modül zemini olmalı.';}
return null;}
export function validateBuilding(items){for(const o of items){const error=validateItem(o,items);if(error)return {id:o.id,error};}return null;}
export function subtractIntervals(start,end,cuts){let result=[[start,end]];for(const [a,b] of cuts){result=result.flatMap(([x,y])=>b<=x||a>=y?[[x,y]]:[[x,Math.max(x,a)],[Math.min(y,b),y]].filter(([u,v])=>v-u>1));}return result;}
export function contacts(o,items,all=false){const a=bounds(o),out={left:[],right:[],front:[],back:[]},keep=f=>all||o.walls?.[localFace(o,f)]?.split!==true;for(const n of items){if(n.id===o.id||n.kind!=='module'||n.level!==o.level)continue;const b=bounds(n),zx=Math.max(a.minZ,b.minZ),zy=Math.min(a.maxZ,b.maxZ),xx=Math.max(a.minX,b.minX),xy=Math.min(a.maxX,b.maxX);if(zy-zx>1){if(Math.abs(a.minX-b.maxX)<1&&keep('left'))out.left.push([zx,zy]);if(Math.abs(a.maxX-b.minX)<1&&keep('right'))out.right.push([zx,zy]);}if(xy-xx>1){if(Math.abs(a.minZ-b.maxZ)<1&&keep('back'))out.back.push([xx,xy]);if(Math.abs(a.maxZ-b.minZ)<1&&keep('front'))out.front.push([xx,xy]);}}
return out;}
export function wallSegments(o,items){const b=bounds(o),c=contacts(o,items);return {left:subtractIntervals(b.minZ,b.maxZ,c.left),right:subtractIntervals(b.minZ,b.maxZ,c.right),front:subtractIntervals(b.minX,b.maxX,c.front),back:subtractIntervals(b.minX,b.maxX,c.back)};}
export function landingEdges(stair){
 const rotation=((stair.rotation||0)%360+360)%360;
 const rotate=([x,z])=>rotation===90?[z,-x]:rotation===180?[-x,-z]:rotation===270?[-z,x]:[x,z];
 const point=p=>{const [x,z]=rotate(p);return [stair.x+x,stair.z+z];};
 return [{side:'end',a:[-55,-232.5],b:[55,-232.5],normal:[0,-1]},{side:'left',a:[-55,-232.5],b:[-55,-142.5],normal:[-1,0]},{side:'right',a:[55,-232.5],b:[55,-142.5],normal:[1,0]}].map(edge=>({...edge,a:point(edge.a),b:point(edge.b),normal:rotate(edge.normal)}));
}
export function stairEntrances(module,items){
 if(module.kind!=='module')return [];const b=bounds(module),result=[],walls=wallSegments(module,items);
 for(const stair of items){if(stair.kind!=='stairs'||stair.level+1!==module.level)continue;
 for(const edge of landingEdges(stair)){const [nx,nz]=edge.normal,face=nx>0?'left':nx<0?'right':nz>0?'back':'front',along=face==='front'||face==='back',coord=along?edge.a[1]:edge.a[0],wall=face==='front'?b.maxZ:face==='back'?b.minZ:face==='left'?b.minX:b.maxX;
 if(Math.abs(coord-wall)>12)continue;
 const a=along?Math.min(edge.a[0],edge.b[0]):Math.min(edge.a[1],edge.b[1]),z=along?Math.max(edge.a[0],edge.b[0]):Math.max(edge.a[1],edge.b[1]),min=along?b.minX:b.minZ,max=along?b.maxX:b.maxZ,start=Math.max(min+5,a+5),end=Math.min(max-5,z-5);
 if(end-start<75||!walls[face].some(([lo,hi])=>start>=lo-1&&end<=hi+1))continue;
 result.push({moduleId:module.id,stairId:stair.id,face,start,end,landingSide:edge.side,landingCoord:coord,wallCoord:wall});
 }
 }return result;
}
export function facadeSegments(module,items){const faces=wallSegments(module,items),entries=[...stairEntrances(module,items),...doorOpenings(module,items)];return Object.fromEntries(Object.entries(faces).map(([face,ranges])=>[face,ranges.flatMap(([a,b])=>subtractIntervals(a,b,entries.filter(e=>e.face===face).map(e=>[e.start,e.end])))]));}
export function snap(o,items,enabled=true){if(!enabled)return {...o,x:Math.round(o.x),z:Math.round(o.z)};const r={...o,x:Math.round(o.x/5)*5,z:Math.round(o.z/5)*5},{w,d}=dimensions(o);let bestX=Infinity,bestZ=Infinity;for(const n of items){if(n.id===o.id||n.kind!=='module'||Math.abs(n.level-o.level)>1)continue;const b=bounds(n);const inset=o.kind==='box'?7:0,range=o.kind==='box'?12:32;const xs=o.kind==='box'?[n.x,b.minX+w/2+inset,b.maxX-w/2-inset]:[n.x,b.minX-w/2,b.maxX+w/2,b.minX+w/2,b.maxX-w/2],zs=o.kind==='box'?[n.z,b.minZ+d/2+inset,b.maxZ-d/2-inset]:[n.z,b.minZ-d/2,b.maxZ+d/2,b.minZ+d/2,b.maxZ-d/2];for(const x of xs){const dist=Math.abs(x-o.x);if(dist<range&&dist<bestX){bestX=dist;r.x=x;}}for(const z of zs){const dist=Math.abs(z-o.z);if(dist<range&&dist<bestZ){bestZ=dist;r.z=z;}}}return r;}
export function autoPlace(item,items,snapping=true){
 const others=items.filter(x=>x.id!==item.id),base={...item,level:0};
 const under=others.filter(x=>x.kind==='module'&&overlap(base,x)>1);
 if(under.length)base.level=Math.max(...under.map(x=>x.level))+(item.kind==='box'?0:1);
 const placed=snap(base,others,snapping),supports=others.filter(x=>x.kind==='module'&&overlap(placed,x)>1);
 placed.level=supports.length?Math.max(...supports.map(x=>x.level))+(item.kind==='box'?0:1):0;
 return placed;
}
export function movedItems(items,item){const old=items.find(x=>x.id===item.id);let result=items.map(x=>x.id===item.id?item:clone(x));if(!old){result.push(item);return syncAds(result);}if(old.kind==='module'){const oldBounds=bounds(old),angle=(item.rotation-old.rotation)*Math.PI/180;result=result.map(x=>{if(x.kind!=='box'||x.level!==old.level)return x;const b=bounds(x);if(b.minX<oldBounds.minX-1||b.maxX>oldBounds.maxX+1||b.minZ<oldBounds.minZ-1||b.maxZ>oldBounds.maxZ+1)return x;const dx=x.x-old.x,dz=x.z-old.z;return {...x,x:item.x+dx*Math.cos(angle)+dz*Math.sin(angle),z:item.z-dx*Math.sin(angle)+dz*Math.cos(angle),level:item.level,rotation:(x.rotation+item.rotation-old.rotation+360)%360};});}return syncAds(result);}
export function summary(items){const modules=items.filter(o=>o.kind==='module');let shared=0;for(const o of modules)for(const segments of Object.values(contacts(o,items)))for(const [a,b] of segments)shared+=b-a;return {count:modules.length,area:modules.reduce((a,o)=>a+o.size*D/10000,0),floors:modules.length?Math.max(...modules.map(x=>x.level))+1:0,shared:shared/200,stairs:items.filter(x=>x.kind==='stairs').length};}
// Saved designs made with the former sizes (235 / 482 / 616 x 235 cm): sizes are mapped to 240 / 480 / 600 x 240 and
// touching modules stay touching; everything standing on or next to a module moves along with it.
const OLD_SIZES={235:240,482:480,616:600};
export function migrateSizes(items){
 if(!items.some(o=>o?.kind==='module'&&OLD_SIZES[o.size]))return items;
 const oldBox=o=>{const t=o.rotation%180,w=t?235:Number(o.size),d=t?Number(o.size):235;return {minX:o.x-w/2,maxX:o.x+w/2,minZ:o.z-d/2,maxZ:o.z+d/2};};
 const next=items.map(o=>({...o,...(OLD_SIZES[o.size]?{size:OLD_SIZES[o.size]}:{})})),mods=items.map((o,i)=>i).filter(i=>items[i].kind==='module'&&Number.isFinite(items[i].x)&&Number.isFinite(items[i].z)).sort((a,b)=>(items[a].level||0)-(items[b].level||0)||items[a].x-items[b].x||items[a].z-items[b].z);
 const meets=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c)>1,done=[];
 for(const i of mods){const o=items[i],n=next[i],b=oldBox(o),{w,d}=dimensions(n);
  for(const j of done){const p=items[j],a=oldBox(p),q=bounds(next[j]);
   if((p.level||0)===(o.level||0)){
    if(meets(a.minZ,a.maxZ,b.minZ,b.maxZ)&&Math.abs(a.maxX-b.minX)<1.5){n.x=q.maxX+w/2;n.z=next[j].z+(o.z-p.z);break;}
    if(meets(a.minX,a.maxX,b.minX,b.maxX)&&Math.abs(a.maxZ-b.minZ)<1.5){n.z=q.maxZ+d/2;n.x=next[j].x+(o.x-p.x);break;}
    if(meets(a.minX,a.maxX,b.minX,b.maxX)&&Math.abs(a.minZ-b.maxZ)<1.5){n.z=q.minZ-d/2;n.x=next[j].x+(o.x-p.x);break;}
   }else if(meets(a.minX,a.maxX,b.minX,b.maxX)&&meets(a.minZ,a.maxZ,b.minZ,b.maxZ)&&Math.abs(o.x-p.x)<1.5&&Math.abs(o.z-p.z)<1.5){n.x=next[j].x;n.z=next[j].z;break;}
  }
  done.push(i);}
 items.forEach((o,i)=>{if(!['box','stairs'].includes(o.kind)||!mods.length)return;
  const near=mods.filter(j=>(items[j].level||0)===(o.level||0)).sort((a,b)=>Math.hypot(items[a].x-o.x,items[a].z-o.z)-Math.hypot(items[b].x-o.x,items[b].z-o.z))[0];
  if(near===undefined)return;const a=oldBox(items[near]),q=bounds(next[near]),{w,d}=dimensions(next[i]),n=next[i];
  n.x=o.x+next[near].x-items[near].x;n.z=o.z+next[near].z-items[near].z;
  if(o.kind==='stairs'){if(Math.abs(o.z-d/2-a.maxZ)<3)n.z=q.maxZ+d/2;else if(Math.abs(o.z+d/2-a.minZ)<3)n.z=q.minZ-d/2;if(Math.abs(o.x-w/2-a.maxX)<3)n.x=q.maxX+w/2;else if(Math.abs(o.x+w/2-a.minX)<3)n.x=q.minX-w/2;}});
 return next;
}
export function cleanProject(value){if(!value||!Array.isArray(value.items))throw Error('Geçersiz proje dosyası.');const ids=new Set();const items=migrateSizes(value.items.slice(0,MAX_ITEMS)).map((o,i)=>{if(!['module','stairs','box','ad','door'].includes(o.kind))throw Error('Geçersiz parça.');const id=typeof o.id==='string'&&/^[a-zA-Z0-9_-]{1,50}$/.test(o.id)?o.id:'item-'+i;if(ids.has(id))throw Error('Tekrarlanan parça kimliği.');ids.add(id);return {id,kind:o.kind,size:SIZES.includes(Number(o.size))?Number(o.size):480,x:Number.isFinite(o.x)?o.x:0,z:Number.isFinite(o.z)?o.z:0,level:Number.isInteger(o.level)?o.level:0,rotation:[0,90,180,270].includes(o.rotation)?o.rotation:0,...(o.kind==='module'?{walls:cleanWalls(o.walls),floor:Object.hasOwn(FLOORS,o.floor)?o.floor:FLOOR_ESKI[o.floor]||'oak',...(o.fit&&cleanFit(o.fit,Number(o.size))?{fit:cleanFit(o.fit,Number(o.size))}:{})}:{}),...(o.kind==='box'?{unit:Object.hasOwn(INTERIOR_UNITS,o.unit)?o.unit:'counter',finish:/^#[a-f\d]{6}$/i.test(o.finish||'')?o.finish:null}:{}),...(o.kind==='door'?{hostId:typeof o.hostId==='string'?o.hostId:'',face:Object.hasOwn(FACES,o.face)?o.face:'front',doorType:Object.hasOwn(DOOR_TYPES,o.doorType)?o.doorType:'single',offset:Number.isFinite(o.offset)?o.offset:0,hinge:o.hinge==='left'?'left':'right'}:{}),...(o.kind==='ad'?{hostId:typeof o.hostId==='string'?o.hostId:'',face:Object.hasOwn(FACES,o.face)?o.face:'front',slot:o.slot==='bottom'?'bottom':'top',wrap:o.wrap!==false,seamless:o.seamless!==false,color:/^#[a-f\d]{6}$/i.test(o.color||'')?o.color:'#d49b45',text:typeof o.text==='string'?o.text.slice(0,64):'',lightbox:o.lightbox===true,imageSource:o.imageSource&&Number.isInteger(o.imageSource.w)&&Number.isInteger(o.imageSource.h)&&o.imageSource.w>0&&o.imageSource.h>0&&o.imageSource.w<=200000&&o.imageSource.h<=200000?{w:o.imageSource.w,h:o.imageSource.h}:null,image:typeof o.image==='string'&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(o.image)&&o.image.length<600000?o.image:null}:{})};});const attached=syncAds(items);const error=validateBuilding(attached);if(error)throw Error(error.error);return {items:attached,brand:typeof value.brand==='string'?value.brand.slice(0,24):'MARKANIZ',color:/^#[a-f\d]{6}$/i.test(value.color||'')?value.color:'#8d9877',band:/^#[a-f\d]{6}$/i.test(value.band||'')?value.band:'#141414',light:Object.hasOwn(LIGHTS,value.light)?value.light:'yok'};}
export function example(name='two-storey'){const m=(id,size,x,z,level=0)=>({id,kind:'module',size,x,z,level,rotation:0});if(name==='empty')return [];if(name==='single')return [m('m1',480,0,0)];if(name==='l-shape')return [m('m1',480,0,0),m('m2',480,0,240),m('m3',240,360,240)];return [m('m1',480,-240,0),m('m2',480,240,0),m('m3',480,-240,0,1),{id:'s1',kind:'stairs',size:480,x:-240,z:352.5,level:0,rotation:0},{id:'b1',kind:'box',size:480,x:220,z:0,level:0,rotation:0}];}
