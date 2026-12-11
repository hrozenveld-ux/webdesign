# Bouwt "Anita NL semi square.ttf" uit het origineel (CC BY-SA 4.0, Gustavo Paz L.).
# Gebruik: python3 anita-nl-bouw.py "<pad>/Anita semi square.ttf" "<pad>/Anita NL semi square.ttf"  (vereist fontTools)
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import RecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
src,dst=sys.argv[1],sys.argv[2]
f=TTFont(src); gs=f.getGlyphSet(); glyf=f['glyf']; hmtx=f['hmtx']; cm=f.getBestCmap()
def contours(name):
    r=RecordingPen(); gs[name].draw(r); out=[]; cur=[]
    for op,args in r.value:
        cur.append((op,args))
        if op in('closePath','endPath'): out.append(cur); cur=[]
    return out
def bbox(cs):
    b=BoundsPen(gs); 
    for c in cs:
        for op,a in c: getattr(b,op)(*a)
    return b.bounds
def draw(cs,pen,t=(1,0,0,1,0,0)):
    tp=TransformPen(pen,t)
    for c in cs:
        for op,a in c: getattr(tp,op)(*a)
xh=bbox(contours('x'))[3] if 'x' in gs else 1000
caph=bbox(contours('H'))[3]
def boven(name,grens): return [c for c in contours(name) if bbox([c])[1]>grens]
def onder(name,grens): return [c for c in contours(name) if bbox([c])[1]<=grens]
def cx(cs): b=bbox(cs); return (b[0]+b[2])/2
# accenten op kleine letters / hoofdletters, gepositioneerd zoals in bestaande glyphs
lc_trema=boven('udieresis',xh); lc_trema_x=cx(onder('udieresis',xh))
uc_trema=boven('Udieresis',caph); uc_trema_x=cx(onder('Udieresis',caph))
lc_acute=boven('eacute',xh); uc_acute=boven('Eacute',caph)
lc_tilde=boven('ntilde',xh); uc_tilde=boven('Ntilde',caph)
def zoals(glyph,ref):  # plaats spacing-accent 'glyph' op hoogte van referentie-accent ref
    cs=contours(glyph); b=bbox(cs); rb=bbox(ref)
    dy=rb[1]-b[1]; dx=(rb[0]+rb[2])/2-(b[0]+b[2])/2
    return [[(op,[(x+dx,y+dy) for (x,y) in a] if op!='closePath' and op!='endPath' else a) for op,a in c] for c in cs], (rb[0]+rb[2])/2
def schuif(cs,dx,dy=0):
    return [[(op,[(x+dx,y+dy) for (x,y) in a] if op not in('closePath','endPath') else a) for op,a in c] for c in cs]
lc_grave,lc_acx=zoals('grave',lc_acute); uc_grave,uc_acx=zoals('grave',uc_acute)
lc_circ,_=zoals('asciicircum',lc_acute); uc_circ,_=zoals('asciicircum',uc_acute)
lc_acute_x=cx(onder('eacute',xh)); uc_acute_x=cx(onder('Eacute',caph))
lc_tilde_x=cx(onder('ntilde',xh)); uc_tilde_x=cx(onder('Ntilde',caph))
nieuw={}
def maak(naam,uni,basis_cs,adv,lsb_from=None):
    pen=TTGlyphPen(gs); draw(basis_cs,pen); g=pen.glyph(); g.recalcBounds(glyf)
    nieuw[naam]=(uni,g,adv)
# dotless i
ib=onder('i',xh) ; maak('dotlessi',0x131,ib,hmtx['i'][0])
gs_extra={'dotlessi':ib}
def basis(n): return gs_extra.get(n) or contours(n)
def comp(base,acc,accx,uni,naam,lc=True):
    b=basis(base); dx=cx(b)-accx
    maak(naam,uni,b+schuif(acc,dx),hmtx[base][0])
