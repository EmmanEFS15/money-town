/* Money Town pixel engine: original pixel art drawn in code, a tile world you walk around, tap-to-walk.
   Top level only defines things (check.js loads this file in Node). Art is original, in the classic top-down handheld RPG genre style. */
const PX={T:16,OUT:'#2a2433',_c:{}};

/* ---------- pure helpers (tested) ---------- */
// 4-direction BFS. Returns the steps after `from` up to `to`, [] if already there, null if unreachable. blk(x,y) adds dynamic blockers.
PX.path=(solid,w,h,from,to,blk)=>{const[fx,fy]=from,[tx,ty]=to;if(tx<0||ty<0||tx>=w||ty>=h)return null;
 const s=fy*w+fx,t=ty*w+tx;if(s===t)return[];if(solid[t]||blk&&blk(tx,ty))return null;
 const prev=new Int32Array(w*h).fill(-1),q=[s];prev[s]=s;
 for(let i=0;i<q.length&&prev[t]<0;i++){const c=q[i],x=c%w,y=(c/w)|0;
  for(const[dx,dy]of[[0,1],[1,0],[0,-1],[-1,0]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;const n=ny*w+nx;
   if(prev[n]>=0||solid[n]||blk&&blk(nx,ny))continue;prev[n]=c;q.push(n)}}
 if(prev[t]<0)return null;const out=[];for(let c=t;c!==s;c=prev[c])out.push([c%w,(c/w)|0]);return out.reverse()};
PX.hex=c=>{c=c.replace('#','');return[0,2,4].map(i=>parseInt(c.slice(i,i+2),16))};
PX.shade=(c,f)=>{const k=v=>Math.round(clamp(f<1?v*f:v+(255-v)*(f-1),0,255)).toString(16).padStart(2,'0');const[r,g,b]=PX.hex(c);return'#'+k(r)+k(g)+k(b)};
PX.hash=(x,y)=>{let h=Math.imul(x*374761393+y*668265263,1274126177);return((h^h>>>13)>>>0)%997};
// 3x5 pixel font, row by row
PX.FONT={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
 0:'111101101101111',1:'010110010010111',2:'110001010100111',3:'110001010001110',4:'101101111001001',5:'111100110001110',6:'011100111101111',7:'111001010010010',8:'111101111101111',9:'111101111001110',
 '-':'000000111000000',"'":'010010000000000','!':'010010010000010','.':'000000000000010',':':'000010000010000','/':'001001010100100','+':'000010111010000','₱':'110111110111100',' ':'000000000000000','?':'110001010000010',',':'000000000010100'};
PX.tw=(s,k=1)=>Math.max(0,String(s).length*4*k-k);

/* ---------- drawing (runtime only) ---------- */
PX.cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
PX.text=(x,s,X,Y,col,k=1)=>{x.fillStyle=col;let cx=Math.round(X);for(const ch of String(s).toUpperCase()){const g=PX.FONT[ch==='−'?'-':ch]||PX.FONT['?'];for(let i=0;i<15;i++)if(g[i]==='1')x.fillRect(cx+(i%3)*k,Math.round(Y)+((i/3)|0)*k,k,k);cx+=4*k}};
// Draw a 1px outline in `col` around every opaque shape on the canvas
PX.outline=(cv,col=PX.OUT)=>{const x=cv.getContext('2d'),{width:w,height:h}=cv,d=x.getImageData(0,0,w,h),a=d.data,src=new Uint8ClampedArray(a),[r,g,b]=PX.hex(col);
 for(let y=0;y<h;y++)for(let i=0;i<w;i++){const k=(y*w+i)*4;if(src[k+3])continue;
  if(i>0&&src[k-1]||i<w-1&&src[k+7]||y>0&&src[k-w*4+3]||y<h-1&&src[k+w*4+3]){a[k]=r;a[k+1]=g;a[k+2]=b;a[k+3]=255}}
 x.putImageData(d,0,0);return cv};
const pxr=(x,c,X,Y,W=1,H=1)=>{x.fillStyle=c;x.fillRect(X,Y,W,H)};

/* ---------- people: 16x16, 3 frames per direction, auto-outlined ---------- */
PX.SKINS=['#f1c9a0','#e0ac69','#c68642','#8d5524'];
PX.person=look=>{const key='p'+JSON.stringify(look);if(PX._c[key])return PX._c[key];
 const L={skin:'#e0ac69',hair:'#2b1d14',style:'short',shirt:'#4c8dff',pants:'#3a3f58',shoe:'#2a2433',hat:'#ff5d5d',...look};
 const mk=(dir,f)=>{const c=PX.cv(16,16),x=c.getContext('2d'),p=(col,X,Y,W,H)=>pxr(x,col,X,Y,W,H),st=f===1?1:f===2?-1:0;
  if(dir==='down'||dir==='up'){
   // legs and shoes
   p(L.pants,5,13,6,1);p(L.pants,5,14,2,st===1?0:1);p(L.pants,9,14,2,st===-1?0:1);p(L.shoe,5,st===1?14:15,2,1);p(L.shoe,9,st===-1?14:15,2,1);
   // body and arms
   p(L.shirt,5,9,6,4);p(L.shirt,4,9,1,3);p(L.shirt,11,9,1,3);p(L.skin,4,st===-1?11:12,1,1);p(L.skin,11,st===1?11:12,1,1);
   if(L.style==='long'&&dir==='up')p(L.hair,4,3,8,7);
   // head
   p(L.skin,5,3,6,6);p(L.skin,4,4,1,4);p(L.skin,11,4,1,4);
   if(dir==='down'){
    if(L.style==='long')p(L.hair,4,3,1,6),p(L.hair,11,3,1,6);
    if(L.style==='cap'){p(L.hat,5,1,6,3);p(L.hat,4,2,8,2);p(PX.shade(L.hat,.75),4,4,8,1)}
    else{p(L.hair,6,1,4,1);p(L.hair,5,2,6,2);p(L.hair,4,3,1,2);p(L.hair,11,3,1,2);if(L.style==='bun')p(L.hair,7,0,2,1)}
    p(PX.OUT,6,6,1,1);p(PX.OUT,9,6,1,1);p(PX.shade(L.skin,.85),7,8,2,1)}
   else{if(L.style==='cap'){p(L.hat,4,1,8,4)}else{p(L.hair,5,1,6,1);p(L.hair,4,2,8,6);if(L.style==='bun')p(L.hair,7,0,2,1)}}}
  else{// facing right (left is mirrored)
   p(L.pants,6,13,4,1);if(st){p(L.pants,5,14,2,1);p(L.pants,9,14,2,1);p(L.shoe,4,15,2,1);p(L.shoe,10,15,2,1)}else{p(L.pants,6,14,4,1);p(L.shoe,6,15,4,1)}
   p(L.shirt,6,9,4,4);if(L.style==='long')p(L.hair,4,3,2,7);
   p(L.skin,5,3,6,6);p(L.skin,11,5,1,2);
   if(L.style==='cap'){p(L.hat,5,1,6,3);p(L.hat,9,3,3,1)}else{p(L.hair,5,1,5,1);p(L.hair,4,2,6,2);p(L.hair,4,4,2,3);if(L.style==='bun')p(L.hair,3,2,2,2)}
   p(PX.OUT,9,6,1,1);p(L.shirt,7+st,9,2,3);p(L.skin,7+st,12,2,1)}
  // optional extras (Chicken Shop): apron, tie, backpack or delivery box
  if(dir==='down'){if(L.pack)p(L.pack,5,9,1,3),p(L.pack,10,9,1,3);if(L.apron)p(L.apron,6,10,4,3),p(L.apron,6,9,1,1),p(L.apron,9,9,1,1);if(L.tie)p(L.tie,7,9,2,1),p(L.tie,8,10,1,2)}
  else if(dir==='up'){if(L.apron)p(L.apron,5,11,6,1);if(L.pack)p(L.pack,5,9,6,4),p(PX.shade(L.pack,.75),5,12,6,1),p(PX.shade(L.pack,1.25),6,10,4,1)}
  else{if(L.pack)p(L.pack,2,8,4,5),p(PX.shade(L.pack,.75),2,12,4,1);if(L.apron)p(L.apron,9,10,1,3);if(L.tie)p(L.tie,9,9,1,2)}
  PX.outline(c);
  if(dir==='left'){const m=PX.cv(16,16),mx=m.getContext('2d');mx.translate(16,0);mx.scale(-1,1);mx.drawImage(c,0,0);return m}
  return c};
 const out={};for(const d of['down','up','right','left'])out[d]=[0,1,2].map(f=>mk(d,f));return PX._c[key]=out};

/* ---------- tiles ---------- */
PX.LEGEND={'.':'grass','f':'flower','-':'path','#':'road','_':'roadm','=':'side','~':'water',':':'sand','"':'paddy','+':'plaza','T':'tree','C':'coco','l':'lamp','x':'fence','h':'hedge','o':'dirt'};
PX.SOLID={water:1,tree:1,coco:1,lamp:1,fence:1,hedge:1,kwall:1,swall:1,fwall:1,fwin:1,rail:1};
PX.tile=(x,n,X,Y,v,f=0)=>{const p=(c,a,b,w=1,h=1)=>pxr(x,c,X+a,Y+b,w,h),g=()=>{p('#79c95f',0,0,16,16);if(v%3===0)p('#6cb854',3+v%7,4,1,1),p('#6cb854',10,11-v%4,1,1);if(v%5===1)p('#8fd877',v%11,v%13,1,1),p('#8fd877',12,2,1,1)};
 switch(n){
  case'grass':g();break;
  case'flower':g();for(let k=0;k<3;k++){const a=(v*7+k*5)%13+1,b=(v*3+k*7)%12+2;p(['#ff7a8a','#ffd84a','#ffffff'][(v+k)%3],a,b,2,2);p('#4f9a3c',a,b+2,1,1)}break;
  case'path':p('#e3c48f',0,0,16,16);p('#cfae78',v%13,v%9+3,2,1);p('#cfae78',(v*3)%14,(v*5)%14,1,1);break;
  case'dirt':p('#b98b5e',0,0,16,16);p('#a57a50',v%12,v%10+2,3,1);p('#c99a6a',(v*5)%13,(v*3)%13,2,1);break;
  case'road':p('#5d6170',0,0,16,16);p('#555968',v%14,v%11,1,1);break;
  case'roadm':p('#5d6170',0,0,16,16);p('#f4f1e8',2,7,8,2);break;
  case'side':p('#d8d1c3',0,0,16,16);p('#c4bba9',0,0,16,1);p('#c4bba9',0,0,1,16);p('#e6e0d4',1,1,1,1);break;
  case'plaza':p((X/16+Y/16)%2?'#e8dcc6':'#dccfb6',0,0,16,16);break;
  case'sand':p('#f0dca2',0,0,16,16);p('#e2c987',v%13,v%11,1,1);p('#e2c987',(v*7)%14,(v*3)%14,1,1);break;
  case'water':p('#4aa8e0',0,0,16,16);p('#8fd3f7',(v+f*5)%12,(v*3)%12+2,3,1);p('#8fd3f7',(v*7+f*6)%11+2,(v*5)%10+3,2,1);break;
  case'paddy':p('#a6d46b',0,0,16,16);for(let k=1;k<16;k+=4)p('#6aa84a',k,1+(v+k)%3,1,12);p('#9ad0dc',(v*3)%12,14,3,1);break;
  case'fence':g();p('#b07a42',0,6,16,2);p('#b07a42',0,11,16,2);p('#8a5a35',2,4,2,11);p('#8a5a35',11,4,2,11);break;
  case'hedge':g();p('#2f8a47',1,3,14,12);p('#3fae5a',2,4,12,5);p('#4fc06a',4,5,3,2);break;
  case'tree':g();p('rgba(0,0,0,.18)',2,12,12,4);p('#8a5a35',6,4,4,11);break;
  case'coco':g();p('rgba(0,0,0,.15)',3,13,10,3);p('#a8743f',7,0,3,15);p('#8a5a35',7,3,3,1);p('#8a5a35',8,8,2,1);break;
  case'lamp':g();p('#555a66',7,2,2,13);p('#3d414c',6,14,4,2);break;
  // Chicken Shop interiors (v10)
  case'kfloor':p('#e9edf1',0,0,16,16);p('#dde3ea',0,0,8,8);p('#dde3ea',8,8,8,8);p('#cfd6df',0,15,16,1);p('#cfd6df',15,0,1,16);break;
  case'ffloor':p('#e3b27a',0,0,16,16);p('#d29e66',0,7,16,1);p('#d29e66',0,15,16,1);p('#d29e66',(v%5)*3+1,0,1,7);p('#d29e66',(v%7)*2+1,8,1,7);p('#eec594',(v*3)%13,(v%2)*8+3,2,1);break;
  case'qspot':PX.tile(x,'ffloor',X,Y,v);p('#ffbf1f',3,5,10,1);p('#ffbf1f',3,12,10,1);p('#ffbf1f',3,5,1,8);p('#ffbf1f',12,5,1,8);break;
  case'pspot':PX.tile(x,'plaza',X,Y,v);p('#ffbf1f',3,5,10,1);p('#ffbf1f',3,12,10,1);p('#ffbf1f',3,5,1,8);p('#ffbf1f',12,5,1,8);break;
  case'kwall':p('#f6f1e6',0,0,16,16);for(let j=4;j<13;j+=4)p('#e3dccb',0,j,16,1);p('#e3dccb',((Y/16|0)+(X/16|0))%2?3:11,0,1,13);p('#c9bfa9',0,13,16,3);p('#b3a891',0,15,16,1);break;
  case'swall':p('#5e4b3e',0,0,16,16);p('#7a6352',3,0,10,16);p('#8d7461',5,0,2,16);break;
  case'fwall':p('#5e4b3e',0,0,16,4);p('#efe2c8',0,4,16,12);p('#d9c9ab',0,13,16,3);p('#c9b89a',(v%3)*5+2,7,3,1);break;
  case'fwin':p('#5e4b3e',0,0,16,4);p('#efe2c8',0,4,16,12);p(PX.OUT,1,5,14,8);p('#bfe3f5',2,6,12,6);p('#e8f6ff',3,7,3,1);p(PX.OUT,8,5,1,8);p('#d9c9ab',0,13,16,3);break;
  case'cdoor':PX.tile(x,'ffloor',X,Y,v);p('#5e4b3e',0,0,2,16);p('#5e4b3e',14,0,2,16);p('#3f6f4a',3,3,10,11);p('#4f8a5c',4,5,8,1);p('#4f8a5c',4,9,8,1);break;
  case'mdoor':PX.tile(x,'plaza',X,Y,v);p('#9aa3b5',0,0,2,16);p('#9aa3b5',14,0,2,16);p('#c94f7c',3,4,10,9);p('#e07a9a',4,6,8,1);p('#e07a9a',4,9,8,1);break;
  case'kgate':PX.tile(x,'kfloor',X,Y,v);p('#9aa3b5',0,0,3,3);p('#9aa3b5',13,0,3,3);p('#b07a42',3,1,4,1);p('#b07a42',9,1,4,1);break;
  case'stool':PX.tile(x,'kfloor',X,Y,v);p('rgba(0,0,0,.15)',4,11,8,3);p(PX.OUT,4,6,8,6);p('#c0392b',5,7,6,3);p('#e0503c',5,7,6,1);break;
  case'kmop':PX.tile(x,'kfloor',X,Y,v);p(PX.OUT,9,7,6,7);p('#4c8dff',10,8,4,5);p('#9fc4ff',10,8,4,1);p('#b07a42',4,1,1,12);p('#e8e2d0',2,12,5,3);break;
  case'rail':p('#efe9df',0,0,16,16);p(PX.OUT,0,5,16,11);p('#cfc6b6',0,6,16,10);p('#b3a891',0,14,16,2);p('#3fae5a',1,1,6,6);p('#2f8a47',2,3,4,4);p('#3fae5a',9,0,6,7);p('#55c26c',10,1,3,2);break;
  default:g()}};
// Canopies and lamp heads drawn on the layer above people, so you can walk "under" them
PX.over=(x,n,X,Y,v)=>{const p=(c,a,b,w=1,h=1)=>pxr(x,c,X+a,Y+b,w,h);
 if(n==='tree'){p('#246f39',0,-13,16,19);p('#246f39',-2,-9,20,12);p('#2f8a47',1,-14,14,17);p('#3fae5a',2,-13,10,8);p('#55c26c',4,-12,4,3);if(v%2)p('#ffbf1f',3,-4,2,2),p('#ffbf1f',11,-8,2,2),p('#ffbf1f',8,1,2,2)}
 if(n==='coco'){const c='#3f9a4a',d='#5cbf5e';p('#8a5a35',6,-4,5,4);p(c,0,-8,7,2);p(c,10,-8,7,2);p(c,-2,-6,4,2);p(c,13,-6,4,2);p(d,3,-12,4,4);p(d,10,-12,4,4);p(c,6,-14,5,6);p(d,1,-9,5,2);p(d,11,-9,5,2);p('#7a5230',7,-3,2,2);p('#7a5230',9,-2,2,2)}
 if(n==='lamp'){p('#555a66',7,-4,2,6);p('#3d414c',4,-6,8,2);p('#fff3c4',5,-4,6,2)}};

/* ---------- buildings: each kind has a default size (tiles), a door tile, and a draw(x,W,H,o,door) that may add night lights ---------- */
const BX={
 wall(x,X,Y,W,H,c){pxr(x,c,X,Y,W,H);pxr(x,PX.shade(c,.86),X,Y+H-2,W,2);pxr(x,PX.OUT,X,Y,1,H);pxr(x,PX.OUT,X+W-1,Y,1,H);pxr(x,PX.OUT,X,Y+H-1,W,1)},
 tin(x,X,Y,W,H,c){pxr(x,c,X,Y,W,H);for(let i=X+1;i<X+W;i+=3)pxr(x,PX.shade(c,.8),i,Y,1,H);pxr(x,PX.shade(c,.6),X,Y+H-2,W,2);pxr(x,PX.OUT,X,Y,W,1);pxr(x,PX.OUT,X,Y,1,H);pxr(x,PX.OUT,X+W-1,Y,1,H)},
 tiles(x,X,Y,W,H,c){pxr(x,c,X,Y,W,H);for(let j=Y+3;j<Y+H-1;j+=4){pxr(x,PX.shade(c,.78),X,j,W,1);for(let i=X+((j/4)%2?1:3);i<X+W;i+=4)pxr(x,PX.shade(c,1.15),i,j-2,2,1)}pxr(x,PX.shade(c,.6),X,Y+H-2,W,2);pxr(x,PX.OUT,X,Y,W,1);pxr(x,PX.OUT,X,Y,1,H);pxr(x,PX.OUT,X+W-1,Y,1,H)},
 win(x,X,Y,W,H,L,o){pxr(x,PX.OUT,X,Y,W,H);pxr(x,'#a9d8ff',X+1,Y+1,W-2,H-2);pxr(x,'#e8f6ff',X+1,Y+1,2,1);pxr(x,'#7fb8e6',X+1,Y+H-2,W-2,1);if(W>6)pxr(x,PX.OUT,X+(W>>1),Y,1,H);L.push([X+1,Y+1,W-2,H-2])},
 door(x,X,Y,W=8,H=11,c='#8a5a35'){pxr(x,PX.OUT,X-1,Y-1,W+2,H+1);pxr(x,c,X,Y,W,H);pxr(x,PX.shade(c,.8),X+1,Y+1,W-2,H-3);pxr(x,'#ffbf1f',X+W-3,Y+(H>>1),1,1)},
 sign(x,t,cx,Y,bg,fg='#fff'){const w=PX.tw(t)+4;const X=Math.round(cx-w/2);pxr(x,PX.OUT,X-1,Y-1,w+2,9);pxr(x,bg,X,Y,w,7);PX.text(x,t,X+2,Y+1,fg)},
 doorAt(o,dr,W,H){return[dr[0]*16+4,dr[1]*16+(H-dr[1]*16>=16?4:0)]}};
PX.BLD={
 house:{w:4,h:3,door:[2,2],draw(x,W,H,o,dr,L){const roof=o.roof||'#c0504d',wall=o.wall||'#f3e2c0';BX.tiles(x,0,0,W,18,roof);BX.wall(x,1,18,W-2,H-18,wall);BX.win(x,6,24,14,10,L);BX.door(x,dr[0]*16+4,H-12);if(o.sign)BX.sign(x,o.sign,W/2,9,o.signbg||'#2d4a3e')}},
 nipa:{w:3,h:3,door:[1,2],draw(x,W,H,o,dr,L){pxr(x,'#8a5a35',4,H-6,2,6);pxr(x,'#8a5a35',W-6,H-6,2,6);BX.wall(x,2,20,W-4,H-26,'#d9b77a');for(let i=4;i<W-3;i+=3)pxr(x,'#c29a5c',i,21,1,H-28);BX.door(x,dr[0]*16+4,H-17,8,11,'#a07850');pxr(x,PX.OUT,0,1,W,20);pxr(x,'#c9a35a',1,2,W-2,18);for(let j=5;j<20;j+=4)pxr(x,'#a8843f',1,j,W-2,1);BX.win(x,W-14,24,8,7,L)}},
 sari:{w:4,h:3,door:[3,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,14,o.roof||'#3f8fb0');BX.wall(x,1,14,W-2,H-14,o.wall||'#f2d27a');BX.sign(x,o.sign||'SARI-SARI',(W-16)/2+2,16,o.signbg||'#c0392b');
  pxr(x,PX.OUT,4,25,W-24,16);pxr(x,'#5a3a22',5,26,W-26,14);const cols=['#ff5d5d','#ffd84a','#4c8dff','#ff9f1c','#fff','#3fae5a'];for(let i=0;i<10;i++)pxr(x,cols[i%6],7+i*4,27+(i%2)*2,3,4);for(let i=6;i<W-21;i+=4)pxr(x,'#9aa3b5',i,26,1,14);pxr(x,'#b07a42',3,40,W-22,2);L.push([5,26,W-26,14]);BX.door(x,dr[0]*16+4,H-12)}},
 carinderia:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,14,o.roof||'#d9534f');BX.wall(x,1,14,W-2,H-14,o.wall||'#fff2d6');BX.sign(x,o.sign||'CARINDERIA',W/2,16,o.signbg||'#7a4b2a');
  pxr(x,PX.OUT,27,27,W-31,13);pxr(x,'#b07a42',28,28,W-33,11);for(let i=0;i<3;i++){pxr(x,'#9aa3b5',30+i*10,24,8,6);pxr(x,'#c9ccd6',31+i*10,24,6,1)}pxr(x,'#fff',33,19,1,3);pxr(x,'#fff',44,18,1,3);L.push([28,28,W-33,11]);BX.door(x,dr[0]*16+4,H-12,8,11,'#5a3a22')}},
 milktea:{w:3,h:2,door:[1,1],draw(x,W,H,o,dr,L){for(let i=0;i<W;i+=6)pxr(x,i%12?'#f7ead2':'#8a5a35',i,0,6,9);pxr(x,PX.OUT,0,0,W,1);pxr(x,PX.OUT,0,9,W,1);BX.wall(x,2,10,W-4,H-10,o.wall||'#f4e3c3');BX.sign(x,o.sign||'MILK TEA',W/2,11,o.signbg||'#8a5a35');
  pxr(x,PX.OUT,W-12,20,7,10);pxr(x,'#e8c9a0',W-11,21,5,8);pxr(x,'#3a2a20',W-11,27,5,2);pxr(x,'#ff9fb0',W-9,17,1,4);L.push([5,20,12,8]);BX.door(x,dr[0]*16+4,H-12,8,11,'#b07a42')}},
 laundry:{w:4,h:3,door:[3,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,12,o.roof||'#5b7fb8');BX.wall(x,1,12,W-2,H-12,o.wall||'#d7ecff');BX.sign(x,o.sign||'LAUNDRY',(W-16)/2+2,14,o.signbg||'#2a6fb0');
  pxr(x,PX.OUT,4,24,W-22,18);pxr(x,'#eaf5ff',5,25,W-24,16);for(let i=0;i<3;i++){pxr(x,'#fff',7+i*13,27,10,12);pxr(x,PX.OUT,10+i*13,30,5,5);pxr(x,'#7fb8e6',11+i*13,31,3,3)}L.push([5,25,W-24,16]);BX.door(x,dr[0]*16+4,H-12)}},
 water:{w:4,h:3,door:[3,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,12,o.roof||'#2a6fb0');BX.wall(x,1,12,W-2,H-12,o.wall||'#e6f4ff');BX.sign(x,o.sign||'WATER',(W-16)/2+2,14,o.signbg||'#1f5f9a');
  pxr(x,PX.OUT,4,24,W-22,18);pxr(x,'#cfe8ff',5,25,W-24,16);for(let i=0;i<4;i++){pxr(x,'#4aa8e0',7+i*10,29,8,11);pxr(x,'#8fd3f7',8+i*10,30,2,6);pxr(x,'#1f5f9a',9+i*10,27,4,2)}L.push([5,25,W-24,16]);BX.door(x,dr[0]*16+4,H-12)}},
 boarding:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,9,o.roof||'#8c5a8a');BX.wall(x,1,9,W-2,H-9,o.wall||'#f6e6c8');pxr(x,PX.shade(o.wall||'#f6e6c8',.85),1,26,W-2,2);
  for(let i=0;i<3;i++)BX.win(x,6+i*19,12,11,9,L);BX.win(x,W-22,31,14,9,L);BX.sign(x,o.sign||'ROOMS',W/2,H-10,o.signbg||'#c0392b');BX.door(x,dr[0]*16+4,H-12)}},
 bank:{w:5,h:4,door:[2,3],draw(x,W,H,o,dr,L){const c=o.wall||'#eef0f7';pxr(x,PX.OUT,2,5,W-4,14);for(let j=0;j<14;j++)pxr(x,o.roof||'#d9dcea',W/2-j*2.6-2,6+j,j*5.2+4,1);BX.sign(x,o.sign||'BANK',W/2,10,o.signbg||'#2a6fb0');
  BX.wall(x,4,19,W-8,H-23,c);for(let i=0;i<4;i++){pxr(x,PX.OUT,9+i*18,21,7,H-27);pxr(x,'#fff',10+i*18,21,5,H-28)}pxr(x,PX.OUT,1,H-5,W-2,5);pxr(x,'#c9ccd8',2,H-4,W-4,4);BX.door(x,dr[0]*16+4,H-16,8,11,'#5b6b8c');L.push([W/2-6,24,12,8])}},
 church:{w:5,h:5,door:[2,4],draw(x,W,H,o,dr,L){BX.tiles(x,0,22,W,14,'#b5553e');BX.wall(x,2,36,W-4,H-36,'#f1ead8');BX.wall(x,W/2-12,4,24,32,'#f1ead8');BX.tiles(x,W/2-14,0,28,6,'#b5553e');pxr(x,PX.OUT,W/2-2,-1,4,1);
  pxr(x,PX.OUT,W/2-5,10,10,13);pxr(x,'#5a4a3a',W/2-4,11,8,12);pxr(x,'#ffd84a',W/2-1,14,2,6);pxr(x,'#ffd84a',W/2-3,16,6,2);BX.win(x,8,42,8,14,L);BX.win(x,W-16,42,8,14,L);pxr(x,PX.OUT,dr[0]*16-1,H-20,18,20);pxr(x,'#7a4b2a',dr[0]*16,H-19,16,19);pxr(x,'#5a3a22',dr[0]*16+7,H-19,2,19)}},
 palengke:{w:6,h:3,door:[2,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,16,o.roof||'#d97a2b');BX.sign(x,o.sign||'PALENGKE',W/2,3,'#7a4b2a');pxr(x,PX.OUT,1,16,W-2,H-16);pxr(x,'#e9dcc2',2,16,W-4,H-17);
  for(let i=0;i<5;i++){const X=6+i*18;pxr(x,PX.OUT,X-1,27,16,8);pxr(x,'#b07a42',X,28,14,6);for(let k=0;k<6;k++)pxr(x,['#ff5d5d','#ffd84a','#ff9f1c','#3fae5a','#a64d79','#ffffff'][(i+k)%6],X+1+k*2,26+(k%2),2,2)}pxr(x,'#8a8f9e',dr[0]*16,H-10,16,10);L.push([2,17,W-4,8])}},
 school:{w:6,h:4,door:[3,3],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,10,'#8a3a38');BX.wall(x,1,10,W-2,H-10,'#f4ecd8');pxr(x,'#8a3a38',1,34,W-2,2);for(let i=0;i<5;i++){BX.win(x,5+i*18,14,12,10,L);if(i!==3)BX.win(x,5+i*18,40,12,10,L)}BX.sign(x,'SCHOOL',W/2-10,27,'#8a3a38');BX.door(x,dr[0]*16+4,H-12)}},
 hall:{w:5,h:3,door:[2,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,13,'#3f6fb0');BX.wall(x,1,13,W-2,H-13,'#f5f0e6');BX.sign(x,o.sign||'BRGY HALL',W/2,15,o.signbg||'#3f6fb0');BX.win(x,6,26,14,10,L);BX.win(x,W-20,26,14,10,L);BX.door(x,dr[0]*16+4,H-12)}},
 hospital:{w:5,h:4,door:[2,3],draw(x,W,H,o,dr,L){BX.wall(x,1,4,W-2,H-4,'#f7fafc');pxr(x,PX.OUT,0,3,W,2);pxr(x,'#c9d3dd',1,4,W-2,2);pxr(x,'#1e9e6a',W/2-5,8,10,3);pxr(x,'#1e9e6a',W/2-5,14,10,3);pxr(x,'#1e9e6a',W/2-5,8,3,9);pxr(x,'#1e9e6a',W/2+2,8,3,9);
  for(let i=0;i<4;i++)BX.win(x,6+i*19,22,11,9,L);BX.sign(x,'HOSPITAL',W/2,35,'#1e9e6a');BX.door(x,dr[0]*16+4,H-12,8,11,'#5b8cc0')}},
 gov:{w:5,h:3,door:[2,2],draw(x,W,H,o,dr,L){BX.tiles(x,0,0,W,12,'#7a8aa8');BX.wall(x,1,12,W-2,H-12,'#e8eef7');BX.sign(x,o.sign||'GOV OFFICE',W/2,14,'#2a4a8a');BX.win(x,6,26,14,10,L);BX.win(x,W-20,26,14,10,L);BX.door(x,dr[0]*16+4,H-12,8,11,'#2a4a8a')}},
 padala:{w:3,h:3,door:[1,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,12,'#e07a2b');BX.wall(x,1,12,W-2,H-12,'#ffe1bd');BX.sign(x,o.sign||'PADALA',W/2,14,'#c0392b');pxr(x,PX.OUT,W-15,25,12,9);pxr(x,'#fff8e8',W-14,26,10,7);pxr(x,'#c98a00',W-14,26,5,3);pxr(x,'#c98a00',W-9,26,5,3);BX.door(x,dr[0]*16+4,H-12)}},
 training:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,12,'#6b7a4a');BX.wall(x,1,12,W-2,H-12,'#f0e6d2');BX.sign(x,'TRAINING',W/2,14,'#5a4a2a');BX.win(x,W-28,26,22,10,L);BX.door(x,dr[0]*16+4,H-12)}},
 netcafe:{w:3,h:3,door:[1,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,12,'#444a5c');BX.wall(x,1,12,W-2,H-12,'#3a3f58');BX.sign(x,'NET CAFE',W/2,14,'#1d2030','#7ff0ff');pxr(x,PX.OUT,W-17,25,14,9);pxr(x,'#1d2030',W-16,26,12,7);pxr(x,'#7ff0ff',W-15,27,4,3);pxr(x,'#7ff0ff',W-10,27,4,3);L.push([W-16,26,12,7]);BX.door(x,dr[0]*16+4,H-12)}},
 mall:{w:7,h:4,door:[3,3],draw(x,W,H,o,dr,L){BX.wall(x,1,6,W-2,H-6,'#e9e4f0');pxr(x,PX.OUT,0,5,W,3);pxr(x,'#c94f7c',1,6,W-2,1);BX.sign(x,o.sign||'MALL',W/2,10,o.signbg||'#c94f7c');for(let i=0;i<5;i++)BX.win(x,6+i*21,22,16,22,L);BX.door(x,dr[0]*16+2,H-14,12,13,'#7fb8e6')}},
 tower:{w:4,h:5,door:[1,4],draw(x,W,H,o,dr,L){BX.wall(x,2,0,W-4,H,'#6f8fb8');for(let j=4;j<H-20;j+=8)for(let i=6;i<W-8;i+=8){pxr(x,'#a9d8ff',i,j,6,6);L.push([i,j,6,6])}BX.sign(x,o.sign||'OFFICE',W/2,H-20,o.signbg||'#2a4a8a');BX.door(x,dr[0]*16+4,H-12,8,11,'#a9d8ff')}},
 terminal:{w:5,h:2,draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,10,'#c0392b');pxr(x,'#555a66',4,10,2,H-10);pxr(x,'#555a66',W-6,10,2,H-10);pxr(x,PX.OUT,10,H-9,W-20,4);pxr(x,'#b07a42',11,H-8,W-22,2);BX.sign(x,'TERMINAL',W/2,12,'#7a4b2a')}},
 jeep:{w:3,h:2,door:[1,1],draw(X,W,H,o,dr,L){const body=PX.cv(W,H),x=body.getContext('2d'),c=o.col||'#d9d9e0',b=PX.shade(c,.75);pxr(x,PX.OUT,1,6,W-2,20);pxr(x,c,2,7,W-4,18);pxr(x,'#ff5d5d',2,17,W-4,2);pxr(x,'#ffd84a',2,19,W-4,1);pxr(x,'#4c8dff',2,20,W-4,1);
  const wins=[];for(let i=6;i<W-10;i+=7){pxr(x,PX.OUT,i,9,6,6);pxr(x,'#a9d8ff',i+1,10,4,4);wins.push([i+1,10,4,4])}pxr(x,b,W-9,8,6,9);pxr(x,'#c9ccd6',W-3,12,2,10);pxr(x,PX.OUT,4,0,W-12,7);pxr(x,'#fff8e0',5,1,W-14,5);
  for(const wx of[8,W-12]){pxr(x,PX.OUT,wx-1,H-8,10,8);pxr(x,'#3a3f48',wx,H-7,8,6);pxr(x,'#c9ccd6',wx+3,H-5,2,2)}
  if(o.flip){X.save();X.translate(W,0);X.scale(-1,1);X.drawImage(body,0,0);X.restore();wins.forEach(([a,b2,w,h])=>L.push([W-a-w,b2,w,h]))}else{X.drawImage(body,0,0);L.push(...wins)}
  const t=String(o.route||'BAYAN').slice(0,Math.floor((W-14)/4));PX.text(X,t,(o.flip?11:7)+Math.floor((W-14-PX.tw(t))/2),1,'#c0392b')}},
 fountain:{w:2,h:2,draw(x,W,H,o,dr,L){pxr(x,PX.OUT,1,6,W-2,H-8);pxr(x,'#c9ccd8',2,7,W-4,H-10);pxr(x,'#4aa8e0',4,9,W-8,H-15);pxr(x,'#8fd3f7',8,11,6,1);pxr(x,'#c9ccd8',W/2-2,2,4,12);pxr(x,'#8fd3f7',W/2-1,0,2,4)}},
 court:{w:5,h:3,walk:1,draw(x,W,H,o,dr,L){pxr(x,'#c4704a',0,0,W,H);pxr(x,'#e8e0d0',1,1,W-2,1);pxr(x,'#e8e0d0',1,H-2,W-2,1);pxr(x,'#e8e0d0',1,1,1,H-2);pxr(x,'#e8e0d0',W-2,1,1,H-2);pxr(x,'#e8e0d0',W/2,1,1,H-2);pxr(x,'#e8e0d0',W/2-5,H/2-5,10,10);pxr(x,'#c4704a',W/2-4,H/2-4,8,8);pxr(x,'#e8e0d0',W/2,1,1,H-2);
  for(const X of[2,W-6]){pxr(x,'#555a66',X,H/2-1,4,2);pxr(x,'#fff',X+(X<9?3:-2),H/2-4,3,8)}}},
 lot:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){pxr(x,'#b98b5e',1,1,W-2,H-2);for(let k=0;k<14;k++)pxr(x,'#a57a50',(k*17)%(W-6)+2,(k*11)%(H-6)+2,3,1);pxr(x,'#8a5a35',0,0,W,1);pxr(x,'#8a5a35',0,H-1,W,1);pxr(x,'#8a5a35',0,0,1,H);pxr(x,'#8a5a35',W-1,0,1,H);
  const t=o.sign||'FOR RENT';pxr(x,'#8a5a35',dr[0]*16+7,H-14,2,10);BX.sign(x,t,dr[0]*16+8,H-22,o.signbg||'#fff8e0','#7a4b2a');if(o.flood){pxr(x,'#6fb8e0',W-16,6,10,3);pxr(x,'#6fb8e0',W-22,10,8,2)}}},
 house2:{w:3,h:3,door:[1,2],draw(x,W,H,o,dr,L){BX.tin(x,0,0,W,16,o.roof||'#3f8fb0');BX.wall(x,1,16,W-2,H-16,o.wall||'#ffe7c2');BX.win(x,W-15,22,10,9,L);BX.door(x,dr[0]*16+4,H-12)}}};
