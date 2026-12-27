"""Draws the site's river landscapes: one drawing per shape, one file per time of day.

    python3 scripts/build_scenes.py          # writes src/lib/assets/scenes/*.svg

`river` is the homepage's tall view, `strip` the long one above every other page, `shore` the
same one over the footer. They are used as CSS backgrounds (src/app.css), so the skies stay transparent and
come from the page. `menu` is the head of the menu on an Anki card, a media file of every deck
(static/img/_xiehanzi-art-*.svg). Anki keeps the first `_` file it gets under a name: a changed drawing
needs a new name, in src/lib/dict/cardMenu.ts too. All shapes are our own.
"""
import pathlib, random, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'src/lib/assets/scenes'
DECK = ROOT / 'static/img'
R = random.Random(7)
f=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
def P(*a): return ' '.join(x if isinstance(x,str) else f(x) for x in a)

def karst(x,base,w,h,lean=0,grad='',light=''):
    """A steep limestone peak: rounded top, near-vertical sides, a lit left face."""
    l,r,t=x-w/2,x+w/2,base-h; c=x+lean
    o=P('M',l,base,'C',l+w*.06,base-h*.38,c-w*.36,t+h*.05,c-w*.04,t,'C',c+w*.22,t-h*.03,c+w*.3,t+h*.22,c+w*.33,t+h*.42,'C',c+w*.37,t+h*.62,r-w*.04,base-h*.22,r,base,'Z')
    s=f'<path d="{o}" fill="{grad}"/>'
    if light:
        i=P('M',l+w*.1,base,'C',l+w*.17,base-h*.38,c-w*.27,t+h*.1,c-w*.05,t+h*.045,'C',c-w*.02,t+h*.2,c-w*.12,t+h*.3,c-w*.09,t+h*.46,'C',c-w*.06,t+h*.62,c-w*.2,base-h*.2,c-w*.16,base,'Z')
        s+=f'<path d="{i}" fill="{light}"/>'
    return s
def cloud(x,y,s,o=1,k=0):
    """Flat clouds of stacked bars with round ends, like the clouds on old scrolls."""
    bars=[[(0,34,190,22),(38,12,120,24),(70,-8,58,24),(120,34,110,22)],[(0,20,150,20),(44,0,130,22),(90,-18,60,20)],[(0,0,120,18),(50,16,130,18)]][k]
    return f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})" fill="var(--s-cloud)" opacity="{o}">'+''.join(f'<rect x="{a}" y="{b}" width="{c}" height="{d}" rx="{d/2}"/>' for a,b,c,d in bars)+'</g>'
def pine(x,y,s,flip=1):
    """A Chinese pine: a leaning trunk and flat pads of needles."""
    pads=[(-6,-150,64,24),(46,-118,58,20),(-52,-104,60,21),(22,-82,52,17)]
    g=f'<g transform="translate({f(x)} {f(y)}) scale({f(s*flip)} {f(s)})"><path d="M-7 0C-4-40-22-62-10-96C-6-116-8-130-4-146L4-146C4-128 6-116 2-94C-6-62 10-40 9 0Z" fill="var(--s-trunk)"/><path d="M-10-84C-26-90-40-94-52-100M2-96C18-104 34-108 46-112M2-60C8-70 14-74 22-78" stroke="var(--s-trunk)" stroke-width="5" fill="none" stroke-linecap="round"/>'
    for a,b,w,h in pads:
        g+=f'<path d="{P("M",a-w,b+h*.55,"C",a-w*1.04,b-h*.1,a-w*.6,b-h*.35,a-w*.42,b-h*.28,"C",a-w*.3,b-h*.95,a+w*.3,b-h*.95,a+w*.38,b-h*.3,"C",a+w*.66,b-h*.4,a+w*1.04,b-h*.05,a+w,b+h*.55,"C",a+w*.5,b+h*.75,a-w*.5,b+h*.75,a-w,b+h*.55,"Z")}" fill="var(--s-pine)"/>'
        g+=f'<path d="{P("M",a-w*.8,b+h*.1,"C",a-w*.6,b-h*.25,a-w*.42,b-h*.2,a-w*.34,b-h*.18,"C",a-w*.24,b-h*.75,a+w*.22,b-h*.75,a+w*.3,b-h*.2,"C",a+w*.1,b+h*.1,a-w*.5,b+h*.15,a-w*.8,b+h*.1,"Z")}" fill="var(--s-pine-lit)"/>'
    return g+'</g>'
