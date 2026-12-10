"""Karten-Generator für BOOM 2026, 2. Sohle „Abgesoffen“ (Level-Index 2).
Aufruf: python3 tools/boom/sohle2.py ziel.json  → prüft die Rätsel-Reihenfolge und schreibt map/zone/water/pumps.
Wasser-Ebene: . trocken, ~ knietief, e knietief unter Strom, 1/2 tief (Pumpe 1/2 senkt es), 9 tief (bleibt).
Wände: N Pumpenschalter (Gruppe in pumps), O Sicherungskasten, Q Krötentor (Skript), ! Gittertor (Skript, startet offen), + blaue Tür."""
import sys, collections, json
W,H=60,44
M=[['#']*W for _ in range(H)]; Z=[['r']*W for _ in range(H)]; A=[['.']*W for _ in range(H)]
def room(x0,y0,x1,y1,wall,zone,water='.'):
    for y in range(y0-1,y1+2):
        for x in range(x0-1,x1+2):
            if x0<=x<=x1 and y0<=y<=y1: M[y][x]='.'; Z[y][x]=zone; A[y][x]=water
            elif M[y][x]=='#': M[y][x]=wall
def put(x,y,c,z=None,w=None):
    M[y][x]=c
    if z: Z[y][x]=z
    if w: A[y][x]=w
def wat(x0,y0,x1,y1,w):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): A[y][x]=w
pumps=[]
# --- Bremsberg-Wagen (Start) und Füllort (knietief abgesoffen, im Spiel mit Tübbing-Wänden über retex)
room(3,39,5,41,'K','c'); put(4,40,'p'); put(4,38,'D')
room(1,29,14,37,'B','f','~')
for x in (3,11): put(x,28,'P')
# --- Magazin mit Sicherungskasten (trocken, Spinnen)
room(1,19,13,27,'W','m'); put(7,28,'D'); put(7,18,'O')
put(2,18,'P')
# --- Richtstrecke (knietief) vom Füllort nach Osten
room(15,33,33,34,'V','q','~')
for y in (33,34): put(15,y,'.','q','~')
# --- Kreuzung (knietief)
room(34,29,41,37,'V','k','~')
# Nordstrecke: unten tief (Pumpe 1), oben knietief
room(37,14,38,28,'V','n','~'); wat(37,20,38,28,'1')
for x in (37,38): put(x,13,'.','n','~')
# Oststrecke unter Strom
room(42,32,48,33,'V','e','e')
# --- Pumpenhalle mit Becken (tief, Pumpe 1)
room(49,24,58,40,'M','p'); wat(52,29,55,34,'1')
put(59,26,'N'); pumps.append([59,26,1])
for y in (31,32,33): put(48,y,'M')
put(48,32,'.','e','e'); put(48,33,'.','e','e')
# Geheimnis: Gummienten-Kammer unter der Halle
room(51,42,55,42,'B','g'); put(53,41,'S')
for x in (51,55): put(x,43,'P')
# --- Querschlag: West tief (Pumpe 2), Mitte knietief, Ost trocken
room(14,11,52,12,'V','n','~'); wat(14,11,22,12,'2'); wat(41,11,52,12,'.')
for y in (11,12): put(13,y,'.','n','2')
# --- Pumpenstube 2 (nördlich am Querschlag)
room(40,3,46,9,'M','u'); put(43,10,'D'); put(43,2,'N'); pumps.append([43,2,2])
# --- Alter Abbau im Nordwesten (blaue Marke), Wasser mit tiefen Kolken
room(2,3,12,12,'#','o','~'); wat(5,5,7,7,'9'); wat(9,9,10,10,'9'); wat(2,3,4,4,'.')
# --- Wetterschacht (Ausgang) hinter blauer Tür
room(54,8,58,14,'B','w'); put(53,11,'+'); put(56,7,'X')
# --- Geheim: Krötenarena (Riss im Querschlag), Gittertor, Säulen, Krötenloch hinter dem Krötentor
put(27,13,'S'); room(27,14,27,14,'#','a'); put(27,15,'!')
room(20,16,34,25,'#','a')
for (x,y) in ((22,21),(32,21),(24,18),(30,18)): put(x,y,'#')
for x in (26,27,28): put(x,26,'Q')
room(24,27,30,29,'#','d')
# --- Gegner, Dinge, Deko
def many(lst,c):
    for x,y in lst: assert M[y][x]=='.',(x,y,c,M[y][x]); put(x,y,c)