Object.assign(PX.BLD,{
 panaderya:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);
  BX.tin(x,0,0,W,12,o.roof||'#c0504d');
  // brick chimney on the roof, steam rising off it
  p(PX.OUT,45,5,10,1);p(PX.OUT,46,5,8,7);p('#b5553e',47,6,6,6);p('#8a3a2a',47,8,6,1);p('#8a3a2a',47,10,6,1);p('#8a3a2a',49,6,1,2);p('#8a3a2a',51,9,1,1);
  p('#e8eaf0',48,3,3,2);p('#ffffff',48,3,2,1);p('#e8eaf0',51,1,3,2);p('#ffffff',51,1,2,1);p('#ffffff',55,2,2,1);
  BX.wall(x,1,12,W-2,H-12,o.wall||'#fbe6c2');BX.sign(x,o.sign||'PANADERYA',W/2,14,o.signbg||'#a0522d');
  // display window: two metal trays of pandesal
  p(PX.OUT,31,24,29,20);p('#f7dcaa',32,25,27,18);
  const bun=(X,Y)=>{p('#e9a94e',X+1,Y,2,1);p('#c9792e',X,Y+1,4,1);p('#f6d27a',X+1,Y,1,1);p('#9a5420',X,Y+2,4,1)},
   roll=(X,Y)=>{p('#e9a94e',X+1,Y,3,1);p('#f6d27a',X+1,Y,1,1);p('#c9792e',X,Y+1,5,2);p('#e9a94e',X+1,Y+1,2,1);p('#9a5420',X+1,Y+3,3,1);p('#a85d22',X,Y+2,1,1);p('#a85d22',X+4,Y+2,1,1)};
  for(const ty of[32,40]){for(let i=0;i<4;i++)roll(34+i*6,ty-4);p('#9aa3b5',32,ty,27,1);p('#c9ccd6',32,ty+1,27,1)}
  p('#ffffff',33,26,3,1);p('#ffffff',33,26,1,2);L.push([32,25,27,18]);
  // bilao (round woven tray) of rolls on a stool by the door
  p('#7a4b2a',6,42,1,5);p('#7a4b2a',14,42,1,5);p(PX.OUT,5,41,11,2);p('#b07a42',6,41,9,1);
  p(PX.OUT,5,34,11,7);p(PX.OUT,3,35,15,5);p('#c9a35a',4,36,13,3);p('#c9a35a',6,35,9,5);p('#a8843f',6,39,9,1);
  bun(5,35);bun(9,34);bun(13,35);bun(7,37);bun(11,37);
  BX.door(x,dr[0]*16+4,H-12,8,11,'#8a5a35')}},
 lechon:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);
  BX.tin(x,0,0,W,12,o.roof||'#d9534f');BX.wall(x,1,12,W-2,H-12,o.wall||'#fff1dc');BX.sign(x,o.sign||'LECHON',W/2,14,o.signbg||'#7a4b2a');
  // glass rotisserie: steel frame, warm lamp glow, golden chickens on two spits
  p(PX.OUT,31,23,29,22);p('#c9ccd6',32,24,27,20);p('#ffe9b0',33,25,25,17);p('#fff6d8',33,25,25,1);
  const hen=(X,Y)=>{const D='#6a2a0a';p(D,X+1,Y+1,5,1);p(D,X,Y+2,7,3);p(D,X+1,Y+5,5,1);p(D,X+5,Y,3,3);
   p('#d0802a',X+1,Y+2,5,3);p('#f4b04a',X+2,Y+2,2,1);p('#fff0b0',X+2,Y+2,1,1);p('#a8561c',X+2,Y+4,4,1);p('#c8641e',X+6,Y+1,1,2);p('#f6ead0',X+7,Y,1,1)};
  for(const[sy,dx]of[[27,0],[35,1]]){p('#555a66',33,sy+3,25,1);for(let i=0;i<3;i++)hen(33+dx+i*8,sy)}
  p('#9aa3b5',32,42,27,2);p('#ffffff',34,26,1,4);L.push([33,25,25,17]);
  // charcoal grill with skewers and smoke
  p('#c4c9d3',9,23,3,2);p('#aeb3bf',7,26,3,2);p('#d3d7df',11,27,2,2);p('#aeb3bf',9,29,3,2);
  // grill seen from above-front: glowing coal bed with two skewers on it, dark steel front
  p(PX.OUT,3,32,15,12);p('#ff5d2a',4,33,13,5);p('#3a3f48',4,38,13,5);p('#555a66',4,38,13,1);
  for(const[sy,dx]of[[33,0],[36,1]]){p('#e8d0a0',2+dx,sy+1,16,1);for(let i=0;i<4;i++){p(i%2?'#b5552a':'#7a2a12',4+dx+i*3,sy,3,2);p(i%2?'#d9773e':'#9a3a1a',4+dx+i*3,sy,2,1)}}
  p('#ffd84a',5,35,1,1);p('#ffd84a',10,35,1,1);p('#ffd84a',14,35,1,1);
  p(PX.OUT,4,44,1,3);p(PX.OUT,16,44,1,3);
  BX.door(x,dr[0]*16+4,H-12,8,11,'#5a3a22')}},
 bigasan:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);
  BX.tin(x,0,0,W,12,o.roof||'#b07a42');BX.wall(x,1,12,W-2,H-12,o.wall||'#f1e6cf');BX.sign(x,o.sign||'BIGASAN',W/2,14,o.signbg||'#7a4b2a');
  // open storefront: stacked rice sacks with coloured stripes
  p(PX.OUT,31,23,29,22);p('#6b4a2e',32,24,27,20);p('#5a3a22',32,24,27,1);L.push([32,24,27,20]);
  // sewn-top rice sacks: corner ears, stitched seam, coloured stripes, rounded bottom
  const sack=(X,Y,c)=>{p(PX.OUT,X,Y,2,1);p(PX.OUT,X+7,Y,2,1);p(PX.OUT,X,Y+1,9,9);p(PX.OUT,X+1,Y+10,7,1);
   p('#f6f3ea',X+1,Y+2,7,8);p('#f6f3ea',X+1,Y+1,1,1);p('#f6f3ea',X+7,Y+1,1,1);p('#d9d3c4',X+7,Y+3,1,7);p('#e6e0d0',X+1,Y+9,7,1);
   for(let i=0;i<4;i++)p('#b8b09c',X+1+i*2,Y+2,1,1);p(c,X+1,Y+4,7,2);p(c,X+1,Y+7,7,1)};
  sack(36,25,'#3fae5a');sack(45,25,'#d9473f');sack(32,33,'#d9473f');sack(41,33,'#3a6fd0');sack(50,33,'#3fae5a');
  // open bins heaped with rice, a steel scoop in one and a price card in the other
  for(const[X,r,d]of[[3,'#fbfaf5','#dcd6c6'],[11,'#ead39f','#c9ad72']]){p(PX.OUT,X,38,8,8);p('#b07a42',X+1,39,6,6);p('#c99a5e',X+1,39,6,1);p('#8a5a35',X+1,42,6,1);
   p(PX.OUT,X+2,33,4,1);p(PX.OUT,X+1,34,6,4);p(PX.OUT,X,35,8,3);p(r,X+2,34,4,4);p(r,X+1,35,6,3);p('#ffffff',X+2,34,2,1);p(d,X+5,36,1,1);p(d,X+3,37,1,1);p(d,X+6,37,1,1)}
  p('#555a66',8,30,1,5);p('#c9ccd6',6,35,3,1);p('#9aa3b5',6,36,3,1);
  p('#7a4b2a',15,31,1,3);p(PX.OUT,13,28,5,4);p('#ffffff',14,29,3,2);p('#d9473f',14,30,2,1);
  BX.door(x,dr[0]*16+4,H-12,8,11,'#8a5a35')}},
 botika:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);
  BX.tin(x,0,0,W,12,o.roof||'#2a6fb0');BX.wall(x,1,12,W-2,H-12,o.wall||'#f7fafc');p('#dfe6ee',2,44,W-4,2);BX.sign(x,o.sign||'BOTIKA',W/2,14,o.signbg||'#1e9e6a');
  // green cross on the wall
  p(PX.OUT,7,23,7,15);p(PX.OUT,3,27,15,7);p('#1e9e6a',8,24,5,13);p('#1e9e6a',4,28,13,5);p('#4fd99a',9,25,2,5);p('#4fd99a',5,29,4,1);
  // window: shelves of small coloured medicine boxes
  p(PX.OUT,31,23,29,21);p('#e6f2fa',32,24,27,19);
  const cols=['#e05050','#4c8dff','#ffd84a','#3fae5a','#ff9fb0','#ff9f1c','#7a6fd0','#ffffff'];
  [29,35,41].forEach((yb,s)=>{for(let i=0;i<9;i++){const h=3+(i+s)%2;p(cols[(i*3+s)%8],33+i*3,yb-h,2,h)}p('#9aa3b5',32,yb,27,1)});
  p('#ffffff',33,24,4,1);p('#ffffff',33,24,1,3);L.push([32,24,27,19]);
  BX.door(x,dr[0]*16+4,H-12,8,11,'#7fb8e6');p('#d6ecfb',dr[0]*16+5,H-11,1,5);p('#d6ecfb',dr[0]*16+6,H-11,1,2)}}
});
/* Money Town shop sprites, set 2: barber, printing, carwash, vulcanizing. Original pixel art drawn in code. */
Object.assign(PX.BLD,{
 barber:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);
  BX.tin(x,0,0,W,12,o.roof||'#2a4a8a');BX.wall(x,1,12,W-2,H-12,o.wall||'#f4f1ea');BX.sign(x,o.sign||'BARBER',W/2,14,o.signbg||'#c0392b');
  // shop window: two mirrors, two red chairs, one customer under a white cape, checker floor
  p(PX.OUT,31,23,W-35,19);p('#dcefea',32,24,W-37,17);
  for(let i=32;i<W-4;i+=2)p((i>>1)%2?'#fff':'#3a3f58',i,39,2,2);
  for(const m of[33,46]){p('#c9a24a',m,25,12,9);p('#bfe3f5',m+1,26,10,7);p('#fff',m+2,27,2,1);p('#fff',m+2,28,1,1);
   p(PX.OUT,m+3,30,6,5);p('#c0392b',m+4,31,4,4);p(PX.OUT,m+1,35,10,2);p('#c0392b',m+2,35,8,1);p('#9aa3b5',m+5,37,2,2)}
  p('#3a2a20',50,28,4,2);p('#f1c9a0',50,30,4,2);p('#fff',48,32,8,4);p('#d8e4ee',48,35,8,1);
  L.push([32,24,W-37,15]);
  // red-white-blue barber pole beside the door
  p(PX.OUT,12,18,6,27);p('#c9ccd6',13,19,4,2);p('#c9ccd6',13,41,4,3);p('#ffd84a',14,18,2,1);
  for(let j=0;j<20;j++)for(let i=0;i<4;i++)p(['#d63a3a','#fff','#2a5fd0','#fff'][((j-i+40)>>1)%4],13+i,21+j,1,1);
  p('#9aa3b5',17,23,2,1);p('#9aa3b5',17,39,2,1);
  // scissors painted on the wall
  p(PX.OUT,3,24,3,3);p(PX.OUT,3,30,3,3);p('#f4f1ea',4,25);p('#f4f1ea',4,31);p('#6b7280',6,26,1,1);p('#6b7280',6,30,1,1);p('#6b7280',7,27,1,3);p('#9aa3b5',8,26,1,1);p('#9aa3b5',8,30,1,1);p('#9aa3b5',9,25,1,1);p('#9aa3b5',9,31,1,1);
  BX.door(x,dr[0]*16+4,H-12,8,11,'#5b6b8c')}},
 printing:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);
  BX.tin(x,0,0,W,12,o.roof||'#444a5c');BX.wall(x,1,12,W-2,H-12,o.wall||'#eef1f6');BX.sign(x,o.sign||'PRINTING',W/2,14,o.signbg||'#2a6fb0');
  // shop window: a glowing monitor and a big printer pushing out a CMYK colour print, paper stacks below
  p(PX.OUT,31,23,W-35,19);p('#cfd6e2',32,24,W-37,17);p('#b07a42',32,35,W-37,2);p('#8a5a35',32,37,W-37,4);
  p(PX.OUT,33,25,9,8);p('#7ff0ff',34,26,7,6);p('#e8fdff',35,27,4,1);p('#e8fdff',35,29,3,1);p('#3fb8d8',34,31,7,1);p(PX.OUT,36,33,3,2);
  p(PX.OUT,44,27,14,8);p('#e6e8ee',45,28,12,6);p('#c9ccd6',45,28,12,1);p('#3a3f58',46,31,10,1);p('#fff',47,32,8,1);p('#9aa3b5',45,33,12,1);p('#3fae5a',54,29,1,1);p('#ff5d5d',56,29,1,1);
  p('#fff',46,24,10,4);p('#29c4e8',47,25,2,3);p('#e8318a',49,25,2,3);p('#ffd84a',51,25,2,3);p('#3a3f58',53,25,2,3);
  p('#fff',33,38,7,2);p('#4c8dff',33,39,7,1);p('#fff',45,38,7,2);p('#ff9f1c',45,39,7,1);
  L.push([32,24,W-37,11]);
  // board of sample prints left of the door
  p(PX.OUT,2,22,16,19);p('#c99a64',3,23,14,17);
  p('#fff',4,24,6,7);p('#4c8dff',5,25,4,3);p('#9aa3b5',5,29,4,1);
  p('#fff',11,24,5,5);p('#ff5d5d',12,25,3,2);p('#9aa3b5',12,27,3,1);
  p('#fff',4,33,5,6);p('#3fae5a',5,34,3,2);p('#9aa3b5',5,37,3,1);
  p('#fffbe0',10,31,6,8);p('#ff9f1c',11,32,4,2);p('#9aa3b5',11,35,4,1);p('#9aa3b5',11,37,3,1);
  for(const[a,b]of[[6,24],[13,24],[6,33],[12,31]])p('#c0392b',a,b,1,1);
  BX.door(x,dr[0]*16+4,H-12,8,11,'#7fb8e6')}},
 carwash:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h),wall=o.wall||'#e6f4ff';
  BX.tin(x,0,0,W,11,o.roof||'#2a6fb0');BX.wall(x,1,11,W-2,H-11,wall);BX.sign(x,o.sign||'CAR WASH',W/2,13,o.signbg||'#1f5f9a');
  // open wash bay: tiled back wall, wet floor, spray bar dripping on a foamy car
  p(PX.OUT,29,21,W-29,H-21);p('#b9d6e8',30,22,W-31,13);for(let i=33;i<W-1;i+=6)p('#a3c4da',i,22,1,13);p('#a3c4da',30,28,W-31,1);
  p('#8a8f9e',30,35,W-31,H-35);p('#7d8291',30,35,W-31,1);
  p('#6b7280',31,23,W-33,2);for(let i=33;i<W-2;i+=3){p('#8fd3f7',i,25,1,(i%2)?3:2);p('#e8f6ff',i,25,1,1)}
  L.push([30,22,W-31,13]);
  p(PX.OUT,37,30,17,7);p('#d94a3a',38,31,15,6);p('#a9d8ff',39,32,6,3);p('#a9d8ff',46,32,6,3);p('#d94a3a',45,32,1,3);
  p(PX.OUT,32,35,28,8);p('#d94a3a',33,36,26,6);p('#a83a2e',33,40,26,2);p('#ffd84a',58,37,1,1);p('#fff',33,37,1,1);p('#a83a2e',45,36,1,4);
  for(const w of[35,51]){p(PX.OUT,w,40,7,6);p('#3a3f48',w+1,41,5,4);p('#c9ccd6',w+2,42,3,2)}
  for(const[a,b,c,d]of[[39,28,4,2],[44,29,5,2],[49,28,3,2],[34,34,4,2],[41,35,3,1],[55,34,4,2],[36,38,2,1],[53,38,2,1]]){p('#fff',a,b,c,d);p('#d8ecfa',a,b+d-1,c,1)}
  p('#8fd3f7',31,46,W-32,1);p('#bfe8ff',33,45,6,1);p('#bfe8ff',50,46,8,1);
  // hose reel on the office wall, hose hanging into a foam bucket; spray wand in the bay
  const disc=(cx,cy,r,c)=>{for(let j=Math.floor(cy-r);j<cy+r;j++)for(let i=Math.floor(cx-r);i<cx+r;i++)if((i+.5-cx)**2+(j+.5-cy)**2<=r*r)p(c,i,j)};
  disc(9,28,5.5,PX.OUT);disc(9,28,4.5,'#f2a33a');disc(9,28,2.6,'#c47a1c');disc(9,28,1.2,'#6b7280');
  p('#f2a33a',13,32,2,1);p('#f2a33a',15,33,1,5);p('#f2a33a',14,38,1,1);p('#6b7280',13,37,1,2);
  p(PX.OUT,4,38,9,9);p('#4c8dff',5,39,7,7);p('#2a6fb0',5,44,7,2);p('#fff',4,37,9,2);p('#fff',6,36,3,1);p('#fff',10,36,2,1);
  p('#6b7280',30,31,2,1);p('#8fd3f7',32,30,1,1);p('#8fd3f7',33,29,1,1);p('#8fd3f7',32,32,1,1);p('#bfe8ff',34,31,1,1);p('#bfe8ff',35,29,1,1);
  BX.door(x,dr[0]*16+4,H-12,8,11,'#5b8cc0')}},
 vulcanizing:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h),sb=o.signbg||'#c0392b';
  BX.tin(x,0,0,W,11,o.roof||'#6b7a4a');p('#a0522d',9,3,2,1);p('#a0522d',40,5,3,1);p('#a0522d',52,2,1,2);
  // plywood front, hand-painted sign with drips
  BX.wall(x,1,11,W-2,H-11,o.wall||'#dcc59a');for(let i=8;i<W-2;i+=9)p('#c4aa7a',i,21,1,H-23);
  BX.sign(x,o.sign||'VULCANIZING',W/2,13,sb);for(const[a,h]of[[11,2],[19,3],[34,1],[45,2],[54,3]])p(sb,a,20,1,h);
  // stacked black tyres left of the door (rounded side view, top one shows its hole)
  const disc=(cx,cy,r,c)=>{for(let j=Math.floor(cy-r);j<cy+r;j++)for(let i=Math.floor(cx-r);i<cx+r;i++)if((i+.5-cx)**2+(j+.5-cy)**2<=r*r)p(c,i,j)},
   tyre=(X,Y)=>{p(PX.OUT,X+1,Y,13,6);p(PX.OUT,X,Y+1,15,4);p('#2e2e34',X+1,Y+1,13,4);p('#45454e',X+2,Y+1,11,1);for(let i=X+3;i<X+13;i+=3)p('#4a4a54',i,Y+2,1,3)};
  tyre(3,41);tyre(2,36);tyre(4,31);p(PX.OUT,4,26,13,6);p(PX.OUT,3,27,15,4);p('#2e2e34',4,27,13,4);p('#4a4a54',5,27,11,1);p('#141418',7,28,7,2);
  // open shop: compressor with gauge and air hose, hanging tyre, painted AIR
  p(PX.OUT,30,23,W-33,H-23);p('#5a4a3a',31,24,W-35,H-25);p('#4a3c30',31,40,W-35,H-41);L.push([31,24,W-35,12]);p('#fff3c4',44,24,2,2);
  p(PX.OUT,34,33,7,6);p('#9aa3b5',35,34,5,4);p('#6b7280',35,35,5,1);p('#6b7280',35,37,5,1);
  p(PX.OUT,33,38,16,7);p(PX.OUT,32,39,18,5);p('#c0392b',33,39,16,5);p('#e8625a',34,39,14,1);p('#8a2a20',33,43,16,1);p('#a83a2e',35,40,1,3);p('#a83a2e',46,40,1,3);
  p(PX.OUT,44,36,1,2);disc(44.5,34.5,2.5,PX.OUT);disc(44.5,34.5,1.6,'#fff');p('#c0392b',45,34,1,1);
  disc(36,46,1.6,PX.OUT);disc(46,46,1.6,PX.OUT);
  p('#2e2e34',50,41,1,2);p('#2e2e34',51,43,1,1);p('#2e2e34',52,44,4,1);p('#2e2e34',56,43,1,1);p('#9aa3b5',57,42,1,1);
  disc(56,30,5,PX.OUT);disc(56,30,4,'#2e2e34');disc(56,30,2.3,'#9aa3b5');disc(56,30,1,'#5a4a3a');p('#c9ccd6',55,24,2,1);
  PX.text(x,'AIR',49,36,'#ffd84a');
  BX.door(x,dr[0]*16+4,H-12,8,11,'#8a5a35')}}
});
Object.assign(PX.BLD,{
 gym:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const O=PX.OUT,st='#9aa3b5',gl='#d6ecfb',fl='#4a4f5c';
  BX.tin(x,0,0,W,12,o.roof||'#3a4a6a');BX.wall(x,1,12,W-2,H-12,o.wall||'#e4e7ee');BX.sign(x,o.sign||'GYM',W/2,15,o.signbg||'#c0392b');
  const db=(X,Y)=>{pxr(x,O,X,Y,2,5);pxr(x,O,X+2,Y+1,1,3);pxr(x,st,X+3,Y+2,4,1);pxr(x,O,X+7,Y+1,1,3);pxr(x,O,X+8,Y,2,5)};db(12,16);db(43,16);
  // wide window: barbell on a rack over a bench
  pxr(x,O,31,24,30,19);pxr(x,gl,32,25,28,17);pxr(x,'#eef8ff',32,25,28,2);pxr(x,fl,32,38,28,4);
  for(const X of[39,52]){pxr(x,'#555a66',X,28,1,10);pxr(x,'#555a66',X-1,37,3,1)}
  pxr(x,O,42,34,8,2);pxr(x,'#c0392b',43,34,6,1);pxr(x,'#555a66',43,36,1,2);pxr(x,'#555a66',48,36,1,2);
  pxr(x,st,32,30,28,1);
  for(const X of[34,54]){pxr(x,O,X,26,4,9);pxr(x,'#c0392b',X+1,27,2,7);pxr(x,'#e8635a',X+1,27,1,6)}
  L.push([32,25,28,17]);
  // small window: punching bag
  pxr(x,O,4,24,13,13);pxr(x,gl,5,25,11,11);pxr(x,fl,5,33,11,3);pxr(x,st,10,25,1,2);pxr(x,O,8,27,5,8);pxr(x,'#c0392b',9,28,3,6);pxr(x,'#e8635a',9,28,1,5);pxr(x,O,9,30,3,1);
  L.push([5,25,11,11]);
  BX.door(x,dr[0]*16+4,H-12,8,11,'#5b6b8c')}},
 cottages:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const O=PX.OUT,R=o.roof||'#c0392b',th='#c9a35a',td='#a8843f',bm='#d9b77a',bd='#c29a5c',wd='#8a5a35';
  // sand
  pxr(x,'#efd9a0',0,34,W,H-34);for(let k=0;k<9;k++)pxr(x,'#fff1c8',(k*23)%(W-2)+1,36+(k*7)%11,1,1);
  const roof=(X,Y,w,h,s)=>{for(let j=0;j<h;j++){const i=Math.round((h-1-j)*s);pxr(x,O,X+i-1,Y+j,w-2*i+2,1);if(j)pxr(x,j%3?th:td,X+i,Y+j,w-2*i,1)}
   for(let i=X;i<X+w;i+=2)pxr(x,td,i,Y+h,1,1);pxr(x,O,X+((w>>1)),Y-4,1,4);pxr(x,R,X+(w>>1)+1,Y-4,4,2);pxr(x,PX.shade(R,.75),X+(w>>1)+1,Y-2,3,1)};
  // open cottage for rent (right): posts, bamboo table, benches
  pxr(x,O,37,22,26,2);pxr(x,R,38,22,24,2);
  for(const X of[38,59]){pxr(x,O,X-1,24,4,24);pxr(x,bd,X,24,2,23)}
  pxr(x,O,41,38,18,3);pxr(x,bm,42,39,16,1);
  pxr(x,O,44,31,12,3);pxr(x,bm,45,32,10,1);pxr(x,wd,46,34,1,4);pxr(x,wd,53,34,1,4);
  pxr(x,O,41,35,4,3);pxr(x,bm,42,36,2,1);pxr(x,O,55,35,4,3);pxr(x,bm,56,36,2,1);
  pxr(x,wd,42,41,1,6);pxr(x,wd,57,41,1,6);
  pxr(x,O,49,23,1,5);pxr(x,'#ffd84a',49,28,2,3);L.push([49,28,2,3]);
  roof(35,8,28,14,.65);
  // main hut with door (left)
  pxr(x,wd,10,43,2,5);pxr(x,wd,37,43,2,5);
  BX.wall(x,8,24,33,20,bm);for(let i=10;i<40;i+=3)pxr(x,bd,i,24,1,18);pxr(x,O,8,24,33,1);pxr(x,R,9,25,31,2);
  for(const X of[10,30]){pxr(x,O,X,30,9,8);pxr(x,'#5a3a22',X+1,31,7,6);pxr(x,R,X+1,31,2,6);pxr(x,R,X+6,31,2,6);L.push([X+3,31,3,6])}
  roof(2,4,45,20,.72);BX.sign(x,o.sign||'COTTAGES',24,13,o.signbg||'#2a6fb0');
  BX.door(x,dr[0]*16+4,H-12,8,11,'#a07850');pxr(x,wd,19,47,10,1)}},
 ukay:{w:4,h:3,door:[1,2],draw(x,W,H,o,dr,L){const O=PX.OUT,cs=['#ff5d5d','#ffd84a','#4c8dff','#ff9fb0','#3fae5a','#a64d79','#ff9f1c','#7fd3e0'];
  BX.tin(x,0,0,W,11,o.roof||'#a64d79');BX.wall(x,1,11,W-2,H-11,o.wall||'#f4e6cf');BX.sign(x,o.sign||'UKAY-UKAY',W/2,13,o.signbg||'#c0392b');
  const shirt=(X,Y,c,long)=>{pxr(x,'#9aa3b5',X+2,Y-1,1,1);pxr(x,c,X,Y,5,2);pxr(x,c,X+1,Y+2,3,long?6:4);pxr(x,PX.shade(c,.78),X+1,Y+(long?7:5),3,1)};
  // open front with two rails of hanging clothes
  pxr(x,O,31,22,30,21);pxr(x,'#6b5444',32,23,28,19);pxr(x,'#9aa3b5',32,24,28,1);pxr(x,'#9aa3b5',32,33,28,1);
  for(let i=0;i<5;i++){shirt(33+i*5,25,cs[i],i%2);shirt(33+i*5,34,cs[(i+5)%8],0)}
  pxr(x,'#b07a42',30,42,32,2);L.push([32,23,28,19]);
  // clothesline left + a strapped bale with clothes spilling out
  pxr(x,'#8a5a35',3,21,1,11);pxr(x,'#8a5a35',17,21,1,11);pxr(x,'#9aa3b5',4,22,13,1);shirt(4,23,cs[6],0);shirt(11,23,cs[2],1);
  for(let i=0;i<6;i++)pxr(x,cs[(i*3)%8],5+i*2,33+(i%2),2,3);
  pxr(x,O,4,35,13,12);pxr(x,O,3,36,15,10);pxr(x,'#ece6d6',4,36,13,10);pxr(x,'#ece6d6',5,35,11,1);pxr(x,'#cfc6b0',4,43,13,3);pxr(x,'#fff',5,37,2,1);
  pxr(x,'#3a6fb0',4,39,13,1);pxr(x,'#3a6fb0',4,42,13,1);pxr(x,'#3a6fb0',10,35,1,11);
  BX.door(x,dr[0]*16+4,H-12)}}
});
/* ---------- Chicken Shop furniture (v10): solid, no door. Live parts (oil, steam, pieces, prices) are drawn over them by chicken.js ---------- */
Object.assign(PX.BLD,{
 ckfrz:{w:2,h:2,draw(x,W){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);p('#c9bfa9',1,3,W-2,2);p(PX.OUT,1,5,W-2,1);for(let i=0;i<Math.floor((W-4)/7);i++)p(['#e8e2d0','#9ad0dc','#f2d27a'][i%3],3+i*7,0,5,3);
  p(PX.OUT,1,10,W-2,21);p('#f4f7fa',2,11,W-4,19);p('#cfe8f5',4,13,W-8,10);p('#e8f6ff',5,14,Math.min(8,W-10),2);p('#b9c6d6',2,25,W-4,1);p('#7a8494',W/2-3,26,6,2);PX.text(x,'ICE',W/2-5,17,'#5b7fb8')}},
 ckchl:{w:1,h:2,draw(x){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);p(PX.OUT,1,1,14,30);p('#dfe6ee',2,2,12,28);p('#2e86c1',2,2,12,3);p('#a9d8ff',3,6,10,20);p('#7fb8e6',3,12,10,1);p('#7fb8e6',3,19,10,1);p('#e8f6ff',4,7,1,4);p('#7a8494',12,13,1,6);p('#b9c6d6',2,27,12,2)}},
 ckshelf:{w:2,h:2,draw(x,W){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);p(PX.OUT,1,0,W-2,30);p('#b07a42',2,1,W-4,28);p('#8a5a35',2,9,W-4,2);p('#8a5a35',2,19,W-4,2);
  for(let i=0;i<Math.floor((W-4)/5);i++)p(['#c0392b','#ffd84a','#7a4b2a','#3fae5a'][i%4],4+i*5,3,4,6);
  for(let i=0;i<Math.floor((W-4)/9);i++){p('#f4f1e8',3+i*9,12,8,7);p('#2a6fb0',3+i*9,15,8,1)}
  for(let i=0;i<Math.floor((W-4)/8);i++){p('#e0c040',3+i*8,22,6,7);p('#3fae5a',3+i*8,24,6,2)}
  if(W>16){p(PX.OUT,W-9,15,8,15);p('#c0392b',W-8,16,6,13);p('#e0503c',W-8,16,2,13);p('#9aa3b5',W-6,13,2,3)}}},
 ckmenu:{w:3,h:1,draw(x,W){pxr(x,PX.OUT,1,1,W-2,14);pxr(x,'#2a2433',2,2,W-4,12);pxr(x,'#ffbf1f',2,2,W-4,1)}},
 ckrice:{w:1,h:1,draw(x,W,H,o){pxr(x,PX.OUT,0,6,16,10);pxr(x,'#c9ccd6',1,7,14,8);const n=o.n||1;for(let i=0;i<n;i++){const X=n>1?1+i*7:4,w=n>1?7:8;pxr(x,PX.OUT,X,1,w,9);pxr(x,'#f4f1e8',X+1,2,w-2,7);pxr(x,'#c94f7c',X+1,6,w-2,1);pxr(x,'#9aa3b5',X+2,1,w-4,1)}}},
 ckgravy:{w:1,h:1,draw(x){pxr(x,PX.OUT,0,6,16,10);pxr(x,'#555a66',1,7,14,8);pxr(x,'#e0503c',3,12,10,1);pxr(x,PX.OUT,2,1,12,9);pxr(x,'#9aa3b5',3,2,10,7);pxr(x,'#7a4b2a',4,3,8,3);pxr(x,'#9a6a3a',5,3,3,1)}},
 ckdrinks:{w:1,h:1,draw(x){pxr(x,PX.OUT,1,0,14,16);pxr(x,'#c0392b',2,1,12,14);pxr(x,'#a9d8ff',3,4,10,9);for(let i=0;i<3;i++)pxr(x,['#7a2a1a','#3fae5a','#ff9f1c'][i],4+i*3,6,2,6);pxr(x,'#ffffff',3,2,10,1)}},
 ckbread:{w:2,h:2,draw(x,W){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);p('#c9bfa9',2,3,W-4,2);p(PX.OUT,2,5,W-4,1);p('#f4f1e8',4,0,6,3);p('#e8d8b0',12,0,6,3);
  p(PX.OUT,0,10,W,21);p('#c9ccd6',1,11,W-2,19);p('#e8ecf1',1,11,W-2,2);p(PX.OUT,3,14,10,8);p('#fff8e8',4,15,8,6);p('#ecdcb8',5,16,3,2);p(PX.OUT,15,14,14,9);p('#9aa3b5',16,15,12,7);p('#7a8494',2,28,W-4,2)}},
 ckfryer:{w:2,h:2,draw(x,W){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);p(PX.OUT,0,0,W,9);p('#9aa3b5',1,1,W-2,6);p('#c9ccd6',1,1,W-2,2);p('#6f7787',1,7,W-2,1);
  p(PX.OUT,0,10,W,21);p('#b9c0cc',1,11,W-2,19);p('#d8dde5',1,11,W-2,2);for(const X of[3,17]){p(PX.OUT,X-1,13,13,10);p('#e8b84a',X,14,11,8)}p('#6f7787',2,26,W-4,2);p('#e0503c',W-6,26,2,2);p('#3fae5a',W-10,26,2,2)}},
 ckslot:{w:2,h:2,draw(x,W){pxr(x,PX.OUT,0,10,W,21);pxr(x,'#c9ccd6',1,11,W-2,19);pxr(x,'#e8ecf1',1,11,W-2,2);pxr(x,'#9aa3b5',6,16,W-12,6)}},
 cksink:{w:1,h:2,draw(x){const p=(c,X,Y,w=1,h=1)=>pxr(x,c,X,Y,w,h);p('#c9bfa9',1,4,14,2);p(PX.OUT,0,10,16,21);p('#c9ccd6',1,11,14,19);p(PX.OUT,3,13,10,8);p('#9fc4ff',4,14,8,6);p('#9aa3b5',7,7,2,7);p('#9aa3b5',7,7,5,2)}},
 ckctr:{w:1,h:1,draw(x,W,H,o){const c=o.c||'#d94a2b';pxr(x,PX.OUT,0,1,W,15);pxr(x,'#f3e2c0',0,2,W,7);pxr(x,'#fff3d6',0,2,W,1);pxr(x,c,0,9,W,6);pxr(x,PX.shade(c,.8),0,13,W,2);
  if(o.cond)for(let i=0;i<W;i+=32){pxr(x,PX.OUT,i+5,0,7,7);pxr(x,'#c0392b',i+6,1,2,5);pxr(x,'#ffd84a',i+9,2,2,4)}}},
 cktill:{w:1,h:1,draw(x,W,H,o){PX.BLD.ckctr.draw(x,W,H,o);pxr(x,PX.OUT,3,0,10,8);pxr(x,'#3a3f58',4,1,8,6);pxr(x,'#7ff0a0',5,2,6,2);pxr(x,'#9aa3b5',4,5,8,1)}},
 ckhold:{w:3,h:1,draw(x,W,H,o){pxr(x,PX.OUT,0,0,W,16);pxr(x,'#9aa3b5',1,1,W-2,14);pxr(x,'#fff3c4',2,2,W-4,9);pxr(x,'#ffffff',2,2,W-4,1);pxr(x,'#c9b98a',2,6,W-4,1);pxr(x,o.c||'#d94a2b',1,12,W-2,3)}},
 cktable:{w:1,h:1,draw(x,W,H,o){const c=o.c||'#b07a42';pxr(x,'rgba(0,0,0,.18)',2,12,12,3);pxr(x,PX.OUT,1,2,14,11);pxr(x,c,2,3,12,9);pxr(x,PX.shade(c,1.15),2,3,12,2);pxr(x,PX.shade(c,.75),2,10,12,2);pxr(x,'#5a3a22',3,13,2,2);pxr(x,'#5a3a22',11,13,2,2)}},
 cksign:{w:4,h:1,draw(x,W,H,o){pxr(x,'#5e4b3e',0,0,W,4);pxr(x,'#efe2c8',0,4,W,12);BX.sign(x,o.sign||'FRIED CHICKEN',W/2,6,o.bg||'#d94a2b','#fff8e0')}},
 ckrival:{w:4,h:4,draw(x,W,H,o,dr,L){const c=o.c||'#8a3a38';BX.tin(x,0,0,W,18,c);BX.wall(x,1,18,W-2,H-18,o.wall||'#f6e6c8');BX.sign(x,o.sign||'RIVAL',W/2,20,PX.shade(c,.7),'#fff8e0');BX.win(x,5,32,16,12,L);BX.door(x,W-20,H-12)}},
 ckstall:{w:5,h:4,draw(x,W,H,o,dr,L){const c=o.c||'#8a3a38',p=(k,X,Y,w=1,h=1)=>pxr(x,k,X,Y,w,h);p(PX.OUT,0,0,W,H);p('#f6f1e6',1,1,W-2,H-2);p(c,1,1,W-2,13);BX.sign(x,o.sign||'STALL',W/2,4,PX.shade(c,.7),'#fff8e0');
  p(PX.OUT,5,19,22,12);p('#9aa3b5',6,20,20,10);p(o.oil||'#e8b84a',8,22,16,5);p(PX.OUT,W-28,19,22,12);p('#c9ccd6',W-27,20,20,10);p('#fff3c4',W-25,22,16,6);
  p(PX.OUT,0,H-22,W,22);p('#f3e2c0',1,H-21,W-2,7);p('#fff3d6',1,H-21,W-2,1);p(c,1,H-14,W-2,13);p(PX.shade(c,.8),1,H-4,W-2,3);L.push([W-25,22,16,6])}}});
