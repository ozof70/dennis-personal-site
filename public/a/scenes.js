// Shapes for the point cloud, in stage pixels. Every count here is real data: 64 people, 50 answers x 5, 252 units, 18,387 thousand elders.
window.Scenes=function(px){'use strict';
const {hex,rnd,N}=px,TEAL=hex('#2BC4B0'),DEEP=hex('#0E9384'),AMB=hex('#F2A93B'),GREY=hex('#5F7E8A'),DIM=hex('#34525E'),PALE=hex('#CFE6E3'),RED=hex('#E4573D');
const mk=()=>{const P=[];P.add=(x,y,z,s,c,a=1)=>P.push(x,y,z,s,c[0],c[1],c[2],a);return P};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const disc=(P,cx,cy,r,n,c,a=1,s=2.4,z=0)=>{for(let i=0;i<n;i++){const q=r*Math.sqrt((i+.5)/n),t=i*2.399963;P.add(cx+q*Math.cos(t),cy+q*Math.sin(t),z,s,c,a)}};
const rect=(P,x,y,w,h,n,c,a=1,s=2.4)=>{const g=Math.sqrt(w*h/n),nx=Math.max(1,Math.round(w/g)),ny=Math.max(1,Math.round(n/nx));for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)P.add(x+(i+.5)*w/nx,y+(j+.5)*h/ny,0,s,c,a)};
// human: capsules around real joint positions. lie=true puts the body on the floor.
const J=[[0,.07,0,.07,0,.074],[0,.17,0,.5,.1,.078],[-.1,.2,-.14,.36,.036],[-.14,.36,-.13,.5,.03],[.1,.2,.14,.36,.036],[.14,.36,.13,.5,.03],[-.055,.5,-.065,.75,.05],[-.065,.75,-.06,.97,.038],[.055,.5,.065,.75,.05],[.065,.75,.06,.97,.038],[-.06,.98,-.09,.985,.02],[.06,.98,.09,.985,.02]];
const cap=J.map(j=>j.length>5?(j[0]===0&&j[3]===.07?[0,.075,0,.076,.072,.072]:[j[0],j[1],j[2],j[3],j[4],j[5]]):[...j,j[4]]);
function human(P,cx,base,h,n,c,o={}){let q=1234;const r=()=>(q=(q*16807)%2147483647)/2147483647;const w=cap.map(k=>(Math.hypot(k[2]-k[0],k[3]-k[1])+k[4])*k[4]),S=w.reduce((a,b)=>a+b);
 cap.forEach((k,ci)=>{const m=Math.round(n*w[ci]/S);for(let i=0;i<m;i++){const t=r(),a=r()*6.2832,e=ci===0?Math.acos(2*r()-1):0;let x,y,z;if(ci===0){x=k[4]*Math.sin(e)*Math.cos(a);y=k[1]+k[4]*1.12*Math.cos(e);z=k[4]*Math.sin(e)*Math.sin(a)}else{const pinch=ci===1?1-.22*Math.sin(t*3.14):1;x=k[0]+(k[2]-k[0])*t+Math.cos(a)*k[4]*pinch;y=k[1]+(k[3]-k[1])*t+(t<.05?-.02*r():0);z=Math.sin(a)*(ci===1?.055:k[5])}
  const shade=.62+.38*Math.max(0,-z/.07*.5+.5);let X=x*h,Y=(y-1)*h;if(o.lie){const dx=(.985-y)*h,dy=-.075*h+x*h*.55;X=dx;Y=dy-(.02*h)}P.add(cx+X+(o.dx||0),base+Y,z*h,o.s||2.5,c.map(v=>v*shade),o.a??1)}})}
