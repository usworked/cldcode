# Troll pose rig: smooth SDF union -> marching squares -> one outline tube per pose.
import json, math, numpy as np, sys
R=0.012  # grid step (m)
xs=np.arange(-1.2,1.2,R); ys=np.arange(-0.1,2.3,R); X,Y=np.meshgrid(xs,ys)
def smin(a,b,k=0.05):
    h=np.clip(0.5+0.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def circ(c,r): return np.hypot(X-c[0],Y-c[1])-r
def ell(c,rx,ry,ang=0):
    ca,sa=math.cos(ang),math.sin(ang); dx=X-c[0]; dy=Y-c[1]
    u=dx*ca+dy*sa; v=-dx*sa+dy*ca; k=np.hypot(u/rx,v/ry); return (k-1)*min(rx,ry)
def cap(a,b,r1,r2):
    pa=np.stack([X-a[0],Y-a[1]]); ba=np.array([b[0]-a[0],b[1]-a[1]]); L=ba@ba
    h=np.clip((pa[0]*ba[0]+pa[1]*ba[1])/L,0,1); d=np.hypot(pa[0]-ba[0]*h,pa[1]-ba[1]*h); return d-(r1+(r2-r1)*h)
def P(a,ang,l): return (a[0]+l*math.cos(ang),a[1]+l*math.sin(ang))
D=math.radians
def march(F):
    # marching squares on F<0, return list of loops (chained)
    segs=[]; inside=F<0; ny,nx=F.shape
    def ip(p1,p2,v1,v2):
        t=v1/(v1-v2); return (p1[0]+(p2[0]-p1[0])*t,p1[1]+(p2[1]-p1[1])*t)
    edges={}
    for j in range(ny-1):
        row=inside[j]; nrow=inside[j+1]
        for i in range(nx-1):
            c=(row[i],row[i+1],nrow[i+1],nrow[i])
            if all(c) or not any(c): continue
            v=(F[j,i],F[j,i+1],F[j+1,i+1],F[j+1,i]); p=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]
            pts=[]
            for e in range(4):
                a,b=e,(e+1)%4
                if c[a]!=c[b]: pts.append(((min(p[a],p[b]),max(p[a],p[b])),ip(p[a],p[b],v[a],v[b])))
            for k in range(0,len(pts),2): segs.append((pts[k],pts[k+1]))
    adj={}
    for (ka,pa),(kb,pb) in segs:
        adj.setdefault(ka,[]).append(kb); adj.setdefault(kb,[]).append(ka); edges[ka]=pa; edges[kb]=pb
    seen=set(); loops=[]
    for s in adj:
        if s in seen: continue
        loop=[s]; seen.add(s); cur=s
        while True:
            nx_=[n for n in adj[cur] if n not in seen]
            if not nx_: break
            cur=nx_[0]; seen.add(cur); loop.append(cur)
        loops.append([(xs[0]+edges[k][0]*R, ys[0]+edges[k][1]*R) for k in loop])
    return loops
def rdp(pts,eps):
    if len(pts)<3: return pts
    a=np.array(pts[0]); b=np.array(pts[-1]); ab=b-a; L=np.hypot(*ab)+1e-9
    d=[abs(ab[0]*(p[1]-a[1])-ab[1]*(p[0]-a[0]))/L for p in pts[1:-1]]; i=int(np.argmax(d))+1
    if d[i-1]>eps: return rdp(pts[:i+1],eps)[:-1]+rdp(pts[i:],eps)
    return [pts[0],pts[-1]]
def smooth(pts,n=3):
    p=np.array(pts)
    for _ in range(n): p=(np.roll(p,1,0)+2*p+np.roll(p,-1,0))/4
    return p.tolist()
def outline(F,open_at=None):
    loops=march(F); lp=max(loops,key=len); lp=smooth(lp,4)
    if open_at is not None:  # open the closed loop at the point nearest open_at (electrodes)
        i=int(np.argmin([math.hypot(p[0]-open_at[0],p[1]-open_at[1]) for p in lp])); lp=lp[i+3:]+lp[:i-2]
    else: lp=lp+[lp[0]]
    h=len(lp)//2; sim=rdp(lp[:h+1],0.004)[:-1]+rdp(lp[h:],0.004)
    return [[round(x,4),round(y,4)] for x,y in sim]
def curve(pts,n=12):
    (a,b,c)=pts; out=[]
    for k in range(n+1):
        t=k/n; out.append([round((1-t)**2*a[0]+2*(1-t)*t*b[0]+t*t*c[0],4),round((1-t)**2*a[1]+2*(1-t)*t*b[1]+t*t*c[1],4)])
    return out
def leg(hip,a1,a2,flen=0.3,toe=-1):
    k=P(hip,D(a1),0.26); an=P(k,D(a2),0.27); ft=(an[0]+toe*flen*0.55,an[1]-0.02)
    return k,an,ft
