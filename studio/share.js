// Linkle paylaşma (kullanıcı 2026-12-14): tasarım linkin # kısmına sıkıştırılır; sunucu yok, # kısmı hiçbir sunucuya gönderilmez.
// Biçim: #t=1<deflate + base64url> · sıkıştırma olmayan eski tarayıcıda #t=0<base64url>. Yüklenen görseller linke sığmaz, eklenmez.
const b64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');};
const bayt=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const EN_COK=2*1024*1024;   // açılmış hâli bundan büyükse okunmaz (bozuk / kötü niyetli link)
async function akit(veri,donusum){const r=new Blob([veri]).stream().pipeThrough(donusum).getReader(),parca=[];let n=0;for(;;){const {done,value}=await r.read();if(done)break;n+=value.length;if(n>EN_COK){await r.cancel();throw Error('Link çok büyük.');}parca.push(value);}const u=new Uint8Array(n);let i=0;for(const p of parca){u.set(p,i);i+=p.length;}return u;}
const dolu=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!==null&&v!==undefined&&v!==''&&v!==false));
// Yalnız yeniden kurulamayan bilgiler: kısa kimlikler; kapı ve bandın yeri bağlı olduğu kabinden hesaplanır; düz cam duvar yazılmaz
export function slim(project){const no=new Map(project.items.map((o,i)=>[o.id,'p'+i]));let images=false;
 const items=project.items.map(o=>{const {image,imageSource,span,walls,...k}=o;if(image)images=true;const t={...dolu(k),id:no.get(o.id)};
  if(o.kind==='ad'){t.wrap=o.wrap!==false;t.seamless=o.seamless!==false;}   // bu ikisinin yokluğu "evet" sayılır
  if(o.hostId!==undefined){t.hostId=no.get(o.hostId);for(const a of ['x','z','level','rotation','size'])delete t[a];}
  if(walls){const w={};for(const [f,c] of Object.entries(walls)){const {image:g,imageSource:_,...d}=c;if(g)images=true;const s=dolu(d);if(Object.keys(s).length>1||s.type!=='glass')w[f]=s;}if(Object.keys(w).length)t.walls=w;}return t;});
 return {images,data:{...dolu({brand:project.brand,color:project.color,band:project.band,light:project.light}),items}};}
export async function encodeDesign(project){const {images,data}=slim(project),ham=new TextEncoder().encode(JSON.stringify(data));return {images,hash:'#t='+(globalThis.CompressionStream?'1'+b64(await akit(ham,new CompressionStream('deflate-raw'))):'0'+b64(ham))};}
export const isShared=hash=>/^#t=[01][\w-]+$/.test(hash||'');
// cleanProject'ten geçirilecek ham tasarım; bozuksa hata verir
export async function decodeDesign(hash){if(!isShared(hash))throw Error('Link geçersiz.');const u=bayt(hash.slice(4)),ham=hash[3]==='1'?await akit(u,new DecompressionStream('deflate-raw')):u;return JSON.parse(new TextDecoder().decode(ham));}