for base,lc in [('a',1),('e',1),('dotlessi',1),('o',1),('u',1),('A',0),('E',0),('I',0),('O',0),('U',0)]:
    L=base[0] if base!='dotlessi' else 'i'
    adv=hmtx['i' if base=='dotlessi' else base][0]
    for acc,naam_s,uni_off in [('grave','grave',None),('circ','circumflex',None),('trema','dieresis',None),('acute','acute',None),('tilde','tilde',None)]:
        ch={'grave':'̀','circ':'̂','trema':'̈','acute':'́','tilde':'̃'}[acc]
        import unicodedata
        c=unicodedata.normalize('NFC',L+ch)
        if len(c)!=1 or ord(c) in cm: continue
        if acc=='tilde' and L.lower() not in 'ao': continue
        if lc: A={'grave':(lc_grave,lc_acx),'circ':(lc_circ,lc_acx),'trema':(lc_trema,lc_trema_x),'acute':(lc_acute,lc_acute_x),'tilde':(lc_tilde,lc_tilde_x)}[acc]
        else: A={'grave':(uc_grave,uc_acx),'circ':(uc_circ,uc_acx),'trema':(uc_trema,uc_trema_x),'acute':(uc_acute,uc_acute_x),'tilde':(uc_tilde,uc_tilde_x)}[acc]
        b=basis(base); dx=cx(b)-A[1]
        nm=L+naam_s
        acc_cs=schuif(A[0],dx)
        if acc=='trema' and L in 'iI':
            stip=sorted(acc_cs,key=lambda c:bbox([c])[0]); w=bbox([stip[0]])[2]-bbox([stip[0]])[0]; mid=cx(b)
            acc_cs=schuif([stip[0]],(mid-w*1.1)-cx([stip[0]]))+schuif([stip[1]],(mid+w*1.1)-cx([stip[1]]))
        pen=TTGlyphPen(gs); draw(b+acc_cs,pen); g=pen.glyph()
        nieuw[nm]=(ord(c),g,adv)
# aanhalingstekens uit “ ” (één van de twee helften)
def helft(n,welke):
    cs=sorted(contours(n),key=lambda c:bbox([c])[0]); h=len(cs)//2
    return cs[:h] if welke=='l' else cs[h:]
# ’ = komma omhoog (standaardvorm apostrof), ‘ = komma 180 graden gedraaid
kb=bbox(contours('comma')); kadv=hmtx['comma'][0]; top=caph
for n,uni,rot in [('quoteright',0x2019,False),('quoteleft',0x2018,True)]:
    if rot: t=(-1,0,0,-1,kb[0]+kb[2],top+kb[1]-(kb[3]-kb[1])+ (kb[3]-kb[1]) + kb[3]- (kb[3]-kb[1]) - kb[1] - kb[1] + kb[1])
    pen=TTGlyphPen(gs)
    if not rot: draw(contours('comma'),pen,(1,0,0,1,0,top-kb[3]))
    else: draw(contours('comma'),pen,(-1,0,0,-1,kb[0]+kb[2],top+kb[1]))
    nieuw[n]=(uni,pen.glyph(),kadv)
# streepjes: koppelteken horizontaal opgerekt (alleen breedte, dikte blijft)
hb=bbox(contours('hyphen')); hl=hb[2]-hb[0]; hadv=hmtx['hyphen'][0]; side=hb[0]
for n,uni,lengte in [('endash',0x2013,1024),('emdash',0x2014,2048-2*side)]:
    s=lengte/hl; pen=TTGlyphPen(gs); draw(contours('hyphen'),pen,(s,0,0,1,side-hb[0]*s,0)); nieuw[n]=(uni,pen.glyph(),int(lengte+2*side))
# beletselteken: drie punten
pb=bbox(contours('period')); padv=hmtx['period'][0]
cs=[]; 
for k in range(3): cs+=schuif(contours('period'),k*padv)
pen=TTGlyphPen(gs); draw(cs,pen); nieuw['ellipsis']=(0x2026,pen.glyph(),3*padv)
# toevoegen
order=f.getGlyphOrder()
for n,(uni,g,adv) in nieuw.items():
    if n in order: continue
    order.append(n); glyf[n]=g; g.recalcBounds(glyf); hmtx[n]=(int(adv),int(getattr(g,'xMin',0) or 0))
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap[uni]=n
f.setGlyphOrder(order); glyf.glyphOrder=order
# naam: aangepaste versie, eigen familienaam (verwarring met origineel voorkomen)
nt=f['name']
for r in nt.names:
    s=r.toUnicode()
    if r.nameID in(1,4,16): r.string='Anita NL Semi-square'
    if r.nameID==3: r.string='AnitaNL-SemiSquare-1.0'
    if r.nameID==6: r.string='AnitaNL-SemiSquare'
    if r.nameID==0: r.string=s+' Aangepaste versie (Anita NL, 2026): Nederlandse en West-Europese accenttekens, aanhalingstekens, streepjes en beletselteken toegevoegd, opgebouwd uit bestaande tekens van het origineel. Gedeeld onder dezelfde licentie, CC BY-SA 4.0.'
    if r.nameID==5: r.string='Version 1.0 NL'
f.save(dst)
print(len(nieuw),'tekens toegevoegd:',''.join(chr(u) for u,_,_ in nieuw.values()))