def tree(x,y,s,c,lit):
    """A tall round-topped tree with its branches showing."""
    return f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})"><ellipse cx="0" cy="2" rx="34" ry="6" fill="var(--s-shade)"/><path d="M0-150C38-150 44-86 42-58C40-30 24-22 0-22C-24-22-40-30-42-58C-44-86-38-150 0-150Z" fill="{c}"/><path d="M-4-143C-32-138-36-86-34-60C-33-44-26-36-16-32C-24-70-22-118-4-143Z" fill="{lit}"/><path d="M0 2V-112M0-58L16-76M0-42L-17-60M0-82L-11-94" stroke="var(--s-trunk)" stroke-width="4.5" stroke-linecap="round" fill="none"/></g>'
def bush(x,y,s,k=0):
    a='<path d="M-60 0C-72-20-54-36-40-32C-38-56-6-62 4-44C20-60 46-46 42-28C60-30 70-12 60 0Z" fill="var(--s-bush)"/><path d="M-34 0C-42-14-28-26-16-22C-10-38 14-36 16-20C30-24 38-10 32 0Z" fill="var(--s-bush-lit)"/>'
    b='<path d="M0 0C-26-16-34-40-28-58C-12-46-4-26 0 0ZM0 0C-8-30 0-58 14-72C22-50 16-22 0 0ZM0 0C10-26 28-40 46-42C42-22 24-6 0 0Z" fill="var(--s-bush)"/><path d="M0 0C-24-4-42-14-50-30C-30-32-12-20 0 0ZM0 0C4-20 14-34 26-54C32-34 22-12 0 0Z" fill="var(--s-bush-lit)"/>'
    return f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})">{a if k==0 else b}</g>'
def pavilion(x,y,s,floors=2):
    g=f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})">'
    g+='<path d="M-78 0H78L70-14H-70Z" fill="var(--s-stone)"/><path d="M-78 0H78L76-5H-76Z" fill="var(--s-stone-dim)"/>'
    b=-14
    for i in range(floors):
        k=1-.2*i; w=54*k; h=46 if i==0 else 32
        g+=f'<rect x="{f(-w)}" y="{f(b-h)}" width="{f(2*w)}" height="{h}" fill="var(--s-wall)"/><rect x="{f(w*.2)}" y="{f(b-h)}" width="{f(w*.8)}" height="{h}" fill="var(--s-wall-dim)"/>'
        if i==0: g+=f'<path d="M-15 {b}V{b-22}C-15 {b-36} 15 {b-36} 15 {b-22}V{b}Z" fill="var(--s-door)"/>'
        else: g+=''.join(f'<rect x="{f(a*k-7)}" y="{f(b-h+8)}" width="14" height="15" rx="2" fill="var(--s-window)"/>' for a in(-28,0,28))
        for a in(-1,-.5,.5,1): g+=f'<rect x="{f(a*w-3)}" y="{f(b-h)}" width="6" height="{h}" fill="var(--s-red)"/>'
        t=b-h; W=w+30*k; H=30*k+4
        g+=f'<path d="{P("M",-W-8,t-7,"C",-W*.8,t+1,-W*.7,t+3,-W*.6,t+3,"L",W*.6,t+3,"C",W*.7,t+3,W*.8,t+1,W+8,t-7,"C",W*.72,t-8,w*.75,t-H*.7,w*.62,t-H,"L",-w*.62,t-H,"C",-w*.75,t-H*.7,-W*.72,t-8,-W-8,t-7,"Z")}" fill="var(--s-roof)"/>'
        g+=f'<path d="{P("M",-W-8,t-7,"C",-W*.8,t+1,-W*.7,t+3,-W*.6,t+3,"L",W*.6,t+3,"C",W*.7,t+3,W*.8,t+1,W+8,t-7,"C",W*.78,t-4,W*.68,t-3,W*.56,t-3,"L",-W*.56,t-3,"C",-W*.68,t-3,-W*.78,t-4,-W-8,t-7,"Z")}" fill="var(--s-roof-dim)"/>'
        g+=''.join(f'<path d="M{f(a*w*.5)} {f(t-H+2)}L{f(a*w*.8)} {f(t-4)}" stroke="var(--s-roof-dim)" stroke-width="2.4"/>' for a in(-1,-.5,0,.5,1))
        b=t-H
    g+=f'<path d="M-7 {f(b)}C-7 {f(b-10)} 7 {f(b-10)} 7 {f(b)}ZM-1.6 {f(b-7)}V{f(b-20)}H1.6V{f(b-7)}Z" fill="var(--s-gold)"/>'
    return g+'</g>'