def build(p):
    lean=D(p.get('lean',0)); hy=p.get('hip',0.56); hx=p.get('hx',0)
    hip=(hx,hy); chest=(hx+math.sin(lean)*-0.32+0.0, hy+math.cos(lean)*0.32)
    neck=(hx+math.sin(lean)*-0.5, hy+math.cos(lean)*0.5)
    hd=p.get('head',0); hc=(neck[0]+0.02+math.sin(D(hd))*-0.1, neck[1]+0.12)
    F=ell(((hip[0]+chest[0])/2,(hip[1]+chest[1])/2+0.02),0.27*p.get('belly',1),0.27,lean)
    F=smin(F,circ(hc,0.24),0.06); F=smin(F,ell((hc[0]+0.02,hc[1]-0.12),0.2,0.15),0.05)
    # ear (big, pointed, toward +x / up)
    ea=D(p.get('ear',28)); eb=(hc[0]+0.17,hc[1]+0.05); et=P(eb,ea,0.5)
    F=smin(F,cap(eb,et,0.11,0.015),0.03)
    anchors={'ear':et,'head':hc}
    sh={'L':(chest[0]-0.17,chest[1]+0.06),'R':(chest[0]+0.17,chest[1]+0.06)}
    for s in 'LR':
        a1,a2=p['arm'+s]; e=P(sh[s],D(a1),0.24); w=P(e,D(a2),0.22)
        F=smin(F,cap(sh[s],e,0.075,0.06),0.04); F=smin(F,cap(e,w,0.06,0.055),0.03); F=smin(F,circ(w,0.085),0.03)
        anchors['hand'+s]=w
    for s,toe in (('L',-1),('R',1)):
        a1,a2=p['leg'+s]; k,an,ft=leg((hip[0]+(-0.12 if s=='L' else 0.12),hip[1]),a1,a2,toe=p.get('toe'+s,toe))
        F=smin(F,cap((hip[0]+(-0.12 if s=='L' else 0.12),hip[1]),k,0.1,0.08),0.05); F=smin(F,cap(k,an,0.08,0.075),0.03)
        F=smin(F,cap(an,ft,0.1,0.085),0.04); anchors['foot'+s]=ft
    body=outline(F,open_at=(hip[0],0) if p.get('open') is None else p['open'])
    # nose: separate drooping tube, toward -x
    na=D(p.get('nose',200)); nb=(hc[0]-0.12,hc[1]-0.02); nt=P(nb,na,0.38)
    nose=outline(cap(nb,nt,0.06,0.12)); anchors['nose']=nt
    # mouth
    m=p.get('mouth','laugh'); mc=(hc[0]+0.04,hc[1]-0.15)
    if m=='laugh': mouth=outline(ell(mc,0.12,0.1))
    elif m=='grin': mouth=curve([(mc[0]-0.12,mc[1]+0.04),(mc[0],mc[1]-0.12),(mc[0]+0.13,mc[1]+0.05)])
    else: mouth=curve([(mc[0]-0.11,mc[1]-0.04),(mc[0],mc[1]+0.04),(mc[0]+0.11,mc[1]-0.05)])
    # eyes
    ec=(hc[0]-0.02,hc[1]+0.06); ec2=(hc[0]+0.1,hc[1]+0.08); anchors['eye']=ec
    if p.get('eyes','closed')=='closed':
        eyes=[curve([(e[0]-0.05,e[1]-0.01),(e[0],e[1]+0.05),(e[0]+0.05,e[1]-0.01)],6) for e in (ec,ec2)]
    else:
        eyes=[ [[round(e[0]+0.025*math.cos(a),4),round(e[1]+0.025*math.sin(a),4)] for a in np.linspace(0,2*math.pi,10)] for e in (ec,ec2)]
        eyes.append(curve([(ec[0]-0.07,ec[1]+0.09),(ec[0]+0.05,ec[1]+0.04),(ec2[0]+0.06,ec2[1]+0.1)],8))  # scowl brow
    # hair strands
    hair=[]
    for k,(dx,h,bend) in enumerate([(-0.1,0.35,-0.12),(-0.03,0.42,0.05),(0.04,0.38,0.14),(0.11,0.3,0.2),(-0.16,0.25,-0.18)]):
        b=(hc[0]+dx,hc[1]+0.2); wob=p.get('hairwob',0)*(1 if k%2 else -1)
        hair.append(curve([b,(b[0]+bend*0.5+wob,b[1]+h*0.6),(b[0]+bend+wob*1.5,b[1]+h)],8))
    # tunic hem (zigzag) + neckline
    hy2=hip[1]-0.12; pts=[]; n=9
    for i in range(n+1):
        x=hip[0]-0.3+0.6*i/n+math.sin(lean)*-0.1; pts.append([round(x,4),round(hy2+(0.0 if i%2 else -0.08)+(0.03*math.sin(i*1.7)),4)])
    tunic=[[round(chest[0]-0.3,4),round(chest[1]+0.02,4)]]+pts+[[round(chest[0]+0.3,4),round(chest[1]+0.02,4)]]
    neckl=curve([(chest[0]-0.16,chest[1]+0.08),(chest[0]-0.02,chest[1]-0.08),(chest[0]+0.14,chest[1]+0.07)],8)
    tears=[]
    if p.get('tears'):
        for e,dx in ((ec,-0.12),(ec2,0.12)):
            c=(e[0]+dx,e[1]+0.02); tears.append(outline(smin(circ(c,0.035),cap(c,(c[0]+(0.03 if dx>0 else -0.03),c[1]+0.07),0.03,0.005),0.02)))
            anchors['tear']=c
    return {'body':body,'nose':nose,'mouth':mouth,'eyes':eyes,'hair':hair,'tunic':tunic,'neck':neckl,'tears':tears,
            'anchors':{k:[round(v[0],3),round(v[1],3)] for k,v in anchors.items()}}
