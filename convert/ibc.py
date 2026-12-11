"""
FreeCAD script: IBC met viersprong-frame en twee bodembuizen
- Kunststof bak: 1000x1000x1250 mm, bovenkant dicht
- Twee ronde openingen Ø200 in de bodem op (0, +250) en (0, -250)
- Buizen Ø200 steken 50 mm in de bak en 200 mm eronder uit
- Stalen frame: viersprong (4-weg vorkliftinrij), open bij de buizen
"""

import FreeCAD as App
import Part
import math

# FreeCADGui alleen in GUI-modus (zelfde aanpak als binnenbak.py)
if App.GuiUp:
    import FreeCADGui as Gui

# Bestaande IBC-doc opruimen zodat de macro opnieuw te draaien is
if App.ActiveDocument and App.ActiveDocument.Name == "IBC":
    App.closeDocument("IBC")
elif "IBC" in App.listDocuments():
    App.closeDocument("IBC")

# ---------------------------------------------------------------------------
# Parameters (mm)
# ---------------------------------------------------------------------------
TANK_W = 1000.0
TANK_L = 1000.0
TANK_H = 1250.0

FRAME_GAP = 10.0
FRAME_W = TANK_W + 2 * FRAME_GAP
FRAME_L = TANK_L + 2 * FRAME_GAP

TUBE = 40.0          # vierkant buisprofiel

FEET_H = 150.0       # hoekblokjes/voetjes (vorkliftruimte)
BASE_DECK_H = 100.0  # bodemframe waar bak op rust
TANK_Z0 = FEET_H + BASE_DECK_H          # onderkant bak = 250
TANK_Z1 = TANK_Z0 + TANK_H              # bovenkant bak = 1500
FRAME_TOP_Z = TANK_Z1 + TUBE            # 1540

PIPE_D = 200.0
PIPE_R = PIPE_D / 2
PIPE_IN  = 50.0     # steekt in de bak
PIPE_OUT = 200.0    # steekt onder de bak uit
PIPE_Y = TANK_L / 4  # halverwege midden en zijkant = 250
PIPE_TOP = TANK_Z0 + PIPE_IN
PIPE_BOT = TANK_Z0 - PIPE_OUT

# Zeefcilinders rond de buisinsteken (op de bodem in de bak)
SIEVE_D = 400.0
SIEVE_R = SIEVE_D / 2
SIEVE_H = 800.0
SIEVE_WALL = 10.0
SIEVE_HOLE_R = 40.0          # gaten Ø80 mm
SIEVE_HOLE_N = 12            # gaten per ring (elke 30°)
SIEVE_RING_STEP = 100.0      # verticale afstand tussen ringen
SIEVE_STAGGER = True         # ringen onderling verzet (baksteenpatroon)

# ---------------------------------------------------------------------------
def box(x, y, z, dx, dy, dz):
    return Part.makeBox(dx, dy, dz, App.Vector(x, y, z))

# ---------------------------------------------------------------------------
doc = App.newDocument("IBC")

# ---------------------------------------------------------------------------
# 1) Kunststof bak (hol, met wanddikte) met gaten door bodem en bovenkant
# ---------------------------------------------------------------------------
TANK_WALL = 5.0

# Buitenste blok
tank = Part.makeBox(TANK_W, TANK_L, TANK_H,
                    App.Vector(-TANK_W/2, -TANK_L/2, TANK_Z0))
# Binnenste holte (wand overal: bodem, zijkanten, bovenkant)
inner = Part.makeBox(TANK_W - 2*TANK_WALL, TANK_L - 2*TANK_WALL,
                     TANK_H - 2*TANK_WALL,
                     App.Vector(-TANK_W/2 + TANK_WALL,
                                -TANK_L/2 + TANK_WALL,
                                TANK_Z0 + TANK_WALL))
tank = tank.cut(inner)

# Bodemgaten Ø200: alleen door de bodemwand snijden (geen schacht omhoog)
for sy in (-1, 1):
    cyl = Part.makeCylinder(PIPE_R, TANK_WALL + 20,
                            App.Vector(0, sy * PIPE_Y, TANK_Z0 - 10),
                            App.Vector(0, 0, 1))
    tank = tank.cut(cyl)