PX.bimg=(kind,o={},w,h)=>{const B=PX.BLD[kind];w=w||B.w;h=h||B.h;const dr=o.door||B.door||[1,h-1],key='b'+kind+w+'x'+h+JSON.stringify(o);
 if(PX._c[key])return PX._c[key];const c=PX.cv(w*16,h*16),L=[];B.draw(c.getContext('2d'),w*16,h*16,o,dr,L);return PX._c[key]={c,L}};

/* ---------- maps ---------- */
// def: {rows:[strings], objs:[{id,kind,tx,ty,w,h,door,opt,label}], spawn:[x,y], cars:[{row,dir,col,route,speed}]}
PX.map=def=>{const H=def.rows.length,W=def.rows[0].length,L=def.legend||PX.LEGEND,tiles=[],solid=new Uint8Array(W*H),door=new Int16Array(W*H).fill(-1),at=new Int16Array(W*H).fill(-1);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const n=L[def.rows[y][x]]||'grass';tiles.push(n);if(PX.SOLID[n])solid[y*W+x]=1}
 const objs=(def.objs||[]).map((o,k)=>{const B=PX.BLD[o.kind],w=o.w||B.w,h=o.h||B.h,dr=o.door||B.door||null;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(o.ty+y)*W+o.tx+x;at[i]=k;solid[i]=B.walk?0:1}
  if(dr){const i=(o.ty+dr[1])*W+o.tx+dr[0];solid[i]=0;door[i]=k}return{...o,w,h,door:dr,opt:o.opt||{}}});
 return{W,H,tiles,solid,door,at,objs,spawn:def.spawn||[1,1],cars:def.cars||[]}};

