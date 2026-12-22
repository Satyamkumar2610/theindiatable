#version 300 es
precision highp float; precision highp int;
layout(location=0) out vec4 outC; layout(location=1) out vec4 outN; layout(location=2) out vec4 outA;
uniform vec2 uRes; uniform int uSample; uniform vec3 uCam,uTgt,uCam1,uTgt1; uniform vec2 uShift; uniform float uLamp,uFov,uAper,uFocus,uLit,uChair,uAmb;
#define PI 3.14159265
#define G(x) exp(-(x)*(x))
const float PITCH=.64, TOPY=.75, HW=.75, HL=4.85;
vec3 gV; vec4 gNd; vec3 gAl; uint gS; int gMode; // gMode 0: all, 1: shadow (no glass, no flame)
uint pcg(){ gS=gS*747796405u+2891336453u; uint w=((gS>>((gS>>28)+4u))^gS)*277803737u; return (w>>22)^w; }
float rnd(){ return float(pcg())/4294967296.; }
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 h33(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float rbox(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float rbox2(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float ext(float d,float h,float t){ vec2 w=vec2(d,abs(h)-t); return min(max(w.x,w.y),0.)+length(max(w,0.)); }
float cyl(vec2 q,float r,float h0,float h1){ vec2 d=vec2(q.x-r, max(h0-q.y,q.y-h1)); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
void U(inout vec2 r,float d,float id){ if(d<r.x) r=vec2(d,id); }

// ---- glassware: thin shells of revolution
float goblet(vec2 q,float stem,float R,float H,float open){
  float c=stem+H*.5;
  vec2 e=vec2(q.x/R,(q.y-c)/(H*.62)); float k=length(e);
  float d=(k-1.)*min(R,H*.62)*.92; d=abs(d)-.0008; d=max(d,q.y-(stem+H*open));
  d=min(d, cyl(q,.0036+.004*smoothstep(.03,0.,abs(q.y-stem+.012)),.004,stem-H*.1));
  float foot=max(q.x-.034, abs(q.y-.0022-.006*smoothstep(.02,0.,q.x))-.0011); return min(d,foot*.9);
}
// ---- one place. u: right of the guest, v: in from the table's edge, h: above the linen
vec2 place(vec3 s,float seed){
  vec2 r=vec2(1e3,0.);
  float u=s.x,h=s.y,v=s.z; float j=h11(seed*7.13), j2=h11(seed*3.77+2.);
  float bd=rbox(vec3(u,h-.115,v-.235),vec3(.27,.125,.235),0.); if(bd>.05) return vec2(bd,0.);
  vec2 pc=vec2(u,v-.19); float q=length(pc);
  // charger and plate
  float lift=.010*smoothstep(.12,.16,q);
  U(r,max(q-.160,abs(h-.005-lift)-.0022)*.8,4.);
  float l2=.017*smoothstep(.088,.134,q);
  U(r,max(q-.134,abs(h-.0115-l2)-.0024)*.75,3.);
  // napkin, folded in three
  vec2 np=rot(.06*(j-.5))*pc; float nap=rbox(vec3(np.x,h-.0225-.0025*cos(np.x*30.),np.y),vec3(.044,.0085,.088),.0075); nap+=.0012*smoothstep(.004,.0,abs(h-.0235));
  U(r,nap*.85,11.);
  // blank card
  vec3 cp=vec3(u+.004*(j2-.5),h,v-.365); cp.xz=rot(.10*(j-.5))*cp.xz; cp.z=abs(cp.z); cp.yz=rot(-.30)*(cp.yz-vec2(.052,0.)); 
  U(r,rbox(cp-vec3(0.,-.025,0.),vec3(.044,.026,.0007),.0005),12.);
  // cutlery
  { float vv=v-.185; for(int i=0;i<2;i++){ float fi=float(i); vec2 c=rot(.03*(h11(seed+fi)-.5))*vec2(u+.190+.030*fi,vv-.004*fi);
      float w=mix(.0068,.0028,smoothstep(-.095,-.01,c.y)); w=mix(w,.0115,smoothstep(.022,.045,c.y)); float cur=.0035+.010*smoothstep(.01,.06,c.y)-.010*smoothstep(.055,.1,c.y);
      float d2=max(abs(c.x)-w,abs(c.y)-.098); float tn=abs(mod(c.x+.0115,.0077)-.00385)-.0021; if(c.y>.052) d2=max(d2,tn);
      U(r,max(d2,abs(h-cur)-.0011)*.7,5.); }
    vec2 k=rot(.03*(j-.5))*vec2(u-.190,vv); float w=mix(.0075,.0055,smoothstep(-.10,-.02,k.y)); w=mix(w,.0098-.02*max(0.,k.y-.07),smoothstep(-.01,.01,k.y));
    U(r,max(max(abs(k.x)-w,abs(k.y)-.112),abs(h-.0034)-mix(.0026,.0009,smoothstep(-.01,.01,k.y)))*.75,5.);
    vec2 sp=rot(-.03*(j2-.5))*vec2(u-.222,vv); float ws=mix(.0066,.0028,smoothstep(-.095,-.01,sp.y)); float hd=max(abs(sp.x)-ws,abs(sp.y+.02)-.075);
    hd=min(hd,(length(vec2(sp.x/.0195,(sp.y-.066)/.031))-1.)*.0195); float cs=.0045+.008*smoothstep(.0,.03,sp.y)-.012*smoothstep(1.2,.0,length(vec2(sp.x/.0195,(sp.y-.066)/.031)));
    U(r,max(hd,abs(h-cs-.002)-.0011)*.6,5.); }
  if(gMode==0){ // crystal
    vec2 a=vec2(length(vec2(u-.085+.006*j,v-.40)),h); U(r,goblet(a,.075,.040,.088,.86),6.);
    vec2 b=vec2(length(vec2(u-.160,v-.355+.006*j2)),h); U(r,goblet(b,.088,.036,.080,.84),6.);
    vec2 c=vec2(length(vec2(u-.150,v-.435)),h); U(r,goblet(c,.082,.0235,.140,.80),6.); }
  return r;
}
float litOf(float k){ return clamp(uLit-(k+6.5),0.,1.); }
float stickH(float k,float sx){ return mod(floor(k+7.)+(sx>0.?1.:0.),2.)<.5?.15:.235; }
float taper(float k,float sx){ return .235-.035*h11(k*5.1+sx*2.3); }
vec2 candle(vec3 p,float k,float sx){
  float q0=length(p.xz); float H=stickH(k,sx),T=taper(k,sx); vec2 r=vec2(1e3,0.); float h=p.y;
  float bd=cyl(vec2(q0,h),.058,0.,H+T+.075); if(bd>.04) return vec2(bd,0.);
  float a=.0068+.043*exp(-h*h/.00022)+.010*G((h-.030)/.009)+.0085*G((h-H*.52)/.011)+.005*G((h-H*.52-.022)/.006)+.0095*G((h-H+.012)/.010);
  U(r,max(q0-a,max(-h,h-H))*.42,4.);
  U(r,max(max(q0-.0235,q0*.0)-.0,abs(h-H+.001-.004*smoothstep(.01,.0235,q0))-.0012)*.7,4.);
  float top=H+T; float w=mix(.0112,.0092,clamp((h-H)/T,0.,1.)); float wx=max(q0-w,max(H-.004-h,h-top+.0035*smoothstep(.0,.009,q0)-.0035)); U(r,wx*.85,9.);
  U(r,max(q0-.0009,max(top-.004-h,h-top-.009)),19.);
  if(gMode!=1){ float l=litOf(k); if(l>.02){ float fy=(h-top-.004)/(.050*l); float fc=clamp(fy,0.,1.); float fr=.0074*l*2.5*sqrt(fc)*pow(1.-fc,.95); float df=max(q0-fr,max(-fy,fy-1.)*.050*l); U(r,df*.55,10.);} }
  return r;
}
vec2 bloom_(vec3 p,float seed){ // a low bowl of white garden flowers
  vec3 c=p-vec3(0.,.055,0.); float e=length(c*vec3(1.,1.25,1.))-.105; if(e>.05) return vec2(e*.8,0.);
  vec2 r=vec2(1e3,0.); 
  float bowl=max(abs(length(vec3(p.x,p.y-.062,p.z)*vec3(1.,1.05,1.))-.072)-.002,p.y-.05); U(r,bowl*.8,5.);
  for(int i=0;i<13;i++){ float fi=float(i); float t=(fi+.5)/13.; float ph=fi*2.39996+seed*6.28; float el=1.-t*.92; float sr=sqrt(max(0.,1.-el*el));
    vec3 o=vec3(cos(ph)*sr,el*.86,sin(ph)*sr)*(.078+.012*h11(fi+seed*9.)); float rr=.029+.009*h11(fi*3.1+seed); vec3 b=c-o; float L=length(b); if(L>rr+.03){ r.x=min(r.x,max(L-rr-.012,.018)); continue; }
    vec3 ax=normalize(o); float ay=dot(b,ax); vec3 px=normalize(cross(ax,vec3(.3,.2,.9))),pz=cross(ax,px); float an=atan(dot(b,px),dot(b,pz)); float sp=acos(clamp(ay/max(L,1e-4),-1.,1.));
    float pet=abs(fract(sp*2.3+an*.159*2.+.13*sin(an*3.+fi))-.5)*2.; float d=L-rr*(1.-.16*sp*.6)+.0062*pet*pet+.002*sin(an*5.+sp*6.+fi); U(r,d*.5,16.+.01*fi); }
  float lf=length(c*vec3(1.,1.6,1.))-.092-.010*sin(p.x*90.+seed*9.)*sin(p.z*80.)*sin(p.y*70.); U(r,max(lf,c.y-.03)*.5,17.);
  return r;
}
// ---- the chair. a: across, y, b: back from the table
float backShape(vec2 q){ q.y-=.80; float d=rbox2(q,vec2(.205,.235),.03); float ar=length(vec2(q.x,q.y+.10))-.345; float sh=rbox2(q-vec2(0.,-.02),vec2(.205,.215),.02); d=smin(max(sh,-1e3),max(ar,abs(q.x)-.155),.05); return d; }
vec2 chair(vec3 c){
  vec2 r=vec2(1e3,0.); float bd=rbox(c-vec3(0.,.56,.04),vec3(.26,.57,.32),0.); if(bd>.08) return vec2(bd,0.);
  float a=c.x,y=c.y,b=c.z; float aa=abs(a);
  float pad=rbox(vec3(a,y-.462-.018*(1.-pow(aa/.24,2.))*(1.-pow(abs(b)/.23,2.)),b),vec3(.232,.040,.222),.034); U(r,pad*.9,7.);
  float rail=rbox(vec3(a,y-.405,b),vec3(.240,.030,.230),.010); rail+=.003*smoothstep(.004,0.,abs(y-.392)); U(r,rail*.9,8.);
  float rb=b-.225-(y-.45)*.14; float sd=backShape(vec2(a,y));
  float fr=ext(abs(sd+.020)-.020,rb,.017); fr-=.006*smoothstep(.016,.0,abs(sd+.020)); U(r,fr*.8,8.);
  float bul=.016*(1.-smoothstep(-.02,-.16,sd)*0.)*smoothstep(-.034,-.12,sd); float pd=ext(sd+.036,rb,.012+bul); U(r,pd*.75,7.);
  // crest carving on the top rail
  float cr=length(vec3(aa-.0,(y-1.052)*1.1,rb*1.2))-.030+.006*cos(atan(a,y-1.03)*9.); U(r,cr*.7,8.);
  float post=rbox(vec3(aa-.186,y-.52,rb),vec3(.016,.11,.016),.006); U(r,post*.9,8.);
  float lt=clamp((.38-y)/.38,0.,1.); vec2 lf=vec2(aa-.205,b+.195); float leg=max(length(lf)-mix(.024,.011,lt)-.006*G((y-.345)/.012),max(-y,y-.39)); U(r,leg*.8,8.);
  vec2 lb=vec2(aa-.200,b-.205-.07*lt*lt); float lg=max(rbox2(lb,vec2(mix(.020,.013,lt)),.004),max(-y,y-.42)); U(r,lg*.8,8.);
  return r;
}
float cloth(vec3 p){
  float dr=clamp((TOPY-.012-p.y)/.46,0.,1.); float am=.020*dr*sqrt(dr);
  float fz=sin(p.z*17.+2.*sin(p.z*2.7)+.6*sin(p.x*3.))*.62+.25*sin(p.z*41.+1.3), fx=sin(p.x*17.+2.*sin(p.x*2.9+1.))*.62+.25*sin(p.x*39.);
  return rbox(p-vec3(0.,.52,0.),vec3(HW+am*fz,.23,HL+am*fx),.010+.012*dr)*mix(1.,.72,dr);
}
vec2 map(vec3 p){
  vec2 r=vec2(p.y,13.);
  U(r,4.4-abs(p.x),14.); U(r,(p.z+10.42-.055*sin(p.x*15.+1.3*sin(p.x*2.1)+.12*p.y)-.02*sin(p.x*37.))*.72,14.); U(r,4.6-p.y,18.); U(r,13.-p.z,14.);
  // sconces
  if(abs(p.x)<3.8) U(r,4.05-abs(p.x),0.); else { float zz=p.z-2.4*clamp(floor(p.z/2.4+.5),-4.,3.); vec3 sq=vec3(abs(p.x)-4.22,p.y-2.05,abs(zz)-.09); float ds=length(sq*vec3(1.,.55,1.))-.030; if(gMode!=1) U(r,ds*.8,15.); 
    U(r,rbox(vec3(abs(p.x)-4.32,p.y-1.88,zz),vec3(.09,.05,.12),.03),8.); }
  U(r,cloth(p),1.);
  float sx=p.x<0.?-1.:1.; float ax=abs(p.x);
  float k=clamp(floor(p.z/PITCH)+.5,-6.5,6.5); float lz=p.z-k*PITCH;
  float h=p.y-TOPY;
  float bt=rbox(vec3(p.x,h-.28,p.z),vec3(HW,.30,HL),0.);
  if(bt>.06) U(r,bt,0.); else {
    if(h<.34){ vec2 s=place(vec3(-sx*lz,h,HW-ax),k*2.+sx); U(r,s.x,s.y); }
    if(abs(p.z)>4.2){ float ez=p.z<0.?-1.:1.; vec2 s=place(vec3(ez*p.x,h,HL-abs(p.z)),50.+ez); U(r,s.x,s.y); }
    if(ax<.32){ vec2 c=candle(vec3(ax-.165,h,lz),k,sx); U(r,c.x,c.y);
      float kf=clamp(floor(p.z/PITCH+.5),-6.,6.); if(h<.30){ vec2 f=bloom_(vec3(p.x,h,p.z-kf*PITCH),h11(kf+20.)); U(r,f.x,f.y);} }
  }
  float bc=rbox(vec3(ax-1.10,p.y-.56,p.z),vec3(.42,.60,4.6),0.);
  if(bc>.10) U(r,bc,0.); else { float jj=h11(k*3.3+sx); vec3 c=vec3(lz,p.y,ax-1.035-.03*jj); c.xz=rot(.07*(jj-.5))*c.xz; vec2 s=chair(c); U(r,s.x,s.y); }
  { float be=rbox(vec3(p.x,p.y-.56,p.z-HL-.29-uChair*.5),vec3(.34,.62,.45+.0),0.); if(be>.1) U(r,be,0.); else { vec2 s=chair(vec3(p.x,p.y,p.z-HL-.25-uChair)); U(r,s.x,s.y);} }
  { vec3 c=vec3(p.x,p.y,-(p.z+HL+.25)); vec2 s=chair(c); U(r,s.x,s.y); }
  return r;
}
vec3 normalAt(vec3 p,float e){ vec2 k=vec2(1,-1); return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x); }
bool march(vec3 ro,vec3 rd,float tm,out float t,out float id){
  t=0.; id=0.; for(int i=0;i<260;i++){ vec2 h=map(ro+rd*t); if(h.x<.00018+.00022*t){ id=h.y; if(id>.5) return true; } t+=max(h.x*.92,.0002); if(t>tm) return false; } vec2 h=map(ro+rd*t); id=h.y; return id>.5&&h.x<.01; }
bool occl(vec3 ro,vec3 rd,float tm){ gMode=1; float t=.0; bool o=false; int gm=gMode; gMode=1; for(int i=0;i<90;i++){ float d=map(ro+rd*t).x; if(d<.00035){o=true;break;} t+=max(d,.0008); if(t>tm) break; } gMode=gm; return o; }
float clothH(vec2 x){ // heights in metres: soft waves, the pressed folds, the weave
  float w=.0030*fbm(x*vec2(3.2,2.1)+7.)+.0010*fbm(x*vec2(11.,8.));
  float cr=.0011*exp(-abs(abs(x.x)-.375)/.0035)+.0011*exp(-abs(mod(x.y+.4,1.15)-.575)/.0035);
  return w+cr+.00010*sin(x.x*2600.)*sin(x.y*2600.); }
struct M{ vec3 a; float metal,rough,coat; vec3 e; float sheen; };
M mat(float id,vec3 p,inout vec3 n,float t){
  M m=M(vec3(.5),0.,.4,0.,vec3(0.),0.); float sx=p.x<0.?-1.:1.; float k=clamp(floor(p.z/PITCH)+.5,-6.5,6.5);
  if(id<1.5){ m.a=vec3(.80,.775,.725); vec2 x=p.xz; if(n.y>.7){ float e=.0012+.0006*t; float h0=clothH(x); n=normalize(n+vec3(-(clothH(x+vec2(e,0))-h0)/e,0.,-(clothH(x+vec2(0,e))-h0)/e)*.9);
      if(abs(p.x)<.262){ m.a=vec3(.009,.034,.025)*(.8+.5*fbm(x*vec2(60.,9.))); m.rough=.42; m.coat=.45; m.sheen=1.6; if(abs(abs(p.x)-.250)<.0045||abs(abs(p.x)-.238)<.0014){ m.a=vec3(.83,.60,.27); m.metal=1.; m.rough=.32; } } }
    else { vec2 y=vec2(p.x+p.z,p.y)*9.; n=normalize(n+.05*(vec3(vn(y),vn(y+9.),vn(y+19.))-.5)); }
    m.a*=.94+.10*vn(x*900.); }
  else if(id<3.5){ m.a=vec3(.86,.85,.82); m.coat=1.; m.rough=.035; float s=abs(p.x)>.30?length(vec2(p.z-k*PITCH,HW-abs(p.x)-.19)):length(vec2(p.x,HL-abs(p.z)-.19)); if(abs(s-.1315)<.0022||abs(s-.090)<.0007){ m.a=vec3(.86,.62,.28); m.metal=1.; m.rough=.12; } else if(s>.098&&s<.124){ m.a=mix(m.a,vec3(.018,.085,.058),.94); } }
  else if(id<4.5){ m.a=vec3(.90,.66,.31); m.metal=1.; m.rough=.13; if(p.y<TOPY+.02){ m.rough=.24; } }
  else if(id<5.5){ m.a=vec3(.93,.91,.87); m.metal=1.; m.rough=.09; }
  else if(id<6.5){ m.a=vec3(1.); }
  else if(id<7.5){ float f=fbm(p.xy*70.+p.zz*50.); m.a=vec3(.013,.040,.031)*(.75+.5*f); m.sheen=4.5; m.rough=.9; n=normalize(n+.10*(h33(floor(p*1500.))-.5)); }
  else if(id<8.5){ m.a=vec3(.86,.60,.27)*(.80+.25*fbm(p.xy*40.+p.z*31.)); m.metal=1.; m.rough=.30+.12*fbm(p.zy*55.); }
  else if(id<9.5){ float ax=abs(p.x); float H=stickH(k,sx)+taper(k,sx); float l=litOf(k); m.a=vec3(.86,.82,.72); m.coat=.35; m.rough=.3; float dt=TOPY+H-p.y; m.e=vec3(1.,.42,.12)*l*(1.7*exp(-dt*40.)+.24*exp(-dt*11.)); }
  else if(id<10.5){ float H=stickH(k,sx)+taper(k,sx); float f=clamp((p.y-TOPY-H-.004)/.050,0.,1.); float ed=pow(clamp(dot(n,gV),0.,1.),1.4); m.e=mix(vec3(.9,.34,.10)*.9,mix(vec3(1.,.25,.035)*1.7,vec3(1.,.58,.20)*8.5,ed),smoothstep(.0,.30,f))*(1.-.45*smoothstep(.7,1.,f))*mix(.45,1.,litOf(k)); m.a=vec3(0.); }
  else if(id<11.5){ m.a=vec3(.80,.78,.73)*(.93+.1*vn(p.xz*800.)); n=normalize(n+.12*(vec3(vn(p.xz*70.),0.,vn(p.zx*70.+5.))-.5)); }
  else if(id<12.5){ m.a=vec3(.84,.81,.74); if(p.z>4.2&&abs(p.x)<.1){ m.a=vec3(.90,.66,.31); m.metal=1.; m.rough=.22; } }
  else if(id<13.5){ vec2 g=p.xz*vec2(1.,1.); float w=.11; float col=floor(g.x/w); float ly=g.y+h11(col)*1.7; float cell=floor(ly/1.3); float r0=h21(vec2(col,cell)); float gr=fbm(vec2(g.x*42.+r0*30.,g.y*2.2)); m.a=mix(vec3(.075,.038,.019),vec3(.165,.086,.042),gr)*(.65+.6*r0); float seam=smoothstep(.0022,.0,min(abs(fract(g.x/w)-.5)*-1.+.5,1.)*w)+smoothstep(.0016,.0,abs(fract(ly/1.3)-.0)*1.3); m.a*=1.-.7*clamp(seam,0.,1.); m.coat=1.; m.rough=.10+.10*gr; n=normalize(n+vec3(.012*(vn(g*7.)-.5),0.,.012*(vn(g*7.+4.)-.5))); }
  else if(id<14.5){ m.a=vec3(.010,.040,.030); m.coat=.25; m.rough=.35; vec2 w=vec2(p.z,p.y); float px=abs(mod(w.x+.6,1.2)-.6); 
      float s=min(abs(rbox2(vec2(px,w.y-2.35),vec2(.46,1.20),.0)),abs(rbox2(vec2(px,w.y-.50),vec2(.46,.32),.0))); if(s<.014){ m.a=vec3(.80,.56,.25); m.metal=1.; m.rough=.35; n=normalize(n+.5*(s/.014-.5)*vec3(.0,1.,.0)); }
      if(p.z<-10.1){ m.a=vec3(.010,.030,.023)*(.8+.4*vn(p.xy*vec2(60.,4.))); m.metal=0.; m.coat=0.; m.rough=.9; m.sheen=3.; n=normalAt(p,.004); } }
  else if(id<15.5){ m.e=vec3(1.,.56,.22)*7.*clamp(uAmb/1.4,0.,1.); m.a=vec3(0.); }
  else if(id<16.9){ float f=fract(id)*100.; float c=h11(floor(f+.5)*2.7+k); m.a=mix(vec3(.86,.83,.74),c>.72?vec3(.84,.62,.52):vec3(.88,.86,.80),.8); m.sheen=.4; }
  else if(id<17.5){ m.a=vec3(.030,.075,.028)*(.6+.8*vn(p.xz*90.)); m.coat=.3; m.rough=.4; }
  else if(id<18.5){ m.a=vec3(.16,.15,.125); vec2 g=abs(mod(p.xz+vec2(.9,.9),1.8)-.9); float e=max(g.x,g.y); m.a*=e>.72?1.25:.6; if(abs(e-.72)<.012){ m.a=vec3(.8,.56,.25); m.metal=1.; m.rough=.4; } }
  else { m.a=vec3(.02); }
  return m; }
vec3 cosDir(vec3 n){ float a=2.*PI*rnd(),z=2.*rnd()-1.; float s=sqrt(max(0.,1.-z*z)); return normalize(n*1.001+vec3(s*cos(a),s*sin(a),z)); }
vec3 ball(){ float a=2.*PI*rnd(),z=2.*rnd()-1.,r=pow(rnd(),.3333); float s=sqrt(max(0.,1.-z*z)); return r*vec3(s*cos(a),s*sin(a),z); }
vec3 direct(vec3 p,vec3 n){ // one candle, chosen by what it would give here
  float W=0.; vec3 L=vec3(0.); float pw=0.; bool any=false;
  for(int i=0;i<28;i++){ float k=float(i/2)-6.5; float sx=(i&1)==0?1.:-1.; float l=litOf(k); if(l<=.02) continue; vec3 c=vec3(sx*.165,TOPY+stickH(k,sx)+taper(k,sx)+.022,k*PITCH); vec3 d=c-p; float d2=dot(d,d); float w=l*max(dot(n,d)/sqrt(d2),0.)/(d2+.004); if(w<=0.) continue; W+=w; if(rnd()*W<w){ L=c; pw=w; any=true; } }
  vec3 col=vec3(1.,.60,.285)*.95; float sz=1.;
  for(int i=0;i<16;i++){ vec3 c=vec3((i&1)==0?4.12:-4.12,2.10,2.4*float(i/2-4)); vec3 d=c-p; float d2=dot(d,d); float w=uAmb*max(dot(n,d)/sqrt(d2),0.)/(d2+.02); if(w<=0.) continue; W+=w; if(rnd()*W<w){ L=c; any=true; col=vec3(1.,.66,.37)*1.25; sz=3.5; } }
  { vec3 c=vec3(.55,3.7,8.3); vec3 d=c-p; float d2=dot(d,d); float w=uChair*62.*uLamp*max(dot(n,d)/sqrt(d2),0.)/d2*smoothstep(3.2,.4,length(p.xz-vec2(0.,HL+.5))); if(w>0.){ W+=w; if(rnd()*W<w){ L=c; any=true; col=vec3(1.,.72,.44)*.95; sz=14.; } } }
  if(!any) return vec3(0.); vec3 c=L+sz*vec3(.005,.014,.005)*ball(); vec3 d=c-p; float dl=length(d); if(occl(p+n*.0016,d/dl,dl-.012)) return vec3(0.); return col*W; }
vec3 directS(vec3 p,vec3 n,vec3 v,float r){ // brushed gold: highlight of one lamp, chosen by the size of its highlight
  float a=max(r*r,.03),a2=a*a; float W=0.; vec3 L=vec3(0.); bool any=false; vec3 col=vec3(0.);
  for(int i=0;i<45;i++){ vec3 c; float l; bool cd=i<28; if(i==44){ c=vec3(.55,3.7,8.3); l=uChair*62.*uLamp*smoothstep(3.2,.4,length(p.xz-vec2(0.,HL+.5))); } else if(cd){ float k=float(i/2)-6.5; float sx=(i&1)==0?1.:-1.; l=litOf(k); if(l<=.02) continue; c=vec3(sx*.165,TOPY+stickH(k,sx)+taper(k,sx)+.022,k*PITCH); } else { int q=i-28; l=uAmb; c=vec3((q&1)==0?4.12:-4.12,2.10,2.4*float(q/2-4)); }
    vec3 d=c-p; float d2=dot(d,d); d/=sqrt(d2); float nl=dot(n,d); if(nl<=0.) continue; vec3 h=normalize(d+v); float nh=max(dot(n,h),0.); float q=nh*nh*(a2-1.)+1.; float D=a2/(PI*q*q); float w=l*D*nl/(d2+.01)/max(4.*nl*max(dot(n,v),.15),.05); W+=w; if(rnd()*W<w){ L=c; any=true; col=cd?vec3(1.,.60,.285)*.95:vec3(1.,.66,.37)*1.25; } }
  if(!any) return vec3(0.); vec3 d=L+.012*ball()-p; float dl=length(d); if(occl(p+n*.0016,d/dl,dl-.012)) return vec3(0.); return col*W; }
vec3 trace(vec3 ro,vec3 rd){
  vec3 L=vec3(0.),T=vec3(1.); bool spec=true, dif=false, seen=false, dull=false; /* dull: lamps are left out of the polished floor, where they read as smudges */ gNd=vec4(0.,0.,0.,30.); gAl=vec3(1.); float dist=0.; gMode=0; int gl=0;
  for(int b=0;b<6;b++){ float t,id; if(!march(ro,rd,26.,t,id)) break; vec3 p=ro+rd*t; vec3 n=normalAt(p,.0003+.00035*t);
    gV=-rd; dist+=t; M m=mat(id,p,n,t); bool glow=id>9.5&&id<10.5||id>14.5&&id<15.5; if(dot(n,rd)>0.&&id<5.6) n=normalize(n-1.02*dot(n,rd)*rd);
    vec3 em=m.e; if(id>9.5&&id<10.5||id>14.5&&id<15.5){ if(!spec||dif||dull) em=vec3(0.); else if(b>0) em=min(em,vec3(9.)); } L+=T*em; if(id>9.5&&id<10.5||id>14.5&&id<15.5) break;
    float c=clamp(-dot(rd,n),0.,1.); if(!seen&&!(id>5.5&&id<6.5)){ seen=true; gNd=vec4(n,dist); gAl=max(m.a,vec3(.02)); }
    if(id>5.5&&id<6.5){ vec3 gn=n; if(dot(gn,rd)>0.) gn=-gn; float cc=clamp(-dot(rd,gn),0.,1.); float F=.05+.95*pow(1.-cc,5.); L+=min(T*(directS(p,gn,gV,.21)*.34+vec3(1.,.80,.56)*.045*pow(1.-cc,2.5)*(.25+uAmb*.35)),vec3(4.5));
      { T*=mix(vec3(.985,.99,.985),vec3(.50,.54,.51),pow(1.-cc,2.4)); vec3 q=p; for(int i=0;i<24;i++){ q+=rd*.0012; if(map(q).x>.0009) break; } ro=q; if(gl>=3) gMode=2; }
      spec=true; if(gl++<5) b--; continue; }
    if(m.metal>.5){ vec3 F=m.a+(1.-m.a)*pow(1.-c,5.); T*=F; rd=normalize(reflect(rd,n)+m.rough*m.rough*2.2*ball()); if(dot(rd,n)<=0.) rd=reflect(rd,n); ro=p+n*.0012; if(m.rough>.2){ L+=min(T*directS(p,n,gV,m.rough),vec3(12.)); spec=false; } else spec=true; continue; }
    float F=m.coat*(.04+.96*pow(1.-c,5.)); if(rnd()<F){ rd=normalize(reflect(rd,n)+m.rough*m.rough*2.*ball()); if(dot(rd,n)<=0.) break; ro=p+n*.0012; spec=m.rough<.25; if(id>12.5&&id<13.5) dull=true; continue; }
    vec3 a=m.a*(1.+m.sheen*pow(1.-c,3.)); L+=min(T*a/PI*direct(p,n),vec3(b==0?40.:2.)); T*=a; ro=p+n*.0014; rd=cosDir(n); spec=false; dif=true;
    float q=max(T.x,max(T.y,T.z)); if(b>1){ if(rnd()>q) break; T/=q; } }
  return min(L,vec3(260.)); }
vec4 rnd4(uvec2 p){ uint k=gS; gS=p.x*1973u+p.y*9277u+77u+uint(uSample>>12)*7919u; pcg(); pcg(); vec4 r=vec4(rnd(),rnd(),rnd(),rnd()); gS=k; return r; }
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy); gS=uint(px.x)*1973u+uint(px.y)*9277u+uint(uSample)*26699u+1u; pcg(); pcg();
  vec4 qs=fract(vec4(rnd4(uvec2(px)))+float(uSample&4095)*vec4(.8566749,.7338919,.6287067,.5385973)); float sh=0.; vec3 C0=mix(uCam,uCam1,sh),T0=mix(uTgt,uTgt1,sh); vec2 uv=(gl_FragCoord.xy-.5+qs.xy-.5*uRes)/uRes.y+uShift; vec3 f=normalize(T0-C0),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
  vec3 rd=normalize(f+uFov*(uv.x*r+uv.y*u)*2.); float a=2.*PI*qs.z,ra=sqrt(qs.w)*uAper; vec3 fp=C0+rd*(uFocus/dot(rd,f)); vec3 ro=C0+(r*cos(a)+u*sin(a))*ra; rd=normalize(fp-ro);
  vec3 c=trace(ro,rd); if(any(isnan(c))||any(isinf(c))) c=vec3(0.); float lm=dot(c,vec3(.3,.6,.1)); outC=vec4(c,lm*lm); outN=gNd; outA=vec4(gAl,dot(gAl,gAl)); }
