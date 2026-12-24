import json,math
from shapely.geometry import shape,Polygon,LineString,box,Point,MultiPolygon
from shapely.ops import unary_union,split
from shapely import segmentize
raw={k:shape(v).buffer(0) for k,v in json.load(open('raw.json')).items()}
W,S,E,N=2,49.2,46,64.5
clip=box(W,S,E,N)
g={k:v.intersection(clip) for k,v in raw.items()}
# --- 1918-20 stylised attribution ---
abrene=Polygon([(27.30,57.54),(27.52,57.53),(27.66,57.44),(27.88,57.36),(27.95,57.27),(28.08,57.21),(28.10,57.10),(28.22,57.02),(28.19,56.93),(28.24,56.84),(27.6,56.6),(27.3,57.0)])
latvia=g['Latvia'].union(abrene.intersection(g['Russia'])).buffer(0.004).buffer(-0.004)
latvia=max(latvia.geoms,key=lambda p:p.area) if latvia.geom_type=='MultiPolygon' else latvia
kal=g['Russia'].intersection(box(19,54,23,55.4))
memel=g['Lithuania'].intersection(Polygon([(20.8,55.2),(20.9,55.89),(21.07,55.88),(21.22,55.90),(21.30,55.79),(21.27,55.70),(21.40,55.64),(21.44,55.53),(21.57,55.49),(21.60,55.37),(21.78,55.36),(21.92,55.27),(22.08,55.24),(22.20,55.16),(22.40,55.14),(22.55,55.07),(22.60,54.9),(20.8,54.9)]))
prus=Polygon([(13,55.5),(13,48.8),(15.8,49.2),(17.2,51.6),(17.0,52.8),(17.6,53.25),(18.6,53.05),(19.5,53.15),(19.8,53.24),(20.2,53.33),(20.5,53.38),(20.9,53.43),(21.2,53.50),(21.6,53.50),(21.85,53.60),(22.15,53.60),(22.45,53.78),(22.62,53.95),(22.80,54.05),(22.70,54.22),(22.75,54.4),(20,54.6),(18,55.2)])
germany=unary_union([g['Germany'],kal,memel,g['Poland'].intersection(prus)]).buffer(0.01).buffer(-0.01)
bel_w=Polygon([(23,49),(23,56.2),(27.6,56.2),(27.78,55.78),(27.95,55.62),(27.88,55.45),(28.05,55.3),(27.9,55.14),(27.98,54.98),(27.74,54.88),(27.72,54.7),(27.5,54.6),(27.52,54.42),(27.28,54.33),(27.3,54.12),(27.1,53.98),(27.16,53.75),(26.95,53.6),(27.02,53.35),(26.85,53.2),(27.1,51.5),(26.2,49)])
poland=unary_union([g['Poland'].difference(prus),g['Belarus'].intersection(bel_w),g.get('Ukraine',Polygon()).intersection(bel_w)]).buffer(0.01).buffer(-0.01)
russia=unary_union([g['Russia'].difference(box(19,54,23,55.4)).difference(abrene),g['Belarus'].difference(bel_w),g.get('Ukraine',Polygon()).difference(bel_w)]).buffer(0.01).buffer(-0.01).difference(latvia)
lithuania=g['Lithuania'].difference(memel)
lands={'estonia':g['Estonia'],'russia':russia,'lithuania':lithuania,'poland':poland.difference(lithuania).difference(latvia),'germany':germany.difference(lithuania),'sweden':g['Sweden'],'other':unary_union([g[k] for k in ('Denmark','Norway') if k in g and not g[k].is_empty]),'finland':g['Finland'].union(g.get('Åland',g.get('Aland',Polygon())))}
# --- regions ---
daug=[(23.7,57.3),(24.02,57.06),(24.10,56.95),(24.35,56.86),(24.6,56.81),(24.81,56.72),(25.05,56.63),(25.25,56.6),(25.5,56.62),(25.75,56.60),(25.87,56.50),(26.0,56.42),(26.18,56.34),(26.28,56.25),(26.35,56.13),(26.45,55.98),(26.53,55.87),(26.75,55.84),(26.95,55.88),(27.17,55.90),(27.4,55.84),(27.62,55.79)]
aiv=[(25.75,56.60),(25.98,56.68),(26.25,56.76),(26.5,56.80),(26.72,56.93),(26.93,57.08),(27.08,57.27),(27.25,57.45),(27.36,57.62)]
riga=Polygon([(23.45,57.3),(23.5,56.93),(23.72,56.80),(24.05,56.75),(24.42,56.77),(24.68,56.86),(24.72,57.02),(24.6,57.17),(24.35,57.32)])
southdaug=Polygon(daug+[(27.62,55.3),(20,55.3),(20,58.2),(23.7,58.2)])
kz=Polygon([(20,58.5),(23.35,58.5),(23.25,57.15),(23.0,56.98),(22.92,56.75),(22.7,56.55),(22.62,56.2),(20,55.8)])
latg=Polygon(aiv+[(29,57.62),(29,55.3),(27.62,55.3),(27.62,55.79)]+list(reversed(daug[9:-1])))
R={}
R['riga']=latvia.intersection(riga)
R['kurzeme']=latvia.intersection(kz).difference(riga)
R['zemgale']=latvia.intersection(southdaug).difference(kz).difference(riga)
R['latgale']=latvia.intersection(latg).difference(southdaug)
rest=latvia.difference(unary_union(list(R.values())))
R['vidzeme']=rest
for k in list(R):
    v=R[k]
    if v.geom_type!='Polygon':
        ps=[p for p in v.geoms if p.geom_type=='Polygon']; ps.sort(key=lambda p:-p.area); R[k]=ps[0]
        for p in ps[1:]:
            if p.area>1e-6:
                # give slivers to touching neighbour
                best=max((r for r in R if r!=k),key=lambda r:R[r].buffer(.002).intersection(p.buffer(.002)).area)
                u=R[best].union(p.buffer(.0005)); 
                if u.geom_type=='Polygon': R[best]=u
