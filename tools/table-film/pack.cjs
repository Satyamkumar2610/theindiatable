// Packs rendered frames into one file per shape: public/film/table-{wide,tall}.bin + stills.
// Layout: "ITF1", u32 header bytes, JSON header, flame positions (i16), then the frames in the order they are listed.
const fs=require('fs'),path=require('path');const R=path.join(__dirname,'../..');const store=R+'/node_modules/.pnpm/';const sharp=require(store+fs.readdirSync(store).find(d=>d.startsWith('sharp@'))+'/node_modules/sharp');
const P=require('./path.cjs');
// The grade: opens the shadows (floor, velvet, panelling) and holds the whites. 1 = as rendered.
const LIFT=1.35,curve=Uint8Array.from({length:256},(_,i)=>Math.round(255*(1-Math.pow(1-i/255,LIFT))));
const graded=async f=>{const {data,info}=await sharp(f).removeAlpha().raw().toBuffer({resolveWithObject:true});for(let i=0;i<data.length;i++)data[i]=curve[data[i]];return sharp(data,{raw:info})};
const webp=async(f,quality)=>(await graded(f)).webp({quality,effort:6,smartSubsample:true}).toBuffer();
const F=Math.fround;const fr=x=>x-Math.floor(x);const h11=p=>{p=F(fr(F(p*.1031)));p=F(p*F(p+33.33));p=F(p*F(p+p));return fr(p)};
const mod=(a,b)=>a-b*Math.floor(a/b);const stick=(k,s)=>mod(Math.floor(k+7)+(s>0?1:0),2)<.5?.15:.235,tap=(k,s)=>.235-.035*h11(k*5.1+s*2.3);
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const proj=(j,p,asp)=>{const f=nrm(sub(j.tgt,j.cam)),r=nrm(cr(f,[0,1,0])),u=cr(r,f),d=sub(p,j.cam),z=dot(d,f);if(z<.12)return null;return [dot(d,r)/(z*2*j.fov)/asp+.5,.5-dot(d,u)/(z*2*j.fov),z]};
(async()=>{const dir=process.argv[2],out=R+'/public/film';fs.mkdirSync(out,{recursive:true});
for(const [k,tag,asp,name] of [['wide','w',1280/720,'wide'],['tall','t',576/1024,'tall']]){
 const stops=P[k+'Stops'],where=stops.at.map(x=>x/(stops.n-1)),n=where.length,file=i=>path.join(dir,P.file(tag,stops.at[i])+'.png');
 const have=[...Array(n).keys()].filter(i=>fs.existsSync(file(i)));
 const flames=new Int16Array(n*28*4);for(let i=0;i<n;i++){const j=P.at(where[i],P[k]);for(let c=0;c<28;c++){const kk=(c>>1)-6.5,s=c&1?-1:1;const base=.75+stick(kk,s)+tap(kk,s)+.004;const a=proj(j,[s*.165,base,kk*.64],asp),b=proj(j,[s*.165,base+.05,kk*.64],asp);const lit=Math.min(1,Math.max(0,j.lit-(kk+6.5)));if(a&&b&&lit>.02&&a[0]>-.1&&a[0]<1.1&&a[1]>-.1&&a[1]<1.1)flames.set([Math.round(a[0]*1e4),Math.round(a[1]*1e4),Math.round((a[1]-b[1])*1e4),Math.round(lit*1e3)],(i*28+c)*4)}}
 const rank=i=>i===0||i===n-1?0:i%8===0?1:i%4===0?2:i%2===0?3:4;const order=[...have].sort((a,b)=>rank(a)-rank(b)||a-b);
 const bufs=[];for(let i=0;i<order.length;i+=8)bufs.push(...await Promise.all(order.slice(i,i+8).map(f=>webp(file(f),40))));
 const last=path.join(dir,tag+'final.png');let still=0;if(fs.existsSync(last)){const b=await webp(last,86);fs.writeFileSync(out+'/table-'+name+'.webp',b);still=b.length}
 let H=Buffer.from(JSON.stringify({count:n,flames:28,at:where.map(v=>Math.round(v*1e4)),soft:stops.at.indexOf(stops.soft),frames:order.map((f,i)=>[f,bufs[i].length])}));if(H.length%2)H=Buffer.concat([H,Buffer.from(' ')]);
 const L=Buffer.alloc(4);L.writeUInt32LE(H.length);const all=Buffer.concat([Buffer.from('ITF1'),L,H,Buffer.from(flames.buffer),...bufs]);fs.writeFileSync(out+'/table-'+name+'.bin',all);
 const lamp=path.join(dir,tag+'lit.png');if(fs.existsSync(lamp))fs.writeFileSync(out+'/table-'+name+'-lit.webp',await webp(lamp,76));
 console.log(name,order.length+'/'+n,'frames',(all.length/1048576).toFixed(2)+'MB','still',Math.round(still/1024)+'KB')}})()