/* ---------- the world ---------- */
PX.World=class{
 constructor(host,map,o={}){this.host=host;this.map=map;this.o=o;this.npcs=[];this.pops=[];this.cars=[];this.walkers=[];this.extra=[];this.cw=[];this.cwT=0;this.fx=[];this.path=[];this.keys=[];this.busy=0;this.inside=null;
  const sp=map.spawn;this.p={x:sp[0],y:sp[1],tx:sp[0],ty:sp[1],t:1,dir:'down',f:0,look:o.player||{},name:'You'};
  host.classList.add('pxw');
  host.innerHTML=`<canvas class="pxc" tabindex="0" aria-label="${o.label||'Town map: tap a place to walk there. Arrow keys also move you, Enter talks or goes in.'}"></canvas><div class="pxui"><div class="dpad">${['up','left','right','down'].map(d=>`<button type="button" tabindex="-1" aria-label="Walk ${d}" data-d="${d}" class="dp dp-${d}"></button>`).join('')}</div><button type="button" tabindex="-1" class="pxa" aria-label="Talk or go in">A</button></div>`;
  this.cv=host.querySelector('canvas');this.ctx=this.cv.getContext('2d');this.ui=host.querySelector('.pxui');
  this.nk=0;
  if(o.mini){const c=this.mc=document.createElement('canvas');c.className='pxmini';c.setAttribute('aria-hidden','true');c.width=map.W*2;c.height=map.H*2;this.ui.append(c);
   c.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(this.busy||this.inside)return;const r=c.getBoundingClientRect();this.fast=1;this.goTile(clamp(Math.floor((e.clientX-r.left-c.clientLeft)/c.clientWidth*map.W),0,map.W-1),clamp(Math.floor((e.clientY-r.top-c.clientTop)/c.clientHeight*map.H),0,map.H-1))})}
  map.cars.forEach((c,i)=>this.cars.push({...c,x:(i*211)%(map.W*16),spr:null}));
  this.rebuild();this.resize();
  this.ro=new ResizeObserver(()=>this.resize());this.ro.observe(host);
  this.cv.addEventListener('pointerdown',this._pd=e=>this.tap(e));
  addEventListener('keydown',this._kd=e=>this.key(e,1));addEventListener('keyup',this._ku=e=>this.key(e,0));
  const dp=host.querySelector('.dpad'),dirAt=e=>{const r=dp.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;return Math.hypot(dx,dy)<12?null:Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')},setD=d=>{this.path=[];this.keys=d?[d]:[]};
  dp.addEventListener('pointerdown',e=>{const b=e.target.closest('.dp');if(!b)return;e.preventDefault();b.setPointerCapture?.(e.pointerId);this._dp=e.pointerId;setD(dirAt(e))});
  dp.addEventListener('pointermove',e=>{if(this._dp===e.pointerId)setD(dirAt(e))});
  const dpUp=e=>{if(this._dp===e.pointerId){this._dp=null;setD(null)}};dp.addEventListener('pointerup',dpUp);dp.addEventListener('pointercancel',dpUp);
  host.querySelector('.pxa').addEventListener('click',()=>this.act());
  this._loop=now=>{this.raf=requestAnimationFrame(this._loop);const dt=Math.min(.05,(now-(this.last||now))/1000);this.last=now;this.update(dt);this.draw(now)};
 }
 start(){if(!this.raf)this.raf=requestAnimationFrame(this._loop);return this}
 stop(){cancelAnimationFrame(this.raf);this.raf=0;this.ro?.disconnect();removeEventListener('keydown',this._kd);removeEventListener('keyup',this._ku)}
 get night(){return this.nk>.02}
 rebuild(){const m=this.map,W=m.W*16,H=m.H*16;this.g=PX.cv(W,H);this.ov=PX.cv(W,H+16);const g=this.g.getContext('2d'),ov=this.ov.getContext('2d');this.water=[];this.lights=[];this.lamps=[];
  for(let y=0;y<m.H;y++)for(let x=0;x<m.W;x++){const n=m.tiles[y*m.W+x],v=PX.hash(x,y);PX.tile(g,n,x*16,y*16,v);if(n==='water')this.water.push([x,y,v]);if(n==='lamp')this.lamps.push([x,y]);if(n==='tree'||n==='coco'||n==='lamp')PX.over(ov,n,x*16,y*16+16,v)}
  for(const o of m.objs){const{c,L}=PX.bimg(o.kind,{...o.opt,door:o.door},o.w,o.h);g.drawImage(c,o.tx*16,o.ty*16);for(const[a,b,w,h]of L)this.lights.push([o.tx*16+a,o.ty*16+b,w,h])}
  // passers-by enter from open tiles on the map edge (anywhere open if the edge is closed)
  const open=(x,y)=>!m.solid[y*m.W+x]&&m.door[y*m.W+x]<0;this.spawns=[];for(let y=0;y<m.H;y++)for(let x=0;x<m.W;x++)if((x===0||y===0||x===m.W-1||y===m.H-1)&&open(x,y))this.spawns.push([x,y]);
  if(this.spawns.length<2)for(let y=0;y<m.H;y++)for(let x=0;x<m.W;x++)if(open(x,y))this.spawns.push([x,y])}
 setObj(id,kind,opt){const o=this.map.objs.find(o=>o.id===id);if(!o)return;o.kind=kind;o.opt=opt||{};this.rebuild()}
 resize(){const hw=this.host.clientWidth||600,k=hw>=560?3:2,m=this.map;this.k=k;
  const vw=Math.min(m.W*16,Math.floor(hw/k)),maxH=Math.max(144,Math.floor(Math.min(innerHeight*(this.o.hf||.6),hw*.75)/k));this.vw=vw;this.vh=Math.min(m.H*16,maxH);
  this.cv.width=this.vw;this.cv.height=this.vh;this.cv.style.width=this.vw*k+'px';this.cv.style.height=this.vh*k+'px'}
 // ---- movement ----
 npcAt(x,y){return this.npcs.find(n=>n.x===x&&n.y===y||n.t<1&&n.tx===x&&n.ty===y)}
 free(x,y,who){const m=this.map;if(x<0||y<0||x>=m.W||y>=m.H||m.solid[y*m.W+x])return false;if(this.npcs.some(n=>n!==who&&(n.x===x&&n.y===y||n.tx===x&&n.ty===y)))return false;
  if(who!==this.p&&(this.p.x===x&&this.p.y===y||this.p.tx===x&&this.p.ty===y))return false;if(who!==this.p&&m.door[y*m.W+x]>=0)return false;return true}
 step(e,dir){const D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[dir];e.dir=dir;const nx=e.x+D[0],ny=e.y+D[1];if(!this.free(nx,ny,e))return false;e.tx=nx;e.ty=ny;e.t=e===this.p?this._ov||0:0;this._ov=0;return true}
 travel(x,y,then){this.fast=1;return this.walkTo(x,y,then)||(this.fast=0)}
 walkTo(x,y,then){const m=this.map,p=this.p;const r=PX.path(m.solid,m.W,m.H,p.t<1?[p.tx,p.ty]:[p.x,p.y],[x,y],(a,b)=>!!this.npcs.find(n=>n.x===a&&n.y===b));if(!r)return false;this.path=r;this.then=then||null;if(!r.length&&p.t>=1)this.arrive();return true}
 tap(e){if(this.busy||this.inside)return;const r=this.cv.getBoundingClientRect(),X=(e.clientX-r.left)/r.width*this.vw+this.cx,Y=(e.clientY-r.top)/r.height*this.vh+this.cy,x=Math.floor(X/16),y=Math.floor(Y/16);if(this.o.onTap?.(x,y,X,Y,this))return;this.fast=0;this.goTile(x,y)}
 // walk to a tile: a door goes in, a person is talked to, a wall walks next to it
 goTile(x,y){const m=this.map;
  if(x<0||y<0||x>=m.W||y>=m.H)return;this.cv.focus({preventScroll:true});this.mark={x,y,t:0,bad:0};
  const n=this.npcs.find(n=>n.x===x&&n.y===y);if(n){const adj=[[0,1],[1,0],[-1,0],[0,-1]].map(([a,b])=>[x+a,y+b]).filter(([a,b])=>this.free(a,b,this.p)||a===this.p.x&&b===this.p.y).sort((A,B)=>Math.abs(A[0]-this.p.x)+Math.abs(A[1]-this.p.y)-Math.abs(B[0]-this.p.x)-Math.abs(B[1]-this.p.y));for(const a of adj)if(this.walkTo(a[0],a[1],()=>{if(Math.abs(n.x-this.p.x)+Math.abs(n.y-this.p.y)===1){this.face(n);this.talk(n)}}))return;return}
  const oi=m.at[y*m.W+x];if(oi>=0&&m.objs[oi].door&&m.door[y*m.W+x]<0){const o=m.objs[oi];this.walkTo(o.tx+o.door[0],o.ty+o.door[1]);return}
  if(!this.walkTo(x,y)){// tapped something solid: walk next to it
   for(const[a,b]of[[0,1],[1,0],[-1,0],[0,-1]])if(this.walkTo(x+a,y+b))return;this.mark.bad=1;self.snd?.('bump')}}
 key(e,down){const tg=e.target;if(this.busy||this.inside||!this.raf||tg!==this.cv&&tg!==document.body&&tg!==document.documentElement)return;const d={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'}[e.key];
  if(d){e.preventDefault();this.path=[];this.keys=down?[d,...this.keys.filter(k=>k!==d)]:this.keys.filter(k=>k!==d)}
  else if(down&&(e.key==='Enter'||e.key===' ')&&document.activeElement===this.cv){e.preventDefault();this.act()}}
 face(n){const p=this.p;p.dir=n.x>p.x?'right':n.x<p.x?'left':n.y>p.y?'down':'up';n.dir=p.dir==='right'?'left':p.dir==='left'?'right':p.dir==='down'?'up':'down'}
 act(){if(this.busy||this.inside)return;const p=this.p,D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[p.dir],x=p.x+D[0],y=p.y+D[1],n=this.npcs.find(n=>n.x===x&&n.y===y);
  if(n){this.face(n);this.talk(n);return}const m=this.map,i=y*m.W+x;if(m.door[i]>=0)this.walkTo(x,y);else{const oi=m.at[i];if(oi>=0&&m.objs[oi].door)this.walkTo(m.objs[oi].tx+m.objs[oi].door[0],m.objs[oi].ty+m.objs[oi].door[1])}}
 async talk(n){if(this.busy)return;n.bubble=null;if(typeof n.talk==='function')return n.talk(n,this);const lines=[].concat(n.talk||'');for(const l of lines)await this.say(n.name,l)}
 arrive(){const p=this.p,m=this.map,i=p.y*m.W+p.x;if(m.door[i]>=0&&!this.path.length){const o=m.objs[m.door[i]];this.inside=o;this.keys=[];self.snd?.('door');this.o.onEnter?.(o,this);return}
  if(!this.path.length&&this.then){const f=this.then;this.then=null;f()}this.o.onStep?.(p.x,p.y)}
 // Leave a building: step back out onto the tile below its door
 exit(){const o=this.inside;this.inside=null;if(!o)return;const p=this.p;for(const[a,b,d]of[[0,1,'down'],[1,0,'right'],[-1,0,'left'],[0,-1,'up']])if(this.free(p.x+a,p.y+b,p)){p.x=p.tx=p.x+a;p.y=p.ty=p.y+b;p.dir=d;break}this.cv.focus({preventScroll:true})}
 addNpc(n){const q={dir:'down',t:1,wait:1+Math.random()*2,...n};q.tx=q.x;q.ty=q.y;q.hx=q.x;q.hy=q.y;this.npcs.push(q);return q}
 removeNpc(id){this.npcs=this.npcs.filter(n=>n.id!==id)}
 // Walk an NPC up to the player (an event "!" moment)
 approach(id){const n=this.npcs.find(n=>n.id===id);if(!n)return Promise.resolve();n.bubble='!';self.snd?.('alert');return new Promise(res=>{n.goal=res;n.goalT=0})}
 say(name,text,choices=[]){return new Promise(res=>{this.busy++;this.keys=[];this.path=[];const d=document.createElement('div');d.className='dlg';d.setAttribute('role','dialog');d.setAttribute('aria-label',name||'Message');
  d.innerHTML=`${name?`<b class="dn">${esc(name)}</b>`:''}<p class="dt" aria-hidden="true"></p><span class="sr" aria-live="polite"></span><div class="dc"></div>`;this.ui.append(d);setTimeout(()=>{const l=d.querySelector('.sr');if(l)l.textContent=text},60);
  {const r=this.host.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)this.host.scrollIntoView({block:'nearest',behavior:reduced?'auto':'smooth'})}
  const pT=d.querySelector('.dt'),cT=d.querySelector('.dc');let i=0,full=0,tm,t0=0;
  const show=()=>{if(full)return;full=1;clearInterval(tm);t0=performance.now();pT.textContent=text;cT.innerHTML=(choices.length?choices:['Continue']).map((c,k)=>`<button type="button" data-k="${k}"${choices.length?'':' class="pri"'}>${esc(c)}</button>`).join('');cT.querySelector('button').focus({preventScroll:true})};
  if(reduced)show();else tm=setInterval(()=>{i+=2;pT.textContent=text.slice(0,i);if(i>=text.length)show()},18);
  d.addEventListener('keydown',e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();if(e.key==='Escape'&&full&&!choices.length)cT.querySelector('button')?.click()});
  d.addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(b&&choices.length&&performance.now()-t0<300)return;if(b){d.remove();this.busy--;res(+b.dataset.k);if(!this.busy&&!this.inside)this.cv.focus({preventScroll:true})}else show()})})}
 pop(x,y,text,col='#ffd84a',delay=0){this.pops.push({x:x*16+8,y:y*16,text:String(text),col,t:-delay})}
 // Shoppers are only for show: they never block anyone. list: [{id of a building, w: how busy, cols: shirt colours, say: lines a shopper may call out, mine: the player's shop}]
 crowd(list){this.cw=(list||[]).filter(c=>c.w>0)}
 _spawn(){const m=this.map,sp=this.spawns,cw=this.cw,tot=cw.reduce((a,c)=>a+c.w,0),r=Math.random;if(!sp.length)return;let c=null,to;
  if(tot&&r()<.8){let k=r()*tot;c=cw.find(x=>(k-=x.w)<0)||cw[0];const o=m.objs.find(o=>o.id===c.id);if(!o||!o.door)return;to=[o.tx+o.door[0],o.ty+o.door[1]]}
  else if(r()<.5){const ds=m.objs.filter(o=>o.door);if(!ds.length)return;const o=ds[r()*ds.length|0];to=[o.tx+o.door[0],o.ty+o.door[1]]}else to=sp[r()*sp.length|0];
  const from=sp[r()*sp.length|0],path=PX.path(m.solid,m.W,m.H,from,to);if(!path||path.length<4)return;
  const h=r()*1e4|0,cols=c?.cols||['#4c8dff','#3fae5a','#ff9f1c','#c94f7c','#8c5a8a','#e8e8e8'];
  this.walkers.push({x:from[0],y:from[1],tx:from[0],ty:from[1],t:1,f:0,dir:'down',path,c,look:{skin:['#c68642','#8d5524','#e0ac69','#f1c9a0'][h%4],hair:['#2b1d14','#1d1b2e','#5a3a22','#b9b9b9'][(h>>2)%4],style:['short','long','bun','cap'][(h>>4)%4],hat:['#ff5d5d','#ffd84a','#3fae5a'][h%3],shirt:cols[(h>>6)%cols.length],pants:['#3a3f58','#4a3a2a','#2a2433'][(h>>3)%3]}})}
 spark(x,y){this.fx.push({k:'coin',x:x*16+8,y:y*16,t:0})}
 bubble(x,y,text){if(this.fx.some(f=>f.k==='say'&&f.t<1.2))return;this.fx.push({k:'say',x:x*16+8,y:y*16-4,text,t:0})}
 update(dt){const p=this.p,sp=this.fast?28:7;
  // player
  this._ov=0;if(p.t<1){p.t+=dt*sp;p.f+=dt*sp*2;if(p.t>=1){this._ov=Math.min(p.t-1,.9);p.t=1;p.x=p.tx;p.y=p.ty;this.arrive()}}
  if(p.t>=1&&!this.busy&&!this.inside){if(this.path.length){const[nx,ny]=this.path[0],dir=nx>p.x?'right':nx<p.x?'left':ny>p.y?'down':'up';if(this.step(p,dir))this.path.shift();else{const g=this.path.at(-1),t=this.then;this.path=[];this.walkTo(g[0],g[1],t)||(this.path=[])}}
   else if(this.keys.length){if(this.step(p,this.keys[0]))this._bt=0;else if((this._bt=(this._bt||0)-dt)<=0){self.snd?.('bump');this._bt=.8}}}
  if(p.t>=1&&!this.path.length)this.fast=0;if(p.t>=1&&!this.keys.length&&!this.path.length)p.f=0;
  // people
  for(const n of this.npcs){if(n.t<1){n.t=Math.min(1,n.t+dt*(n.goal?5:2.5));n.f=(n.f||0)+dt*10;if(n.t>=1){n.x=n.tx;n.y=n.ty}continue}n.f=0;
   if(n.goal){n.goalT+=dt;const d=Math.abs(n.x-p.x)+Math.abs(n.y-p.y);if(d<=1||n.goalT>6){const r=n.goal;n.goal=null;n.bubble=null;this.face(n);r();continue}
    const m=this.map,tg=[[0,1],[1,0],[-1,0],[0,-1]].map(([a,b])=>[p.x+a,p.y+b]).filter(([a,b])=>this.free(a,b,n));let best=null;
    for(const t of tg){const r=PX.path(m.solid,m.W,m.H,[n.x,n.y],t,(a,b)=>!!this.npcs.find(o=>o!==n&&o.x===a&&o.y===b));if(r&&(!best||r.length<best.length))best=r}
    if(best&&best.length){const[nx,ny]=best[0];this.step(n,nx>n.x?'right':nx<n.x?'left':ny>n.y?'down':'up')}else n.goalT+=dt*3;continue}
   if(n.wander&&!this.busy){n.wait-=dt;if(n.wait<=0){n.wait=1.5+Math.random()*3;const ds=['up','down','left','right'].filter(d=>{const D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[d];return Math.abs(n.x+D[0]-n.hx)+Math.abs(n.y+D[1]-n.hy)<=n.wander});if(ds.length)this.step(n,ds[Math.floor(Math.random()*ds.length)])}}}
  // shoppers walk their path and go in; one in two at your shop drops a coin, a few say what they think
  for(const k of this.walkers){if(k.t<1){k.t=Math.min(1,k.t+dt*2.6);k.f+=dt*10;if(k.t<1)continue;k.x=k.tx;k.y=k.ty}
   if(!k.path.length){k.done=1;if(k.c?.mine&&(!k.c.mcol||k.look.shirt===k.c.mcol)&&Math.random()<.5)this.spark(k.x,k.y);if(k.c?.say?.length&&Math.random()<.3)this.bubble(k.x,k.y,k.c.say[Math.random()*k.c.say.length|0]);continue}
   const[nx,ny]=k.path.shift();k.dir=nx>k.x?'right':nx<k.x?'left':ny>k.y?'down':'up';k.tx=nx;k.ty=ny;k.t=0}
  this.walkers=this.walkers.filter(k=>!k.done);this.fx=this.fx.filter(f=>(f.t+=dt)<(f.k==='say'?1.8:.8));
  const cap=(reduced?4:this.cw.length?14:8)*(this.rush||1);if(!this.o.noWalk&&(this.cwT-=dt*(this.rush||1))<=0){this.cwT=this.cw.length?.8:2;if(this.walkers.length<cap)this._spawn()}
  for(const c of this.cars){c.x+=c.dir*(c.speed||40)*dt;const W=this.map.W*16;if(c.x>W+40)c.x=-60;if(c.x<-60)c.x=W+40}
  this.pops=this.pops.filter(q=>(q.t+=dt)<1.4);if(this.mark&&(this.mark.t+=dt)>.45)this.mark=null}
 draw(now){const x=this.ctx,m=this.map,p=this.p,vw=this.vw,vh=this.vh;
  const px=(p.x+(p.tx-p.x)*p.t)*16,py=(p.y+(p.ty-p.y)*p.t)*16;
  this.cx=m.W*16<=vw?(m.W*16-vw)/2:clamp(Math.round(px+8-vw/2),0,m.W*16-vw);this.cy=m.H*16<=vh?(m.H*16-vh)/2:clamp(Math.round(py+8-vh/2),0,m.H*16-vh);
  const cx=Math.round(this.cx),cy=Math.round(this.cy);x.imageSmoothingEnabled=false;x.fillStyle='#79c95f';x.fillRect(0,0,vw,vh);x.drawImage(this.g,-cx,-cy);
  const fr=reduced?0:(now/450|0)%2;for(const[wx,wy,v]of this.water)if(wx*16-cx>-16&&wx*16-cx<vw&&wy*16-cy>-16&&wy*16-cy<vh)PX.tile(x,'water',wx*16-cx,wy*16-cy,v,fr);
  for(const c of [...this.cars].sort((a,b)=>a.dir-b.dir)){c.spr=c.spr||PX.bimg('jeep',{col:c.col,route:c.route,flip:c.dir<0}).c;x.drawImage(c.spr,Math.round(c.x-cx),c.row*16+(c.dir<0?-6:4)-cy)}
  if(this.mark){const k=this.mark,mx=k.x*16-cx,my=k.y*16-cy,c=k.bad?'#ff5d5d':'#ffffff';for(const[a,b]of[[0,0],[13,0],[0,13],[13,13]])pxr(x,c,mx+a,my+b,3,3)}
  const ents=[...this.npcs,...this.walkers,...this.extra,p].map(e=>({e,X:(e.x+(e.tx-e.x)*e.t)*16,Y:(e.y+(e.ty-e.y)*e.t)*16})).sort((a,b)=>a.Y-b.Y);
  for(const{e,X,Y}of ents){const fr=PX.person(e.look||{})[e.dir||'down'],k=e.t<1?(Math.floor(e.f||0)%2?1:2):0;x.fillStyle='rgba(0,0,0,.2)';x.fillRect(Math.round(X-cx)+4,Math.round(Y-cy)+14,8,2);x.drawImage(fr[k],Math.round(X-cx),Math.round(Y-cy)-2);
   if(e.bubble){const bx=Math.round(X-cx)+5,by=Math.round(Y-cy)-12+(reduced||Math.sin(now/150)>0?0:1);pxr(x,PX.OUT,bx-1,by-1,8,10);pxr(x,'#fff',bx,by,6,8);PX.text(x,e.bubble,bx+2,by+2,'#c0392b')}}
  x.drawImage(this.ov,-cx,-cy-16);
  if(this.night){const nk=this.nk;x.globalAlpha=nk;x.globalCompositeOperation='multiply';x.fillStyle='#4f5c9c';x.fillRect(0,0,vw,vh);x.globalCompositeOperation='lighter';x.fillStyle='rgba(255,200,90,.55)';
   for(const[a,b,w,h]of this.lights)if(a-cx<vw&&a+w-cx>0&&b-cy<vh&&b+h-cy>0)x.fillRect(a-cx,b-cy,w,h);
   for(const[lx,ly]of this.lamps){const g=x.createRadialGradient(lx*16+8-cx,ly*16-3-cy,1,lx*16+8-cx,ly*16-3-cy,26);g.addColorStop(0,'rgba(255,220,140,.5)');g.addColorStop(1,'rgba(255,220,140,0)');x.fillStyle=g;x.fillRect(lx*16-20-cx,ly*16-30-cy,56,56)}
   x.globalCompositeOperation='source-over';
   // people stay readable at night: draw them again, half-lit, over the tint
   x.globalAlpha=.55*nk;for(const{e,X,Y}of ents)x.drawImage(PX.person(e.look||{})[e.dir||'down'][e.t<1?(Math.floor(e.f||0)%2?1:2):0],Math.round(X-cx),Math.round(Y-cy)-2);x.globalAlpha=1}
  if(this.rain){const T=reduced?0:now/1000;x.fillStyle='rgba(50,70,110,.16)';x.fillRect(0,0,vw,vh);x.fillStyle='rgba(215,230,255,.6)';
   for(let i=0;i<80;i++){const sx=Math.round((i*73+T*50)%(vw+30))-15,sy=Math.round((i*131+T*240)%(vh+24))-12;x.fillRect(sx,sy,1,4);x.fillRect(sx-1,sy+4,1,2)}}
  for(const f of this.fx){const fx=Math.round(f.x-cx),fy=Math.round(f.y-cy);if(f.k==='coin'){const r=reduced?0:f.t*14;x.globalAlpha=1-f.t/.8;pxr(x,PX.OUT,fx-3,fy-r-4,7,7);pxr(x,'#ffd84a',fx-2,fy-r-3,5,5);pxr(x,'#c98a00',fx,fy-r-2,1,3);x.globalAlpha=1}
   else{const w=PX.tw(f.text)+6,bx=clamp(fx-w/2,2,vw-w-2)|0,by=clamp(fy-14,2,vh-12)|0;pxr(x,PX.OUT,bx-1,by-1,w+2,11);pxr(x,'#ffffff',bx,by,w,9);PX.text(x,f.text,bx+3,by+2,'#1d1b2e')}}
  this.o.overlay?.(x,cx,cy,now,this);
  if(this.hint){const h=this.hint,b=reduced?0:Math.abs(Math.sin(now/220))*4,tx=h.x*16+8-cx,ty=h.y*16-cy-6,ax=clamp(tx,12,vw-12),ay=clamp(ty-b,this.mc&&ax>vw-this.mc.offsetWidth/this.k-20?(this.mc.offsetTop+this.mc.offsetHeight)/this.k+18:18,vh-6),on=ax===tx&&ay===ty-b;
   x.save();x.translate(Math.round(ax),Math.round(ay));if(!on)x.rotate(Math.atan2(ty-ay,tx-ax)-Math.PI/2);x.beginPath();x.moveTo(0,0);x.lineTo(-7,-8);x.lineTo(-3,-8);x.lineTo(-3,-16);x.lineTo(3,-16);x.lineTo(3,-8);x.lineTo(7,-8);x.closePath();x.fillStyle='#ffd84a';x.fill();x.lineWidth=2;x.strokeStyle=PX.OUT;x.stroke();x.restore()}
  if(this.banner){const t=this.banner,w=PX.tw(t,2)+12,mw=this.mc?this.mc.offsetWidth/this.k+8:0,lo=this.mc&&vw-w-6-mw<4,bx=Math.max(4,lo?(vw-w)/2:Math.min((vw-w)/2,vw-w-6-mw))|0,by=lo?((this.mc.offsetTop+this.mc.offsetHeight)/this.k+4)|0:4;pxr(x,PX.OUT,bx,by,w,18);pxr(x,'#fff8e0',bx+1,by+1,w-2,16);PX.text(x,t,bx+6,by+3,'#1d1b2e',2)}
  for(const q of this.pops){if(q.t<0)continue;const a=1-q.t/1.4,rise=reduced?0:q.t*18;x.globalAlpha=Math.max(0,a);const w=PX.tw(q.text,2),sx=Math.round(clamp(q.x-cx,w/2+3,vw-w/2-3)-w/2),sy=Math.round(clamp(q.y-cy-rise,14,vh-4));pxr(x,PX.OUT,sx-2,sy-12,w+4,14);PX.text(x,q.text,sx,sy-10,q.col,2);x.globalAlpha=1}
  if(this.mc&&!(this._mf=((this._mf|0)+1)%3))this.mini(cx,cy,now)}
 // minimap: the map at 2px a tile, places coloured by o.mini(obj), the view box, the arrow's target and you
 mini(cx,cy,now){const c=this.mc.getContext('2d'),m=this.map,f=this.o.mini,p=this.p,t=p.t<1?p.t:1;c.imageSmoothingEnabled=true;c.drawImage(this.g,0,0,m.W*2,m.H*2);c.fillStyle='rgba(255,255,255,.22)';c.fillRect(0,0,m.W*2,m.H*2);
  for(const o of m.objs){const col=f(o);if(!col)continue;c.fillStyle=col;c.fillRect(o.tx*2,o.ty*2,o.w*2,o.h*2);c.strokeStyle='#1d1b2e';c.lineWidth=1;c.strokeRect(o.tx*2+.5,o.ty*2+.5,o.w*2-1,o.h*2-1)}
  c.strokeStyle='#fff';c.strokeRect(cx/8+.5,cy/8+.5,this.vw/8-1,this.vh/8-1);
  if(this.hint){c.strokeStyle='#ffd84a';c.lineWidth=2;c.strokeRect(this.hint.x*2-3,this.hint.y*2-3,8,8)}
  c.fillStyle=reduced||now%800<520?'#ffd84a':'#1d1b2e';c.fillRect((p.x+(p.tx-p.x)*t)*2-1,(p.y+(p.ty-p.y)*t)*2-1,4,4)}
};