print({k:(v.geom_type,round(v.area,3)) for k,v in R.items()}, round(latvia.area,3))
# --- projection: local equirect + gentle radial enlargement around Latvia ---
C=(24.75,56.95);k0=math.cos(math.radians(57))
def base(lon,lat): return ((lon-C[0])*k0,-(lat-C[1]))
K,SG=0.42,2.6
def warp(lon,lat):
    x,y=base(lon,lat);r=math.hypot(x,y);m=1+K*math.exp(-(r/SG)**2);return x*m,y*m
VW,VH=1200,880
SC=118
OX,OY=606,440
def px(lon,lat):
    x,y=warp(lon,lat);return (OX+x*SC,OY+y*SC)
view=box(-620,-260,VW+620,VH+260)
def tr(geom,tol,minarea=14):
    geom=segmentize(geom,0.06)
    polys=[geom] if geom.geom_type=='Polygon' else [p for p in getattr(geom,'geoms',[]) if p.geom_type=='Polygon']
    out=[]
    for p in polys:
        q=Polygon([px(*c) for c in p.exterior.coords],[[px(*c) for c in h.coords] for h in p.interiors]).buffer(0)
        q=q.intersection(view)
        for z in ([q] if q.geom_type=='Polygon' else [a for a in getattr(q,'geoms',[]) if a.geom_type=='Polygon']):
            z=z.simplify(tol)
            if z.geom_type=='Polygon' and z.area>minarea: out.append(z)
    return out
def path(polys,holes=60):
    d=''
    for p in polys:
        for ring in [p.exterior]+[h for h in p.interiors if Polygon(h).area>holes]:
            c=[(round(x,1),round(y,1)) for x,y in ring.coords][:-1]
            d+='M'+'L'.join(f'{x:g} {y:g}' for x,y in c)+'Z'
    return d
# regions share borders: simplify via no simplification beyond tiny tolerance
regions={k:path(tr(v,0.35,5)) for k,v in R.items()}
lat_out=path(tr(latvia,0.35,5))
countries={k:path(tr(v,0.8)) for k,v in lands.items()}
river=[px(*c) for c in LineString(daug[1:]).segmentize(0.05).coords]
def line(pts): return 'M'+'L'.join(f'{round(x,1):g} {round(y,1):g}' for x,y in pts)
cities={'Rīga':(24.11,56.95),'Liepāja':(21.02,56.51),'Ventspils':(21.56,57.39),'Jelgava':(23.72,56.65),'Cēsis':(25.27,57.31),'Valka':(26.0,57.77),'Daugavpils':(26.53,55.87),'Rēzekne':(27.33,56.51),
'Tallinn':(24.75,59.44),'Tartu':(26.72,58.38),'Petrograd':(30.31,59.94),'Pskov':(28.33,57.82),'Kaunas':(23.9,54.9),'Vilnius':(25.28,54.69),'Königsberg':(20.51,54.71),'Helsinki':(24.94,60.17),'Stockholm':(18.07,59.33),'Minsk':(27.56,53.9),'Visby':(18.3,57.64),'Šiauliai':(23.32,55.93),'Velikiye Luki':(30.52,56.34),'Białystok':(23.16,53.13)}
cs={k:[round(a,1) for a in px(*v)] for k,v in cities.items()}
cent={}
for k,v in R.items():
    P=max(tr(v,0.35,5),key=lambda p:p.area); c=P.representative_point(); cent[k]=[round(c.x),round(c.y)]
out={'viewBox':[0,0,VW,VH],'note':'Generated from Natural Earth 1:10m (public domain); 1918-20 outer borders are stylised and Latvia is gently enlarged.','countries':countries,'regions':regions,'latvia':lat_out,'daugava':line(river),'cities':cs,'centres':cent}
json.dump(out,open('map.json','w'),ensure_ascii=False,separators=(',',':'))
import os;print(os.path.getsize('map.json'),cent,cs)
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VW} {VH}" width="{VW}"><rect width="100%" height="100%" fill="#1d3b47"/>'
pal={'estonia':'#5a7f95','russia':'#7a3b34','lithuania':'#6e7d4f','poland':'#8a6f4a','germany':'#5f6763','sweden':'#4a6570','finland':'#52707a','other':'#444'}
for k,d in countries.items(): svg+=f'<path d="{d}" fill="{pal[k]}" stroke="#111" stroke-width="1"/>'
for i,(k,d) in enumerate(regions.items()): svg+=f'<path d="{d}" fill="{["#eee","#ddc","#dcd","#cdd","#ddd"][i]}" stroke="#a22" stroke-width="1.4"/><text x="{cent[k][0]}" y="{cent[k][1]}" font-size="16">{k}</text>'
svg+=f'<path d="{line(river)}" fill="none" stroke="#27a" stroke-width="3"/>'
for k,(x,y) in cs.items(): svg+=f'<circle cx="{x}" cy="{y}" r="3"/><text x="{x+5}" y="{y}" font-size="13" fill="#fff">{k}</text>'
open('prev.svg','w').write(svg+'</svg>')
