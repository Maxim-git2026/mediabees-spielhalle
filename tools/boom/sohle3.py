import sys, collections, json
W,H=46,34
M=[['#']*W for _ in range(H)]; Z=[['r']*W for _ in range(H)]
def room(x0,y0,x1,y1,wall,zone):
    """Innenraum x0..x1,y0..y1, Wände drum herum"""
    for y in range(y0-1,y1+2):
        for x in range(x0-1,x1+2):
            if x0<=x<=x1 and y0<=y<=y1: M[y][x]='.'; Z[y][x]=zone
            elif M[y][x]=='#': M[y][x]=wall
def put(x,y,c,z=None):
    M[y][x]=c
    if z: Z[y][x]=z
def s(x,y,txt):
    for i,c in enumerate(txt):
        if c!=' ': put(x+i,y,c)
# Förderkorb (Blindschacht) unten links
room(3,30,5,32,'K','c'); put(4,31,'p'); put(4,29,'D')
# Füllort
room(1,19,13,28,'B','f')
put(4,29,'D')
for x in (2,8,12): put(x,18,'P') if x!=6 else None
# Werkstatt
room(1,8,12,17,'B','w'); put(6,18,'D')
for x in (2,3,9,10): put(x,7,'E')
put(0,12,'E'); put(0,13,'E')
# Gezähekammer (Geheimnis 1: Abbauhammer)
room(2,2,6,6,'W','g'); put(4,7,'S','w')
# Bandstrecke
room(15,22,35,25,'V','b')
for y in range(22,26): put(14,y,'.','f')
# Streb
room(36,3,40,25,'Z','z')
for y in range(2,27): 
    if M[y][41]!='.': M[y][41]='H'
for x in range(35,42): 
    if M[2][x]!='.': M[2][x]='H'
# Bänder: Streb runter (x38), dann Bandstrecke nach Westen
for y in range(3,23): put(38,y,'v')
for y in (23,24):
    for x in range(15,41): put(x,y,'<')
# Brummer-Versteck (Geheimnis 2 + 3): Riss im Kohleflöz, Gang, zweite Geheimwand
put(41,15,'S','z'); put(42,15,'.','g')
for y in range(8,16): put(43,y,'.','g'); put(42,y,'H') if y<15 else None
put(44,15,'H')
for y in range(8,16): put(44,y,'H')
room(42,3,44,6,'H','g'); put(43,7,'S','g')
# Leitstand
room(16,3,32,16,'M','l')
for x in range(16,33): put(x,7,'I','e')
for y in range(3,7):
    for x in range(16,33): Z[y][x]='e'
put(33,10,'Y'); put(34,10,'.','z'); put(35,10,'.','z')
for y in (9,11): put(34,y,'M')
for y in (11,13): put(15,y,'E')
put(15,15,'P'); put(33,14,'P')
# Bremsberg (Ausgang)
put(24,17,'.','h'); room(23,18,25,19,'K','h'); put(24,20,'X')
# Gegner, Dinge, Deko
def many(lst,c):
    for x,y in lst: assert M[y][x]=='.',(x,y,c,M[y][x]); put(x,y,c)
# Füllort
many([(4,24),(10,21),(11,26)],'1'); many([(9,20)],'2'); many([(12,23)],'7')
many([(2,20),(12,28)],'n'); many([(7,26),(3,20)],'l')
many([(2,27)],'j'); many([(12,19)],'a')
# Werkstatt
many([(4,10),(10,15)],'2'); many([(8,9)],'3'); many([(2,16),(3,16),(4,15),(3,15)],'6')
many([(11,9),(11,16)],'o'); many([(6,12)],'l'); many([(12,8)],'A'); many([(1,8),(2,8)],'u'); many([(9,12)],'C')
many([(7,15)],'i')
# Gezähekammer
many([(4,3)],'m'); many([(2,2)],'J'); many([(6,2),(6,6)],'h'); many([(4,5)],'l')
# Bandstrecke
many([(20,22),(30,25)],'7'); many([(25,22),(33,25)],'1'); many([(28,22)],'4')
many([(35,22),(35,25)],'5')
many([(18,25),(27,25)],'l'); many([(22,25)],'c'); many([(16,22)],'a'); many([(31,22)],'j')
# Streb
for y in range(5,22,4): put(37,y,'i')
many([(36,20),(36,19),(39,18),(40,18),(36,8),(39,9)],'6'); many([(40,12),(36,15)],'1'); many([(39,6)],'7'); many([(36,11)],'3')
many([(36,3),(40,4)],'5'); many([(40,3)],'e'); many([(39,21),(36,4)],'l'); many([(40,13)],'z'); many([(40,22)],'a'); many([(39,16)],'h')
# Versteck
many([(43,4)],'b'); many([(42,3),(44,3)],'A'); many([(43,6)],'U'); many([(43,11)],'h'); many([(43,5)],'l')
# Leitstand Halle + Plattform
many([(19,5),(30,5)],'8'); many([(25,4)],'9')
many([(20,10),(29,13)],'2'); many([(17,15),(31,9)],'1')
many([(20,12),(28,11)],'n'); many([(24,12),(18,9),(32,16)],'o'); many([(22,14),(26,14)],'i')
many([(17,10),(31,15),(24,9)],'l'); many([(16,16)],'J'); many([(32,12)],'C'); many([(23,16)],'a')
many([(24,18)],'l')