def boat(x,y,s,flip=1):
    return f'<g transform="translate({f(x)} {f(y)}) scale({f(s*flip)} {f(s)})"><ellipse cx="0" cy="13" rx="66" ry="5" fill="var(--s-water-dim)"/><path d="M-60-4C-40 2 40 2 62-10C54 10 40 13 28 13H-34C-46 13-56 6-60-4Z" fill="var(--s-trunk)"/><path d="M-4-6V-96" stroke="var(--s-trunk)" stroke-width="4"/><path d="M0-94C26-86 44-58 48-16C30-20 14-20 0-16Z" fill="var(--s-red)"/><path d="M0-68C18-66 32-60 39-52M0-43C18-42 34-40 45-34" stroke="var(--s-roof-dim)" stroke-width="2.6" fill="none"/><path d="M-9-84C-28-66-36-42-38-16C-26-19-16-19-9-17Z" fill="var(--s-sail)"/></g>'
def birds(x,y,s):
    return f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})" fill="none" stroke="var(--s-bird)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">'+''.join(f'<path d="M{a-14} {b-7}Q{a-5} {b-9} {a} {b}Q{a+6} {b-10} {a+15} {b-9}"/>' for a,b in((0,0),(44,-22),(84,6)))+'</g>'
def ripple(x,y,w): return f'<path d="M{f(x)} {f(y)}q{f(w/8)} -7 {f(w/4)} 0t{f(w/4)} 0t{f(w/4)} 0t{f(w/4)} 0" fill="none" stroke="var(--s-ripple)" stroke-width="4" stroke-linecap="round"/>'

def bamboo(x,y,s):
    """Soft stems with pale joints and a few long, drooping leaves near the top."""
    g=f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})">'
    for a,h,l,c in((22,122,10,'bam-far'),(-18,146,-7,'bam-far'),(3,182,4,'bam')):
        g+=f'<path d="M{a} 0Q{a} {-h*.55} {a+l} {-h}" stroke="var(--s-{c})" stroke-width="8" stroke-linecap="round" fill="none"/>'
        g+=''.join(f'<path d="M{f(a+l*k*k-3.4)} {f(-h*k)}h6.8" stroke="var(--s-bam-lit)" stroke-width="2.6" stroke-linecap="round"/>' for k in(.22,.44,.66))
        X,Y=a+l,-h
        for dx,dy,w in((34,12,9),(-32,14,9),(24,-14,8),(-20,-16,8)):
            for k in((0,.0),(.26,.8)) if dy>0 else((0,0),):
                x0,y0=X-l*k[0],Y+h*k[0]; q=1 if dx>0 else -1
                g+=f'<path d="{P("M",x0,y0,"C",x0+dx*.3,y0+dy*.1-w,x0+dx*.8,y0+dy*.5-w*.6,x0+dx,y0+dy,"C",x0+dx*.7,y0+dy*.9+w*.2,x0+dx*.3,y0+dy*.6+w*.2,x0,y0,"Z")}" fill="var(--s-{"bam-leaf" if q>0 else c})"/>'
    return g+'</g>'
def house(x,y,s,w=1):
    """A white-walled river house with a stepped gable and a dark roof."""
    W=50*w
    g=f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})"><path d="{P("M",-W,0,"V",-44,"H",W,"V",0,"Z")}" fill="var(--s-wall)"/><path d="{P("M",W*.35,0,"V",-44,"H",W,"V",0,"Z")}" fill="var(--s-wall-dim)"/>'
    g+=f'<path d="{P("M",-W-10,-42,"L",-W+8,-68,"H",W-8,"L",W+10,-42,"Z")}" fill="var(--s-tile)"/><path d="{P("M",-W-10,-42,"H",W+10,"l",-4,-6,"H",-W-6,"Z")}" fill="var(--s-tile-dim)"/>'
    g+=f'<path d="{P("M",-W-4,0,"V",-62,"h",7,"v",-10,"h",9,"v",10,"h",7,"V",0,"Z")}" fill="var(--s-wall)"/><path d="{P("M",-W-6,-62,"h",11,"v",-10,"h",7,"v",10,"h",9,"v",-5,"h",-6,"v",-10,"h",-13,"v",10,"h",-8,"Z")}" fill="var(--s-tile-dim)"/>'
    g+=f'<path d="M-10 0V-26H10V0Z" fill="var(--s-door)"/><rect x="{f(W*.52)}" y="-32" width="13" height="13" fill="var(--s-window)"/><rect x="{f(-W*.62)}" y="-32" width="13" height="13" fill="var(--s-window)"/>'
    return g+f'<circle cx="16" cy="-33" r="5" fill="var(--s-red)"/><circle cx="-16" cy="-33" r="5" fill="var(--s-red)"/></g>'