function room(cx,cy,k,al){const P=mk(),W=640*k,D=520*k,H=330*k,fl=cy;
 const col=h=>mix(DEEP,PALE,Math.min(1,h/H*1.05));const pt=(x,z,h,a=1,s=3)=>P.add(cx+x+(rnd()-.5)*3,fl-h+(rnd()-.5)*2,z+(rnd()-.5)*3,s,col(h),al*a);
 const wall=(x1,z1,x2,z2,hh=H,g=9.5*k,rows=13)=>{const L=Math.hypot(x2-x1,z2-z1);for(let r=0;r<rows;r++)for(let t=(r%2)*g/2;t<L;t+=g)pt(x1+(x2-x1)*t/L,z1+(z2-z1)*t/L,6+hh*r/(rows-1),.85)};
 wall(-W,D,-W*.2,D);wall(W*.08,D,W,D);wall(-W,-D*.35,-W,D);wall(W,-D,W,D*.1);wall(W,D*.45,W,D);wall(W*.34,D,W*.34,D*.42,H,11*k,11);
 const box=(x,z,w,d,h,h0=0)=>{const g=11*k;for(let r=h0;r<=h;r+=13*k){for(let t=0;t<w;t+=g){pt(x+t,z,r);pt(x+t,z+d,r)}for(let t=0;t<d;t+=g){pt(x,z+t,r);pt(x+w,z+t,r)}}for(let a=0;a<w;a+=g)for(let b=0;b<d;b+=g)pt(x+a,z+b,h)};
 box(-W*.92,D*.1,W*.2,D*.66,70*k);box(-W*.92,D*.1,W*.06,D*.66,135*k,70*k);box(-W*.52,D*.28,W*.2,D*.3,62*k,50*k);box(W*.52,D*.5,W*.34,D*.4,78*k);box(W*.52,D*.86,W*.34,D*.05,140*k,78*k);box(W*.62,-D*.62,W*.2,D*.24,115*k,100*k);
 for(let r=150*k;P.length/8<N-60&&r<820*k;r*=1.105){const n=Math.min(420,Math.floor(r*6.283/(8*k)));for(let i=0;i<n&&P.length/8<N;i++){const a=i/n*6.2832,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<W&&Math.abs(z)<D)pt(x,z,0,.6,2.2)}}
 return P}
