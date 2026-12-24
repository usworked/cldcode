// The hero as an ivory-and-enamel statuette: one signed-distance model (figure, head, hat, hands) and an airbrush shading model.
// Body-local axes: +x = his right, +y = up, +z = the way he faces. Metres.
export const VERT = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

export const FRAG = opt => `#version 300 es
precision highp float; precision highp int;
out vec4 O;
${opt.legs ? '#define LEGS' : ''}
${opt.fine ? '#define FINE' : ''}
${opt.body ? '#define BODY' : ''}
${opt.floor ? '#define FLOOR' : ''}
${opt.shadow ? '#define SHADOW' : ''}
uniform vec4 uBox;            // x, y (screen px of the box), pixels per screen px, height of the box in screen px
uniform vec3 uCam; uniform mat3 uCR; uniform vec3 uF;   // camera, basis (right, up, forward), (f, ox, oy)
uniform float uFlip;          // 1 = draw the reflection in the floor plane uFloorY
uniform float uFloorY;
uniform vec3 uJ[16];          // 0 pelvis 1 neck base 2 head 3 hat | 4 shR 5 elR 6 wrR 7 shL 8 elL 9 wrL | 10 hipR 11 knR 12 anR 13 hipL 14 knL 15 anL
uniform mat3 uMc,uMp,uMs,uMh,uMt,uMhR,uMhL,uMfR,uMfL;   // chest, pelvis, skirt, head, hat, hands, feet
uniform vec4 uFa,uFb,uFc;     // gaze x, y, upper lid, lower lid | brow raise, brow tilt, mouth open, smile | purse, hat visible, hair, squint
uniform vec4 uGrip;           // simple hands: curl R, curl L, unused, unused
uniform vec4 uCoat;           // skirt flare, front opening, collar up, wetness
uniform vec3 uFg[44];         // fine hands: per hand 5 fingers × 4 joints + 2 spare (nail normals are derived)
uniform vec3 uFn[10];         // fine hands: back-of-finger direction at the tip
uniform vec2 uHands;          // which hands exist (R, L)
uniform vec4 uBS;             // bounding sphere of everything
uniform vec4 uLp[3];          // lights: xyz + w (0 = direction towards the light, 1 = position)
uniform vec4 uLc[3];          // colour + strength
uniform vec4 uLq[3];          // wrap, falloff radius (0 = none), rim strength, spec strength
uniform vec4 uAmb;            // ambient colour + strength
uniform vec4 uRim;            // gold rim colour + strength
uniform vec4 uGobo;           // window bars for light 0: plane z, cell width, cell height, bar width (0 = off)
uniform vec4 uGobo2;          // x0, x1, y0, y1 of the glazed area
uniform float uDark;          // 0..1 pull everything towards silhouette
uniform vec4 uMist;           // colour the figure fades to + amount
uniform float uSh;            // floor shadow strength
uniform float uSoft; uniform float uHatOn; uniform vec4 uCut;   // keep only the side where dot(p, xyz) > w

int M=0; bool gSkipHat=false;
uniform vec4 uCull[10];       // spheres: 0 chest 1 skirt 2 arm R 3 arm L 4 thigh R 5 thigh L 6 leg R 7 leg L 8 shoe R 9 shoe L
bool gCloth=true,gLegs=true,gHR=true,gHL=true;
bool nearS(vec3 o,vec3 d,vec4 s,float m){ vec3 v=s.xyz-o; float q=dot(v,d),b=max(q,0.),r=s.w+m; return dot(v,v)-2.*b*q+b*b*dot(d,d)<r*r; }
// which groups can a ray (or, with d = 0, a point) come near?
void cull(vec3 o,vec3 d,float m){
  if(uFlip>.5){ o.y=2.*uFloorY-o.y; d.y=-d.y; }
  bool th=nearS(o,d,uCull[4],m)||nearS(o,d,uCull[5],m);
  gCloth=th||nearS(o,d,uCull[0],m)||nearS(o,d,uCull[1],m)||nearS(o,d,uCull[2],m)||nearS(o,d,uCull[3],m);
  gLegs=nearS(o,d,uCull[6],m)||nearS(o,d,uCull[7],m)||nearS(o,d,uCull[8],m)||nearS(o,d,uCull[9],m);
  gHR=uHands.x>.5&&nearS(o,d,vec4(uJ[6]+uMhR[1]*.09,.15),m); gHL=uHands.y>.5&&nearS(o,d,vec4(uJ[9]+uMhL[1]*.09,.15),m);
}
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float smin3(float a,float b,float k){ k*=1.5; float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*h*k*(1./6.); }   // same depth, no crease in the light
float smax3(float a,float b,float k){ return -smin3(-a,-b,k); }
float ell(vec3 p,vec3 r){ float a=length(p/r),b=length(p/(r*r)); return a*(a-1.)/max(b,1e-5); }
float cap(vec3 p,vec3 a,vec3 b,float ra,float rb){ vec3 ba=b-a,pa=p-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(ra,rb,h); }
float bx(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
vec2 rot(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }

// ---------------------------------------------------------------- head
const vec3 EYE=vec3(.0315,.0005,.0685); const float ER=.0152;
// lips: two rolls either side of one opening; returns (upper, lower, y inside the opening: <0 = inside)
vec3 lipsAt(vec3 q){
  float op=uFb.z,sm=uFb.w,pu=uFc.x;
  float w=.0215+.0060*sm-.0125*pu-.0015*op, h=.0120*op+.0040*pu, u=clamp(q.x/w,0.,1.), k=sqrt(max(1.-u*u,0.)), k2=mix(k,1.-u*u,.5);
  float ym=-.0665+.0065*sm*u*u-.0010*(1.-sm)*u*u, zm=.0918+.0075*pu-q.x*q.x*(16.-3.*pu)-.0006*u;
  float ru=mix(.0008,.0030+.0010*pu,k2), rl=mix(.0008,.0042+.0008*pu,k2);
  float yu=ym+h*.42*k+ru*.72+.0009*smoothstep(.0,.30,u)*(1.-u)*(1.-pu), yl=ym-h*k-rl*.72;
  float ex=max(q.x-w,0.);
  return vec3(length(vec3(ex,q.y-yu,q.z-zm+.0004))-ru, length(vec3(ex,q.y-yl,q.z-zm+.0012))-rl, max(max(q.y-(ym+h*.42*k),(ym-h*k)-q.y),q.x-w));
}
float dSkin(vec3 p){
  vec3 q=vec3(sqrt(p.x*p.x+.000012),p.yz);                                              // softened mirror: no seam down the middle
  float op=uFb.z,sm=uFb.w,pu=uFc.x;
  float d=ell(p-vec3(0.,.030,-.010),vec3(.0725,.088,.094));
  vec3 pj=p; pj.y+=op*.012*smoothstep(-.03,-.08,p.y); vec3 qj=vec3(q.x,pj.yz);
  d=smin3(d,ell(pj-vec3(0.,-.030,.012),vec3(.0550,.082,.070)),.030);
  d=smin3(d,cap(qj,vec3(.0535,-.052,-.002),vec3(.0190,-.1055,.0600),.0105,.0120),.034);  // jaw line, squared
  d=smin3(d,ell(qj-vec3(.0060,-.1065,.0650),vec3(.0165,.0125,.0150)),.018);              // chin
  d=smin3(d,length(q-vec3(.0440,-.019,.0540))-.0170,.030);                               // cheekbone
  d=smin3(d,cap(q,vec3(.0100,.0220,.0830),vec3(.0490,.0215,.0600),.0078,.0066),.014);    // brow
  d=smax3(d,-ell(q-vec3(.0315,.0010,.0930),vec3(.0205,.0114,.0145)),.014);              // eye socket
  d=smax3(d,-ell(q-vec3(.0720,-.0600,.0660),vec3(.0125,.0300,.0190))-.030*pu,.036);              // the plane under the cheekbone: a facet, never a pit (a pit fills with soot under a low light)
  // nose: one straight stroke
  float n=cap(p,vec3(0.,.0200,.0800),vec3(0.,-.0310,.1035),.0046,.0066);
  n=smin3(n,ell(p-vec3(0.,-.0345,.1030),vec3(.0078,.0066,.0090)),.007);
  n=smin3(n,ell(q-vec3(.0088,-.0375,.0900),vec3(.0056,.0060,.0100)),.008);
  n=smax(n,-(p.y+.0445-.10*(p.z-.095)),.004);
  d=smin3(d,n,.012);
  d=smin3(d,cap(p,vec3(0.,.012,.0700),vec3(0.,-.0320,.0810),.0105,.0140),.012);          // root of the nose: no gap behind it
  d=smin3(d,ell(pj-vec3(0.,-.0640,.0715),vec3(.0260,.0230,.0165)),.016);                 // the muzzle carries the lips
  if(pu>.01) d=smin3(d,ell(q-vec3(.0350,-.0600,.0520),vec3(.0225,.0215,.0235)*(.45+.55*pu)),.022);                                            // blowing: cheeks out
  if(pu>.01) d=smin3(d,cap(pj,vec3(0.,-.0660,.0680),vec3(0.,-.0690,.0690+.0160*pu),.0175,.0175-.0055*pu),.012);      // pursed: the whole mouth comes forward, not just the lips
  // lips
  vec3 lp=lipsAt(q);
  if(op>.01||pu>.01) d=smax(d,-max(lp.z,.074-p.z),.0020);
  d=smin(d,lp.x,.0042); d=smin(d,lp.y,.0048);
  // lids
  vec3 e=q-EYE; float s=length(e);
  float aU=uFa.z*.62-.20, aL=-(uFa.w*.42+.06), sl=.10*abs(e.x/ER);
  float lu=smax(s-ER-.0021,-(e.y*cos(aU-sl)-e.z*sin(aU-sl)),.0012);
  float ll=smax(s-ER-.0015,(e.y*cos(aL+sl)-e.z*sin(aL+sl)),.0012);
  d=smin(d,lu,.0040); d=smin(d,ll,.0050);
  // ears
  vec3 er=q-vec3(.0735,-.004,-.010); er.xz=rot(er.xz,-.35); er.yz=rot(er.yz,-.18);
  float ear=ell(er,vec3(.0075,.0300,.0175)); ear=smax(ear,-ell(er-vec3(.0065,.003,.002),vec3(.0060,.0190,.0095)),.004);
  d=smin(d,ear,.006);
  return d;
}
float dHair(vec3 p){
  // slicked back, parted on his left, enamel black
  vec3 c=p-vec3(0.,.031,-.012);
  float r=ell(c,vec3(.0795,.0945,.1000));
  r=smin(r,ell(p-vec3(.010,.103,.040),vec3(.052,.024,.050)),.030);       // wave over the forehead
  float pl=dot(p-vec3(0.,.070,.080),normalize(vec3(0.,.80,-.60)));        // hairline plane, brow to nape
  float side=.018*smoothstep(.040,.070,abs(p.x));                          // sideburn
  r=smax(r,-(pl+side),.006);
  float part=abs(dot(p-vec3(-.030,.115,.03),normalize(vec3(1.,.25,0.))))-.0008;  // parting
  r=smax(r,-max(part,-(p.y-.075)),.004);
  if(uFc.y>.5&&uHatOn>.5) r=smax(r,(p.y-.064)*.996-(p.z+.006)*.087-.002,.003);
  return r;
}
float dHat(vec3 p){
  // p in hat space: y = 0 is the brim plane
  float t=clamp(p.y/.105,0.,1.);
  vec2 rr=mix(vec2(.0815,.1000),vec2(.0600,.0800),t*t*.45+t*.55);
  float c=(length(p.xz/rr)-1.)*min(rr.x,rr.y);
  c=smax(c,p.y-.106-.10*p.z,.020);
  vec3 q=vec3(sqrt(p.x*p.x+.00001),p.yz);
  c=smax(c,-ell(p-vec3(0.,.126,-.004),vec3(.0190,.0350,.0800)),.022);           // centre crease
  c=smax(c,-ell(q-vec3(.0672,.094,.0690),vec3(.0300,.0440,.0360)),.024);        // front pinches
  c=max(c,-p.y);
  float y0=.90*p.x*p.x-(p.z>0.?.46:-.30)*p.z*p.z;                                 // brim rolls up at the sides, down in front
  float b=max(abs(p.y-y0)-.0026,(length(p.xz/vec2(.1460,.1680))-1.)*.146);
  return smin(c,b,.007)*.82;
}

// ---------------------------------------------------------------- hands
#ifdef FINE
float dHandFine(vec3 p,vec3 w,mat3 Mh,int o,float ts){
  vec3 l=(p-w)*Mh;                                                              // y = fingers, z = out of the palm
  float t=clamp(l.y/.095,0.,1.);
  vec3 b=l-vec3(0.,.050,0.);
  float hw=mix(.0265,.0405,smoothstep(0.,.9,t));
  float d=bx(vec3(b.x*(.0405/hw),b.y,b.z+.10*b.x*b.x*8.),vec3(.0405,.0490,.0130),.0125)*.80;
  d=smin(d,ell(l-vec3(ts*.0230,.0340,.0080),vec3(.0170,.0330,.0150)),.014);     // ball of the thumb
  d=smin(d,ell(l-vec3(-ts*.0260,.0380,.0070),vec3(.0130,.0350,.0130)),.014);
  d=smax(d,-ell(l-vec3(-ts*.002,.052,.0290),vec3(.0230,.0330,.0170)),.014);      // hollow of the palm
  d=smin(d,cap(l,vec3(0.,.010,0.),vec3(0.,-.030,-.002),.0215,.0205),.016);
  float best=1e3;
  for(int f=0;f<5;f++){ int k=o+f*4; vec3 a=uFg[k],b1=uFg[k+1],c=uFg[k+2],e=uFg[k+3];
    float s=f==0?1.18:f==4?.86:1.;
    float g=cap(p,a,b1,.0098*s,.0088*s); g=smin(g,cap(p,b1,c,.0089*s,.0076*s),.003); g=smin(g,cap(p,c,e,.0077*s,.0060*s),.003);
    // knuckle
    best=min(best,smin(d,g,f==0?.016:.010));
  }
  return min(best,d);
}
#endif
float dHandSimple(vec3 p,vec3 w,mat3 Mh,float ts,float curl){
  vec3 l=(p-w)*Mh;
  float d=bx(l-vec3(0.,.046,0.),vec3(.0400,.0500,.0150),.0145);
  // fingers as one curled slab, two hinges
  vec3 a=l-vec3(0.,.092,0.); a.yz=rot(a.yz,-curl*1.45);
  float g=bx(a-vec3(0.,.020,0.),vec3(.0370,.0280,.0105),.0100);
  vec3 b=a-vec3(0.,.044,0.); b.yz=rot(b.yz,-curl*1.55);
  g=smin(g,bx(b-vec3(0.,.020,0.),vec3(.0330,.0270,.0090),.0088),.006);
  d=smin(d,g,.010);
  vec3 th=vec3(ts*.034,.030,.006);
  d=smin(d,cap(l,vec3(ts*.022,.018,.004),vec3(ts*mix(.062,.030,curl),mix(.070,.078,curl),mix(.012,.042,curl)),.0140,.0095),.010);
  return d;
}

// ---------------------------------------------------------------- coat and legs
vec3 qc,qs;   // last chest / skirt coordinates
#ifdef BODY
float dCoatUpper(vec3 c){
  float t=clamp((-.07-c.y)/.36,0.,1.);
  vec2 r=mix(vec2(.176,.114),vec2(.127,.098),smoothstep(0.,1.,t));
  float d=(length((c.xz-vec2(0.,.004*(1.-t)))/r)-1.)*min(r.x,r.y);
  d=smax(d,c.y+.030,.05); d=smax(d,-.475-c.y,.05);
  vec3 q=vec3(abs(c.x),c.yz);
  d=smin(d,cap(q,vec3(.050,-.040,-.006),vec3(.148,-.074,-.006),.062,.058),.05);     // shoulders
  d=smin(d,bx(q-vec3(.118,-.066,-.006),vec3(.082,.034,.058),.030),.03);             // pads
  return d;
}
float dSkirt(vec3 s){
  float t=clamp((.17-s.y)/.73,0.,1.);
  vec2 r=mix(vec2(.126,.097),vec2(.215,.190)+vec2(.13,.13)*uCoat.x,pow(t,1.05));
  float an=atan(s.x,s.z), fold=(.0055*sin(an*11.)+.007*sin(an*5.+1.))*t*t;
  float d=(length(s.xz/r)-1.)*min(r.x,r.y)-fold;
  d=smax(d,-s.y-.555,.006); d=smax(d,s.y-.135,.05);
  return d*.86;
}
float dCollar(vec3 c){
  vec3 k=c-vec3(0.,.004,-.010); float a=atan(k.x,k.z);
  float hgt=mix(.030,.062,uCoat.z);
  float r=.0660+.34*(k.y+.01);
  float d=abs(length(k.xz*vec2(1.,.94))-r)-.0058;
  d=smax(d,k.y-hgt*(1.-.25*cos(a)),.004); d=smax(d,-k.y-.045,.004);
  d=max(d,(.50+3.*max(k.y,0.)-abs(a))*max(length(k.xz),.03)*.85);
  return d;
}
#endif

float map(vec3 p){
  if(uFlip>.5) p.y=2.*uFloorY-p.y;
  float d=1e3; M=0;
  #define U(e,m) { float _d=e; if(_d<d){ d=_d; M=m; } }
  // head and neck
  vec3 h=(p-uJ[2])*uMh; float hb=length(h-vec3(0.,.02,0.));
  if(hb>.30) { U(hb-.17,1); }
  else {
    U(dSkin(h),1);
    if(uFc.z>.5) U(dHair(h),6);
    vec3 e=vec3(abs(h.x),h.yz)-EYE; U(length(e)-ER,7);
  }
  if(uFc.y>.5&&!gSkipHat){ vec3 t=(p-uJ[3])*uMt; float tb=length(t-vec3(0.,.03,0.)); if(tb>.36){ U(tb-.20,2); } else U(dHat(t),2); }
  #ifdef BODY
  U(cap(p,uJ[1]+uMc*vec3(0.,-.03,-.004),uJ[2]+uMh*vec3(0.,-.070,-.018),.0530,.0470),1);
  if(gCloth){
  qc=(p-uJ[1])*uMc; qs=(p-uJ[0])*uMs;
  float cu=dCoatUpper(qc);
  float sk=dSkirt(qs);
  #ifdef LEGS
  // thighs push the cloth
  float tr=min(cap(p,uJ[10],uJ[11],.094,.078),cap(p,uJ[11],mix(uJ[11],uJ[12],.30),.078,.076)), tl=min(cap(p,uJ[13],uJ[14],.094,.078),cap(p,uJ[14],mix(uJ[14],uJ[15],.30),.078,.076));
  sk=smin(sk,smax(min(tr,tl),-qs.y-.555,.006),.045);
  #endif
  { vec3 wb=(p-(uJ[0]*.62+uJ[1]*.38))*uMp; float wd=ell(wb,vec3(.129,.095,.099)); cu=smin(cu,wd,.022); }
  float torso=smin(cu,sk,.022);
  U(dCollar(qc),3);
  // shirt front
  U(ell(qc-vec3(0.,-.070,.034),vec3(.056,.060,.066)),10);
  // sleeves: padded shoulder to cuff
  float aR=smin(cap(p,uJ[4],uJ[5],.0600,.0520),cap(p,uJ[5],mix(uJ[5],uJ[6],.86),.0530,.0490),.008);
  float aL=smin(cap(p,uJ[7],uJ[8],.0600,.0520),cap(p,uJ[8],mix(uJ[8],uJ[9],.86),.0530,.0490),.008);
  // cuffs: a crisp turned-back band, cut square
  { vec3 ax=normalize(uJ[6]-uJ[5]); vec3 v=p-mix(uJ[5],uJ[6],.84); float y=dot(v,ax),r=length(v-ax*y); aR=max(aR,min(y-.022,length(v)-.080>0.?-1.:1e3)); aR=min(aR,max(abs(y)-.028,abs(r-.0535)-.0040)-.0018); }
  { vec3 ax=normalize(uJ[9]-uJ[8]); vec3 v=p-mix(uJ[8],uJ[9],.84); float y=dot(v,ax),r=length(v-ax*y); aL=max(aL,min(y-.022,length(v)-.080>0.?-1.:1e3)); aL=min(aL,max(abs(y)-.028,abs(r-.0535)-.0040)-.0018); }
  U(smin(torso,min(aR,aL),.014),3);
  // shirt cuff
  { vec3 ax=normalize(uJ[6]-uJ[5]); vec3 v=p-uJ[6]; float y=dot(v,ax); float r=length(v-ax*y); U(max(abs(y+.022)-.030,r-.0330)-.0025,10); }
  { vec3 ax=normalize(uJ[9]-uJ[8]); vec3 v=p-uJ[9]; float y=dot(v,ax); float r=length(v-ax*y); U(max(abs(y+.022)-.030,r-.0330)-.0025,10); }
  }
  #endif
  // hands
  if(gHR){ vec3 c=uJ[6]+uMhR[1]*.09; float b=length(p-c); if(b>.21){ U(b-.14,1); } else {
    #ifdef FINE
    U(dHandFine(p,uJ[6],uMhR,0,-1.),12);
    #else
    U(dHandSimple(p,uJ[6],uMhR,-1.,uGrip.x),12);
    #endif
  } }
  if(gHL){ vec3 c=uJ[9]+uMhL[1]*.09; float b=length(p-c); if(b>.21){ U(b-.14,1); } else {
    #ifdef FINE
    U(dHandFine(p,uJ[9],uMhL,22,1.),13);
    #else
    U(dHandSimple(p,uJ[9],uMhL,1.,uGrip.y),13);
    #endif
  } }
  #ifdef LEGS
  if(gLegs){
  U(smin(cap(p,uJ[10],uJ[11],.080,.0580),cap(p,uJ[11],mix(uJ[11],uJ[12],.86),.0580,.0470),.02),4);
  U(smin(cap(p,uJ[13],uJ[14],.080,.0580),cap(p,uJ[14],mix(uJ[14],uJ[15],.86),.0580,.0470),.02),4);
  { vec3 f=(p-uJ[12])*uMfR; float s=smin(cap(f*vec3(1.,1.35,1.),vec3(0.,-.076,-.040),vec3(.0,-.082,.075),.036,.040),cap(f*vec3(1.,1.5,1.),vec3(0.,-.090,.075),vec3(.004,-.098,.150),.036,.018),.02)*.8; s=smax(s,-f.y-.088,.004); s=smax(s,-bx(f-vec3(0.,-.094,.006),vec3(.06,.014,.028),.004),.004); U(s,8);
    U(smin(cap(f,vec3(0.,.060,-.004),vec3(0.,-.034,.002),.0420,.0430),ell(f-vec3(0.,-.040,.046),vec3(.0365,.030,.054)),.02),11); }
  { vec3 f=(p-uJ[15])*uMfL; float s=smin(cap(f*vec3(1.,1.35,1.),vec3(0.,-.076,-.040),vec3(.0,-.082,.075),.036,.040),cap(f*vec3(1.,1.5,1.),vec3(0.,-.090,.075),vec3(.004,-.098,.150),.036,.018),.02)*.8; s=smax(s,-f.y-.088,.004); s=smax(s,-bx(f-vec3(0.,-.094,.006),vec3(.06,.014,.028),.004),.004); U(s,8);
    U(smin(cap(f,vec3(0.,.060,-.004),vec3(0.,-.034,.002),.0420,.0430),ell(f-vec3(0.,-.040,.046),vec3(.0365,.030,.054)),.02),11); }
  }
  #endif
  if(uCut.w>-1e5) d=max(d,uCut.w-dot(p,uCut.xyz));
  return d;
}

vec3 nor(vec3 p,float e){ vec2 k=vec2(1.,-1.); return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e)); }

float star4(vec2 p,float r){ p=abs(p)/r; float a=pow(p.x,.55)+pow(p.y,.55); return 1.-a; }

// ramp: shade → body → light
vec3 ramp(vec3 a,vec3 b,vec3 c,float k){ return k<.5?mix(a,b,smoothstep(0.,1.,k*2.)):mix(b,c,smoothstep(0.,1.,min(k*2.-1.,1.))); }

float gobo(vec3 p,vec3 L){
  if(uGobo.w<=0.) return 1.;
  vec3 v=L-p; float k=(uGobo.x-p.z)/v.z; if(k<0.) return 1.;
  vec2 q=p.xy+v.xy*k;
  if(q.x<uGobo2.x||q.x>uGobo2.y||q.y<uGobo2.z||q.y>uGobo2.w) return .0;
  vec2 c=abs(fract((q-uGobo2.xz)/uGobo.yz)-.5)*uGobo.yz; vec2 hw=uGobo.yz*.5-uGobo.w;
  float s=.012; return smoothstep(hw.x+s,hw.x-s,c.x)*smoothstep(hw.y+s,hw.y-s,c.y);
}

vec3 shade(vec3 p,vec3 n,vec3 rd,int m,float px){
  vec3 pp=p; if(uFlip>.5) pp.y=2.*uFloorY-p.y;           // the model space point
  vec3 A=vec3(.250,.165,.125),B=vec3(.745,.625,.495),C=vec3(1.,.945,.850);   // ivory
  float gloss=18.,spec=.16,gold=0.;
  if(m==3){ A=vec3(.004,.048,.050); B=vec3(.022,.262,.238); C=vec3(.115,.600,.520); gloss=30.; spec=.34; }
  if(m==4){ A=vec3(.012,.010,.012); B=vec3(.045,.038,.040); C=vec3(.16,.135,.12); gloss=40.; spec=.45; }
  if(m==8){ A=vec3(.010,.008,.010); B=vec3(.040,.032,.034); C=vec3(.20,.17,.14); gloss=60.; spec=.9; }
  if(m==6){ A=vec3(.010,.008,.010); B=vec3(.040,.030,.032); C=vec3(.17,.13,.10); gloss=34.; spec=.75; }
  if(m==10||m==11||m==2){ A=vec3(.290,.205,.155); B=vec3(.78,.670,.540); C=vec3(1.,.955,.870); }
  bool isHand=m==12||m==13; if(isHand) m=1;
  vec3 N=n;
  float ink=0.; vec3 inkc=vec3(.05,.035,.03);
  // ---- painted detail, in local coordinates
  if(m==1||m==7||m==6){
    vec3 h=(pp-uJ[2])*uMh; vec3 q=vec3(abs(h.x),h.yz);
    if(length(h)<.16&&h.y>-.125){
      if(m==1&&h.z>.02){
        // brows: two tapered strokes
        float r=uFb.x,ab=uFb.y; float u=(q.x-.0110)/.0420;
        if(u>-.05&&u<1.05){ float uu=clamp(u,0.,1.);
          float by=.0232+.0068*sin(uu*2.35+.15)-.0052*uu*uu+r*.0075+ab*.008*(.5-uu);
          float th=mix(.0036,.0008,pow(uu,1.3))*smoothstep(-.05,.10,u)*smoothstep(1.05,.92,u);
          ink=max(ink,smoothstep(px*.7,-px*.7,abs(h.y-by)-th)); }
        // lash line on the edge of the upper lid, a finer one below
        vec3 e=q-EYE; float s=length(e);
        if(s<ER+.0040&&s>ER+.0007){ float sl=.10*abs(e.x/ER); float aU=uFa.z*.62-.20-sl; float k=e.y*cos(aU)-e.z*sin(aU); ink=max(ink,smoothstep(.0016+px*.5,.0016-px*.5,abs(k-.0002)));
          float aL=-(uFa.w*.42+.06)+sl; float k2=e.y*cos(aL)-e.z*sin(aL); ink=max(ink,.55*smoothstep(.0005+px*.6,.0005-px*.4,abs(k2+.0002))); }
        // lid crease
        if(e.y>.003&&s<ER+.016){ float kk=abs(length((e.xy-vec2(0.,-.0035))*vec2(.86,1.))-.0172)-.00035; ink=max(ink,.5*smoothstep(px*.8,-px*.4,kk)*smoothstep(.0175,.0120,abs(e.x))); }
        // lips
        vec3 lp=lipsAt(q); float op=uFb.z,pu=uFc.x,sm=uFb.w; float lk=smoothstep(.0012,.0001,min(lp.x,lp.y));
        A=mix(A,vec3(.21,.105,.080),lk); B=mix(B,vec3(.66,.43,.335),lk); C=mix(C,vec3(.94,.73,.61),lk); spec=mix(spec,.34,lk);
        if((op>.01||pu>.01)&&lp.z<.0004&&min(lp.x,lp.y)>.0003){ A=vec3(.02,.008,.008);B=vec3(.05,.018,.016);C=vec3(.10,.04,.035); lk=0.; spec=0.; }
        if(op<.12&&pu<.2) ink=max(ink,.85*smoothstep(px*.9,-px*.2,abs(lp.x-lp.y)*.5-.0004)*smoothstep(.0016,.0002,min(lp.x,lp.y)));
        // smile lines
        if(sm>.05){ vec2 c=q.xy-vec2(.0125+.0,-.0405); float tt=clamp(-c.y/.0255,0.,1.); float xx=.0008+.0165*sin(tt*1.45); ink=max(ink,.42*sm*smoothstep(px*.9+.0003,-px*.3,abs(c.x-xx)-.00035)*smoothstep(0.,.18,tt)*smoothstep(1.,.72,tt)); }
        // nostril
        ink=max(ink,.7*smoothstep(.0032,.0014,length((q-vec3(.0056,-.0440,.0950))*vec3(1.,1.6,.7))));
        // a breath of warmth on the cheek
        float ck=smoothstep(.030,.004,length((q-vec3(.044,-.032,.062))*vec3(1.,1.15,1.))); B=mix(B,vec3(.84,.60,.46),ck*.30);
      }
      if(m==6){ float a=atan(h.x+.03,h.y-.02+.35*(.1-h.z)); N=normalize(n+uMh*vec3(.20*cos(a*46.),0.,0.)); }
    }
  }
  if(m==7){
    vec3 h=(pp-uJ[2])*uMh; float s=sign(h.x); vec3 e=normalize(vec3(h.x*1.,h.yz)-vec3(s*EYE.x,EYE.yz));
    vec3 g=normalize(vec3(sin(uFa.x)*cos(uFa.y),sin(uFa.y),cos(uFa.x)*cos(uFa.y)));
    float a=acos(clamp(dot(e,g),-1.,1.));
    A=vec3(.34,.27,.22); B=vec3(.86,.80,.70); C=vec3(1.,.98,.93); spec=.2; gloss=50.;
    vec3 uu=normalize(cross(vec3(0.,1.,0.),g)),vv=cross(g,uu); float an=atan(dot(e,vv),dot(e,uu));
    float ir=smoothstep(.470,.440,a);
    vec3 ic=mix(vec3(.10,.62,.50),vec3(.02,.20,.18),smoothstep(.16,.44,a)); ic=mix(ic,vec3(.95,.78,.42),.55*smoothstep(.55,.95,cos(an*12.)*.5+.5)*smoothstep(.17,.26,a)*smoothstep(.43,.34,a));
    float pp2=smoothstep(uFc.w+.012,uFc.w-.012,a);
    vec3 col=mix(mix(ic,vec3(.01,.06,.055),smoothstep(.395,.445,a)),vec3(.012,.010,.010),pp2);
    A=mix(A,col*.45,ir); B=mix(B,col*.95,ir); C=mix(C,col*1.35,ir);
    // the lid shades the top of the eye
    float lidsh=smoothstep(.0,.55,e.y+.10); A*=1.-.45*lidsh; B*=1.-.45*lidsh; C*=1.-.35*lidsh;
  }
  if(m==2){
    vec3 t=(pp-uJ[3])*uMt; float cr=length(t.xz/vec2(.0815,.1000));
    bool under=dot(n,uFlip>.5?vec3(uMt[1].x,-uMt[1].y,uMt[1].z):uMt[1])<-.2;
    if(cr<1.10&&t.y>.004&&!under){ float b=smoothstep(.0045-px,.0045+px,t.y)*smoothstep(.0320+px,.0320-px,t.y); if(b>.5){ A=vec3(.004,.048,.050); B=vec3(.022,.262,.238); C=vec3(.115,.600,.520); spec=.5; gloss=30.; }
      gold=max(gold,smoothstep(px,-px*.3,abs(t.y-.0332)-.0010)); gold=max(gold,smoothstep(px,-px*.3,abs(t.y-.0040)-.0010)); }
    gold=max(gold,smoothstep(px*1.2,-px*.2,abs(length(t.xz/vec2(.1460,.1680))-1.)*.146-.0016)*step(.8,length(t.xz/vec2(.146,.168))));
    if(under){ A*=.55; B*=.62; C*=.7; if(cr<.95){ A=vec3(.02,.014,.012); B=vec3(.06,.045,.035); C=vec3(.12,.09,.07);} }
  }
  #ifdef BODY
  if(m==3){
    vec3 c=(pp-uJ[1])*uMc, s=(pp-uJ[0])*uMs;
    vec3 nc=(uFlip>.5?vec3(n.x,-n.y,n.z):n)*uMc;
    // which arm, if any
    float dR=min(cap(pp,uJ[4],uJ[5],.066,.056),cap(pp,uJ[5],uJ[6],.056,.052)), dL=min(cap(pp,uJ[7],uJ[8],.066,.056),cap(pp,uJ[8],uJ[9],.056,.052));
    vec3 ax=normalize(uJ[6]-uJ[5]); float yR=dot(pp-mix(uJ[5],uJ[6],.84),ax), rR=length(pp-mix(uJ[5],uJ[6],.84)-ax*yR);
    vec3 aZ=normalize(uJ[9]-uJ[8]); float yL=dot(pp-mix(uJ[8],uJ[9],.84),aZ), rL=length(pp-mix(uJ[8],uJ[9],.84)-aZ*yL);
    bool arm=false;
    if(abs(yR)<.040&&rR<.075){ arm=true; gold=max(gold,smoothstep(px,-px*.4,abs(yR+.0265)-.0020)); gold=max(gold,smoothstep(px,-px*.4,abs(yR-.0265)-.0020));
      vec3 o=uMhR*vec3(1.,0.,-.35); vec3 v=pp-mix(uJ[5],uJ[6],.84); vec3 bz=normalize(o-ax*dot(o,ax)); vec3 bx1=cross(ax,bz); vec2 u=vec2(dot(v,bx1),yR); if(dot(v,bz)>0.){ float r=length(u); if(r<.0165+px){ gold=max(gold,smoothstep(px,-px*.4,r-.0165)); float st=star4(u,.0135); if(r<.0145) gold=mix(0.,gold,smoothstep(-.03,.03,st)); if(r<.0145&&st<0.){A=vec3(.004,.03,.03);B=vec3(.012,.10,.085);C=vec3(.06,.3,.26);} } } }
    else if(abs(yL)<.040&&rL<.075){ arm=true; gold=max(gold,smoothstep(px,-px*.4,abs(yL+.0265)-.0020)); gold=max(gold,smoothstep(px,-px*.4,abs(yL-.0265)-.0020));
      vec3 o=uMhL*vec3(-1.,0.,-.35); vec3 v=pp-mix(uJ[8],uJ[9],.84); vec3 bz=normalize(o-aZ*dot(o,aZ)); vec3 bx1=cross(aZ,bz); vec2 u=vec2(dot(v,bx1),yL); if(dot(v,bz)>0.){ float r=length(u); if(r<.0165+px){ gold=max(gold,smoothstep(px,-px*.4,r-.0165)); float st=star4(u,.0135); if(r<.0145) gold=mix(0.,gold,smoothstep(-.03,.03,st)); if(r<.0145&&st<0.){A=vec3(.004,.03,.03);B=vec3(.012,.10,.085);C=vec3(.06,.3,.26);} } } }
    else if(min(dR,dL)<.012) arm=true;
    if(!arm){
      float collar=dCollar(c);
      if(collar<.002){ vec3 k=c-vec3(0.,.004,-.010); float a=atan(k.x,k.z); float hgt=mix(.030,.062,uCoat.z)*(1.-.25*cos(a)); gold=max(gold,smoothstep(px,-px*.4,abs(k.y-hgt+.004)-.0018)); }
      else if(c.y>-.40&&c.z>0.&&nc.z>.05&&dCoatUpper(c)<.012){
        // lapels: a V of darker jade with gold piping
        float v=.012+(c.y+.200)*.40; float ed=abs(c.x)-v;
        if(c.y>-.200&&c.y<-.01){ if(ed<0.){ A=vec3(.33,.24,.185);B=vec3(.83,.735,.605);C=vec3(1.,.965,.885); if(abs(c.x)<.011+.02*max(0.,-.03-c.y)){ A=vec3(.01);B=vec3(.035,.03,.032);C=vec3(.14,.12,.1);} gold=max(gold,smoothstep(px,-px*.4,length((c.xy-vec2(0.,-.105))*vec2(.8,1.))-.0050)); }
          else if(ed<.034){ A*=.75; B*=.80; float st=ed-.034; gold=max(gold,smoothstep(px,-px*.4,abs(st)-.0016)); }
          gold=max(gold,smoothstep(px,-px*.4,abs(ed)-.0018)); }
        if(c.y<=-.198){ gold=max(gold,smoothstep(px,-px*.4,abs(c.x)-.0018)); 
          for(int i=0;i<2;i++){ vec2 b=vec2(abs(c.x)-.040,c.y+.245+float(i)*.085); float r=length(b); if(r<.0135+px){ gold=max(gold,smoothstep(px,-px*.4,r-.0135)); if(r<.0112&&star4(b,.0105)<0.){ gold=0.; A=vec3(.004,.03,.03);B=vec3(.012,.10,.085);C=vec3(.06,.3,.26);} } } }
      }
      // back belt and vent
      if(nc.z<-.05&&c.z<0.){ float by=c.y+.385; if(abs(by)<.021&&abs(c.x)<.085){ B*=.72; A*=.7; gold=max(gold,smoothstep(px,-px*.4,abs(abs(by)-.019)-.0014)); float r=length(vec2(abs(c.x)-.070,by)); gold=max(gold,smoothstep(px,-px*.4,r-.0100)); }
        if(s.y<-.02&&s.z<0.) ink=max(ink,.8*smoothstep(px,-px*.4,abs(s.x)-.0022)); if(c.y>-.36&&c.y<-.04) ink=max(ink,.35*smoothstep(px,-px*.4,abs(c.x)-.0014)); }
      // skirt: front opening and hem
      if(s.y<.07){
        gold=max(gold,smoothstep(px,-px*.4,abs(s.y+.538)-.0026)*step(-.56,s.y)); 
        if(s.z>0.&&s.y>-.556){ float w=uCoat.y*clamp((.02-s.y)/.55,0.,1.); float e=abs(s.x)-w; if(e<0.){ A=vec3(.008,.007,.008);B=vec3(.022,.018,.020);C=vec3(.07,.06,.05); spec=.1; gold=0.; } gold=max(gold,smoothstep(px,-px*.4,abs(e)-.0020)); }
        vec3 ns=(uFlip>.5?vec3(n.x,-n.y,n.z):n)*uMs; if(ns.y<-.75){ A=vec3(.004,.022,.022);B=vec3(.012,.060,.055);C=vec3(.03,.13,.11); gold=0.; }
      }
    }
  }
  if(m==4){ gold=0.; }
  if(m==11){ }
  #endif
  #ifdef FINE
  if(isHand){
    for(int hnd=0;hnd<2;hnd++){ if((hnd==0?uHands.x:uHands.y)<.5) continue; vec3 w=hnd==0?uJ[6]:uJ[9]; if(length(pp-w)>.26) continue; int o=hnd*22;
      vec3 nn=uFlip>.5?vec3(n.x,-n.y,n.z):n;
      for(int f=0;f<5;f++){ vec3 a=uFg[o+f*4+2],b=uFg[o+f*4+3]; vec3 ab=b-a; float L=length(ab); vec3 y=ab/L; float t=dot(pp-a,y)/L; vec3 v=pp-a-y*t*L; if(t<-.1||t>1.45||length(v)>.0135) continue;
        vec3 up=uFn[hnd*5+f]; vec3 x=cross(up,y); float u=dot(v,x); float s=f==0?1.18:f==4?.86:1.;
        if(dot(nn,up)>.25){ vec2 k=vec2(u/(.0056*s),(t-.86)/.47); float e=pow(abs(k.x),2.6)+pow(abs(k.y),2.6)-1.; float q=smoothstep(.10,-.10,e); B=mix(B,vec3(.95,.86,.75),q*.8); C=mix(C,vec3(1.,.99,.95),q); A=mix(A,vec3(.45,.33,.26),q*.6); spec=mix(spec,.8,q); ink=max(ink,.42*smoothstep(.30,.0,abs(e))); } }
      // creases of the palm
      vec3 l=(pp-w)*(hnd==0?uMhR:uMhL); float ts=hnd==0?-1.:1.; l.x*=ts;
      vec3 ln=nn*(hnd==0?uMhR:uMhL);
      if(ln.z>.25&&l.y>.005&&l.y<.100){ float w1=.00045+px*.35;
        float c1=abs(length((l.xy-vec2(.045,.030))*vec2(1.,.80))-.0400)-w1;                         // life line
        float c2=abs(l.y-.064-.30*(l.x+.0)*1.-4.*l.x*l.x*sign(l.x)*0.)-w1;                           // head line
        float c3=abs(l.y-.079+.10*l.x-7.*(l.x+.01)*(l.x+.01))-w1;                                    // heart line
        float cr=0.; if(l.y<.074&&l.x<.041) cr=max(cr,smoothstep(px,-px*.2,c1)); if(l.x<.026&&l.x>-.030) cr=max(cr,smoothstep(px,-px*.2,c2)); if(l.x<.018) cr=max(cr,smoothstep(px,-px*.2,c3));
        ink=max(ink,cr*.38); inkc=mix(inkc,vec3(.36,.20,.13),.8); }
    }
  }
  #endif
  if(gold>0.){ A=mix(A,vec3(.30,.18,.05),gold); B=mix(B,vec3(.83,.61,.24),gold); C=mix(C,vec3(1.,.94,.72),gold); spec=mix(spec,1.1,gold); gloss=mix(gloss,22.,gold); }
  // ---- light
  float ao=1.; { float o=0.,w=1.; for(int i=1;i<=4;i++){ float h=.006*float(i*i); o+=(h-map(p+n*h))*w; w*=.62; } ao=clamp(1.-5.5*o,0.,1.); if(m==1) ao=mix(ao,1.,.40*smoothstep(.20,.12,length(pp-uJ[2]))); if(m==2) ao=mix(ao,1.,.55); if(isHand) ao=mix(ao,1.,uSoft); }      // skin and pale felt scatter light: no soot in the hollows of a face or the pinches of a hat
  vec3 V=-rd; float fr=pow(1.-clamp(dot(N,V),0.,1.),3.2);
  float K=uAmb.w*(.55+.45*N.y)*ao; vec3 tint=uAmb.rgb*K; vec3 sp=vec3(0.); vec3 rim=vec3(0.);
  for(int i=0;i<3;i++){ if(uLc[i].w<=0.) continue;
    vec3 L=uLp[i].w>.5?uLp[i].xyz-p:uLp[i].xyz; if(uFlip>.5){ vec3 lp=uLp[i].xyz; if(uLp[i].w>.5){ lp.y=2.*uFloorY-lp.y; L=lp-p; } else L=vec3(lp.x,-lp.y,lp.z); }
    float dist=length(L); L/=dist; float at=uLc[i].w; if(uLp[i].w>.5&&uLq[i].y>0.) at*=1./(1.+dist*dist/(uLq[i].y*uLq[i].y));
    float w=uLq[i].x, wn=m==1||m==2?max(w,.26):w; float nl=(dot(N,L)+wn)/(1.+wn); float sh=1.;
    #ifdef SHADOW
    if(uHatOn>.5&&uFc.y>.5&&(m==1||m==7||m==6||m==9)&&length(pp-uJ[2])<.20){ gSkipHat=true; vec3 lh=(uFlip>.5?vec3(L.x,-L.y,L.z):L)*uMt, ph=(pp-uJ[3])*uMt; if(lh.y>.02&&ph.y<.004){ float tt=-ph.y/lh.y; vec3 q=ph+lh*tt; vec2 qc=clamp(q.xz,vec2(-.146,-.168),vec2(.146,.168)); float yb=.90*qc.x*qc.x-(qc.y>0.?.46:-.30)*qc.y*qc.y; tt+=yb/lh.y; q=ph+lh*tt; float e=(length(q.xz/vec2(.146,.168))-1.)*.146; if(uLp[i].w<.5||tt<dist) sh=smoothstep(-.10*tt-.0015,.10*tt+.0015,e); } }
    if(i<2&&nl>0.&&w<.3){ cull(p,L,.06); float pen=(m==1||m==7)?.24:.085; float t=.010,ph=1e9,s2=1.; for(int j=0;j<30;j++){ float h=map(p+n*.004+L*t); if(h<.0004){ s2=0.; break; } float y=h*h/(2.*ph); if(y>h*.95) y=0.; float dd=sqrt(max(h*h-y*y,0.)); if(j>0) s2=min(s2,dd/(pen*max(1e-4,t-y))); ph=h; t+=clamp(h*.75,.0035,.05); if(t>.80||(uLp[i].w>.5&&t>dist)) break; } s2=clamp(s2,0.,1.); s2=s2*s2*(3.-2.*s2); sh*=mix(1.,s2,smoothstep(.02,.24,dot(n,L))); }
    gSkipHat=false; cull(p,vec3(0.),.14);
    #endif
    if(i==0) sh*=gobo(pp,uLp[0].xyz);
    float k=max(nl,0.)*at*sh*mix(ao,1.,.35); K+=k; tint+=uLc[i].rgb*k;
    vec3 H=normalize(L+V); sp+=uLc[i].rgb*pow(max(dot(N,H),0.),gloss)*spec*at*sh*uLq[i].w;
    float side=clamp(dot(N,L)*.65+.45,0.,1.); rim+=mix(uRim.rgb,uLc[i].rgb,.35)*fr*side*uLq[i].z*min(at,1.4)*mix(.35,1.,sh);
  }
  tint/=max(K,1e-3);
  vec3 col=ramp(A,B,C,clamp(K,0.,1.))*(1.+max(K-1.,0.)*.55)*mix(vec3(1.),tint,.80);
  col*=smoothstep(-.02,.42,K+.10);
  col+=sp+rim*uRim.w;
  col=mix(col,inkc*(.25+K*.5),ink);
  col=mix(col,col*.0+uMist.rgb,uMist.w);
  col*=1.-uDark;
  return col;
}

void main(){
  vec2 s=vec2(gl_FragCoord.x/uBox.z+uBox.x, uBox.y+uBox.w-gl_FragCoord.y/uBox.z);
  vec3 rd=normalize(uCR*vec3((s.x-uF.y)/uF.x,-(s.y-uF.z)/uF.x,1.));
  vec3 ro=uCam; vec4 bs=uBS; if(uFlip>.5) bs.y=2.*uFloorY-bs.y;
  float pr=1./(uF.x*uBox.z);
  vec3 oc=ro-bs.xyz; float b=dot(oc,rd),c=dot(oc,oc)-bs.w*bs.w,h=b*b-c;
  O=vec4(0.);
  #ifdef FLOOR
  float tf=1e9; if(uSh>0.&&rd.y<-1e-4) tf=(uFloorY-ro.y)/rd.y;
  #endif
  if(h>0.){
    cull(ro,rd,.02); float q=sqrt(h),t=max(-b-q,.02),t1=-b+q; float best=1e9,bt=t; bool hit=false;
    for(int i=0;i<110;i++){ float d=map(ro+rd*t); float px=t*pr; if(d<px*.30){ hit=true; break; } float r=d/px; if(r<best){ best=r; bt=t; } t+=max(d*.90,px*.4); if(t>t1) break; }
    float a=hit?1.:clamp(1.-best*1.15,0.,1.); if(!hit) t=bt;
    #ifdef FLOOR
    if(t>tf&&uFlip<.5){ a=0.; }
    #endif
    if(a>0.004){ vec3 p=ro+rd*t; float px=t*pr; cull(p,vec3(0.),.14); vec3 n=nor(p,max(px*.7,.0005)); map(p); int m=M; if(m==0) m=1; vec3 col=shade(p,n,rd,m,px*.8); col=max(col,0.); col=mix(col,.78+.22*(1.-exp(-(col-.78)/.22)),step(.78,col)); O=vec4(clamp(col,0.,1.),1.)*a; }
  }
  #ifdef FLOOR
  if(tf<1e8&&O.a<1.&&uFlip<.5){ vec3 p=ro+rd*tf; vec2 dd=p.xz-uBS.xz; if(dot(dd,dd)<uBS.w*uBS.w*9.){
      vec3 L=uLp[0].w>.5?normalize(uLp[0].xyz-p):uLp[0].xyz; cull(p,L,.10); float sh=1.,t=.01; for(int i=0;i<40;i++){ float d=map(p+L*t); sh=min(sh,.5+.5*d/(.10*t+.004)); if(sh<=0.) break; t+=clamp(d,.01,.2); if(t>4.) break; } sh=clamp(sh,0.,1.); sh=sh*sh*(3.-2.*sh);
      cull(p,vec3(0.,1.,0.),.2); float ao=clamp(map(p+vec3(0.,.05,0.))/.05,0.,1.)*.5+clamp(map(p+vec3(0.,.16,0.))/.16,0.,1.)*.5; float k=(1.-min(sh,ao))*uSh*smoothstep(uBS.w*3.,uBS.w*1.2,length(dd)); O=O+vec4(0.,0.,0.,k)*(1.-O.a); } }
  #endif
}`;