def bridge(x,y,s):
    """A three-arch stone bridge, with its reflection line."""
    return f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})"><path d="M-190 0C-120-20-70-70 0-70C70-70 120-20 190 0L190 16H128C126-12 84-12 82 16H44C42-36-42-36-44 16H-82C-84-12-126-12-128 16H-190Z" fill="var(--s-stone)"/><path d="M-190 0C-120-20-70-70 0-70C70-70 120-20 190 0V-9C120-30 70-80 0-80C-70-80-120-30-190-9Z" fill="var(--s-stone-dim)"/><path d="M-190 18H190" stroke="var(--s-water-dim)" stroke-width="6" stroke-linecap="round"/></g>'
def cherry(x,y,s): return tree(x,y,s,'var(--s-blossom)','var(--s-blossom-lit)')
def maple(x,y,s): return tree(x,y,s,'var(--s-maple)','var(--s-maple-lit)')
def ginkgo(x,y,s): return tree(x,y,s,'var(--s-gold2)','var(--s-gold2-lit)')

def grad(i,a,b): return f'<linearGradient id="{i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--s-{a})"/><stop offset="1" stop-color="var(--s-{b})"/></linearGradient>'
u=lambda i:f'url(#{i})'
DEFS='<defs>'+''.join([grad('a','far','haze'),grad('b','mid','haze2'),grad('c','near','near2'),grad('d','hill','hill2'),grad('e','front','front2'),grad('w','water','water2')])+'</defs>'

def river():
    """The homepage view, 1600 by 860: pagoda on the left bank, trees on the right, boats between.
    It ends in open water, which the page's mist thins out to nothing."""
    o=[DEFS]
    # the left third stays clear: headlines stand there
    o+=[cloud(-150,250,1.1,.85,1),cloud(840,60,.7,.8,1),cloud(1330,130,1.15,.95,0),cloud(1120,262,.7,.8,2),cloud(700,330,.55,.6,2)]
    o+=[birds(880,270,.9),birds(1210,330,.7)]
    # far, middle, near peaks
    B=600
    o+=[karst(x,B,w,h,l,u('a')) for x,w,h,l in((60,230,250,6),(215,170,175,-6),(360,210,150,4),(520,190,120,0),(700,220,150,-8),(850,170,235,4),(985,220,300,10),(1150,190,225,-6),(1320,230,320,8),(1490,210,260,-4),(1610,200,310,0))]
    o+=[f'<rect x="0" y="545" width="1600" height="70" fill="var(--s-mist)" opacity=".55"/>']
    o+=[karst(x,B+22,w,h,l,u('b'),'var(--s-mid-lit)') for x,w,h,l in((-10,240,235,10),(140,170,140,0),(920,170,165,-4),(1080,230,235,8),(1255,170,150,0),(1420,240,290,-8),(1585,200,215,6))]
    # river
    o+=[f'<path d="M0 590H1600V860H0Z" fill="{u("w")}"/>',ripple(560,628,90),ripple(760,652,120),ripple(330,640,70),ripple(1010,634,80)]
    o+=[boat(690,622,.62),boat(470,608,.36,-1)]
    # near banks
    o+=[f'<path d="M0 560C90 520 210 540 300 586C350 610 420 616 470 640C380 660 300 676 0 690Z" fill="{u("d")}"/>']
    o+=[pavilion(196,560,.92,3),pine(66,556,.95),tree(322,600,.56,'var(--s-maple)','var(--s-maple-lit)'),bush(120,566,.5),bush(268,582,.45,1)]
    o+=[f'<path d="M1600 520C1500 500 1390 530 1300 572C1230 604 1130 612 1060 640C1160 668 1320 680 1600 690Z" fill="{u("d")}"/>']
    o+=[tree(1536,524,.95,'var(--s-maple)','var(--s-maple-lit)'),tree(1462,540,.78,'var(--s-blossom)','var(--s-blossom-lit)'),tree(1392,560,.62,'var(--s-gold2)','var(--s-gold2-lit)'),pine(1290,586,.72,-1),bush(1500,540,.6),bush(1345,580,.5,1),bush(1210,612,.45)]
    o+=[ripple(120,742,110),ripple(560,716,120),ripple(1180,726,130),ripple(820,770,90)]
    return 1600,860,''.join(o)

