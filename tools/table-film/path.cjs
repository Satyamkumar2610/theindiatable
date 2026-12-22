// The camera's journey, shared by desktop and phone. u: 0 to 1.
const mix=(a,b,t)=>a+(b-a)*t, cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*x*(x*(x*6-15)+10)};
exports.at=(u,k)=>{ const S=x=>x*x*(3-2*x), S0=S(.2), g=(S((u+.25)/1.25)-S0)/(1-S0); const z=mix(.1,k.z,g); const rise=sm(.36,1,u);
  const y=mix(1.30,k.y,rise); const tz=mix(z-5,k.tz,rise), ty=mix(.90,k.ty,rise);
  return {cam:[0,y,z],tgt:[0,ty,tz],fov:mix(k.fov0,k.fov,rise),aper:mix(.0045,.0060,rise),focus:mix(1.9,k.focus,sm(.3,1,u)),lit:Math.min(14.05,(z-.80)/.64+7-2.6*(1-sm(-.02,.15,u))),chair:.36*sm(.72,.99,u),amb:mix(.35,2.3,sm(.08,.80,u)),exp:mix(1.15,1.5,rise),shift:[0,mix(0,k.sy,rise)]}; };
exports.wide={z:9.05,y:2.85,tz:2.75,ty:.44,fov:.338,fov0:.40,focus:4.9,sy:0};
exports.tall={z:9.1,y:2.7,tz:2.7,ty:.55,fov:.42,fov0:.46,focus:5.0,sy:0};
// Where along the journey a picture is taken, in steps of 1/(n-1). Close together where the view changes fast,
// so that a whole picture can be shown at every moment; from `soft` on they differ so little that they are faded.
const stops=(n,parts,soft,thin)=>{const o=[];for(let i=0;i<n;i++){if(i>thin&&i%2===0&&i!==n-1)continue;if(i)for(let p=parts(i),s=1;s<p;s++)o.push(i-1+s/p);o.push(i)}return {n,soft,at:o}};
exports.wideStops=stops(84,i=>i<=64?2:1,64,74);
exports.tallStops=stops(44,i=>i<=12?3:i<=40?2:1,40,99);
exports.file=(tag,x)=>tag+(Number.isInteger(x)?String(x).padStart(2,'0'):x.toFixed(2).padStart(5,'0'));
exports.job=(k,u,du,o)=>{const a=exports.at(u,k),b=exports.at(Math.min(1,u+du),k);return {...a,cam1:b.cam,tgt1:b.tgt,...o}};
if(require.main===module){const fs=require('fs');const us=process.argv[3].split(',').map(Number);const tag=process.argv[4],W=+process.argv[5],H=+process.argv[6],spp=+process.argv[7];const k=exports[process.argv[2]];fs.writeFileSync(tag+'.json',JSON.stringify(us.map(u=>exports.job(k,u,0,{name:tag+'_'+Math.round(u*100),w:W,h:H,spp}))));}