# Gaten in de bovenkant Ø100 mm, centreren boven de buismiddens (Y-as)
TOP_HOLE_R = 50.0
for sy in (-1, 1):
    cyl = Part.makeCylinder(TOP_HOLE_R, TANK_WALL + 20,
                            App.Vector(0, sy * PIPE_Y, TANK_Z1 - TANK_WALL - 10),
                            App.Vector(0, 0, 1))
    tank = tank.cut(cyl)

# Extra gaten in de bovenkant Ø300 mm, dwars op de eerste (X-as), op (±350, 0)
TOP_HOLE2_R = 150.0
for sx in (-1, 1):
    cyl = Part.makeCylinder(TOP_HOLE2_R, TANK_WALL + 20,
                            App.Vector(sx * (PIPE_Y + 70), 0, TANK_Z1 - TANK_WALL - 10),
                            App.Vector(0, 0, 1))
    tank = tank.cut(cyl)

tank_obj = doc.addObject("Part::Feature", "KunststofBak")
tank_obj.Shape = tank
tank_obj.ViewObject.ShapeColor = (1.0, 0.95, 0.6)
tank_obj.ViewObject.Transparency = 75

# ---------------------------------------------------------------------------
# 2) Twee buizen door de bodem (hol, 2 mm wanddikte)
# ---------------------------------------------------------------------------
pipe_len = PIPE_IN + PIPE_OUT
PIPE_WALL = 2.0
for sy in (-1, 1):
    outer = Part.makeCylinder(PIPE_R, pipe_len,
                              App.Vector(0, sy * PIPE_Y, PIPE_BOT),
                              App.Vector(0, 0, 1))
    inner = Part.makeCylinder(PIPE_R - PIPE_WALL, pipe_len,
                              App.Vector(0, sy * PIPE_Y, PIPE_BOT),
                              App.Vector(0, 0, 1))
    pipe = outer.cut(inner)
    pobj = doc.addObject("Part::Feature", "Buis_" + ("plus" if sy > 0 else "min"))
    pobj.Shape = pipe
    pobj.ViewObject.ShapeColor = (0.3, 0.3, 0.35)

# ---------------------------------------------------------------------------
# 2b) Zeefcilinders op de bodem rond de buisinsteken
#     Ø400, hoogte 800, dunne wand met ronde gaten Ø100 (open structuur)
# ---------------------------------------------------------------------------
import math as _math

def make_sieve(cx, cy, z0):
    # wand (buiten-cylinder minus binnen-cylinder)
    outer = Part.makeCylinder(SIEVE_R, SIEVE_H, App.Vector(cx, cy, z0),
                             App.Vector(0, 0, 1))
    inner = Part.makeCylinder(SIEVE_R - SIEVE_WALL, SIEVE_H,
                             App.Vector(cx, cy, z0), App.Vector(0, 0, 1))
    sieve = outer.cut(inner)
    # alle gaten als cylinders verzamelen (NIET fuseren - dat is traag)
    z_start = z0 + SIEVE_HOLE_R
    z_max = z0 + SIEVE_H - SIEVE_HOLE_R
    ring = 0
    z = z_start
    ang_off = 0.0
    half = _math.pi / SIEVE_HOLE_N
    holes = []
    while z <= z_max + 0.001:
        for i in range(SIEVE_HOLE_N):
            ang = (2 * _math.pi * i) / SIEVE_HOLE_N + ang_off
            dx, dy = _math.cos(ang), _math.sin(ang)
            p = App.Vector(cx + (SIEVE_R - SIEVE_WALL) * dx,
                           cy + (SIEVE_R - SIEVE_WALL) * dy, z)
            holes.append(Part.makeCylinder(SIEVE_HOLE_R, SIEVE_WALL + 20, p,
                                          App.Vector(dx, dy, 0)))
        ring += 1
        z = z_start + ring * SIEVE_RING_STEP
        if SIEVE_STAGGER:
            ang_off = half if (ring % 2 == 1) else 0.0
    # 1 snede met een compound van alle gaten (geen dure fuse-loop)
    sieve = sieve.cut(Part.makeCompound(holes))
    return sieve

