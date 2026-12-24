"""Recepción del centro en 3D (Blender, sin ventana). Genera las fotos del inicio.

  blender -b --factory-startup -P scripts/recepcion_3d.py -- <manana|tarde|noche|lluvia> <salida.png> [ancho] [muestras]

También escribe <salida>.json con la posición en pantalla (0 a 100) de cada
objeto con el que se puede interactuar, para colocar los botones encima.
Con 0 muestras solo escribe ese archivo, sin renderizar.
"""
import bpy, json, math, random, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

arg = sys.argv[sys.argv.index('--') + 1:]
MOMENTO, SALIDA = arg[0], arg[1]
ANCHO = int(arg[2]) if len(arg) > 2 else 2880
MUESTRAS = int(arg[3]) if len(arg) > 3 else 96
ASPECTO = 2.4
random.seed(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
col = sc.collection

# ---------- materiales ----------
def nuevo(nombre, color, rug=0.6, metal=0.0, **kw):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = metal
    for k, v in kw.items():
        b.inputs[k.replace('_', ' ')].default_value = v
    return m, m.node_tree, b

def rampa(nt, puntos):
    r = nt.nodes.new('ShaderNodeValToRGB')
    e = r.color_ramp.elements
    while len(e) < len(puntos):
        e.new(0.5)
    for x, (p, c) in zip(e, puntos):
        x.position = p
        x.color = (*c, 1)
    return r

def coords(nt, escala, objeto=True):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = escala
    nt.links.new(tc.outputs['Object' if objeto else 'Generated'], mp.inputs['Vector'])
    return mp

def relieve(nt, b, salida, fuerza, dist=0.01):
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = fuerza
    bp.inputs['Distance'].default_value = dist
    nt.links.new(salida, bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])

def pared(nombre, color):
    m, nt, b = nuevo(nombre, color, 0.88)
    mp = coords(nt, (1, 1, 1))
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 180
    n.inputs['Detail'].default_value = 4
    nt.links.new(mp.outputs[0], n.inputs['Vector'])
    relieve(nt, b, n.outputs[0], 0.12, 0.004)
    return m

def madera(nombre, claro, oscuro, escala=(14, 14, 0.9), rug=0.45):
    m, nt, b = nuevo(nombre, claro, rug)
    mp = coords(nt, escala)
    oi = nt.nodes.new('ShaderNodeObjectInfo')
    ad = nt.nodes.new('ShaderNodeVectorMath')
    mul = nt.nodes.new('ShaderNodeVectorMath'); mul.operation = 'SCALE'
    mul.inputs[0].default_value = (37, 19, 53)
    nt.links.new(oi.outputs['Random'], mul.inputs['Scale'])
    nt.links.new(mp.outputs[0], ad.inputs[0]); nt.links.new(mul.outputs[0], ad.inputs[1])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 2.2
    n.inputs['Detail'].default_value = 9
    n.inputs['Roughness'].default_value = 0.62
    n.inputs['Distortion'].default_value = 0.7
    nt.links.new(ad.outputs[0], n.inputs['Vector'])
    r = rampa(nt, [(0.32, oscuro), (0.68, claro)])
    nt.links.new(n.outputs[0], r.inputs[0])
    hs = nt.nodes.new('ShaderNodeHueSaturation')
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = 0.82; mr.inputs['To Max'].default_value = 1.12
    nt.links.new(oi.outputs['Random'], mr.inputs[0]); nt.links.new(mr.outputs[0], hs.inputs['Value'])
    nt.links.new(r.outputs[0], hs.inputs['Color'])
    nt.links.new(hs.outputs[0], b.inputs['Base Color'])
    relieve(nt, b, n.outputs[0], 0.12, 0.003)
    return m