def strip(shore=False):
    """The long view, 3200 wide, drawn small: peaks behind a town, a bridge and tea hills.
    It ends in open water for the mist, or in a near shore the footer goes on from."""
    o=[DEFS]; B=300; H=420 if shore else 540
    o+=[cloud(120,60,.8,.9,0),cloud(620,26,.6,.7,1),cloud(1080,76,.85,.9,0),cloud(1560,30,.6,.75,2),cloud(1980,70,.8,.9,1),cloud(2420,24,.7,.8,0),cloud(2860,74,.85,.9,2)]
    o+=[birds(900,60,.8),birds(2260,96,.7),birds(420,110,.6)]
    far=[(60,170,150,4),(170,140,205,6),(300,170,130,0),(470,160,170,-6),(590,190,215,4),(760,170,120,0),(930,150,190,6),(1060,170,150,-4),(1230,200,220,8),(1400,150,140,0),(1540,160,180,-6),(1700,190,120,0),(1850,150,205,6),(1980,180,150,0),(2140,200,225,-8),(2300,160,140,0),(2470,160,190,6),(2620,190,150,-4),(2790,180,230,8),(2950,160,140,0),(3090,190,200,-6)]
    o+=[karst(x,B,w,h,l,u('a')) for x,w,h,l in far]
    o+=[f'<rect y="{B-34}" width="3200" height="50" fill="var(--s-mist)" opacity=".5"/>']
    mid=[(20,160,150,6),(130,120,90,0),(400,150,140,-4),(520,120,85,0),(840,170,150,6),(1150,130,95,0),(1320,170,160,-6),(1620,150,100,0),(1760,160,150,6),(2060,150,110,0),(2220,170,155,-6),(2390,120,85,0),(2560,170,140,6),(2880,170,160,-4),(3010,130,90,0),(3180,170,150,4)]
    o+=[karst(x,B+12,w,h,l,u('b'),'var(--s-mid-lit)') for x,w,h,l in mid]
    o+=[f'<path d="M0 292H3200V{H}H0Z" fill="{u("w")}"/>']
    o+=[ripple(x,y,w) for x,y,w in((760,318,70),(900,340,100),(1180,322,80),(1420,336,90),(2020,320,70),(2230,340,110),(2380,318,70))]
    o+=[boat(860,330,.5),boat(1210,320,.36,-1),boat(2140,326,.46)]
    # left bank: pagoda and pines
    o+=[f'<path d="M0 270C140 236 330 240 470 276C560 298 640 304 720 326C560 350 300 366 0 372Z" fill="{u("d")}"/>']
    o+=[pine(74,266,.66),pavilion(200,262,.66,3),cherry(300,262,.62),cherry(352,270,.48),bush(140,268,.42),bush(262,274,.36,1),ginkgo(424,282,.5),bush(480,290,.4),bamboo(560,306,.42),bush(610,312,.34,1)]
    # the island town, reached by the bridge
    o+=[f'<path d="M1330 330C1370 306 1410 304 1446 312C1470 318 1480 326 1490 334Z" fill="{u("d")}"/>',bush(1392,316,.34),bridge(1550,318,.62),f'<path d="M1610 318C1660 284 1790 272 1880 292C1930 304 1960 314 1990 324C1880 344 1740 344 1610 318Z" fill="{u("d")}"/>']
    o+=[house(1706,302,.62),house(1790,294,.72,1.15),house(1874,304,.56,.9),maple(1660,310,.42),ginkgo(1926,316,.46),bush(1750,304,.3),bush(1836,302,.3)]
    # right bank: maples, a pavilion, blossom
    o+=[f'<path d="M3200 262C3040 236 2860 238 2730 272C2640 296 2560 300 2470 326C2660 354 2900 366 3200 372Z" fill="{u("d")}"/>']
    o+=[bamboo(2570,310,.4),bush(2620,306,.36),maple(2690,290,.55),ginkgo(2750,276,.6),pavilion(2850,264,.6,2),cherry(2940,262,.62),maple(3000,262,.5),pine(3110,268,.7,-1),bush(2800,272,.36,1),bush(3050,268,.42)]
    if not shore:
        o+=[ripple(x,y,w) for x,y,w in((180,410,110),(700,392,90),(1120,404,120),(1700,398,110),(2240,408,100),(2760,404,120),(1420,440,90),(2480,446,100),(420,450,100))]
        return 3200,H,''.join(o)
    # the near shore
    o+=[f'<path d="M0 352C300 318 520 350 860 366C1240 384 1500 348 1860 356C2240 366 2500 384 2760 360C2960 342 3100 340 3200 348V420H0Z" fill="{u("e")}"/>']
    o+=['<path d="M0 352C300 318 520 350 860 366C660 366 300 344 0 372ZM3200 348C3100 340 2960 342 2760 360C2920 356 3080 354 3200 364Z" fill="var(--s-front-lit)" opacity=".7"/>']
    o+=[bush(40,360,.6),bush(110,356,.5,1),cherry(690,366,.52),bush(740,368,.45),bush(1010,378,.45,1),bush(1480,366,.5),ginkgo(1040,380,.5),bush(1980,366,.45,1),maple(2300,374,.52),bush(2350,376,.46),bush(2700,372,.5,1),bush(3130,356,.6),bush(330,350,.42)]
    for x in range(170,3200,97):
        c=R.choice(['--s-gold','--s-cloud','--s-blossom']); o.append(f'<circle cx="{x}" cy="{386+R.randint(-6,12)}" r="3.6" fill="var({c})"/>')
    return 3200,H,''.join(o)