base=dict(armL=(-120,-70),armR=(-60,-110),legL=(-95,-92),legR=(-85,-88),mouth='frown',eyes='open')
POSES={
 'grump':dict(base),
 'cross':dict(base,armL=(-30,10),armR=(-150,170),belly=1.05),
 'turn':dict(base,lean=-8,head=12,armL=(-130,-100),armR=(-50,-80)),
 'peek':dict(base,lean=10,head=-15,eyes='open',mouth='grin',armL=(-160,-120),armR=(-60,-100)),
 'twitch':dict(base,legL=(-110,-60),toeL=-1.3,armL=(-120,-70)),
 'tapL':dict(base,mouth='grin',eyes='closed',legL=(-120,-70),armL=(-150,-60),armR=(-30,30),hairwob=0.05),
 'tapR':dict(base,mouth='grin',eyes='closed',legR=(-60,-110),armL=(-150,-210),armR=(-40,-120),hairwob=-0.05),
 'fistL':dict(lean=-6,armL=(-150,-100),armR=(55,95),legL=(-110,-80),legR=(-75,-95),mouth='laugh',eyes='closed',hairwob=0.06),
 'fistR':dict(lean=6,armL=(125,85),armR=(-40,-100),legL=(-100,-95),legR=(-65,-110),mouth='laugh',eyes='closed',hairwob=-0.06),
 'crouch':dict(hip=0.36,lean=-18,armL=(-150,-40),armR=(-30,-150),legL=(-150,-40),legR=(-30,-140),mouth='grin',eyes='closed',belly=1.1),
 'leap':dict(hip=0.62,lean=8,armL=(140,120),armR=(40,60),legL=(-130,-150),legR=(-50,-30),mouth='laugh',eyes='closed',hairwob=0.12,ear=50),
 'land':dict(hip=0.4,lean=-12,armL=(-170,-160),armR=(-10,-20),legL=(-140,-60),legR=(-40,-120),mouth='laugh',eyes='closed',hairwob=-0.1),
 'wide':dict(armL=(170,150),armR=(10,30),legL=(-115,-100),legR=(-65,-80),mouth='laugh',eyes='closed',hairwob=0.08),
 'belly':dict(lean=-5,armL=(-60,20),armR=(50,85),legL=(-120,-90),legR=(-85,-95),mouth='laugh',eyes='closed',tears=1,hairwob=0.1),
 'belly2':dict(lean=4,armL=(-60,25),armR=(60,100),legL=(-95,-95),legR=(-55,-100),mouth='laugh',eyes='closed',tears=1,hairwob=-0.1,ear=40),
 'runA':dict(lean=-16,hip=0.5,armL=(-40,0),armR=(-150,-110),legL=(-150,-110),legR=(-40,-110),mouth='laugh',eyes='closed',hairwob=0.12),
 'runB':dict(lean=-16,hip=0.56,armL=(-140,-100),armR=(-30,10),legL=(-80,-140),legR=(-110,-60),mouth='laugh',eyes='closed',hairwob=-0.12),
 'bow':dict(lean=-35,hip=0.55,armL=(-100,-80),armR=(-20,-60),legL=(-95,-90),legR=(-85,-90),mouth='grin',eyes='closed'),
 'walk1':dict(base,lean=-4,eyes='closed',mouth='grin',legL=(-110,-95),legR=(-70,-100),armL=(-80,-60),armR=(-120,-110)),
 'walk2':dict(base,lean=-4,eyes='closed',mouth='grin',legL=(-80,-100),legR=(-100,-85),armL=(-110,-100),armR=(-70,-60)),
}
out={k:build(v) for k,v in POSES.items()}
json.dump(out,open(sys.argv[1],'w'),separators=(',',':'))
print({k:len(v['body']) for k,v in out.items()})
