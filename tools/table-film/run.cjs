// node run.cjs jobs.json outdir — renders each job in a private headless Chrome and exits
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const [,,jf,out]=process.argv;fs.mkdirSync(out,{recursive:true});const jobs=JSON.parse(fs.readFileSync(jf)).filter(j=>!fs.existsSync(path.join(out,j.name+'.png')));let ch;let last=Date.now();
const S=http.createServer((q,r)=>{last=Date.now();const u=new URL(q.url,'http://x');const b=[];q.on('data',d=>b.push(d));q.on('end',()=>{const B=Buffer.concat(b);
 if(u.pathname==='/job'){r.end(JSON.stringify(jobs.shift()||null));}else if(u.pathname==='/save'){fs.writeFileSync(path.join(out,path.basename(u.searchParams.get('n'))+'.png'),B);r.end();}
 else if(u.pathname==='/log'){console.log(B.toString().slice(0,1500));r.end();if(/^(SHADER|LINK|ERR)/.test(B.toString()))setTimeout(bye,200,1);}else if(u.pathname==='/done'){r.end();bye(0);}
 else{const f={'/':'page.html','/scene.glsl':'scene.glsl','/post.glsl':'post.glsl'}[u.pathname];if(!f){r.statusCode=404;return r.end();}r.setHeader('content-type',f.endsWith('html')?'text/html':'text/plain');r.end(fs.readFileSync(path.join(__dirname,f)));}});});
const bye=c=>{try{ch.kill()}catch{}S.close();setTimeout(()=>process.exit(c),300)};
S.listen(0,'127.0.0.1',()=>{const p=S.address().port;ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--no-first-run','--disable-extensions','--disable-background-timer-throttling','--user-data-dir='+path.join(require('os').tmpdir(),'table-film-'+p),'http://127.0.0.1:'+p+'/'],{stdio:'ignore'});});
setInterval(()=>{if(Date.now()-last>180000){console.log('stalled');bye(2)}},5000);