def baldosa():
    m, nt, b = nuevo('baldosa', (0.62, 0.55, 0.46), 0.22)
    mp = coords(nt, (1, 1, 1))
    br = nt.nodes.new('ShaderNodeTexBrick')
    br.offset = 0
    br.inputs['Scale'].default_value = 1
    br.inputs['Brick Width'].default_value = 0.8
    br.inputs['Row Height'].default_value = 0.8
    br.inputs['Mortar Size'].default_value = 0.0022
    br.inputs['Mortar Smooth'].default_value = 0.2
    br.inputs['Color1'].default_value = (0.60, 0.53, 0.44, 1)
    br.inputs['Color2'].default_value = (0.66, 0.59, 0.50, 1)
    br.inputs['Mortar'].default_value = (0.36, 0.31, 0.25, 1)
    nt.links.new(mp.outputs[0], br.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 2.4; n.inputs['Detail'].default_value = 8
    n.inputs['Distortion'].default_value = 1.4
    nt.links.new(mp.outputs[0], n.inputs['Vector'])
    r = rampa(nt, [(0.3, (0.80, 0.78, 0.75)), (0.7, (1, 1, 1))])
    nt.links.new(n.outputs[0], r.inputs[0])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
    mx.inputs['Factor'].default_value = 1
    cin = [i for i in mx.inputs if i.type == 'RGBA']
    nt.links.new(br.outputs['Color'], cin[0]); nt.links.new(r.outputs[0], cin[1])
    nt.links.new(next(o for o in mx.outputs if o.type == 'RGBA'), b.inputs['Base Color'])
    rr = nt.nodes.new('ShaderNodeMapRange')
    rr.inputs['To Min'].default_value = 0.16; rr.inputs['To Max'].default_value = 0.34
    nt.links.new(n.outputs[0], rr.inputs[0]); nt.links.new(rr.outputs[0], b.inputs['Roughness'])
    return m

def tejido(nombre, a, c, esc=260):
    m, nt, b = nuevo(nombre, a, 0.95)
    mp = coords(nt, (1, 1, 1))
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = esc; n.inputs['Detail'].default_value = 3
    nt.links.new(mp.outputs[0], n.inputs['Vector'])
    n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 5
    nt.links.new(mp.outputs[0], n2.inputs['Vector'])
    s = nt.nodes.new('ShaderNodeMath'); s.operation = 'MULTIPLY_ADD'
    s.inputs[1].default_value = 0.6
    nt.links.new(n.outputs[0], s.inputs[0])
    s2 = nt.nodes.new('ShaderNodeMath'); s2.operation = 'MULTIPLY'; s2.inputs[1].default_value = 0.4
    nt.links.new(n2.outputs[0], s2.inputs[0]); nt.links.new(s2.outputs[0], s.inputs[2])
    r = rampa(nt, [(0.40, c), (0.58, a)])
    nt.links.new(s.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    relieve(nt, b, n.outputs[0], 0.6, 0.006)
    return m

def luz_mat(nombre, color, fuerza):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial')
    e.inputs[0].default_value = (*color, 1); e.inputs[1].default_value = fuerza
    nt.links.new(e.outputs[0], o.inputs[0])
    return m

NOCHE = MOMENTO == 'noche'
M_PARED = pared('pared', (0.80, 0.72, 0.60))
M_TECHO = pared('techo', (0.86, 0.84, 0.80))
M_ROBLE = madera('roble', (0.50, 0.30, 0.155), (0.33, 0.18, 0.085))
M_NOGAL = madera('nogal', (0.21, 0.112, 0.06), (0.10, 0.05, 0.027), rug=0.4)
M_NOGAL_H = madera('nogal_h', (0.21, 0.112, 0.06), (0.10, 0.05, 0.027), escala=(0.9, 14, 14), rug=0.32)
M_NEGRO = nuevo('fondo_listones', (0.03, 0.024, 0.02), 0.9)[0]
M_LATON = nuevo('laton', (0.72, 0.48, 0.20), 0.26, 1.0)[0]
M_METAL = nuevo('metal', (0.055, 0.055, 0.055), 0.38, 0.8)[0]
M_BLANCO = nuevo('blanco', (0.85, 0.84, 0.81), 0.45)[0]
M_PIEDRA = nuevo('piedra', (0.74, 0.70, 0.64), 0.22)[0]
M_VERDE = nuevo('verde', (0.055, 0.115, 0.09), 0.45)[0]
M_PAPEL = nuevo('papel', (0.86, 0.83, 0.75), 0.8)[0]
M_ROTULO = nuevo('rotulo', (0.80, 0.68, 0.46), 0.5)[0]
M_TINTA = nuevo('tinta', (0.03, 0.05, 0.045), 0.7)[0]
M_BARRO = nuevo('barro', (0.62, 0.56, 0.48), 0.75)[0]
M_TIERRA = nuevo('tierra', (0.05, 0.032, 0.02), 1)[0]
M_PANTALLA = nuevo('pantalla', (0.006, 0.01, 0.011), 0.12)[0]

# ---------- geometría ----------
def caja(nombre, x0, x1, y0, y1, z0, z1, mat, bisel=0.006, rot=None):
    me = bpy.data.meshes.new(nombre)
    cx, cy, cz = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
    a, b, c = (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2
    v = [(sx * a, sy * b, sz * c) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    me.from_pydata(v, [], f); me.update()
    o = bpy.data.objects.new(nombre, me); col.objects.link(o)
    o.location = (cx, cy, cz)
    if rot: o.rotation_euler = rot
    me.materials.append(mat)
    if bisel:
        m = o.modifiers.new('b', 'BEVEL'); m.width = min(bisel, a * .8, b * .8, c * .8); m.segments = 3
        for p in me.polygons: p.use_smooth = True
        o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o

def malla(nombre, v, f, mat, suave=True):
    me = bpy.data.meshes.new(nombre); me.from_pydata(v, [], f); me.update()
    o = bpy.data.objects.new(nombre, me); col.objects.link(o); me.materials.append(mat)
    if suave:
        for p in me.polygons: p.use_smooth = True
    return o

def torno(nombre, perfil, centro, mat, n=48):
    v, f = [], []
    for r, z in perfil:
        for i in range(n):
            a = 2 * math.pi * i / n
            v.append((centro[0] + r * math.cos(a), centro[1] + r * math.sin(a), centro[2] + z))
    for j in range(len(perfil) - 1):
        for i in range(n):
            k = (i + 1) % n
            f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    return malla(nombre, v, f, mat)

FUENTES = {}
def texto(cad, x, y, z, alto, mat, fuente='georgia.ttf', prof=0.0, alinea='CENTER', rot=(math.pi / 2, 0, 0), entre=1.0):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = cad
    if fuente not in FUENTES: FUENTES[fuente] = bpy.data.fonts.load('C:/Windows/Fonts/' + fuente)
    cu.font = FUENTES[fuente]; cu.size = alto; cu.extrude = prof; cu.align_x = alinea; cu.align_y = 'CENTER'
    cu.space_character = entre
    if prof: cu.bevel_depth = prof * 0.18
    o = bpy.data.objects.new('t', cu); col.objects.link(o); o.location = (x, y, z); o.rotation_euler = rot
    cu.materials.append(mat)
    return o

W, H, FONDO = 4.0, 2.95, -7.5   # semiancho, alto y pared trasera (detrás de la cámara)

# cuarto
caja('piso', -W - .1, W + .1, FONDO, .1, -.1, 0, baldosa(), 0)
caja('techo', -W - .1, W + .1, FONDO, .1, H, H + .1, M_TECHO, 0)
P0, P1, PH = 1.72, 2.60, 2.10     # vano del consultorio
caja('fondo_a', -W - .1, P0, 0, .12, 0, H, M_PARED, 0)
caja('fondo_b', P1, W + .1, 0, .12, 0, H, M_PARED, 0)
caja('fondo_c', P0, P1, 0, .12, PH, H, M_PARED, 0)
caja('atras', -W - .1, W + .1, FONDO - .1, FONDO, 0, H, M_PARED, 0)
# ventanal izquierdo
V0, V1, VZ0, VZ1 = -5.6, -.22, .48, 2.55
caja('izq_a', -W - .14, -W, V1, .12, 0, H, M_PARED, 0)
caja('izq_b', -W - .14, -W, FONDO, V0, 0, H, M_PARED, 0)
caja('izq_c', -W - .14, -W, V0, V1, 0, VZ0, M_PARED, 0)
caja('izq_d', -W - .14, -W, V0, V1, VZ1, H, M_PARED, 0)
caja('repisa', -W - .14, -W + .09, V0 - .04, V1 + .04, VZ0 - .035, VZ0, M_NOGAL_H, .008)
for i in range(6):
    y = V0 + (V1 - V0) * i / 5
    caja('marco', -W - .10, -W - .04, y - .025, y + .025, VZ0, VZ1, M_METAL, .004)
for z in (VZ0 + .02, VZ1 - .6, VZ1 - .02):
    caja('marco', -W - .10, -W - .04, V0, V1, z - .02, z + .02, M_METAL, .004)
# puerta de supervisión en la pared derecha
S0, S1, SH = -1.06, -.16, 2.10
caja('der_a', W, W + .14, S1, .12, 0, H, M_PARED, 0)
caja('der_b', W, W + .14, FONDO, S0, 0, H, M_PARED, 0)
caja('der_c', W, W + .14, S0, S1, SH, H, M_PARED, 0)
for a, b in ((S0 - .05, S0 + .01), (S1 - .01, S1 + .05)):
    caja('jamba', W - .02, W + .15, a, b, 0, SH + .05, M_METAL, .005)
caja('dintel', W - .02, W + .15, S0 - .05, S1 + .05, SH, SH + .05, M_METAL, .005)
caja('vidrio_sup', W + .05, W + .06, S0, S1, 0, SH, luz_mat('esmerilado', (1, .86, .66) if NOCHE else (.88, .95, 1), {'noche': .55, 'lluvia': .55}.get(MOMENTO, .85)), 0)
for z in (.03, .95, SH - .03): caja('trav', W + .035, W + .075, S0, S1, z - .03, z + .03, M_METAL, .004)
caja('tirador', W - .02, W + .0, S0 + .10, S0 + .13, .85, 1.25, M_LATON, .006)

# zócalos y luz perimetral
for a, b in ((-W, P0 - .07), (P1 + .07, W)): caja('zoc', a, b, -.016, 0, 0, .10, M_BLANCO, .004)
caja('zocd', W - .016, W, FONDO, S0 - .05, 0, .10, M_BLANCO, .004)

# marco y hoja de la puerta del consultorio
for a, b in ((P0 - .07, P0 + .006), (P1 - .006, P1 + .07)): caja('marco1', a, b, -.03, .13, 0, PH + .07, M_NOGAL, .006)
caja('marco1', P0 - .074, P1 + .074, -.034, .134, PH - .006, PH + .074, M_NOGAL_H, .006)
ANG = math.radians(98)
hoja = caja('hoja', -.42, .42, -.022, .022, .01, PH - .01, M_NOGAL, .005)
hx, hy = P0 + .012, .125
hoja.location = (hx + .42 * math.cos(ANG), hy + .42 * math.sin(ANG), PH / 2)
hoja.rotation_euler = (0, 0, ANG)
caja('sala1_piso', P0 - .8, P1 + .8, .12, 2.6, -.1, 0, M_ROBLE, 0)
caja('sala1_fondo', P0 - .8, P1 + .8, 2.6, 2.7, 0, H, M_PARED, 0)
caja('sala1_i', P0 - .85, P0 - .8, .12, 2.6, 0, H, M_PARED, 0)
caja('sala1_d', P1 + .8, P1 + .85, .12, 2.6, 0, H, M_PARED, 0)

# panel de listones detrás de los pacientes
L0, L1 = -2.18, 1.50
caja('panel', L0, L1, -.012, 0, .10, H - .02, M_NEGRO, 0)
n = 62; paso = (L1 - L0) / n
for i in range(n):
    x = L0 + paso * (i + .5)
    caja('liston', x - paso * .34, x + paso * .34, -.042, -.010, .10, H - .02, M_ROBLE, .004)
LTX, LT0, LT1 = -.55, 2.02, 2.60
caja('tablero', LTX - 1.36, LTX + 1.36, -.066, -.042, LT0, LT1, M_VERDE, .006)
texto('Centro de Práctica Psicológica', LTX, -.076, 2.40, .205, M_ROTULO, prof=.007)
caja('filete', LTX - .20, LTX + .20, -.069, -.066, 2.263, 2.269, M_LATON, 0)

# archivo clínico
def estante(x0, x1, alto, prof, niveles, mat, relleno, encabezado):
    caja('lat', x0, x0 + .03, -prof, 0, 0, alto, mat); caja('lat', x1 - .03, x1, -prof, 0, 0, alto, mat)
    caja('esp', x0, x1, -.015, 0, 0, alto, mat, 0)
    caja('enc', x0, x1, -prof - .012, 0, alto - .02, alto + .17, M_VERDE, .006)
    texto(encabezado, (x0 + x1) / 2, -prof - .0135, alto + .070, .112, M_ROTULO, prof=.0015, entre=1.04)
    dz = (alto - .10) / niveles
    for k in range(niveles + 1):
        z = .08 + dz * k
        caja('rep', x0, x1, -prof, 0, z - .025, z, M_NOGAL_H, .003)
        if k < niveles: relleno(x0 + .04, x1 - .04, z, dz - .04, prof, k)

C_CARP = [(.52, .40, .22), (.60, .50, .33), (.13, .22, .17), (.42, .16, .11), (.70, .62, .48), (.20, .15, .28)]
M_CARP = [nuevo(f'carp{i}', c, .75)[0] for i, c in enumerate(C_CARP)]
def carpetas(x0, x1, z, h, prof, k):
    x = x0
    while x < x1 - .03:
        if random.random() < .06: x += random.uniform(.03, .10); continue
        g = random.uniform(.018, .042)
        m = M_CARP[(k + (random.random() < .3) * random.randint(1, 5)) % 6]
        hh = h * random.uniform(.80, .86)
        caja('carp', x, x + g, -prof + random.uniform(.01, .035), -.03, z, z + hh, m, .003)
        caja('rotulo', x + g * .18, x + g * .82, -prof + .0085, -prof + .012, z + hh * .55, z + hh * .8, M_PAPEL, 0)
        x += g + .0015
estante(-W + .02, -2.86, 2.12, .36, 5, M_NOGAL, carpetas, 'Archivo clínico')

C_LIB = [(.12, .20, .18), (.40, .12, .09), (.55, .40, .16), (.70, .66, .58), (.10, .13, .24), (.26, .17, .30), (.32, .36, .26), (.62, .28, .14)]
M_LIB = [nuevo(f'lib{i}', c, .55)[0] for i, c in enumerate(C_LIB)]
def libros(x0, x1, z, h, prof, k):
    x = x0
    hueco = {1: .30, 3: .0, 4: .38, 2: .22}.get(k, .15)
    lim = x1 - hueco
    while x < lim - .03:
        g = random.uniform(.016, .046); hh = h * random.uniform(.60, .90)
        m = random.choice(M_LIB)
        caja('lib', x, x + g, -prof + random.uniform(.02, .08), -.04, z, z + hh, m, .004)
        if random.random() < .5:
            zz = z + hh * random.uniform(.62, .8)
            caja('banda', x + .001, x + g - .001, -prof + .0195, -prof + .05, zz, zz + .006, M_LATON, 0) if False else None
        x += g + .001
    c = (x1 - hueco / 2, -prof / 2, z)
    if k == 1: torno('jarron', [(0, 0), (.05, 0), (.085, .06), (.08, .12), (.035, .19), (.04, .215), (.032, .215), (.03, .18)], c, M_BARRO)
    if k == 2:
        for i in range(4): caja('pila', c[0] - .09, c[0] + .09 - i * .01, -prof + .05, -.08, z + i * .032, z + i * .032 + .03, M_LIB[(i * 3) % 8], .004)
    if k == 4: potos(c[0], c[1] - .03, z)

def hoja_malla(l, a, curva=.25, pliegue=.18, nu=9, nv=5):
    v, f = [], []
    for i in range(nu):
        t = i / (nu - 1); an = a * (math.sin(math.pi * min(1, t * .92 + .06)) ** .75) * (1 - t * .25)
        for j in range(nv):
            s = (j / (nv - 1) - .5) * 2
            v.append((s * an / 2, t * l, -curva * l * t * t + abs(s) * an * pliegue + .012 * l * math.sin(t * 17) * abs(s)))
    for i in range(nu - 1):
        for j in range(nv - 1):
            q = i * nv + j; f.append((q, q + 1, q + nv + 1, q + nv))
    return v, f

def mat_hoja(nombre, claro, oscuro):
    m, nt, b = nuevo(nombre, claro, .34)
    oi = nt.nodes.new('ShaderNodeObjectInfo'); r = rampa(nt, [(0, oscuro), (1, claro)])
    nt.links.new(oi.outputs['Random'], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs['Base Color'])
    b.inputs['Subsurface Weight'].default_value = .08
    b.inputs['Subsurface Radius'].default_value = (.01, .02, .005)
    return m
M_HOJA = mat_hoja('hoja', (.10, .20, .045), (.035, .095, .03))
M_POTO = mat_hoja('poto', (.20, .32, .06), (.07, .17, .04))
MALLAS = {}
def poner_hoja(clave, l, a, pos, rumbo, inclin, giro, mat, esc=1.0, curva=.25):
    if clave not in MALLAS:
        v, f = hoja_malla(l, a, curva); me = bpy.data.meshes.new(clave); me.from_pydata(v, [], f); me.update()
        for p in me.polygons: p.use_smooth = True
        me.materials.append(mat); MALLAS[clave] = me
    o = bpy.data.objects.new(clave, MALLAS[clave]); col.objects.link(o)
    o.location = pos; o.rotation_mode = 'ZXY'; o.rotation_euler = (inclin, giro, rumbo); o.scale = (esc,) * 3
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.render_levels = 1

def tallo(p0, p1, r, mat, combado=.0):
    cu = bpy.data.curves.new('tallo', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3
    s = cu.splines.new('BEZIER'); s.bezier_points.add(1)
    d = Vector(p1) - Vector(p0)
    for bp_, p, h in ((s.bezier_points[0], Vector(p0), Vector((0, 0, d.length * .4))), (s.bezier_points[1], Vector(p1), d * .3 + Vector((0, 0, -combado)))):
        bp_.co = p; bp_.handle_left = p - h; bp_.handle_right = p + h
    o = bpy.data.objects.new('tallo', cu); col.objects.link(o); cu.materials.append(mat)
M_TALLO = nuevo('tallo', (.16, .10, .055), .8)[0]
M_TALLOV = nuevo('tallov', (.14, .22, .07), .6)[0]

def maceta(x, y, r, h, mat):
    torno('maceta', [(0, 0), (r * .72, 0), (r * .78, .01), (r, h * .97), (r, h), (r * .92, h), (r * .90, h * .86)], (x, y, 0), mat)
    torno('tierra', [(0, h * .87), (r * .91, h * .87)], (x, y, 0), M_TIERRA)

def ficus(x, y, alto):
    maceta(x, y, .20, .36, M_BARRO)
    for k in range(3):
        a = k * 2.1 + .4; cima = (x + .13 * math.cos(a), y + .13 * math.sin(a), alto - .22 * k)
        tallo((x + .03 * math.cos(a), y + .03 * math.sin(a), .30), cima, .012, M_TALLO)
        for i in range(24):
            t = .34 + .66 * i / 23; rum = i * 2.4 + k
            p = [x + (.03 + .10 * t) * math.cos(a), y + (.03 + .10 * t) * math.sin(a), .30 + (cima[2] - .30) * t]
            poner_hoja('ficus', .30, .17, p, rum, .75 - 1.0 * (1 - t) + random.uniform(-.2, .3), random.uniform(-.25, .25), M_HOJA, random.uniform(.68, 1.05))

def sansevieria(x, y, r, h, n_, alto, z=0):
    maceta(x, y, r, h, M_BLANCO)
    m, nt, b = nuevo('sanse', (.10, .17, .08), .4)
    mp = coords(nt, (3, 3, 26)); nn = nt.nodes.new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value = 1.6; nn.inputs['Distortion'].default_value = 1
    nt.links.new(mp.outputs[0], nn.inputs['Vector']); rr = rampa(nt, [(.42, (.035, .085, .045)), (.58, (.17, .25, .12))])
    nt.links.new(nn.outputs[0], rr.inputs[0]); nt.links.new(rr.outputs[0], b.inputs['Base Color'])
    M_BORDE = nuevo('borde', (.45, .42, .13), .45)[0]
    for i in range(n_):
        a = i * 2.4; rad = r * .62 * math.sqrt((i + .5) / n_); L = alto * random.uniform(.62, 1); inc = random.uniform(.03, .20)
        bx, by = x + rad * math.cos(a), y + rad * math.sin(a); g0 = random.uniform(0, math.pi); tw = random.uniform(-.7, .7)
        v, f, bor = [], [], []
        N = 16
        for k in range(N):
            t = k / (N - 1); w = .034 * (1 - .15 * t) * (1 - max(0, t - .72) / .28) ** .7 + .0006
            g = g0 + tw * t; cx = bx + inc * L * t * t * math.cos(a); cy = by + inc * L * t * t * math.sin(a); cz = h * .85 + L * t
            for s in (-1, -.8, 0, .8, 1):
                v.append((cx + s * w * math.cos(g) - (1 - s * s) * .012 * math.sin(g), cy + s * w * math.sin(g) + (1 - s * s) * .012 * math.cos(g), cz))
        for k in range(N - 1):
            for j in range(4): q = k * 5 + j; f.append((q, q + 1, q + 6, q + 5))
        o = malla('sanse', v, f, m); o.data.materials.append(M_BORDE)
        for q, p in enumerate(o.data.polygons):
            if q % 4 in (0, 3): p.material_index = 1
        so = o.modifiers.new('g', 'SOLIDIFY'); so.thickness = .004

def potos(x, y, z):
    torno('mp', [(0, 0), (.055, 0), (.075, .10), (.075, .11), (.066, .11), (.064, .09), (0, .09)], (x, y, z), M_BLANCO)
    for i in range(46):
        a = random.uniform(0, 2 * math.pi); r = random.uniform(.0, .10)
        poner_hoja('poto', .075, .058, (x + r * math.cos(a), y + r * math.sin(a) * .8, z + .11 + random.uniform(0, .09)), a - math.pi / 2, random.uniform(-.5, .5), random.uniform(-.4, .4), M_POTO, random.uniform(.8, 1.3))
    for g, larg in ((-.05, .62), (.02, .85), (.075, .45)):
        for i in range(int(larg / .045)):
            zz = z + .09 - i * .045; xx = x + g + .02 * math.sin(i * .9 + g * 40); yy = y - .15 - .012 * math.sin(i)
            poner_hoja('poto', .075, .058, (xx, yy, zz), math.pi + random.uniform(-1.2, 1.2), random.uniform(-1.0, -.4), random.uniform(-.4, .4), M_POTO, random.uniform(.75, 1.2))

estante(2.86, W - .06, 2.12, .32, 5, M_NOGAL, libros, 'Biblioteca')

# afiche de ayuda
def marco(x, z, a, h, mat):
    for (x0, x1, z0, z1) in ((x - a / 2, x + a / 2, z + h / 2 - .02, z + h / 2), (x - a / 2, x + a / 2, z - h / 2, z - h / 2 + .02), (x - a / 2, x - a / 2 + .02, z - h / 2, z + h / 2), (x + a / 2 - .02, x + a / 2, z - h / 2, z + h / 2)):
        caja('m', x0, x1, -.03, 0, z0, z1, mat, .003)
AX, AZ, AW, AH = -2.52, 1.62, .46, .66
caja('afiche', AX - AW / 2 + .015, AX + AW / 2 - .015, -.012, -.002, AZ - AH / 2 + .015, AZ + AH / 2 - .015, M_PAPEL, 0)
marco(AX, AZ, AW, AH, M_NOGAL)
caja('franja', AX - AW / 2 + .02, AX + AW / 2 - .02, -.0125, -.011, AZ - .10, AZ + .10, M_VERDE, 0)
texto('¿Necesitas\nhablar?', AX, -.014, AZ + .20, .062, M_TINTA)
texto('Línea 106', AX, -.014, AZ + .004, .080, M_PAPEL, 'georgiab.ttf')
texto('Gratis · 24 horas\nEmergencias: 123', AX, -.014, AZ - .20, .036, M_TINTA, 'segoeui.ttf')

# rótulo del consultorio
caja('rot1', (P0 + P1) / 2 - .30, (P0 + P1) / 2 + .30, -.022, 0, 2.25, 2.41, M_VERDE, .005)
texto('Consultorio 1', (P0 + P1) / 2, -.024, 2.326, .092, M_ROTULO, prof=.0015)
# rótulo saliente de supervisión
caja('rots', W - .62, W - .02, -.62, -.60, 2.27, 2.43, M_VERDE, .005)
caja('rotb', W - .02, W, -.64, -.58, 2.25, 2.45, M_METAL, .004)
texto('Supervisión', W - .32, -.622, 2.346, .094, M_ROTULO, prof=.0015)

# pantalla de turnos y reloj
TX, TZ, TW, TH = 1.16, 1.86, .56, .32
caja('tv', TX - TW / 2 - .012, TX + TW / 2 + .012, -.085, -.045, TZ - TH / 2 - .012, TZ + TH / 2 + .012, M_METAL, .006)
caja('tvp', TX - TW / 2, TX + TW / 2, -.087, -.084, TZ - TH / 2, TZ + TH / 2, M_PANTALLA, 0)
RX, RZ, RR = 3.40, 2.60, .155
torno_r = torno('reloj', [(0, 0), (RR, 0), (RR + .012, .006), (RR + .012, .035), (RR, .04), (RR - .006, .02)], (0, 0, 0), M_METAL, 64)
torno_r.rotation_euler = (math.pi / 2, 0, 0); torno_r.location = (RX, 0, RZ)
cara = torno('cara', [(0, .018), (RR - .004, .018)], (0, 0, 0), M_BLANCO, 64); cara.rotation_euler = (math.pi / 2, 0, 0); cara.location = (RX, 0, RZ)
for i in range(12):
    a = i * math.pi / 6; r = RR - .024; L = .012 if i % 3 else .020
    caja('marca', RX + r * math.sin(a) - .002, RX + r * math.sin(a) + .002, -.0215, -.019, RZ + r * math.cos(a) - L / 2, RZ + r * math.cos(a) + L / 2, M_TINTA, 0, (0, a, 0))

# mostrador
D0, D1, DY0, DY1 = -3.98, -1.62, -2.30, -1.62
caja('most', D0, D1 - .05, DY0 + .06, DY1, .08, 1.03, M_NEGRO, 0)
caja('most_z', D0, D1 - .09, DY0 + .10, DY1, 0, .08, M_METAL, 0)
nn_ = 44
for i in range(nn_):
    x = D0 + (D1 - .03 - D0) * (i + .5) / nn_
    caja('listm', x - .017, x + .017, DY0 + .03, DY0 + .065, .08, 1.03, M_ROBLE, .004)
for i in range(12):
    y = DY0 + .06 + (DY1 - DY0 - .06) * (i + .5) / 12
    caja('listl', D1 - .055, D1 - .02, y - .017, y + .017, .08, 1.03, M_ROBLE, .004)
caja('tapa', D0, D1 + .02, DY0, DY1 + .03, 1.03, 1.075, M_PIEDRA, .008)
TOP = 1.075
# agenda abierta
def agenda(cx, cy, rot):
    c, s = math.cos(rot), math.sin(rot)
    base = caja('pasta', cx - .215, cx + .215, cy - .15, cy + .15, TOP, TOP + .008, M_VERDE, .003, (0, 0, rot))
    for lado in (-1, 1):
        v, f = [], []
        N = 14
        for i in range(N):
            t = i / (N - 1); lx = lado * t * .205; lz = .010 + .020 * math.sin(math.pi * min(1, t * 1.15) ** .6) * (1 - t * .7)
            for ly in (-.142, .142): v.append((cx + lx * c - ly * s, cy + lx * s + ly * c, TOP + lz))
        for i in range(N - 1): f.append((i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1))
        malla('hojaag', v, f, M_PAPEL)
        for k in range(9):
            ly = .10 - k * .026
            for i in range(3, 12):
                t = i / 13; t2 = (i + .8) / 13
                if lado == -1 and random.random() < .25: continue
                zf = lambda q: .0112 + .020 * math.sin(math.pi * min(1, q * 1.15) ** .6) * (1 - q * .7)
                pts = [(lado * t * .205, ly), (lado * t2 * .205, ly), (lado * t2 * .205, ly + .0035), (lado * t * .205, ly + .0035)]
                malla('ren', [(cx + a * c - b * s, cy + a * s + b * c, TOP + zf(abs(a) / .205)) for a, b in pts], [(0, 1, 2, 3)], M_TINTA)
    pl = caja('pluma', -.07, .07, -.005, .005, -.005, .005, M_LATON, .004, (0, 0, rot + .9)); pl.location = (cx + .30, cy - .03, TOP + .006)
AGX, AGY = -2.22, -2.05
agenda(AGX, AGY, .10)
torno('timbre', [(0, .045), (.018, .045), (.05, .025), (.055, .008), (.06, .006), (.06, 0)], (-1.80, -2.08, TOP), M_LATON)
torno('timbre_b', [(0, .058), (.008, .056), (.008, .044)], (-1.80, -2.08, TOP), M_LATON)
# monitor de espaldas y teclado
caja('mon', -3.02, -2.52, -1.86, -1.83, TOP + .10, TOP + .42, M_BLANCO, .008, (0, 0, .12))
caja('mon_p', -2.80, -2.74, -1.84, -1.81, TOP, TOP + .2, M_BLANCO, .006)
caja('mon_b', -2.88, -2.66, -1.92, -1.74, TOP, TOP + .012, M_BLANCO, .005)
# lámpara de mesa
torno('lam_b', [(0, .02), (.06, .018), (.065, 0)], (-2.42, -1.74, TOP), M_LATON)
torno('lam_p', [(.006, 0), (.006, .30)], (-2.42, -1.74, TOP), M_LATON, 12)
m_pant, ntp, bp = nuevo('pantallal', (.85, .76, .60), .9); bp.inputs['Emission Color'].default_value = (1, .72, .42, 1); bp.inputs['Emission Strength'].default_value = 2.4 if NOCHE else .9
torno('lam_t', [(.115, .24), (.075, .42)], (-2.42, -1.74, TOP), m_pant)
# vaso con esferos
torno('vaso', [(0, .004), (.032, 0), (.035, .09), (.031, .09), (.029, .01)], (-1.93, -1.80, TOP), M_VERDE)
for i in range(5):
    a = i * 1.3; tallo((-1.93, -1.80, TOP + .01), (-1.93 + .03 * math.cos(a), -1.80 + .03 * math.sin(a), TOP + .15), .0035, [M_TINTA, M_LATON, M_CARP[3]][i % 3])

# alfombra
ALF = tejido('alfombra', (.40, .33, .23), (.17, .15, .11), 120)
caja('alf', -2.15, 1.45, -2.35, -.30, 0, .014, ALF, .006)
for y in (-2.27, -.38): caja('alfb', -2.11, 1.41, y - .012, y + .012, .010, .0155, M_VERDE, 0)

ficus(W - .42, -1.50, 1.92)
sansevieria(1.56 + 1.17, -.26, .105, .24, 13, .62)

# luminarias
sp = nuevo('aro', (.8, .79, .77), .4)[0]
LX = [-3.1, -1.6, -.35, .9, 2.15, 3.35]
calor = (1, .80, .56) if NOCHE else (1, .86, .68)
for y in (-.72, -2.9, -5.1):
    for x in LX:
        torno('aro', [(.052, H - .001), (.066, H - .006), (.066, H)], (x, y, 0), sp, 32)
        torno('foco', [(0, H - .002), (.052, H - .002)], (x, y, 0), luz_mat('foco', calor, 26 if NOCHE else 16), 32)
        l = bpy.data.lights.new('s', 'SPOT'); l.energy = (46 if NOCHE else 20) * (1 if y > -1 else .8); l.color = calor
        l.spot_size = math.radians(82); l.spot_blend = .8; l.shadow_soft_size = .05
        o = bpy.data.objects.new('s', l); col.objects.link(o); o.location = (x, y, H - .03)
# lámparas colgantes sobre el mostrador
for x in (-3.0, -2.15):
    tallo((x, -1.96, 2.32), (x, -1.96, H), .003, M_METAL)
    torno('campana', [(.012, .20), (.03, .19), (.10, .08), (.125, 0), (.119, 0), (.095, .075), (.028, .18)], (x, -1.96, 2.14), M_LATON)
    torno('bombillo', [(0, -.03), (.022, -.018), (.03, .008), (.02, .04), (.01, .06)], (x, -1.96, 2.19), luz_mat('bom', (1, .72, .40), 38 if NOCHE else 20), 24)
    l = bpy.data.lights.new('p', 'POINT'); l.energy = 16 if NOCHE else 7; l.color = (1, .74, .46); l.shadow_soft_size = .03
    o = bpy.data.objects.new('p', l); col.objects.link(o); o.location = (x, -1.96, 2.13)
def area(loc, rot, sx, sy, e, c, vis=False):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = e; l.color = c
    o = bpy.data.objects.new('a', l); col.objects.link(o); o.location = loc; o.rotation_euler = rot; o.visible_camera = vis; o.visible_glossy = False
    return o
area((2.16, 1.4, 2.8), (0, 0, 0), 1.4, 1.4, 40, (1, .84, .64))

# exterior
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
CIELO = {'manana': ((.62, .78, 1), 2.2), 'tarde': ((1, .80, .58), 1.7), 'noche': ((.05, .08, .20), .35), 'lluvia': ((.62, .70, .78), 1.0)}[MOMENTO]
bg.inputs[0].default_value = (*CIELO[0], 1); bg.inputs[1].default_value = CIELO[1]
m = bpy.data.materials.new('afuera'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
mp = coords(nt, (1, 1, 1)); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.5 if not NOCHE else 5; nz.inputs['Detail'].default_value = 5
nt.links.new(mp.outputs[0], nz.inputs['Vector'])
r = rampa(nt, {'manana': [(.34, (.04, .12, .03)), (.50, (.22, .40, .12)), (.66, (.80, .90, .95))],
               'tarde': [(.34, (.06, .09, .02)), (.50, (.45, .36, .10)), (.66, (1, .78, .48))],
               'lluvia': [(.34, (.05, .09, .05)), (.50, (.20, .27, .20)), (.66, (.58, .64, .68))],
               'noche': [(.40, (.004, .008, .02)), (.66, (.012, .02, .05)), (.74, (1, .62, .25))]}[MOMENTO])
nt.links.new(nz.outputs[0], r.inputs[0]); e = nt.nodes.new('ShaderNodeEmission'); ou = nt.nodes.new('ShaderNodeOutputMaterial')
e.inputs[1].default_value = {'manana': 3.0, 'tarde': 2.6, 'noche': 1.0, 'lluvia': 1.5}[MOMENTO]
nt.links.new(r.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], ou.inputs[0])
af = caja('afuera', -8.1, -8, -10, 6, -2, 5, m, 0); af.visible_diffuse = False; af.visible_shadow = False
if MOMENTO in ('manana', 'tarde'):
    s = bpy.data.lights.new('sol', 'SUN'); s.angle = math.radians(1.2)
    s.energy, s.color = (8.5, (1, .88, .70)) if MOMENTO == 'manana' else (8.0, (1, .64, .36))
    o = bpy.data.objects.new('sol', s); col.objects.link(o)
    d = Vector((1, .34, -.50)) if MOMENTO == 'manana' else Vector((1, .30, -.36))
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
yv = (V0 + V1) / 2
area((-W - .25, yv, (VZ0 + VZ1) / 2), (0, -math.pi / 2, 0), VZ1 - VZ0, V1 - V0, {'manana': 230, 'tarde': 150, 'noche': 16, 'lluvia': 120}[MOMENTO], {'manana': (.86, .94, 1), 'tarde': (1, .80, .60), 'noche': (.35, .5, 1), 'lluvia': (.80, .90, 1)}[MOMENTO])
# relleno desde detrás de la cámara, como el resto del cuarto
area((0, -7.2, 1.9), (math.radians(82), 0, 0), 5, 1.8, 26 if NOCHE else 34, (1, .84, .66) if NOCHE else (1, .94, .86))

# ---------- cámara ----------
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); col.objects.link(co); sc.camera = co
co.location = (0, -5.2, 1.50); co.rotation_euler = (math.pi / 2, 0, 0)
cam.sensor_width = 36; cam.lens = 18 / .95; cam.shift_y = -.018
sc.render.resolution_x = ANCHO; sc.render.resolution_y = round(ANCHO / ASPECTO); sc.render.resolution_percentage = 100
sc.render.engine = 'CYCLES'; cy = sc.cycles
cy.device = 'CPU'; cy.samples = MUESTRAS; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03
cy.use_denoising = True; cy.max_bounces = 7; cy.diffuse_bounces = 4; cy.glossy_bounces = 3; cy.transmission_bounces = 2
cy.sample_clamp_indirect = 6; cy.caustics_reflective = False; cy.caustics_refractive = False
sc.render.threads_mode = 'FIXED'; sc.render.threads = 6
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except TypeError as ex: print('LOOK', ex)
sc.view_settings.exposure = {'manana': -.42, 'tarde': -.22, 'noche': .05, 'lluvia': .05}[MOMENTO]
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = SALIDA

bpy.context.view_layer.update()
def p(x, y, z):
    v = world_to_camera_view(sc, co, Vector((x, y, z))); return [round(v.x * 100, 2), round((1 - v.y) * 100, 2)]
def rect(x0, x1, y, z0, z1):
    a, b = p(x0, y, z1), p(x1, y, z0); return [a[0], a[1], round(b[0] - a[0], 2), round(b[1] - a[1], 2)]
def marco_de(izq, der, abajo):
    return [[izq[0], der[1]], [der[0], der[1]], [der[0], abajo[1]], [izq[0], abajo[1]]]
def caja_de(*pts):
    xs, ys = [q[0] for q in pts], [q[1] for q in pts]
    return [min(xs), min(ys), round(max(xs) - min(xs), 2), round(max(ys) - min(ys), 2)]
datos = {
    'archivo': rect(-W + .02, -2.86, -.36, 0.7, 2.29), 'afiche': rect(AX - AW / 2, AX + AW / 2, 0, AZ - AH / 2, AZ + AH / 2),
    'servicio': rect(LTX - 1.1, LTX + 1.1, -.066, LT0 + .02, 2.25), 'puerta': rect(P0 - .07, P1 + .07, 0, 0, 2.41), 'biblioteca': rect(2.86, W - .06, -.32, 0, 2.29),
    'tv': rect(TX - TW / 2, TX + TW / 2, -.087, TZ - TH / 2, TZ + TH / 2), 'reloj': rect(RX - RR, RX + RR, -.018, RZ - RR, RZ + RR),
    'vano': marco_de(p(P0 + .006, -.03, 1), p(P1 - .006, .134, PH - .006), p(P1, .13, 0)),
    'supervision': caja_de(p(W - .62, -.62, 2.43), p(W, S1 + .05, 0), [99.6, 82]),
    'agenda': caja_de(p(-2.62, DY0, .62), p(D1, DY0, TOP), p(D1, DY1, TOP), p(-2.42, DY1, TOP + .10)),
    # solo la parte que no tapan el estante, el monitor ni el mostrador
    'ventana': [[0, 14.4], [7.7, 19.1], [7.7, 24.6], [6.1, 25.2], [6.1, 45.4], [0, 45.4]],
    'sillas': [{'x': p(x, -.95, 0)[0], 'y': p(x, -.95, 0)[1]} for x in (-1.72, -.84, .04, .92)],
    'metro': round(p(0, -.95, 0)[1] - p(0, -.95, 1)[1], 3),
}
json.dump(datos, open(SALIDA.rsplit('.', 1)[0] + '.json', 'w'), indent=1)
if MUESTRAS: bpy.ops.render.render(write_still=True)
print('LISTO', SALIDA)