for sy in (-1, 1):
    print("Zeefcilinder bouwen (%s)..." % ("plus" if sy > 0 else "min"))
    s = make_sieve(0, sy * PIPE_Y, TANK_Z0 + TANK_WALL)
    sobj = doc.addObject("Part::Feature", "Zeef_" + ("plus" if sy > 0 else "min"))
    sobj.Shape = s
    sobj.ViewObject.ShapeColor = (1.0, 0.95, 0.6)
    sobj.ViewObject.Transparency = 75
    print("  klaar.")

# ---------------------------------------------------------------------------
# 3) Frame - viersprong onderstel (9 blokjes: 4 hoek + 4 zij + 1 midden)
#    Blokjes bij hoeken/zijden/midden laten alle 4 de zijden open voor vorken
# ---------------------------------------------------------------------------
frame_parts = []

# 9 voetblokjes (FEET_H hoog)
foot_positions = [
    (-FRAME_W/2, -FRAME_L/2), ( FRAME_W/2 - TUBE, -FRAME_L/2),
    (-FRAME_W/2,  FRAME_L/2 - TUBE), ( FRAME_W/2 - TUBE,  FRAME_L/2 - TUBE),
    (0, -FRAME_L/2), (0,  FRAME_L/2 - TUBE),
    (-FRAME_W/2, 0), ( FRAME_W/2 - TUBE, 0),
    (0, 0),
]
for fx, fy in foot_positions:
    frame_parts.append(box(fx - TUBE/2, fy - TUBE/2, 0, TUBE, TUBE, FEET_H))

# Bodemframe (perimeter) bovenop de voetjes
bz = FEET_H
frame_parts.append(box(-FRAME_W/2, -FRAME_L/2, bz, FRAME_W, TUBE, BASE_DECK_H))
frame_parts.append(box(-FRAME_W/2,  FRAME_L/2 - TUBE, bz, FRAME_W, TUBE, BASE_DECK_H))
frame_parts.append(box(-FRAME_W/2, -FRAME_L/2, bz, TUBE, FRAME_L, BASE_DECK_H))
frame_parts.append(box( FRAME_W/2 - TUBE, -FRAME_L/2, bz, TUBE, FRAME_L, BASE_DECK_H))

# Dwarsdraagbalken voor de bak - NIET op de buizen (y=0 en y=±400)
frame_parts.append(box(-FRAME_W/2, -TUBE/2, bz, FRAME_W, TUBE, BASE_DECK_H))  # midden
for sy in (-1, 1):
    frame_parts.append(box(-FRAME_W/2, sy*400 - TUBE/2, bz, FRAME_W, TUBE, BASE_DECK_H))

# ---------------------------------------------------------------------------
# 4) Verticale stijlen: 4 hoeken + tussenstijlen op elke zijde-midden
# ---------------------------------------------------------------------------
for sx in (-1, 1):
    for sy in (-1, 1):
        x = sx * (FRAME_W/2 - TUBE)
        y = sy * (FRAME_L/2 - TUBE)
        frame_parts.append(box(x, y, 0, TUBE, TUBE, FRAME_TOP_Z))
# Tussenstijlen op het midden van elke zijde (op de zijde-midden voetjes)
frame_parts.append(box(-TUBE/2, -FRAME_L/2, 0, TUBE, TUBE, FRAME_TOP_Z))      # -Y zijde
frame_parts.append(box(-TUBE/2,  FRAME_L/2 - TUBE, 0, TUBE, TUBE, FRAME_TOP_Z))  # +Y zijde
frame_parts.append(box(-FRAME_W/2, -TUBE/2, 0, TUBE, TUBE, FRAME_TOP_Z))      # -X zijde
frame_parts.append(box( FRAME_W/2 - TUBE, -TUBE/2, 0, TUBE, TUBE, FRAME_TOP_Z))  # +X zijde

# ---------------------------------------------------------------------------
# 5) Bovenrand
# ---------------------------------------------------------------------------
tz = FRAME_TOP_Z - TUBE
frame_parts.append(box(-FRAME_W/2, -FRAME_L/2, tz, FRAME_W, TUBE, TUBE))
frame_parts.append(box(-FRAME_W/2,  FRAME_L/2 - TUBE, tz, FRAME_W, TUBE, TUBE))
frame_parts.append(box(-FRAME_W/2, -FRAME_L/2, tz, TUBE, FRAME_L, TUBE))
frame_parts.append(box( FRAME_W/2 - TUBE, -FRAME_L/2, tz, TUBE, FRAME_L, TUBE))