# Füllort
many([(4,34),(12,31)],'1'); many([(10,35)],'2'); many([(2,30)],'f'); many([(13,36)],'g')
many([(2,37),(13,29)],'n'); many([(7,33),(4,30),(12,35)],'l'); many([(2,36)],'j'); many([(13,30)],'a'); many([(6,36)],'c')
# Magazin
many([(3,21),(11,21),(8,25)],'s'); many([(10,26)],'2')
many([(2,19),(12,19),(2,27),(12,27)],'o'); many([(4,24),(10,23)],'i'); many([(7,21),(7,26)],'l')
many([(4,26),(5,26),(9,22)],'6'); many([(12,24)],'C'); many([(2,23)],'J'); many([(5,19)],'A'); many([(9,19),(10,19)],'u')
# Richtstrecke
many([(20,33),(29,34)],'f'); many([(24,34),(31,33)],'g'); many([(26,33)],'1')
many([(18,34),(25,34),(32,33)],'l'); many([(22,33)],'a'); many([(28,33)],'h')
# Kreuzung
many([(35,30),(40,36)],'f'); many([(36,35)],'g'); many([(39,30)],'2'); many([(35,36)],'3')
many([(36,31),(40,31)],'l'); many([(41,37)],'c'); many([(34,37)],'j')
# Oststrecke: Kabel
many([(44,32),(46,33)],'x')
# Pumpenhalle
many([(50,25),(57,39)],'f'); many([(56,27)],'2'); many([(51,36)],'4'); many([(57,33)],'3'); many([(50,39)],'7'); many([(53,27),(54,37)],'1'); many([(57,25)],'5')
many([(50,28),(57,30),(50,35),(57,36),(53,39)],'l'); many([(49,27),(58,38)],'o'); many([(51,31),(56,31)],'i')
many([(53,31)],'J'); many([(54,32)],'A'); many([(53,33)],'U'); many([(58,40)],'C'); many([(49,40)],'h')
# Geheimkammer
many([(52,42)],'U'); many([(53,42)],'z'); many([(54,42)],'J')
# Nordstrecke
many([(37,16),(38,18)],'f'); many([(38,15)],'l'); many([(37,19)],'h')
# Querschlag
many([(25,11),(33,12)],'g'); many([(29,12),(36,11)],'f'); many([(31,11)],'1'); many([(44,11)],'4'); many([(48,12)],'3')
many([(20,12),(26,11),(34,12),(41,11),(47,11),(51,12)],'l'); many([(39,12)],'k'); many([(50,11)],'a')
# Pumpenstube 2
many([(41,4),(45,4)],'7'); many([(43,7)],'2'); many([(41,8)],'5')
many([(43,5)],'l'); many([(46,9)],'k'); many([(40,9)],'J'); many([(46,3)],'C'); many([(40,3)],'o')
# Abbau
many([(3,4)],'d'); many([(9,4),(11,11)],'g'); many([(3,9),(11,6)],'f'); many([(4,11),(5,10)],'5'); many([(2,3),(4,3)],'s'); many([(8,11)],'7')
many([(4,6),(10,4),(8,9)],'l'); many([(12,12)],'k'); many([(2,12)],'J'); many([(12,3)],'c'); many([(3,7)],'i')
# Arena und Krötenloch
many([(27,19)],'q'); many([(34,17)],'w'); many([(27,28)],'t')
many([(21,17),(33,17),(21,25),(33,25)],'l'); many([(25,28),(29,28)],'k'); many([(27,16)],'h')
# Wetterschacht
many([(55,13),(57,9)],'1'); many([(56,12)],'k'); many([(54,9),(58,13)],'l'); many([(58,9)],'j')