# ---------- Prüfung
mp=[''.join(r) for r in M]; zn=[''.join(r) for r in Z]
WALLS='#TLWBMKPXHZVE'; BLOCK='ino'
def nb(x,y):
    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)): yield x+dx,y+dy
def reach(passable):
    sx,sy=[(x,y) for y in range(H) for x in range(W) if mp[y][x]=='p'][0]
    seen={(sx,sy)}; q=collections.deque([(sx,sy)])
    while q:
        x,y=q.popleft()
        for a,b in nb(x,y):
            if 0<=a<W and 0<=b<H and (a,b) not in seen and passable(mp[b][a]): seen.add((a,b)); q.append((a,b))
    return seen
def open_(c,doors): return c not in WALLS and c!='I' and c not in BLOCK and (c not in 'DRSY' or c in doors)
r1=reach(lambda c: open_(c,'D'))
pos=lambda ch:[(x,y) for y in range(H) for x in range(W) if mp[y][x]==ch]
ok=True
def chk(cond,msg):
    global ok
    if not cond: ok=False; print('FEHLER:',msg)
chk(pos('e')[0] in r1,'gelbe Marke ohne Geheimnis/Gelb erreichbar')
r2=reach(lambda c: open_(c,'DY'))
ex=pos('X')[0]; chk(any(n in r2 for n in nb(*ex)),'Ausgang mit gelber Marke erreichbar')
chk(not any(n in r1 for n in nb(*ex)),'Ausgang NICHT ohne gelbe Marke')
r3=reach(lambda c: open_(c,'DYS'))
for y in range(H):
    for x in range(W):
        c=mp[y][x]
        if c in 'aAcCFGhjJuUzyreqbm' or c in '123456789': chk((x,y) in r3 or c in '89','%s bei %d,%d erreichbar'%(c,x,y))
for c in 'bm': chk(pos(c)[0] not in r2,'%s nur über Geheimnis'%c)
# Plattform unerreichbar
for p_ in pos('8')+pos('9'): chk(p_ not in r3,'Aufseher unerreichbar')
# Gitter waagrecht
for (x,y) in pos('I'): chk(mp[y][x-1] in WALLS+'I' and mp[y][x+1] in WALLS+'I','Gitter %d,%d'%(x,y))
# Türen: Nachbarn
for (x,y) in pos('D')+pos('Y')+pos('S'):
    hz=mp[y][x-1] in WALLS and mp[y][x+1] in WALLS; vt=mp[y-1][x] in WALLS and mp[y+1][x] in WALLS
    chk(hz or vt,'Tür %d,%d hat keine Wand an beiden Seiten'%(x,y))
# Rand
for y in range(H):
    for x in range(W):
        if x in(0,W-1) or y in(0,H-1): chk(mp[y][x] in WALLS,'Rand offen %d,%d'%(x,y))
print('\n'.join(mp)); print()
print('Gegner Kumpel:',sum(mp[y].count(c) for y in range(H) for c in '12345678'),' Geheimnisse:',len(pos('S')))
print('OK' if ok else 'NICHT OK')
json.dump({'map':mp,'zone':zn},open(sys.argv[1],'w'))