// icons are drawn once on an offscreen canvas, then read back as points
function ink(draw,cx,cy,size,n,c){const k=document.createElement('canvas');k.width=k.height=120;const g=k.getContext('2d');g.fillStyle=g.strokeStyle='#fff';g.lineCap=g.lineJoin='round';g.lineWidth=9;g.textAlign='center';g.textBaseline='middle';draw(g);const d=g.getImageData(0,0,120,120).data,hit=[];for(let i=0;i<14400;i++)if(d[i*4+3]>128)hit.push(i);const out=[];for(let i=0;i<n;i++){const h=hit[Math.floor(i*hit.length/n)];out.push([cx+((h%120)-60+rnd()-.5)*size/120,cy+(Math.floor(h/120)-60+rnd()-.5)*size/120])}return out.map(p=>[...p,c])}
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const icons=[g=>{g.beginPath();g.arc(50,50,32,0,7);g.stroke();g.beginPath();g.moveTo(74,74);g.lineTo(104,104);g.lineWidth=14;g.stroke()},g=>{g.lineWidth=8;g.strokeRect(10,24,100,72);g.beginPath();g.moveTo(48,44);g.lineTo(78,60);g.lineTo(48,76);g.fill()},g=>{g.lineWidth=8;g.strokeRect(16,24,88,82);g.fillRect(16,24,88,20);g.fillRect(34,10,9,18);g.fillRect(77,10,9,18);g.font='700 52px sans-serif';g.fillText('7',60,78)},g=>{g.beginPath();g.arc(60,60,46,0,7);g.stroke();g.font='700 58px sans-serif';g.fillText('$',60,63)},g=>{g.beginPath();g.moveTo(60,104);g.bezierCurveTo(-20,52,24,-6,60,34);g.bezierCurveTo(96,-6,140,52,60,104);g.stroke()}];
const persons=(P,on,x0,y0,cols,dx,dy,h,n,tot)=>{for(let i=0;i<tot;i++)human(P,x0+(i%cols)*dx,y0+Math.floor(i/cols)*dy,h,n,i<on?TEAL:DIM,{s:2.7,a:1})};
const S={
cover:()=>[{p:room(1360,830,1,1),cam:[.42,-.36],piv:[1360,830,0],sweep:1,drift:.16,wob:.5}],
fall:()=>{const f=lie=>{const P=mk();for(let i=0;i<5;i++)human(P,860+i*175,800,470,2950,mix(TEAL,GREY,.45),{});human(P,lie?1190:1735,lie?965:800,470,2950,lie?AMB:mix(TEAL,GREY,.45),{lie});return P};return[{p:f(0),wob:.6},{p:f(1),keep:1,at:1500,dur:1000,swarm:0,wob:.6}]},
build:()=>[{p:room(1250,860,1.3,.5),cam:[-.5,-.3],piv:[1250,860,0],sweep:1,drift:.12,wob:.4}],
system:()=>{const P=mk();human(P,105,680,430,6500,AMB,{lie:1,s:2.4});for(let i=0;i<9;i++){const r=70+i*34;for(let k=0;k<r*1.5;k++){const a=k/(r*1.5)*6.283;P.add(930+Math.cos(a)*r*1.1,800+Math.sin(a)*r*.27,0,2,DEEP,.75-i*.075)}}return[{p:P,wob:.6}]},
demo:()=>{const P=mk();rect(P,0,0,1920,1080,N,DIM,.12,2);return[{p:P}]},
survey:()=>{const P=mk();persons(P,50,900,370,13,72,142,126,280,64);return[{p:P,wob:.3}]},
need:()=>{const P=mk();[40,37,29,24,24].forEach((v,r)=>{for(let i=0;i<50;i++)disc(P,440+i*21.6,300+r*84,8.2,72,i<v?(r?DEEP:TEAL):DIM,i<v?1:.75,2.3)});return[{p:P}]},
pivot:()=>{const P=mk();for(let i=0;i<252;i++)rect(P,120+(i%21)*33,372+Math.floor(i/21)*33,26,26,64,GREY,1,3.6);rect(P,872,735,26,26,64,AMB,1,3.6);return[{p:P}]},
ops:()=>{const P=mk();icons.forEach((d,i)=>ink(d,290+i*335,380,190,3600,i%2?TEAL:TEAL).forEach(q=>P.add(q[0],q[1],0,2.4,q[2])));return[{p:P,wob:.4}]},
price:()=>{const P=mk();[[199,116],[399,150],[799,213]].forEach(([p,c],i)=>{const x=170+i*250,k=.62;rect(P,x,850-c*k,150,c*k,1700,GREY,1,2.6);rect(P,x,850-p*k,150,(p-c)*k,Math.round((p-c)*14),TEAL,1,2.6)});return[{p:P}]},
finance:()=>{const P=mk();[4.1,57.4,237.3].forEach((v,i)=>{const h=v*2.25;rect(P,1290+i*180,860-h,140,h,Math.max(120,Math.round(h*22)),TEAL,1,2.6)});return[{p:P}]},
market:()=>{const P=mk();disc(P,1410,590,395,16200,DEEP,1,2.9);disc(P,560,640,116,1400,TEAL,1,2.9);disc(P,250,674,82,700,AMB,1,2.9);disc(P,850,727,29,87,TEAL,1,2.9);return[{p:P,wob:.3}]},
gtm:()=>{const P=mk(),M=window.NEARA_MAP;for(let i=0;i<M.length;i+=3){const g=M[i+2];if(M[i+1]<300)continue;P.add(120+M[i]/10,190+M[i+1]/10,0,g===3?2.2:g===1?2.4:g?4.6:3.4,g===1?AMB:g?TEAL:DIM,g?1:.95)}return[{p:P}]},
roadmap:()=>{const P=mk(),R=b64(window.NEARA_IMG.robot),w=430,k=w/window.NEARA_IMG.rw;for(let i=0;i<R.length;i+=5)P.add(1530-w/2+R[i]*5*k,488-window.NEARA_IMG.rh*k/2+R[i+1]*5*k,0,4,[R[i+2]/255,R[i+3]/255,R[i+4]/255].map(v=>Math.max(v,.12)));return[{p:P,dur:2200}]},
close:()=>{const P=mk(),R=b64(window.NEARA_IMG.photo);for(let y=0;y<100;y++)for(let x=0;x<178;x++){const i=(y*178+x)*3;P.add(200+(x+.5)*10.787,(y+.5)*10.8,0,11.5,[R[i]/255,R[i+1]/255,R[i+2]/255],1)}return[{p:P,dur:2300}]}};
const cache={};return id=>cache[id]||(cache[id]=S[id]())};