# ---------- Prüfung
mp=[''.join(r) for r in M]; zn=[''.join(r) for r in Z]; wa=[''.join(r) for r in A]
WALLS='#TLWBMKPXHZVENO'; BLOCK='ino'
def nb(x,y):
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)): yield x+dx,y+dy
def reach(passable):
    sx,sy=[(x,y) for y in range(H) for x in range(W) if mp[y][x]=='p'][0]
    seen={(sx,sy)}; q=collections.deque([(sx,sy)])
    while q:
        x,y=q.popleft()
        for a,b in nb(x,y):
            if 0<=a<W and 0<=b<H and (a,b) not in seen and passable(a,b): seen.add((a,b)); q.append((a,b))
    return seen
def mk(doors,water):
    def f(x,y):
        c=mp[y][x]; w=wa[y][x]
        if c in WALLS or c=='I' or c in BLOCK: return False
        if c in 'DRSYQ!+' and c not in doors: return False
        if w!='.' and w!='~' and w not in water: return False
        return True
    return f
pos=lambda ch:[(x,y) for y in range(H) for x in range(W) if mp[y][x]==ch]
ok=True
def chk(cond,msg):
    global ok
    if not cond: ok=False; print('FEHLER:',msg)
def near(p,r): return any(n in r for n in nb(*p))
pump=lambda g:[(x,y) for x,y,gg in pumps if gg==g][0]
s0=reach(mk('D',''))
chk(near(pos('O')[0],s0),'Sicherungskasten erreichbar')
chk(not near(pump(1),s0),'Pumpe 1 NICHT ohne Sicherung')
s1=reach(mk('D','e')); chk(near(pump(1),s1),'Pumpe 1 nach Sicherung')
chk(not near(pump(2),s1),'Pumpe 2 NICHT vor Pumpe 1')
s2=reach(mk('D','e1')); chk(near(pump(2),s2),'Pumpe 2 nach Pumpe 1')
chk(pos('d')[0] not in s2,'blaue Marke NICHT vor Pumpe 2')
s3=reach(mk('D','e12')); chk(pos('d')[0] in s3,'blaue Marke nach Pumpe 2')
chk(not near(pos('X')[0],s3),'Ausgang NICHT ohne blaue Marke')
s4=reach(mk('D+','e12')); chk(near(pos('X')[0],s4),'Ausgang mit blauer Marke')
s5=reach(mk('D+SQ!','e12'))
chk(pos('w')[0] not in s4 and pos('w')[0] in s5,'Wabenwerfer nur über Geheimnis')
for y in range(H):
    for x in range(W):
        c=mp[y][x]
        if c in 'aAcCFGhjJuUzyreqbmdkw123456789sfgt': chk((x,y) in s5,'%s bei %d,%d erreichbar'%(c,x,y))
        if c=='g': chk(wa[y][x] in '~e','Käfer %d,%d im Wasser'%(x,y))
        if c=='s': chk(wa[y][x]=='.','Spinne %d,%d im Trockenen'%(x,y))
        if c in 'aAcCFGhjJuUzyreqbmdkw' : chk(wa[y][x] not in '9','Ding %d,%d nicht im Kolk'%(x,y))
for (x,y) in pos('D')+pos('Y')+pos('S')+pos('+')+pos('!'):
    hz=mp[y][x-1] in WALLS and mp[y][x+1] in WALLS; vt=mp[y-1][x] in WALLS and mp[y+1][x] in WALLS
    chk(hz or vt,'Tür %d,%d hat keine Wand an beiden Seiten'%(x,y))
for y in range(H):
    for x in range(W):
        if x in(0,W-1) or y in(0,H-1): chk(mp[y][x] in WALLS,'Rand offen %d,%d'%(x,y))
print('\n'.join(mp)); print(); print('\n'.join(wa)); print()
print('Gegner:',sum(r.count(c) for r in mp for c in '12345678sfgt'),' Geheimnisse:',len(pos('S')),' begehbar:',len(s5))
print('OK' if ok else 'NICHT OK')
json.dump({'map':mp,'zone':zn,'water':wa,'pumps':pumps},open(sys.argv[1],'w'))
