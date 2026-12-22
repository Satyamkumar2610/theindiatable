#version 300 es
precision highp float; out vec4 o; uniform sampler2D uT,uB0,uB1,uB2,uNd,uAl; uniform float uStep; uniform int uM; uniform float uN,uExp; uniform vec2 uD;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 aces(vec3 x){ mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); vec3 v=a*x; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081); return clamp(b*v,0.,1.); }
float lum(vec3 c){ return dot(c,vec3(.3,.6,.1)); }
void main(){ vec2 sz=vec2(textureSize(uT,0)); ivec2 P=ivec2(gl_FragCoord.xy),MX=textureSize(uT,0)-1;
  if(uM==3){ // average, drop lone bright specks, divide out the surface colour
    vec4 c=texelFetch(uT,P,0)/uN; float v=max(c.a-lum(c.rgb)*lum(c.rgb),0.)/uN; float m1=0.,m2=0.,vs=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec4 s=texelFetch(uT,clamp(P+ivec2(x,y),ivec2(0),MX),0)/uN; float l=lum(s.rgb); vs+=max(s.a-l*l,0.)/uN; if(x==0&&y==0) continue; if(l>m1){ m2=m1; m1=l; } else m2=max(m2,l); }
    float l=lum(c.rgb); if(l>m2*1.15+.002) { c.rgb*=(m2*1.15+.002)/l; }
    vec3 a=texelFetch(uAl,P,0).rgb/uN; o=vec4(c.rgb/(a+.02),(.5*v+.5*vs/9.)/pow(lum(a)+.02,2.)); }
  else if(uM==4){ // edge-aware smoothing guided by shape, depth and colour
    vec4 c=texelFetch(uT,P,0); vec4 n=texelFetch(uNd,P,0)/uN; vec4 a4=texelFetch(uAl,P,0)/uN; vec3 a=a4.rgb; float vn=max(1.-dot(n.xyz,n.xyz),0.),va=max(a4.a-dot(a,a),0.); float l=lum(c.rgb); float sg=uD.x*sqrt(max(c.a,0.))+.004+.012*l; vec4 S=vec4(0.); float W=0.,W2=0.; int st=int(uStep);
    for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ ivec2 q=clamp(P+ivec2(x,y)*st,ivec2(0),MX); vec4 s=texelFetch(uT,q,0); vec4 m=texelFetch(uNd,q,0)/uN; vec4 b4=texelFetch(uAl,q,0)/uN; vec3 b=b4.rgb; float un=max(vn,max(1.-dot(m.xyz,m.xyz),0.)),ua=max(va,max(b4.a-dot(b,b),0.)); vec3 dn=m.xyz-n.xyz,da=b-a; float k=(x==0?.375:abs(x)==1?.25:.0625)*(y==0?.375:abs(y)==1?.25:.0625);
      float w=k*exp(-dot(dn,dn)/(.045+8.*un/uN)-abs(m.w-n.w)/((.018*uStep+.5*un)*n.w+.004)-dot(da,da)/(.0035+8.*ua/uN)-abs(lum(s.rgb)-l)/sg); S.rgb+=w*s.rgb; S.a+=w*w*s.a; W+=w; }
    o=vec4(S.rgb/W,S.a/(W*W)); }
  else if(uM==7){ // a pixel brighter or darker than all its neighbours is noise
    vec3 c=texelFetch(uT,P,0).rgb; float l=lum(c),hi=0.,lo=1e9; vec3 ch=vec3(0.),cl=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ if(x==0&&y==0) continue; vec3 s=texelFetch(uT,clamp(P+ivec2(x,y),ivec2(0),MX),0).rgb; float q=lum(s); if(q>hi){hi=q;ch=s;} if(q<lo){lo=q;cl=s;} } o=vec4(l>hi*1.12+.002?ch:l<lo*.88-.002?cl:c,1.); }
  else if(uM==6){ vec3 a=texelFetch(uAl,P,0).rgb/uN; o=vec4(texelFetch(uT,P,0).rgb*(a+.02),1.); }
  else
  if(uM==0){ vec2 uv=gl_FragCoord.xy*4./sz; vec3 c=vec3(0.); for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec3 s=texture(uT,uv+(vec2(x,y)-.5)/sz).rgb/uN; c+=min(s,vec3(24.)); } o=vec4(max(c/16.-1.1,0.),1.); }
  else if(uM==5){ o=texture(uT,gl_FragCoord.xy*2./sz); }
  else if(uM==1){ vec2 uv=gl_FragCoord.xy/sz; vec3 c=vec3(0.); float w=0.; for(int i=-12;i<=12;i++){ float g=exp(-float(i*i)/50.); c+=g*texture(uT,uv+float(i)*uD).rgb; w+=g; } o=vec4(c/w,1.); }
  else { vec2 uv=gl_FragCoord.xy/sz; vec3 c=texture(uT,uv).rgb/uN; c+=.075*texture(uB0,uv).rgb+.085*texture(uB1,uv).rgb+.10*texture(uB2,uv).rgb; c*=uExp; vec2 v=uv-.5; c*=1.-.55*dot(v,v); c=pow(aces(c),vec3(1./2.2)); o=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.); } }
