const P=require('./path.cjs'),fs=require('fs');
const set=(k,tag,w,h,spp)=>{const {n,at}=P[k+'Stops'];return at.map((x,i)=>({x,i,j:P.job(P[k],x/(n-1),0,{name:P.file(tag,x),w,h,spp,seed:Number.isInteger(x)?x+1:200+i})}))};
// coarse to fine, so the section can be built against the first few
const W=set('wide','w',1280,720,10),T=set('tall','t',576,1024,10);
const J=[8,4,2,1].flatMap((s,k,a)=>[...W,...T].filter(({i})=>i%s===0&&(k===0||i%a[k-1]!==0))).map(x=>x.j);
J.unshift(P.job(P.wide,1,0,{name:'wfinal',w:1920,h:1080,spp:44,seed:91}),P.job(P.tall,1,0,{name:'tfinal',w:828,h:1472,spp:44,seed:92}));
// The same last picture with the lamp over the empty chair turned up: shown while the invitation is reached for.
J.splice(2,0,P.job(P.wide,1,0,{name:'wlit',w:1920,h:1080,spp:44,seed:91,lamp:3.2}));
fs.writeFileSync('all.json',JSON.stringify(J));console.log(J.length);