def menu():
    """The head of a card's menu, 720 by 340: the logo stands on the sky at the top left, the
    button to close at the top right. The foot is open water, faded out by the card."""
    o=[DEFS]; B=246
    o+=[cloud(438,52,.44,.9,1),cloud(-40,140,.42,.7,2),birds(250,150,.46)]
    o+=[karst(x,B,w,h,l,u('a')) for x,w,h,l in((40,150,88,4),(150,140,118,-4),(268,150,92,4),(396,170,148,-6),(700,170,150,6))]
    o+=[f'<rect y="{B-30}" width="720" height="44" fill="var(--s-mist)" opacity=".5"/>']
    o+=[karst(x,B+8,w,h,l,u('b'),'var(--s-mid-lit)') for x,w,h,l in((-6,120,70,4),(86,110,52,0),(330,140,92,-6),(452,130,70,4),(660,160,120,-4))]
    o+=[f'<path d="M0 240H720V340H0Z" fill="{u("w")}"/>',ripple(44,276,70),ripple(250,268,58),ripple(150,304,84),ripple(360,310,76)]
    o+=[boat(196,268,.44),boat(300,254,.24,-1)]
    o+=[f'<path d="M720 214C650 204 560 212 500 232C450 248 410 252 372 268C450 290 590 300 720 304Z" fill="{u("d")}"/>']
    o+=[pine(690,222,.52,-1),pavilion(590,222,.56,3),cherry(510,240,.42),ginkgo(464,252,.32),cherry(652,226,.36),bush(546,232,.3),bush(630,230,.3,1),bush(430,262,.26)]
    return 720,340,''.join(o)