# ---------------------------------------------------------------------------
# 6) Horizontale banden op meerdere hoogtes (meer zijsteun voor dunnere wand)
#    Y-zijden: midden open rond de buislijn (y=±250..±350); X-zijden: volledig
# ---------------------------------------------------------------------------
band_heights = [TANK_Z0 + TANK_H * 0.25,
                TANK_Z0 + TANK_H * 0.50,
                TANK_Z0 + TANK_H * 0.75]
# buiszone op Y-zijden: y in [PIPE_Y - PIPE_R, PIPE_Y + PIPE_R] = [150, 350]
yz_lo = PIPE_Y - PIPE_R
yz_hi = PIPE_Y + PIPE_R
for bz_h in band_heights:
    # X-zijden: volledige lengte
    frame_parts.append(box(-FRAME_W/2, -FRAME_L/2, bz_h, TUBE, FRAME_L, TUBE))
    frame_parts.append(box( FRAME_W/2 - TUBE, -FRAME_L/2, bz_h, TUBE, FRAME_L, TUBE))
    # Y-zijden: volledige breedte (deze banden lopen langs X; buislijn is op Y, dus geen conflict)
    frame_parts.append(box(-FRAME_W/2, -FRAME_L/2, bz_h, FRAME_W, TUBE, TUBE))
    frame_parts.append(box(-FRAME_W/2,  FRAME_L/2 - TUBE, bz_h, FRAME_W, TUBE, TUBE))

# ---------------------------------------------------------------------------
# 7) Frame samenvoegen (multiFuse = 1 operatie, veel sneller dan fuse-loop)
# ---------------------------------------------------------------------------
print("Frame samenvoegen...")
frame = frame_parts[0].multiFuse(frame_parts[1:])

frame_obj = doc.addObject("Part::Feature", "StalenFrame")
frame_obj.Shape = frame
frame_obj.ViewObject.ShapeColor = (0.5, 0.5, 0.55)

# ---------------------------------------------------------------------------
# 8) Lashogen (ogen) op de 4 hoeken voor D-sluitingen
# ---------------------------------------------------------------------------
EYE_R = 30.0      # ringradius (Ø60 oog)
EYE_TUBE = 10.0   # buisdikte
EYE_STEM = 25.0   # steelhoogte boven het frame
sqrt2 = math.sqrt(2)
for sx in (-1, 1):
    for sy in (-1, 1):
        cx = sx * FRAME_W / 2
        cy = sy * FRAME_L / 2
        dx = sx / sqrt2          # diagonaal naar buiten
        dy = sy / sqrt2
        # steel verticaal omhoog vanaf de hoekstijl
        stem = Part.makeCylinder(EYE_TUBE, EYE_STEM,
                                App.Vector(cx, cy, FRAME_TOP_Z),
                                App.Vector(0, 0, 1))
        # ring staat verticaal, as diagonaal, bovenop de steel
        ring_z = FRAME_TOP_Z + EYE_STEM + EYE_R
        eye = Part.makeTorus(EYE_R, EYE_TUBE,
                            App.Vector(cx, cy, ring_z),
                            App.Vector(dx, dy, 0))
        oog = eye.fuse(stem)
        oobj = doc.addObject("Part::Feature",
                             "Oog_%s%s" % ("p" if sx > 0 else "m",
                                           "p" if sy > 0 else "m"))
        oobj.Shape = oog
        oobj.ViewObject.ShapeColor = (0.5, 0.5, 0.55)

doc.recompute()

# View axonometrisch zetten en op alle objecten fitten (GUI only)
# Uitgesteld met QTimer: bij zware geometry is de view nog niet klaar direct na recompute()
if App.GuiUp:
    def _fit_ibc_view():
        App.setActiveDocument(doc.Name)
        view = Gui.activeDocument().activeView()
        if view is None:
            print("Waarschuwing: geen actieve 3D-view, view niet aangepast.")
            return
        view.viewAxonometric()
        Gui.updateGui()
        view.fitAll()

    try:
        from PySide2 import QtCore
    except ImportError:
        from PySide import QtCore
    QtCore.QTimer.singleShot(200, _fit_ibc_view)

print("IBC klaar: viersprong-frame, 2 bodembuizen, bak boven dicht.")