DAY={'bam':'#6fbf86','bam-far':'#8ccf9a','bam-lit':'#c9ecc6','bam-leaf':'#7fcb92','sky1':'#93d5f7','sky2':'#e6f7fc','cloud':'#ffffff','sun':'#ffd45e','halo':'#fff3c9','bird':'#4f93bb','far':'#a3d6ee','haze':'#d9f0f8','mist':'#eefafd','mid':'#6fc3cb','haze2':'#bfe8e4','mid-lit':'#93d6d8','near':'#4fb59a','near2':'#8ed4a8','water':'#7fcdeb','water2':'#4fb4df','water-dim':'#5db3d6','ripple':'#dff5fd','hill':'#8fd27b','hill2':'#5fb868','front':'#6cc36a','front2':'#3f9f5c','front-lit':'#a4dd7d','trunk':'#7a4a35','pine':'#1f7a5a','pine-lit':'#3a9c6d','bush':'#2f9558','bush-lit':'#83cf62','shade':'#4aa55f','maple':'#ee7b45','maple-lit':'#f79a5c','gold2':'#f4b73f','gold2-lit':'#fbd06c','blossom':'#f394ae','blossom-lit':'#fbb8c8','roof':'#d4513d','roof-dim':'#a93a2d','red':'#cf4a38','tile':'#53687a','tile-dim':'#3d4f60','wall':'#fff6e3','wall-dim':'#f1dfbf','door':'#7c3427','window':'#8a4434','stone':'#e9e4d8','stone-dim':'#c9c1b0','gold':'#f6c344','sail':'#fff4dc'}
NIGHT={'bam':'#2f6a50','bam-far':'#28594a','bam-lit':'#4a8a6c','bam-leaf':'#357458','sky1':'#0e1b36','sky2':'#2b4a6b','cloud':'#3b5a7d','sun':'#fbeec2','halo':'#2b456b','bird':'#7f9fc0','far':'#2c4c6e','haze':'#35597b','mist':'#3c6080','mid':'#234a5e','haze2':'#2f6070','mid-lit':'#2c586b','near':'#1f5a52','near2':'#2f7260','water':'#234f73','water2':'#1a3c5e','water-dim':'#173654','ripple':'#4b7da3','hill':'#2f6b4c','hill2':'#235640','front':'#265b41','front2':'#173d30','front-lit':'#357452','trunk':'#4a3029','pine':'#164838','pine-lit':'#216049','bush':'#1b513a','bush-lit':'#2f7549','shade':'#1c4a38','maple':'#a4532f','maple-lit':'#bf6a3d','gold2':'#a87a28','gold2-lit':'#c4943c','blossom':'#a85f7a','blossom-lit':'#c27b94','roof':'#96382c','roof-dim':'#6f2820','red':'#96382c','tile':'#22303f','tile-dim':'#182431','wall':'#d8c49c','wall-dim':'#b8a37c','door':'#4d2119','window':'#ffd66b','stone':'#8d8a82','stone-dim':'#6f6c65','gold':'#e8b63c','sail':'#d9ceb4'}
SUNSET={**DAY,'cloud':'#fff1e2','sun':'#fff0b0','halo':'#ffd98f','bird':'#a5566c','far':'#f7b7a6','haze':'#ffe0c4','mist':'#ffeeda','mid':'#dd98a8','haze2':'#f9c9b2','mid-lit':'#e9adb6','near':'#8a5a8c','water':'#fbcbaa','water2':'#f3b9b4','water-dim':'#d99a9f','ripple':'#ffe7cb','hill':'#7fae7a','hill2':'#4f8a72','front':'#4d8f70','front2':'#2f6d62','front-lit':'#93b87a','bush':'#2f7a5c','bush-lit':'#7cad62','shade':'#3f7a64'}
SPRING={**DAY,'far':'#c3c9f0','haze':'#eadff5','mist':'#fdeef5','mid':'#9fb6e6','haze2':'#d9d3f2','mid-lit':'#b9cbf0','bird':'#8a86c4','water':'#a5d9f2','water2':'#7dbde6','water-dim':'#79b4dc','maple':'#f394ae','maple-lit':'#fbb8c8','gold2':'#f7a9bf','gold2-lit':'#fdcad6','hill':'#a9dc88','hill2':'#74c07c','front':'#85cc78','front2':'#54a86d','front-lit':'#bbe58d'}
AUTUMN={**DAY,'far':'#a9d8ee','haze':'#dcf1f6','mist':'#f3fbfd','mid':'#74c0cc','haze2':'#c9ebea','mid-lit':'#97d5da','hill':'#b4de85','hill2':'#79c477','front':'#84cb78','front2':'#54a86a','front-lit':'#c8e78e','bush':'#ec7f45','bush-lit':'#f9a765','shade':'#5cad66','blossom':'#e4604c','blossom-lit':'#f58a63'}
DUSK={**DAY,'cloud':'#ffffff','bird':'#6f66b8','far':'#b9b2ee','haze':'#e6d5f5','mist':'#f6e6f8','mid':'#8f8bd8','haze2':'#cdbdec','mid-lit':'#a7a3e4','near':'#6f6cc0','water':'#a9b6f2','water2':'#8590dc','water-dim':'#7c86d2','ripple':'#e3e6fd','hill':'#6fb7a2','hill2':'#4a9793','front':'#4f9f96','front2':'#357a83','front-lit':'#86c9a6','bush':'#2f7f7c','bush-lit':'#6dbb94','shade':'#3f8a88','blossom':'#e78fc0','blossom-lit':'#f5b3d5'}
JADE={**DAY,'bird':'#3f9a86','far':'#a4dfce','haze':'#ddf5e4','mist':'#f0fbee','mid':'#5dbfa6','haze2':'#b9e8cc','mid-lit':'#84d2ba','near':'#3a9f85','water':'#86dccb','water2':'#46b7ab','water-dim':'#43a99e','ripple':'#e2faf2','hill':'#9fd672','hill2':'#5fb56c','front':'#57b377','front2':'#2a8464','front-lit':'#a7da78'}
MOODS={'day':DAY,'jade':JADE,'sunset':SUNSET,'spring':SPRING,'autumn':AUTUMN,'dusk':DUSK,'night':NIGHT}
SHAPES={'river':(river,('day','sunset','night')),'strip':(strip,tuple(MOODS)),'shore':(lambda:strip(True),('dusk','night'))}

def mix(a,b,t):
    """The colour a share `t` of the way from a to b."""
    x,y=[[int(c[i:i+2],16) for i in(1,3,5)] for c in(a,b)]
    return '#'+''.join(f'{round(p+(q-p)*t):02x}' for p,q in zip(x,y))

def level(n):
    """One HSK level's picture, 400 by 190: the next stop on the river, from a boat to the summit.
    The left third stays open for the level's number."""
    bg={1:'#58cfae',2:'#4bb0ee',3:'#a48cee',4:'#fbb13f',5:'#f0766a',6:'#ee82b4',7:'#22396b'}[n]
    dark=mix(bg,'#123048',.42); far=mix(bg,'#ffffff',.2); mid=mix(bg,'#123048',.14); lit=mix(bg,'#ffffff',.1); land=mix(bg,'#123048',.3)
    o=[f'<rect width="400" height="190" fill="{bg}"/><circle cx="278" cy="120" r="104" fill="{mix(bg,"#ffffff",.16)}"/>']
    o+=[f'<g transform="translate({x} {y}) scale({k})" fill="#fff" opacity="{.5 if n<7 else .2}"><rect width="70" height="9" rx="4.5"/><rect x="16" y="-10" width="38" height="9" rx="4.5"/><rect x="-18" y="10" width="54" height="9" rx="4.5"/></g>' for x,y,k in((150,52,.7),(330,44,.75))]
    peaks=lambda c,l,rows:[karst(x,165,w,h,0,c,l) for x,w,h in rows]
    o+=peaks(far,'',((20,110,86),(110,90,62),(196,110,104),(372,120,96)))
    water=f'<rect y="150" width="400" height="40" fill="{mix(bg,"#1f6fb0",.42)}"/>'
    wave=lambda x,y,w:f'<path d="M{x} {y}q{w/8} -4 {w/4} 0t{w/4} 0t{w/4} 0t{w/4} 0" fill="none" stroke="#fff" opacity=".6" stroke-width="2.6" stroke-linecap="round"/>'
    bank=f'<path d="M0 172C80 158 150 160 220 168C290 176 350 166 400 156V190H0Z" fill="{land}"/>'
    hill=f'<path d="M130 172C190 140 260 134 320 142C360 148 385 152 400 156V190H130Z" fill="{mix(bg,"#2f8f5a",.55)}"/>'
    if n==1: o+=peaks(mid,lit,((160,80,50),(360,90,66)))+[water,wave(40,172,60),wave(170,166,44),wave(330,176,50),boat(276,152,1.12)]
    if n==2: o+=peaks(mid,lit,((190,80,60),(350,90,70)))+[water,wave(60,174,56),wave(250,180,60),bridge(274,154,.62),boat(150,166,.36),bush(388,162,.4)]
    if n==3: o+=peaks(mid,lit,((180,80,64),(376,80,70)))+[hill,house(212,158,.72),house(276,150,.95,1.15),house(344,157,.72,.9),ginkgo(172,166,.42),maple(388,164,.44),bank]
    if n==4: o+=peaks(mid,lit,((196,90,76),(330,96,60)))+[hill,bamboo(226,162,.62),bamboo(284,156,.78),bamboo(346,160,.66),bush(250,162,.4),bush(306,160,.36,1),bank]
    if n==5: o+=peaks(mid,lit,((186,90,70),(380,90,80)))+[hill,pavilion(276,152,.74,2),pine(196,164,.6),ginkgo(350,157,.52),bush(222,162,.36),bank]
    if n==6: o+=peaks(mid,lit,((190,90,66),(372,90,70)))+[hill,pavilion(276,154,.55,4),cherry(206,162,.56),cherry(346,158,.6),cherry(380,164,.44),bush(232,164,.36),bank]
    if n==7:
        o+=[f'<circle cx="{x}" cy="{y}" r="{r}" fill="#ffe9a8"/>' for x,y,r in((30,28,1.8),(92,46,1.4),(140,22,1.6),(212,34,1.8),(366,86,1.5),(388,24,1.8),(60,84,1.3),(178,78,1.4))]
        o+=['<circle cx="344" cy="42" r="19" fill="#ffd97a"/>',karst(196,190,110,82,0,mid,lit),karst(372,190,110,96,0,mid,lit),karst(282,196,150,122,0,mix(bg,'#4bb0ee',.42),mix(bg,'#8fd3f2',.5)),pavilion(278,82,.5,2),pine(244,112,.34),
            cloud(176,132,.7,.95,0).replace('var(--s-cloud)','#dbe8fb'),cloud(300,146,.62,.95,1).replace('var(--s-cloud)','#dbe8fb')]
    return 400,190,''.join(o)

if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    for shape,(draw,moods) in SHAPES.items():
        w,h,art=draw()
        for mood in moods:
            c=MOODS[mood]
            s=re.sub(r'var\(--s-([a-z0-9-]+)\)',lambda m:c[m[1]],art)
            p=OUT/f'{shape}-{mood}.svg'
            p.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{s}</svg>\n')
            print(p.name,round(p.stat().st_size/1024),'KB')
    w,h,art=menu()
    for mood in ('day','night'):
        c=MOODS[mood]
        s=re.sub(r'var\(--s-([a-z0-9-]+)\)',lambda m:c[m[1]],art)
        (DECK/f'_xiehanzi-art-{mood}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{s}</svg>\n')
    for n in range(1,8):
        w,h,art=level(n)
        s=re.sub(r'var\(--s-([a-z0-9-]+)\)',lambda m:DAY[m[1]],art)
        (OUT/f'level-{n}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{s}</svg>\n')
