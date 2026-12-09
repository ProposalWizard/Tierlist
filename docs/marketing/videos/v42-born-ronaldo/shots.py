"""The shot list. One entry per script line (lines.json index). Read shotlib.py for the words.
Run `python3 shots.py` to write shots.json (absolute times from timeline.json)."""
from shotlib import *

L = {}
RED_CROWD = ['#c8202a', '#e8e4da', '#2a2a2a']
LIV_CROWD = ['#b0151e', '#d8262e', '#f2ece0', '#9a1219']
PT_CROWD = ['#c8202a', '#1f7a3a', '#e8e4da', '#c8202a']
WHITE_CROWD = ['#f4f1ea', '#e0b43a', '#d9d4c8', '#2a2a2a']
GREEN_CROWD = ['#1f7a3a', '#f4f1ea', '#2a2a2a', '#1f7a3a']
NASSR_CROWD = ['#ffd100', '#004c97', '#f4f1ea', '#ffd100']

def baby(**o): return ('room', o)

# ================================================================ COLD OPEN
L[0] = [S(('plane', {'iou': 1}), ov=[tag('PAID OFF: A DEBT', t=0.5)], tint=('#2e7d4f', .18), cut='hard', f=(960, 760)),
        S(('plane', {'iou': 1}), at='At', z=(1.5, 1.56), f=(980, 760), tint=('#2e7d4f', .18), cut='hard')]
L[1] = [S(ST('dressing', {'col': '#7a1a1a'}, CR(hx=900, hy=330, u=44, kit='portugal', expr='shock', arms='down'),
             MAN(hx=1620, hy=300, u=46, kit='suit', expr='sad', arms='phone', crop=True)), drain=0.0, cut='hard', sfx='impact', z=(1.3, 1.38), f=(1150, 420))]
L[2] = [S(ST('stadium', {'crowd': LIV_CROWD, 'grass': '#3d6e42'}, I('scarves', cols=['#c8202a', '#f2ece0'], ph=0), I('glow', x=960, y=420, rx=900, ry=420, op=.55)),
          ov=[pill('7th MINUTE', x=1480, y=860, ang=-4)], sat=.45, cut='hard', anim=('scarves.ph', [0, .5, 1, .5], 4))]
L[3] = [S(baby(expr='wonder'), ov=[rew(t=0, until=0.9), age('AGE 0', w='baby', t=.1),
            pill('GOALS', x=380, y=330, w=('No', 1), ang=-6), cross(380, 330, w='goals', t=.3, r=60),
            pill('MONEY', x=380, y=560, w=('No', 2), ang=4), cross(380, 560, w='money', t=.3, r=60),
            pill('BOOTS', x=380, y=790, w='Not', ang=-3), cross(380, 790, w='boots', t=.3, r=60)],
          sat=.55, cut='vhs', vhs=1.0, f=(1060, 560))]

# ================================================================ I. THE CHILD NOBODY PLANNED
L[4] = [S(('hill', {'time': 'dawn'}), ov=[pill('FUNCHAL, MADEIRA', x=520, y=200), stamp('5 FEB 1985', x=1440, y=860, w='fifth')], sat=.75, cut='fade')]
L[5] = [S(ST('room', {'wall': '#e6ddcc'}, I('glow', x=960, y=520, rx=700, ry=500, op=.7), I('babyArms', x=960, y=560, r=170)), ov=[], sat=.7, z=(1.4, 1.5), f=(960, 560)),
        S(('siblings', {}), at='The', ov=[tag('YOUNGEST OF 4', t=.2)], sat=.7, f=(1380, 700))]
L[6] = [S(('chapel', {}), sat=.7, f=(1550, 700)),
        S(ST('room', {'wall': '#d9d0c0'}, FAM('godfather', 960, 1000, scale=1.6)), at='Your', ov=[tag('GODFATHER: FERNÃO')], sat=.7, f=(960, 420)),
        S(('chapel', {}), at='the', sat=.7, z=(1.35, 1.42), f=(1500, 600)),
        S(('dadWork', {'mode': 'bag'}), at=('Your', 2), ov=[pill('ANDORINHA', x=1460, y=220)], sat=.7)]
L[7] = [S(('siblings', {}), ov=[pill('ELMA ~12', x=700, y=300, w='Elma'), pill('HUGO ~10', x=1060, y=260, w='Hugo', ang=4), pill('KATIA ~8', x=1400, y=320, w='Katia')], sat=.7, z=(1.0, 1.03))]
L[8] = [S(baby(expr='neutral'), z=(1.15, 1.5), f=(1060, 540), sat=.6)]
L[9] = [S(baby(expr='neutral'), ov=[stamp('NOT PLANNED', x=1300, y=820, fs=96, w='planned.')], z=(1.45, 1.48), f=(1060, 540), sat=.45, cut='hard')]
L[10] = [S(('kitchen', {'mode': 'coins'}), sat=.35, cut='hard'),
         S(('kitchen', {'mode': 'coins'}), at='Your', z=(1.6, 1.7), f=(600, 600), sat=.35)]
L[11] = [S(('book', {}), ov=[tag('HER BOOK, 2014', t=.3)], sat=.4),
         S(('book', {}), at='The', z=(1.4, 1.48), f=(1200, 420), sat=.35)]
L[12] = [S(('runner', {}), ov=[pill('WARM BEER', x=520, y=260, w='warm')], sat=.6, pan=(-60, 0))]
L[13] = [S(baby(expr='closed'), sat=.5, z=(1.05, 1.2), f=(1060, 560))]
L[14] = [S(('laughTable', {}), ov=[tag('PARAPHRASE, HIS JOKE', t=.3)], sat=1.0, cut='hard'),
         S(('laughTable', {}), at='She', z=(1.5, 1.56), f=(1500, 560), sat=1.0, cut='hard'),
         S(('laughTable', {}), at='And', z=(1.5, 1.56), f=(780, 560), sat=.85, cut='hard')]
L[15] = [S(baby(expr='wonder', question=1), sat=.55, cut='hard', sfx='whoosh')]
L[16] = [S(('tv', {}), ov=[pill('RONALD → RONALDO', x=960, y=150, ang=-3, w='Ronald')], sat=.6),
         S(('tv', {}), at='Your', z=(1.4, 1.46), f=(1180, 640), sat=.6)]
L[17] = [S(('dadWork', {'mode': 'rake'}), sat=.65, f=(960, 600)),
         S(('dadWork', {'mode': 'bag'}), at='On', ov=[tag('KIT MAN', w='kit')], sat=.65)]
L[18] = [S(('kitchen', {'mode': 'cooker'}), sat=.6, f=(1300, 560), z=(1.25, 1.3))]
L[19] = [S(('hill', {'time': 'day', 'pin': 1}), ov=[tag('SANTO ANTÓNIO', t=.4)], sat=.7, z=(1.12, 1.0)),
         S(('hill', {'time': 'day', 'pin': 1}), at='One', z=(1.25, 1.3), f=(1300, 700), sat=.6)]
L[20] = [S(('house', {}), sat=.65),
         S(('house', {}), at='A', z=(1.6, 1.68), f=(1230, 520), sat=.6),
         S(('house', {}), at='tin', z=(1.6, 1.66), f=(980, 290), sat=.6),
         S(('house', {'faces': 1}), at='Six', ov=[pill('6 PEOPLE', x=420, y=200, w='people')], sat=.65, z=(1.3, 1.36), f=(920, 520))]
L[21] = [S(('house', {'faces': 1}), ov=[cap('REMEMBER THIS HOUSE', t=0.05, anim='slam')], sepia=.85, z=(1.04, 1.04), cut='hard', sfx='impact')]
L[22] = [S(('house', {'dadNight': 1, 'night': 1}), ov=[tag('ANGOLA', w='Angola.')], sat=.25, cut='fade'),
         S(('house', {'dadNight': 1, 'night': 1}), at='Some', z=(1.6, 1.68), f=(1250, 460), sat=.2)]

# ================================================================ II. THE LITTLE BEE WHO CRIED
JUG = ('b', [0, .17, .33, .5, .67, .83], 8)
def seq(a, b, n): return [a + (b - a) * k / (n - 1) for k in range(n)]
L[23] = [S(('lane', {'mode': 'juggle', 'b': 0}), sat=.95, anim=JUG, z=(1.3, 1.1), f=(1000, 600), cut='fade')]
L[24] = [S(('lane', {'mode': 'juggle', 'b': 0}), ov=[age('AGE 6', w='Age'), pill('ALONE', x=1480, y=860, w='Alone')], anim=JUG, sat=.95, f=(960, 640))]
L[25] = [S(('lane', {'mode': 'juggle', 'b': 0}), ov=[pill('NEVER TOUCHED THE GROUND', x=960, y=180, ang=-3, w='never')], anim=('b', [0, .1, .2, .3, .4, .5, .6, .7, .8, .9], 5), z=(1.45, 1.52), f=(980, 560), cut='hard')]
L[26] = [S(('hands', {}), sat=.75, pan=(80, 0), f=(960, 560))]
L[27] = [S(('hands', {}), ov=[cap('REMEMBER THAT HAND', t=.05, anim='slam')], z=(1.7, 1.7), f=(900, 600), sepia=.5, cut='hard', sfx='impact')]
L[28] = [S(('pitch', {'mode': 'wide'}), ov=[age('AGE 7', w='Age'), pill('MOSTLY 7-A-SIDE', x=1400, y=200, w='Mostly')], sat=.85)]
L[29] = [S(('pitch', {'mode': 'dad'}), ov=[tag('KIT MAN', w='kit')], sat=.85)]
L[30] = [S(('pitch', {'mode': 'zip'}), sat=.95, cut='hard', pan=(140, 0))]
L[31] = [S(('pitch', {'mode': 'zip'}), sat=.9, z=(1.3, 1.36)),
         S(('pitch', {'mode': 'bee'}), at='Abelhinha', ov=[pill('ABELHINHA = LITTLE BEE', x=960, y=170, ang=-4)], sat=.95, z=(1.15, 1.22))]
L[32] = [S(('pitch', {'mode': 'cry'}), ov=[stamp('CRYBABY', x=1420, y=300, w='Crybaby', fs=96)], sat=.8, cut='hard')]
L[33] = [S(('pitch', {'mode': 'cry'}), z=(1.4, 1.46), f=(760, 640), sat=.75),
         S(('pitch', {'mode': 'lost'}), at=('When', 2), ov=[pill('LOST', x=1400, y=220, w='lose')], sat=.7, cut='hard')]
L[34] = [S(('pitch', {'mode': 'tear'}), ov=[cap('REMEMBER THOSE TEARS', t=.05, anim='slam')], z=(1.3, 1.3), sepia=.5, cut='hard', sfx='impact')]
L[35] = [S(('pitch', {'mode': 'nacional'}), ov=[age('AGE 10', w='Age'), tag('CD NACIONAL', w='Nacional')], sat=.85),
         S(('kitchen', {'mode': 'godfather'}), at='Your', ov=[tag('GODFATHER + MUM', w='talks')], sat=.7)]
L[36] = [S(('sea', {'p': .1}), ov=[textR('SORT OF.', 1500, 900, fs=90, w='Sort', anim='slam', sfx='impact')], anim=('p', seq(.1, .9, 26), 8), sat=.6)]
L[37] = [S(('desk', {}), ov=[tag('DEBT', w='owe')], sat=.7),
         S(('desk', {}), at='Training', z=(1.4, 1.46), f=(960, 560), sat=.7)]
L[38] = [S(('desk', {}), ov=[count(0, 25000, '€{v:,.0f}', y=600, fs=180, dur=1.2, w='twenty'), small('(5,000 CONTOS)', y=760, w='euros')], sat=.6, z=(1.1, 1.14))]
L[39] = [S(('desk', {}), sat=.7, cut='hard'),
         S(('desk', {'torn': 1, 'kid': 1}), at='And', sat=.75, cut='hard', sfx='rip')]
L[40] = [S(('desk', {'torn': 1, 'kid': 1}), ov=[stamp('PAID IN FULL', x=1350, y=330, w='payment', fs=96)], z=(1.25, 1.3), f=(960, 620), sat=.6, cut='hard')]

# ================================================================ III. ALONE IN LISBON
L[41] = [S(ST('room', {'wall': '#d6cdbd'}), ov=[cal('YEAR', '1997', t=.1), age('AGE 12', w='Age')], sat=.8, cut='hard')]
L[42] = [S(('plane', {}), ov=[tag('2 TICKETS', w='two')], sat=.8, f=(700, 760)),
         S(('planeWindow', {}), at='Your', sat=.8, z=(1.1, 1.2))]
L[43] = [S(('training', {}), ov=[pill('3-DAY TRIAL', x=520, y=220, w='Three'), tick(1600, 300, w='keep', sfx='ding')], sat=.9)]
L[44] = [S(('lisbon', {}), sat=.75, z=(1.3, 1.0), f=(1240, 900), cut='hard', sfx='whoosh')]
L[45] = [S(('laugh', {}), sat=.75)]
L[46] = [S(('dorm', {'ring': 1}), ov=[pill('JOSÉ SEMEDO', x=1400, y=220, w='José')], sat=.8),
         S(('clock', {'h': 8, 'm': 50}), at=("You're", 1), ov=[stamp('LATE', x=1400, y=820, w='lot')], anim=('m', [50, 52, 54, 56, 58, 0], 4), sat=.8, cut='hard')]
L[47] = [S(('dorm', {'night': 1}), ov=[tag('HOMESICK', t=.4)], sat=.55),
         S(('dorm', {'night': 1}), at='A', z=(1.45, 1.5), f=(1000, 520), sat=.5)]
L[48] = [S(('map', {'kind': 'pt', 'dir': -1, 'p': 0}), anim=('p', seq(0, 1, 20), 8), sat=.7),
         S(('map', {'kind': 'pt', 'dir': 1, 'p': 0}), at='Your', anim=('p', seq(0, 1, 16), 8), sat=.8)]
L[49] = [S(('classroom', {}), sat=.75),
         S(('classroom', {}), at='You', z=(1.35, 1.4), f=(700, 520), ov=[stamp('EXPELLED', x=1350, y=820, w='expelled', fs=96)], sat=.7, cut='hard')]
L[50] = [S(('alley', {'mode': 'door'}), sat=.8, z=(1.0, 1.12), f=(960, 420), cut='hard')]
L[51] = [S(('alley', {'mode': 'boys'}), sat=.8),
         S(('alley', {'mode': 'boys'}), at='You', z=(1.4, 1.46), f=(960, 600), sat=.8)]
L[52] = [S(ST('room', {'wall': '#3a2c26'}, I('glow', x=960, y=480, rx=600, ry=500, op=.9), FAM('edna', 960, 1060, scale=1.7)), ov=[pill('EDNA', x=1400, y=300, w='Edna')], z=(1.1, 1.16), f=(960, 400), sat=.9)]
L[53] = [S(('alley', {'mode': 'boys'}), ov=[cap('REMEMBER THOSE BURGERS', t=.05, anim='slam')], z=(1.5, 1.5), f=(960, 640), sepia=.5, cut='hard', sfx='impact')]
L[54] = [S(('ecg', {'ph': 0}), anim=('ph', seq(0, 1, 12), 12), cut='hard', sfx='beep', nosplit=True),
         S(('bench15', {'beat': 0}), at="It's", anim=('beat', [0, 1, .4, 0], 6), sat=.85, z=(1.3, 1.36), f=(1100, 600))]
L[55] = [S(('bench15', {'beat': 0}), ov=[age('AGE 15', w='Age'), pill('TACHYCARDIA = RACING HEART', x=700, y=200, w='races')], anim=('beat', [0, 1, .4, 0], 8), sat=.9)]
L[56] = [S(('doctor', {}), ov=[textR('CAREER OVER?', 1400, 900, fs=84, w='career', anim='slam', sfx='impact')], sat=.75)]
L[57] = [S(('heartDiagram', {'glow': 0}), anim=('glow', [0, .5, 1, .5], 6), sat=.85)]
L[58] = [S(('clock', {'h': 8, 'm': 0}), anim=('h', [8, 9, 10, 11, 12, 1, 2, 3, 4, 5], 6), sat=.8, nosplit=True),
         S(('training', {}), at='Training', sat=.9, pan=(120, 0))]
L[59] = [S(('ecg', {'ph': 0, 'calm': 1}), ov=[cap('REMEMBER THAT HEART', t=.05, anim='slam')], anim=('ph', seq(0, 1, 10), 6), sepia=.5, cut='hard', sfx='impact')]
L[60] = [S(ST('stadium', {'crowd': GREEN_CROWD}, KID(x=960, y=1000, h=560, pose='run', kit='sporting', expr='determined')), ov=[age('AGE 17', w='Age'), pill('14 AUG 2002', x=1460, y=200, w='first')], sat=1.15, cut='hard', sfx='roar'),
         S(ST('stadium', {'crowd': GREEN_CROWD}, KID(x=960, y=1000, h=560, pose='run', kit='sporting', expr='determined')), at='A', ov=[pill('v INTER · UCL QUALIFIER', x=600, y=860, w='Inter')], z=(1.4, 1.46), f=(960, 560), sat=1.15)]

# ================================================================ IV. THE NUMBER SEVEN
STGREEN = ('stadium', {'crowd': GREEN_CROWD, 'night': False})
def stadium(crowd=RED_CROWD, night=True, **k): b = {'crowd': crowd, 'night': night}; b.update(k); return b
L[61] = [S(ST('stadium', stadium(GREEN_CROWD), KID(x=960, y=1000, h=560, pose='stand', kit='sporting', expr='neutral')), sat=1.0, cut='hard', nosplit=True),
         S(ST('stadium', stadium(GREEN_CROWD), CR(hx=960, hy=300, u=48, kit='sporting', expr='determined', arms='hips')), at='And', ov=[age('AGE 18', w='Gone', t=.1)], cut='shatter', sat=1.05, z=(1.0, 1.06), f=(960, 400))]
L[62] = [S(ST('stadium', stadium(GREEN_CROWD, night=False)), ov=[pill('AUG 2003 · NEW STADIUM', x=600, y=200, w='August')], sat=1.0, z=(1.0, 1.08)),
         S(ST('stadium', stadium(GREEN_CROWD, night=False), MAN(hx=1300, hy=330, u=40, kit='united', expr='neutral', arms='relaxed', flip=True), CR(hx=640, hy=330, u=40, kit='sporting', expr='grin', arms='relaxed')), at='Against', sat=1.0)]
L[63] = [S(ST('stadium', stadium(GREEN_CROWD, night=False), MAN(hx=1350, hy=360, u=36, kit='united', expr='shock', arms='up', legs='wide', flip=True), CR(hx=820, hy=320, u=42, kit='sporting', expr='grin', arms='relaxed', legs='run')), sat=1.0, pan=(-120, 0)),
         S(ST('stadium', stadium(GREEN_CROWD, night=False), CR(hx=960, hy=330, u=46, kit='sporting', expr='shout', arms='siu')), at='Sporting', ov=[score('SPORTING', '3-1', 'MAN UTD', w='three')], sat=1.05, cut='hard')]
L[64] = [S(ST('room', {'wall': '#d9d0c0'}), ov=[cal('AUG', '6 → 12', t=.1)], sat=.9, cut='hard'),
         S(ST('desk', {}, I('contract', x=820, y=560, head='CONTRACT'), I('pen', x=1180, y=520)), at='Twelve', ov=[counter('£12M', x=1450, y=860, fs=160, w='million')], sat=1.0)]
L[65] = [S(ST('dressing', {'col': '#5a1414'}, I('shirt', x=960, y=560, kit='united', num='28', hanger=1, s=1.1)), ov=[pill('28?', x=1400, y=260, w='twenty-eight')], sat=1.0, cut='hard')]
L[66] = [S(ST('dressing', {'col': '#5a1414'}, I('shirt', x=960, y=560, kit='united', num='7', hanger=1, s=1.1)), ov=[], sat=1.0, cut='hard', sfx='impact', z=(1.2, 1.26)),
         S(ST('dressing', {'col': '#5a1414'}, I('dim', op=.35), I('shirt', x=960, y=560, kit='united', num='7', hanger=1, s=1.1)), at='The', ov=[textR('BEST', 420, 860, fs=70, w='Best', anim='fade'), textR('CANTONA', 960, 940, fs=70, w='Cantona', anim='fade'), textR('BECKHAM', 1500, 860, fs=70, w='Beckham', anim='fade')], sepia=.35)]
L[67] = [S(ST('dressing', {'col': '#5a1414'}, I('shirt', x=960, y=560, kit='united', num='7', hanger=1, s=1.1)), ov=[cap('REMEMBER THAT NUMBER', t=.05, anim='slam')], z=(1.35, 1.35), f=(960, 560), sepia=.5, cut='hard', sfx='impact')]
L[68] = [S(ST('stadium', stadium(PT_CROWD, night=False)), ov=[textR('AT HOME', 960, 900, fs=110, w='At', anim='slam', sfx='impact')], sat=1.0)]
L[69] = [S(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=320, u=44, kit='portugal', expr='determined', arms='hips')), ov=[age('AGE 19', w='Age'), pill('EURO 2004 FINAL · LISBON', x=1300, y=860, w='Euro')], sat=1.0),
         S(ST('stadium', stadium(PT_CROWD)), at='Portugal', ov=[pill('PORTUGAL v GREECE', x=960, y=200, ang=-3)], z=(1.2, 1.1), sat=1.0)]
L[70] = [S(ST('stadium', stadium(['#f2f2f2', '#2a5db0', '#c8202a']), MAN(hx=960, hy=320, u=44, kit='greece', expr='shout', arms='up')), ov=[score('GREECE', '1-0', 'PORTUGAL', t=.1)], sat=.7, cut='hard')]
L[71] = [S(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=380, u=48, kit='portugal', expr='cry', arms='faceHands', legs='kneel')), drain=.45, sat=.7)]
L[72] = [S(SPLIT(('pitch', {'mode': 'cry'}), ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=380, u=48, kit='portugal', expr='cry', arms='faceHands', legs='kneel'))), ov=[textR('AGE 7', 480, 1000, fs=56, t=.2), textR('AGE 19', 1440, 1000, fs=56, t=.2)], sat=.75, nosplit=True)]
L[73] = [S(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=380, u=48, kit='portugal', expr='cry', arms='faceHands', legs='kneel')), ov=[cap('REMEMBER LISBON', t=.05, anim='slam')], z=(1.3, 1.3), f=(960, 520), sepia=.5, cut='hard', sfx='impact')]
L[74] = [S(ST('londonWindow', {'ph': 0}), ov=[tag('LONDON', w='London')], anim=('bg.ph', seq(0, 1, 8), 8), sat=.35)]
L[75] = [S(ST('corridor', {}), ov=[pill('SEPT 2005 · MOSCOW', x=600, y=200, w='September')], sat=.6),
         S(ST('corridor', {}), at='And', z=(1.5, 1.7), f=(1080, 600), sat=.5)]
L[76] = [S(ST('corridor', {}), ov=[midroll(w='Quick')], sat=.35, z=(1.7, 1.7), f=(1080, 600), nosplit=True)]
L[77] = [S(BLACK(), ov=[small('SEPT 2005', y=560, t=.6)], cut='hard', nosplit=True),
         S(ST('corridor', {}), at='In', sat=0.0, z=(1.6, 1.62), f=(1080, 600), cut='black')]
L[78] = [S(('hands', {'bigFade': 1}), anim=('bigFade', seq(1, 0, 22) + [0] * 30, 8), sepia=.85, z=(1.25, 1.3), f=(960, 580), nosplit=True)]
L[79] = [S(ST('tunnel', {}, CR(hx=960, hy=360, u=42, kit='portugal', expr='sad', arms='down')), ov=[age('AGE 20', w='The')], sat=.12),
         S(ST('tunnel', {}, CR(hx=960, hy=360, u=42, kit='portugal', expr='determined', arms='down')), at=('You', 2), z=(1.6, 1.66), f=(960, 400), sat=.12)]
L[80] = [S(ST('stadium', stadium(PT_CROWD)), ov=[score('RUSSIA', '0-0', 'PORTUGAL', t=.1)], sat=.2, cut='hard')]
L[81] = [S(ST('moscow', {}), ov=[small('MOSCOW', y=980, t=.2)], sat=.3, z=(1.15, 1.1))]
L[82] = [S(('house', {}), sepia=.85, cut='hard'),
         S(('house', {}), at='Knocked', sepia=.85, z=(1.4, 1.46), f=(960, 500), cut='hard', sfx='impact'),
         S(('house', {'carpark': 1}), at='Today', sat=.45, cut='fade')]

# ================================================================ V. THE VILLAIN WHO WON EVERYTHING
ENG_CROWD = ['#f4f4f4', '#c8202a', '#f4f4f4', '#2a2a2a']
CHE_CROWD = ['#c8202a', '#1f4fb0', '#e8e4da', '#c8202a', '#1f4fb0']
CAB = ('<g transform="translate(960 560)"><rect x="-520" y="-380" width="1040" height="760" fill="#3a2a20" stroke="#1b1411" stroke-width="10"/>'
       '<rect x="-480" y="-340" width="960" height="680" fill="#1d1612"/><path d="M-480 -110 H480 M-480 120 H480" stroke="#5a4636" stroke-width="16"/>'
       '<rect x="-480" y="-340" width="960" height="680" fill="#9cc0d0" opacity=".12"/><path d="M-420 -320 L-260 330" stroke="#fff" stroke-width="10" opacity=".15"/>'
       '<g transform="translate(0 -230)"><rect x="-110" y="-60" width="220" height="120" fill="#1f7a3a"/><rect x="-110" y="-60" width="90" height="120" fill="#1f7a3a"/><rect x="-20" y="-60" width="130" height="120" fill="#c8202a"/></g></g>')
def wide_pt(**k): return ST('stadium', stadium(PT_CROWD, **k))
L[83] = [S(ST('stadium', stadium(PT_CROWD + ENG_CROWD, night=False), CR(hx=960, hy=330, u=42, kit='portugal', expr='determined', arms='hips')), ov=[age('AGE 21', w='Age'), pill('WORLD CUP 2006', x=1420, y=220, w='World')], sat=1.0),
         S(ST('stadium', stadium(PT_CROWD + ENG_CROWD, night=False), MAN(hx=1300, hy=330, u=40, kit='england', expr='neutral', arms='hips', flip=True), CR(hx=640, hy=330, u=40, kit='portugal', expr='determined', arms='hips')), at='Portugal', sat=1.0)]
L[84] = [S(ST('stadium', stadium(PT_CROWD + ENG_CROWD, night=False), I('redCard', x=960, y=560, rot=-8)), ov=[pill('SENT OFF', x=1400, y=240, w='sent')], sat=1.0, cut='hard', sfx='whistle'),
         S(ST('stadium', stadium(PT_CROWD + ENG_CROWD, night=False), CR(hx=960, hy=600, u=96, kit='portugal', expr='wink', arms='down', crop=True)), at=('You', 1), ov=[pill('THE WINK', x=520, y=800, w='wink')], sat=1.0, z=(1.0, 1.06), f=(960, 420))]
L[85] = [S(ST('stadium', stadium(PT_CROWD + ENG_CROWD, night=False), I('goal', x=960, y=640, bulge=1), I('ball', x=1060, y=560, r=26)), sat=1.0, cut='hard', sfx='net'),
         S(ST('stadium', stadium(PT_CROWD + ENG_CROWD, night=False), CR(hx=960, hy=330, u=46, kit='portugal', expr='shout', arms='siu')), at='winning', sat=1.05, cut='hard', sfx='roar')]
L[86] = [S(ST('desk', {}, I('paper', x=820, y=560, rot=-4, head='BETRAYAL'), I('paper', x=1260, y=600, rot=6, head='THE WINK')), sat=.9, cut='hard'),
         S(ST('stadium', stadium(ENG_CROWD, night=False), CR(hx=960, hy=330, u=42, kit='united', expr='sad', arms='down')), at='English', ov=[pill('BOOED FOR A SEASON', x=960, y=180, w='boo')], sat=.7, sfx='boo')]
L[87] = [S(ST('studio', {}, CR(hx=960, hy=420, u=80, kit='united', expr='smile', arms='down', crop=True)), ov=[tag('ROONEY: THE WINK WAS NOTHING', t=.2)], sat=.9)]
L[88] = [S(ST('room', {'wall': '#cfc6b6'}, CR(hx=960, hy=360, u=46, kit='tee', expr='neutral', arms='down')), drain=.25, sat=.9)]
L[89] = [S(ST('room', {'wall': '#c9c2b4'}, FAM('mum', 760, 1000, scale=1.4, expr='neutral'), CR(hx=1220, hy=330, u=40, kit='tee', expr='sad', arms='down')), ov=[textR('2007', 1600, 200, fs=96, t=.1, anim='slam')], sat=.3),
         S(ST('room', {'wall': '#c9c2b4'}, FAM('mum', 760, 1000, scale=1.4, expr='happy'), CR(hx=1220, hy=330, u=40, kit='tee', expr='smile', arms='down')), at='She', sat=.45, z=(1.2, 1.26), f=(960, 500)),
         S(ST('room', {'wall': '#c9c2b4'}, FAM('mum', 760, 1000, scale=1.4, expr='neutral')), at='For', sat=.25, z=(1.5, 1.55), f=(760, 450))]
RAIN = ('bg.ph', [0, .25, .5, .75], 10)
L[90] = [S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), MAN(hx=1300, hy=330, u=40, kit='chelsea', expr='determined', arms='hips', flip=True), CR(hx=640, hy=330, u=40, kit='united', expr='determined', arms='hips')), ov=[age('AGE 23', w='Age'), pill('UCL FINAL 2008', x=960, y=860, w='Champions')], anim=RAIN, sat=1.0)]
L[91] = [S(ST('corridor', {}), ov=[textR('MOSCOW. AGAIN.', 960, 900, fs=100, t=.2, anim='slam', sfx='impact')], sepia=.85, cut='hard', z=(1.4, 1.45), f=(1080, 600))]
L[92] = [S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), I('goal', x=960, y=640, bulge=1), I('ball', x=900, y=540, r=26)), anim=RAIN, sat=1.0, cut='hard', sfx='net'),
         S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), I('goal', x=960, y=640), CR(hx=960, hy=330, u=44, kit='united', back=True, arms='down', num='7')), at='It', anim=RAIN, sat=.9),
         S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), CR(hx=960, hy=600, u=96, kit='united', expr='sad', arms='down', crop=True)), at='miss', anim=RAIN, sat=.35, cut='hard', sfx='impact')]
L[93] = [S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), MAN(hx=960, hy=420, u=42, kit='chelsea', expr='shock', arms='up', legs='kneel')), ov=[pill('THE SLIP', x=1420, y=220, w='slips')], anim=RAIN, sat=.5),
         S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), CR(hx=960, hy=330, u=46, kit='united', expr='shout', arms='up')), at='United', ov=[score('UNITED', '6-5', 'CHELSEA', t=.1)], anim=RAIN, sat=.6, rise=1.1, cut='hard', sfx='roar')]
L[94] = [S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), CR(hx=960, hy=380, u=46, kit='united', expr='cry', arms='kneelUp', legs='kneel')), anim=RAIN, sat=1.0),
         S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), CR(hx=960, hy=330, u=46, kit='united', expr='grin', arms='trophy'), I('confetti', ph=0)), at='This', anim=('items.ph', [0], 1), sat=1.1)]
L[95] = [S(ST('black', {}, I('glow', x=960, y=500, rx=600, ry=500, op=.9), I('goldBall', x=960, y=520, s=1.6)), ov=[textR('BALLON D\'OR 2008', 960, 920, fs=70, w='Ballon', anim='fade')], sat=1.0, cut='hard', sfx='shine'),
         S(ST('dressing', {'col': '#5a1414'}, I('shirt', x=960, y=560, kit='united', num='7', hanger=1, s=1.1)), at='first', ov=[pill('FIRST SINCE 1968', x=960, y=180, w='George')], sepia=.8)]
L[96] = [S(ST('white', {}, CR(hx=960, hy=330, u=46, kit='madrid', expr='smile', arms='wave')), ov=[age('AGE 24', w='Age'), counter('£80M', x=1460, y=820, fs=170, w='eighty'), pill('WORLD RECORD', x=520, y=860, w='world')], sat=1.0)]
L[97] = [S(ST('stadium', stadium(WHITE_CROWD, night=False, grass='#4a9a50'), CR(hx=960, hy=470, u=22, kit='madrid', expr='smile', arms='wave')), ov=[count(0, 80000, '{v:,.0f}', y=560, fs=150, dur=1.4, w='Eighty')], sat=1.0, z=(1.0, 1.1))]
L[97][0]['ov'][0]['o']['y'] = 300

# ================================================================ VI. THE KNEE IN PARIS
FR_CROWD = ['#c8202a', '#1f7a3a', '#1d2d5c', '#1d2d5c', '#f4f4f4']
L[98] = [S(ST('white', {}, CR(hx=960, hy=330, u=46, kit='tee', expr='smile', arms='cradle'), I('babyArms', x=960, y=690, r=70)), ov=[age('AGE 25', w='Age'), pill('CRISTIANO JR', x=1460, y=300, w='Cristiano')], sat=1.0, z=(1.2, 1.28), f=(960, 520))]
CUPS = [I('cup', x=360 + k * 400, y=560, s=1.0) for k in range(4)]
BALLS = [I('goldBall', x=360 + k * 400, y=600, s=0.9) for k in range(4)]
L[99] = [S(ST('white', {}, *CUPS), ov=[pill('4 CHAMPIONS LEAGUES', x=960, y=160, ang=-3, w='four')], sat=1.0, cut='hard', sfx='impact'),
         S(ST('white', {}, *BALLS), at='And', ov=[pill('4 MORE BALLON D\'ORS', x=960, y=160, ang=3, w='Ballon')], sat=1.0, cut='hard', sfx='impact')]
L[100] = [S(ST('room', {'wall': '#3a3430'}, I('raw', svg=CAB)), ov=[textR('EMPTY', 960, 1000, fs=64, w='never', anim='fade')], sat=.85, z=(1.05, 1.12))]
L[101] = [S(ST('stadium', stadium(FR_CROWD), CR(hx=960, hy=330, u=44, kit='portugal', expr='determined', arms='hips', armband=1)), ov=[age('AGE 31', w='Age'), pill('EURO 2016 FINAL · PARIS', x=1340, y=860, w='France')], sat=1.0)]
L[102] = [S(ST('stadium', stadium(FR_CROWD), MAN(hx=1180, hy=340, u=42, kit='france', expr='determined', arms='relaxed', legs='run', flip=True), CR(hx=800, hy=360, u=42, kit='portugal', expr='shock', arms='up', legs='wide'), I('crack', x=800, y=740)),
           ov=[pill('8th MIN', x=520, y=220, w='Eighth')], sat=.95, cut='hard', sfx='crunch', z=(1.2, 1.24), f=(960, 560))]
L[103] = [S(ST('stadium', stadium(FR_CROWD), CR(hx=960, hy=330, u=44, kit='portugal', expr='cry', arms='faceHands', legs='walk')), drain=.3, sat=.9),
          S(ST('stadium', stadium(FR_CROWD), CR(hx=960, hy=600, u=96, kit='portugal', expr='cry', arms='down', crop=True)), at='In', sat=.3, cut='hard')]
L[104] = [S(BLACK(), cut='hard', nosplit=True),
          S(ST('stadium', stadium(FR_CROWD)), at="It", sat=.4, z=(1.2, 1.1))]
L[105] = [S(ST('stadium', stadium(FR_CROWD), MAN(hx=1340, hy=330, u=40, kit='suit', expr='neutral', arms='hips', hair='grey'), CR(hx=760, hy=330, u=42, kit='portugal', expr='shout', arms='point', armband=1)), sat=.6, rise=.95),
          S(ST('stadium', stadium(FR_CROWD), CR(hx=960, hy=600, u=96, kit='portugal', expr='shout', arms='point', crop=True)), at='Shouting', sat=.95)]
L[106] = [S(ST('stadium', stadium(FR_CROWD), I('goal', x=960, y=640, bulge=1), I('ball', x=1140, y=520, r=26)), ov=[pill('109th MIN', x=520, y=200, w='Hundred')], sat=.9, cut='hard', sfx='net'),
          S(ST('stadium', stadium(FR_CROWD), CR(hx=960, hy=330, u=46, kit='portugal', expr='shout', arms='up')), at='Portugal', ov=[score('PORTUGAL', '1-0', 'FRANCE', t=.1)], sat=1.2, cut='hard', sfx='roar')]
L[107] = [S(ST('stadium', stadium(FR_CROWD), CR(hx=960, hy=330, u=46, kit='portugal', expr='grin', arms='trophy'), I('confetti', ph=.2)), sat=1.2)]
L[108] = [S(SPLIT(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=380, u=48, kit='portugal', expr='cry', arms='faceHands', legs='kneel')),
                  ST('stadium', stadium(FR_CROWD), CR(hx=960, hy=330, u=46, kit='portugal', expr='grin', arms='trophy'))), ov=[textR('LISBON 2004', 480, 1000, fs=54, t=.2), textR('PARIS 2016', 1440, 1000, fs=54, t=.2)], sat=1.0, nosplit=True)]
L[109] = [S(ST('white', {}, CR(hx=960, hy=330, u=46, kit='juve', expr='smile', arms='hips')), ov=[age('AGE 33', w='Age')], sat=1.0, cut='hard'),
          S(('pitch', {'mode': 'wide'}), at='Juventus', sepia=.9, z=(1.2, 1.2), cut='hard', nosplit=True),
          S(ST('white', {}, CR(hx=960, hy=330, u=46, kit='juve', expr='smile', arms='hips')), at='About', ov=[counter('€100M', x=1460, y=820, fs=150, t=.1)], sat=1.0, z=(1.15, 1.2), cut='hard')]
VAL_CROWD = ['#f4f4f4', '#f4a020', '#2a2a2a']
L[110] = [S(ST('stadium', stadium(VAL_CROWD), I('redCard', x=960, y=560)), ov=[pill('29th MIN', x=1400, y=220, w='Twenty-nine'.replace('-', '') if False else 'Sent')], sat=1.0, cut='hard', sfx='whistle'),
          S(ST('stadium', stadium(VAL_CROWD), CR(hx=960, hy=330, u=44, kit='juve', expr='cry', arms='faceHands', legs='walk')), at='You', sat=.7)]
L[111] = [S(ST('dressing', {'col': '#2a2a2a'}, CR(hx=960, hy=380, u=44, kit='juve', expr='sad', arms='down', legs='sit')), ov=[score('VALENCIA', '0-2', 'JUVENTUS', t=.1)], sat=.6)]
L[112] = [S(ST('court', {}, CR(hx=960, hy=360, u=40, kit='suit', expr='neutral', arms='down')), ov=[pill('JAN 2019', x=480, y=200, w='January')], sat=.3, cut='hard'),
          S(ST('court', {}, CR(hx=960, hy=420, u=80, kit='suit', expr='neutral', arms='down', crop=True)), at='You', ov=[tag('PLEADED GUILTY', w='guilty')], sat=.3),
          S(ST('court', {}, CR(hx=960, hy=360, u=40, kit='suit', expr='neutral', arms='down')), at='A', ov=[pill('23-MONTH SUSPENDED SENTENCE', x=960, y=860, w='suspended'), pill('€18.8M', x=1450, y=250, ang=4, w='Eighteen')], sat=.3, z=(1.1, 1.14))]
L[113] = [S(ST('room', {'wall': '#c9c2b4'}, FAM('mum', 960, 1000, scale=1.5, expr='neutral')), ov=[pill('MARCH 2020', x=480, y=200, w='March')], sat=.3),
          S(('planeWindow', {}), at=('You', 1), sat=.35),
          S(ST('room', {'wall': '#d9d0c0'}, FAM('mum', 760, 1000, scale=1.4, expr='happy'), CR(hx=1220, hy=330, u=40, kit='tee', expr='smile', arms='down')), at='She', sat=.6)]

# ================================================================ VII. THIRTY-SEVEN
NEW_CROWD = RED_CROWD + ['#f4f4f4']
L[114] = [S(ST('stadium', stadium(RED_CROWD, night=False)), ov=[age('AGE 36', w='Age'), pill('AUG 2021', x=1460, y=200, w='August')], sat=.6, rise=1.2),
          S(ST('stadium', stadium(RED_CROWD, night=False), CR(hx=960, hy=330, u=44, kit='united', expr='smile', arms='hips')), at='Manchester', ov=[textR('12 YEARS LATER', 960, 960, fs=70, t=.1, anim='fade')], sat=1.15)]
L[115] = [S(ST('stadium', stadium(RED_CROWD, night=False), CR(hx=960, hy=600, u=96, kit='united', expr='grin', arms='down', crop=True)), sat=1.15, cut='hard', sfx='roar')]
L[116] = [S(ST('stadium', stadium(NEW_CROWD, night=False)), ov=[pill('SEPT 2021 · OLD TRAFFORD', x=960, y=200, w='September')], sat=1.1),
          S(ST('stadium', stadium(NEW_CROWD, night=False), CR(hx=960, hy=330, u=46, kit='united', expr='shout', arms='siu')), at='You', sat=1.15, cut='hard', sfx='roar'),
          S(ST('stadium', stadium(NEW_CROWD, night=False), CR(hx=960, hy=330, u=46, kit='united', expr='grin', arms='up')), at='United', ov=[score('UNITED', '4-1', 'NEWCASTLE', t=.1)], sat=1.15, cut='hard')]
L[117] = [S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), CR(hx=960, hy=330, u=46, kit='united', expr='grin', arms='trophy')), ov=[small('MOSCOW, 2008', y=1000, t=.2)], sepia=.85, cut='hard')]
L[118] = [S(ST('stadium', stadium(RED_CROWD), I('bench', x=960, y=860, seat='#8a1a18')), sat=.7),
          S(ST('stadium', stadium(RED_CROWD), I('bench', x=960, y=860, seat='#8a1a18')), at='By', ov=[stamp('SACKED', x=960, y=420, w='sacked', fs=110, ang=-6)], sat=.55, z=(1.3, 1.36), f=(960, 700))]
L[119] = [S(ST('white', {}, I('shoe', x=760, y=560, col='#7fa8d8', s=1.6), I('shoe', x=1160, y=560, col='#e8a0b4', s=1.6)), ov=[age('AGE 37', w='thirty-seven'.replace('-', '') if False else 'You'), pill('TWINS', x=960, y=240, w='twins')], sat=.9, z=(1.05, 1.12))]
L[120] = [S(ST('room', {'wall': '#d6cdbd'}), ov=[cal('APRIL', '2022', t=.05)], sat=.6, cut='hard', nosplit=True)]
L[121] = [S(BLACK(), cut='hard', nosplit=True),
          S(ST('black', {}, I('glow', x=960, y=560, rx=420, ry=320, op=.35), I('shoe', x=960, y=580, col='#7fa8d8', s=1.4, op=.9)), at='His', sat=.6, cut='black', z=(1.0, 1.05), nosplit=True)]
L[122] = [S(BLACK(), ov=[quote('the greatest pain|any parent can feel', t=.5, fs=92)], cut='hard', nosplit=True)]
L[123] = [S(ST('stadium', stadium(LIV_CROWD, rain=1, ph=0)), ov=[textR('19 APR 2022', 960, 940, fs=80, t=.3, anim='fade')], anim=RAIN, sat=.2, cut='black'),
          S(ST('stadium', stadium(LIV_CROWD, rain=1, ph=0)), at='Your', anim=RAIN, sat=.2, z=(1.3, 1.36), f=(960, 400))]
L[124] = [S(ST('coach', {'seat': 1}), sat=.3, z=(1.05, 1.12))]
L[125] = [S(ST('dressing', {'col': '#5a1414'}, I('shirt', x=960, y=560, kit='united', num='7', hanger=1, s=1.1)), ov=[clockO('7:00', t=.05)], sepia=.85, cut='hard', nosplit=True)]
L[126] = [S(ST('stadium', stadium(LIV_CROWD + RED_CROWD, night=True), I('glow', x=960, y=400, rx=1000, ry=420, op=.5)), sat=.35, rise=.9, cut='fade'),
          S(ST('stadium', stadium(LIV_CROWD + RED_CROWD, night=True), I('glow', x=960, y=400, rx=1000, ry=420, op=.6)), at='And', ov=[pill('BOTH ENDS', x=500, y=860, w='clap')], sat=.9, z=(1.3, 1.36), f=(960, 420))]
L[127] = [S(ST('stadium', stadium(LIV_CROWD), I('scarves', cols=['#c8102e', '#f2ece0'], ph=0), I('glow', x=960, y=420, rx=900, ry=420, op=.55)),
            ov=[pill('THE IDEA CAME FROM LIVERPOOL FANS', x=960, y=900, ang=-2, w='sing')], anim=('scarves.ph', [0, .5, 1, .5], 4), sat=.9),
          S(ST('stadium', stadium(LIV_CROWD), I('scarves', cols=['#c8102e', '#f2ece0'], ph=0), I('glow', x=960, y=420, rx=900, ry=420, op=.55)), at='For', anim=('scarves.ph', [0, .5, 1, .5], 4), sat=.9, z=(1.4, 1.45), f=(800, 420))]
L[128] = [S(ST('stadium', stadium(RED_CROWD)), ov=[textR("IT DOESN'T STOP", 960, 560, fs=110, w='doesn\'t', anim='slam', sfx='impact')], sat=.25),
          ]
L[129] = [S(BLACK(), ov=[subcard('VII  ·  THIRTY-SEVEN', 'The Tunnel', t=0)], cut='hard', nosplit=True),
          S(ST('stadium', stadium(RED_CROWD, night=False), CR(hx=960, hy=420, u=40, kit='coat', expr='sad', arms='down', legs='sit')), at='A', ov=[pill('NEW MANAGER', x=520, y=200, w='Erik')], sat=.6),
          S(ST('stadium', stadium(RED_CROWD, night=False), CR(hx=960, hy=600, u=96, kit='coat', expr='sad', arms='down', crop=True)), at="You're", sat=.55)]
L[130] = [S(ST('stadium', stadium(RED_CROWD), CR(hx=960, hy=500, u=26, kit='coat', back=True, arms='down', legs='walk')), ov=[pill('HALF-TIME', x=1460, y=200, w='half-time'.replace('-', '') if False else 'leave')], sat=.5)]
L[131] = [S(ST('stadium', stadium(['#f4f4f4', '#1b2a4a'] + RED_CROWD)), ov=[pill('OCT 2022 · SPURS', x=520, y=200, w='October')], sat=.7),
          S(ST('stadium', stadium(['#f4f4f4', '#1b2a4a'] + RED_CROWD), I('board', x=1400, y=420, out='?', **{'in': '7'})), at='Nearly', ov=[pill('~89th MIN', x=520, y=220, w='ninety')], sat=.7),
          S(ST('stadium', stadium(['#f4f4f4', '#1b2a4a'] + RED_CROWD), CR(hx=960, hy=600, u=96, kit='united', expr='angry', arms='down', crop=True)), at='You', ov=[stamp('REFUSED', x=1450, y=800, w='refuse', fs=90)], sat=.65, cut='hard')]
L[132] = [S(ST('tunnel', {}, CR(hx=960, hy=380, u=40, kit='united', back=True, arms='down', legs='walk', num='7')), drain=.2, sat=.7)]
L[133] = [S(ST('trainEmpty', {}, CR(hx=960, hy=430, u=22, kit='united', expr='neutral', arms='down'), I('ball', x=1020, y=740, r=16)), ov=[pill('DROPPED', x=1400, y=220, w='dropped')], sat=.5),
          S(ST('trainEmpty', {}, CR(hx=960, hy=430, u=22, kit='united', expr='neutral', arms='down'), I('ball', x=1020, y=740, r=16)), at='You', z=(1.5, 1.56), f=(960, 560), sat=.5)]
L[134] = [S(ST('studio', {}, I('chair', x=620, y=820), I('chair', x=1300, y=820), MAN(hx=1300, hy=420, u=34, kit='suit', expr='smile', arms='down', legs='sit', hair='grey', flip=True), CR(hx=620, hy=420, u=34, kit='suit', expr='neutral', arms='down', legs='sit')), ov=[pill('NOV 2022 · THE INTERVIEW', x=960, y=180, w='November')], sat=.8)]
L[135] = [S(ST('studio', {}, CR(hx=960, hy=600, u=96, kit='suit', expr='neutral', arms='down', crop=True)), sat=.8),
          S(('alley', {'mode': 'boys'}), at='In', ov=[small('2019 · THE FIRST INTERVIEW', y=1000, t=.1)], sepia=.85, cut='hard'),
          S(ST('room', {'wall': '#3a2c26'}, I('glow', x=960, y=480, rx=600, ry=500, op=.9), FAM('edna', 960, 1060, scale=1.7)), at='Edna', sepia=.85, z=(1.15, 1.2), f=(960, 420), cut='hard')]
L[136] = [S(ST('studio', {}, CR(hx=960, hy=600, u=96, kit='suit', expr='angry', arms='down', crop=True)), ov=[tag('HIS WORDS', t=.2), pill('BETRAYED', x=420, y=300, w='betrayed'), pill("DON'T RESPECT", x=1500, y=380, ang=5, w='respect'), pill('ZERO PROGRESS', x=480, y=800, ang=-3, w='zero')], sat=.85)]
L[137] = [S(ST('desk', {}, I('contract', x=960, y=560, head='CONTRACT', col='#c8231e')), sat=.9, cut='hard', sfx='rip'),
          S(ST('desk', {}, I('contract', x=960, y=560, head='CONTRACT', col='#c8231e'), I('dim', op=.2)), at='With', ov=[stamp('IMMEDIATE EFFECT', x=960, y=560, w='immediate', fs=96)], sat=.8, z=(1.2, 1.24))]
L[138] = [S(ST('dressing', {'col': '#5a1414'}, I('shirt', x=960, y=560, kit='united', num='7', hanger=1, s=1.1)), drain=0.0, sat=1.0, z=(1.0, 1.2), nosplit=True)]
L[139] = [S(ST('stadium', stadium(PT_CROWD)), ov=[pill('WORLD CUP 2022', x=960, y=200, w='World')], sat=.5)]
GHA = ['#f4f4f4', '#c8202a', '#1f7a3a', '#e0b43a']
L[140] = [S(ST('stadium', stadium(PT_CROWD + GHA), I('goal', x=960, y=640, bulge=1), I('ball', x=820, y=560, r=26)), ov=[pill('v GHANA · PENALTY', x=960, y=200, w='penalty')], sat=.8, cut='hard', sfx='net'),
          S(ST('stadium', stadium(PT_CROWD + GHA), CR(hx=960, hy=330, u=46, kit='portugal', expr='shout', arms='siu')), at='The', ov=[pill('5 WORLD CUPS', x=1460, y=860, w='five')], sat=1.0, cut='hard', sfx='roar')]
L[141] = [S(ST('desk', {}, I('sheet', x=960, y=560)), ov=[pill('v SWITZERLAND', x=480, y=200, w='Switzerland')], sat=.7),
          S(ST('desk', {}, I('sheet', x=960, y=560)), at='Your', ov=[stamp('BENCHED', x=960, y=560, w='bench', fs=110)], sat=.6, z=(1.2, 1.24))]
L[142] = [S(ST('stadium', stadium(PT_CROWD), MAN(hx=960, hy=330, u=44, kit='portugal', expr='shout', arms='up', hair='curly')), ov=[pill('21 YEARS OLD', x=480, y=200, w='twenty-one'.replace('-', '') if False else 'A')], sat=.8),
          S(ST('stadium', stadium(PT_CROWD), MAN(hx=960, hy=600, u=96, kit='portugal', expr='grin', arms='down', hair='curly', crop=True)), at='He', ov=[pill('HAT-TRICK', x=1480, y=820, w='scores')], sat=.8, cut='hard'),
          S(ST('stadium', stadium(PT_CROWD), MAN(hx=960, hy=330, u=44, kit='portugal', expr='shout', arms='siu', hair='curly')), at='Portugal', ov=[score('PORTUGAL', '6-1', 'SWITZERLAND', t=.1)], sat=.8, cut='hard')]
L[143] = [S(ST('stadium', stadium(PT_CROWD), MAN(hx=360, hy=420, u=30, kit='portugal', expr='shout', arms='up'), MAN(hx=1560, hy=420, u=30, kit='portugal', expr='grin', arms='up', hair='curly'), CR(hx=960, hy=470, u=28, kit='portugal', back=True, arms='down', legs='walk', num='7')), sat=.5)]
MOR = ['#c1272d', '#1f7a3a', '#c1272d']
L[144] = [S(ST('stadium', stadium(MOR), MAN(hx=960, hy=330, u=44, kit='morocco', expr='shout', arms='up')), ov=[pill('QUARTER-FINAL', x=480, y=200, w='quarter-final'.replace('-', '') if False else 'The')], sat=.8),
          S(ST('stadium', stadium(MOR), MAN(hx=960, hy=330, u=44, kit='morocco', expr='shout', arms='up')), at='Morocco', ov=[score('MOROCCO', '1-0', 'PORTUGAL', w=('Morocco', 2), t=.0)], sat=.6, drain=.1, z=(1.15, 1.2))]
L[145] = [S(ST('tunnel', {}, CR(hx=960, hy=380, u=40, kit='portugal', back=True, arms='faceHands', legs='walk', num='7')), sat=.05, nosplit=True)]
L[146] = [S(SPLIT(('pitch', {'mode': 'cry'}), ST('tunnel', {}, CR(hx=960, hy=380, u=40, kit='portugal', back=True, arms='faceHands', legs='walk', num='7'))), ov=[textR('AGE 7', 480, 1000, fs=56, t=.2), textR('AGE 37', 1440, 1000, fs=56, t=.2)], sat=.6, nosplit=True)]
L[147] = [S(ST('black', {}, I('shoe', x=960, y=560, col='#7fa8d8', s=1.4, op=.9)), sat=.5, drain=.0, nosplit=True),
          S(ST('black', {}, I('shirt', x=960, y=560, kit='united', num='7', s=.9)), at=('Your', 2), sat=.3, drain=0, nosplit=True),
          S(ST('black', {}, I('sheet', x=960, y=560, rot=0)), at='place', sat=.2, drain=0, nosplit=True),
          S(BLACK(), at='All', cut='black', nosplit=True)]

# ================================================================ VIII. THE DESERT AND THE LAST GOALS
L[148] = [S(ST('desert', {}, CR(hx=960, hy=330, u=44, kit='nassr', expr='grin', arms='wave')), ov=[pill('RIYADH', x=480, y=200, w='Riyadh'), tag('3 JAN 2023', w='Al')], cut='shatter', sat=1.15),
          S(ST('desert', {}), at='About', ov=[count(0, 25000, '{v:,.0f}', y=560, fs=170, dur=1.3, w='twenty-five'.replace('-', '') if False else 'thousand')], sat=1.15)]
L[149] = [S(ST('stadium', stadium(PT_CROWD + ['#f4f4f4', '#c8202a']), CR(hx=960, hy=330, u=44, kit='portugal', expr='determined', arms='hips')), ov=[age('AGE 39', w='Age'), pill('SEPT 2024', x=1460, y=200, w='September')], sat=1.0),
          S(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=380, u=48, kit='portugal', expr='cry', arms='faceHands', legs='kneel')), at='Lisbon', ov=[small('LISBON, 2004', t=.1)], sepia=.85, cut='hard', nosplit=True),
          S(ST('stadium', stadium(PT_CROWD + ['#f4f4f4', '#c8202a'])), at='Portugal', ov=[pill('v CROATIA', x=960, y=200, w='Croatia')], sat=1.0)]
L[150] = [S(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=330, u=46, kit='portugal', expr='shout', arms='siu')), ov=[count(1, 900, '{v:,.0f}', x=1480, y=520, fs=170, dur=1.2, w='nine')], sat=1.1, cut='hard', sfx='roar'),
          S(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=380, u=48, kit='portugal', expr='cry', arms='faceHands', legs='kneel')), at='The', ov=[pill('FIRST TO 900', x=480, y=220, w='first')], sat=1.0)]
L[151] = [S(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=330, u=46, kit='portugal', expr='grin', arms='trophy'), I('confetti', ph=.5)), ov=[pill('NATIONS LEAGUE 2025', x=960, y=180, w='June')], sat=1.1),
          S(ST('desk', {}, I('contract', x=820, y=560, head='CONTRACT'), I('pen', x=1180, y=520, col='#e0b43a')), at='And', ov=[pill('TO 2027', x=1460, y=860, w='to')], sat=1.0)]
L[152] = [S(ST('desert', {}, CR(hx=960, hy=330, u=46, kit='nassr', expr='shout', arms='siu')), ov=[pill('MAY 2026', x=480, y=200, w='May'), pill('LEAGUE CHAMPIONS', x=1420, y=860, w='league')], sat=1.15),
          S(ST('desert', {}, CR(hx=960, hy=330, u=46, kit='nassr', expr='grin', arms='trophy'), I('confetti', ph=.7)), at='You', sat=1.15, cut='hard')]
L[153] = [S(ST('black', {}, I('glow', x=960, y=500, rx=900, ry=400, op=.4)), ov=[age('AGE 41', w='Age'), wcs(6, y=560, w='World', anim='pop')], sat=1.0)]
L[154] = [S(ST('stadium', stadium(PT_CROWD + ['#f4f4f4', '#1b6bc0']), CR(hx=960, hy=330, u=46, kit='portugal', expr='shout', arms='siu')), ov=[score('PORTUGAL', '5-0', 'UZBEKISTAN', w='Uzbekistan')], sat=1.1, cut='hard', sfx='roar'),
          S(ST('stadium', stadium(PT_CROWD + ['#f4f4f4', '#1b6bc0']), CR(hx=960, hy=600, u=96, kit='portugal', expr='grin', arms='down', crop=True)), at='The', ov=[pill('6 WORLD CUPS', x=1480, y=820, w='six')], sat=1.1)]
L[155] = [S(ST('stadium', stadium(PT_CROWD + ['#f4f4f4', '#c8202a']), I('goal', x=960, y=640, bulge=1), I('ball', x=1100, y=560, r=26)), ov=[pill('v CROATIA · PENALTY', x=960, y=200, w='penalty')], sat=1.0, cut='hard', sfx='net'),
          S(ST('stadium', stadium(PT_CROWD + ['#f4f4f4', '#c8202a']), CR(hx=960, hy=330, u=46, kit='portugal', expr='shout', arms='up')), at='Your', ov=[pill('FIRST KNOCKOUT GOAL', x=960, y=860, w='knockout')], sat=1.1, cut='hard')]
L[156] = [S(('map', {'kind': 'tx', 'p': 1}), ov=[textR('ROUND OF 16 · 6 JUL 2026', 960, 960, fs=64, w='Texas', anim='slam', sfx='impact')], sat=.9)]
L[157] = [S(ST('stadium', stadium(['#c60b1e', '#e0b43a'] + PT_CROWD), MAN(hx=960, hy=330, u=44, kit='spain', expr='shout', arms='up')), ov=[pill('90+1', x=480, y=200, w='Stoppage'), score('SPAIN', '1-0', 'PORTUGAL', w='One-nil'.replace('-', '') if False else 'Merino', t=.3)], sat=.8, drain=.5)]
L[158] = [S(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=330, u=44, kit='portugal', expr='sad', arms='applaud', legs='walk')), sat=.5),
          S(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=600, u=96, kit='portugal', expr='neutral', arms='applaud', crop=True)), at='You', ov=[pill('HIS WORDS, PARAPHRASED', x=1420, y=860, w='did')], sat=.55)]
L[159] = [S(ST('sea', {}, I('glow', x=960, y=500, rx=900, ry=500, op=.6), MAN(hx=1180, hy=360, u=40, kit='tee', expr='smile', arms='down', female=True, hair='longF', jaw='soft'), CR(hx=760, hy=340, u=42, kit='suit', expr='smile', arms='down')),
            ov=[pill('CASCAIS · AUG 2026', x=960, y=180, w='Cascais')], sat=1.0, tint=('#e0b43a', .08))]
L[160] = [S(ST('black', {}, I('shirt', x=960, y=560, kit='portugal', num='7', s=1.0)), ov=[pill('NOV 2026 · RETIRED FROM PORTUGAL', x=960, y=160, w='November')], sat=1.0),
          S(ST('black', {}, I('dim', op=.3), I('shirt', x=960, y=560, kit='portugal', num='7', s=1.0)), at='Two', ov=[count(0, 234, '{v:.0f} CAPS', x=960, y=480, fs=150, dur=1.0, w='Two')], sat=.9, nosplit=True),
          S(ST('black', {}, I('dim', op=.3), I('shirt', x=960, y=560, kit='portugal', num='7', s=1.0)), at='A', ov=[counter('234 CAPS', x=960, y=420, fs=110, anim='none', sfx=None, t=0), count(0, 146, '{v:.0f} GOALS', x=960, y=660, fs=150, dur=1.0, w='hundred', t=0), small('A RECORD', y=900, w='record')], sat=.9, z=(1.1, 1.14), nosplit=True)]
L[161] = [S(ST('black', {'col': '#5c1418'}), ov=[quote('not only with the head...|also with the heart', t=.3, fs=100, italic=True)], sat=1.0, nosplit=True)]
L[162] = [S(('ecg', {'ph': 0, 'calm': 1}), ov=[small('AGE 15', y=1000, t=.2)], anim=('ph', seq(0, 1, 12), 5), sepia=.8)]
L[163] = [S(BLACK(), ov=[counter('982', x=960, y=600, fs=260, t=.1), tag('LAST COUNT SEEN: 982 (23 OCT 2026)', t=.4)], cut='hard', nosplit=True)]
L[164] = [S(BLACK(), ov=[tally(w='count')], cut='hard', nosplit=True)]
L[165] = [S(('house', {}), ov=[textR('1 HOUSE', 960, 960, fs=80, t=.1, anim='slam')], sepia=.85, nosplit=True),
          S(('house', {'carpark': 1}), at='Now', ov=[textR('NOW A CAR PARK', 960, 960, fs=70, t=.1, anim='slam')], sepia=.85, nosplit=True)]
L[166] = [S(('desk', {'torn': 1, 'kid': 1}), ov=[textR('1 DEBT', 960, 960, fs=80, t=.1, anim='slam')], sepia=.85)]
L[167] = [S(SPLIT(ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=380, u=48, kit='portugal', expr='cry', arms='faceHands', legs='kneel')),
                  ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=380, u=48, kit='portugal', expr='cry', arms='faceHands', legs='kneel')), 1, 1),
            ov=[textR('2004 · FINAL LOST', 480, 1000, fs=50, w='final'), textR('2024 · GOAL 900', 1440, 1000, fs=50, w='nine')], sat=1.0, nosplit=True)]
L[168] = [S(ST('corridor', {}), ov=[textR('MOSCOW 2005', 960, 960, fs=70, t=.1, anim='slam')], sepia=.85, z=(1.4, 1.45), f=(1080, 600)),
          S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), CR(hx=960, hy=330, u=46, kit='united', expr='grin', arms='trophy')), at=('One', 2), ov=[textR('MOSCOW 2008', 960, 960, fs=70, t=.1, anim='slam')], sepia=.85, cut='hard')]
L[169] = [S(('hands', {}), sepia=.85, z=(1.3, 1.34), f=(960, 580)),
          S(ST('black', {}, I('shoe', x=960, y=580, col='#7fa8d8', s=1.4, op=.9)), at=('One', 2), sepia=.6, cut='black', nosplit=True)]
L[170] = [S(ST('stadium', stadium(LIV_CROWD + RED_CROWD), I('scarves', cols=['#c8102e', '#f2ece0'], ph=0), I('glow', x=960, y=420, rx=1000, ry=440, op=.6)), ov=[clockO('7:00', t=.2)], anim=('scarves.ph', [0, .5, 1, .5], 4), sat=.75, tint=('#e0a040', .1))]
KITS = ['sporting', 'united', 'madrid', 'juve', 'nassr', 'portugal']
L[171] = [S(SPLIT(('lane', {'mode': 'juggle', 'b': .3}), ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=330, u=46, kit='portugal', expr='smile', arms='hips')), 0, 0), ov=[], sat=.9, nosplit=True)]
for k, (kit, w) in enumerate(zip(KITS, ['And', 'man', 'whole', 'world', 'knows'])):
    L[171].append(S(SPLIT(('lane', {'mode': 'juggle', 'b': .3}), ST('stadium', stadium(PT_CROWD), CR(hx=960, hy=330, u=46, kit=kit, expr='smile', arms='hips')), 0, 0), at=w, sat=.9, cut='hard', nosplit=True))
L[172] = [S(('hill', {'time': 'day', 'kid': 1}), ov=[pill('ALL OF IT?', x=960, y=180, w='All')], sat=.6),
          S(('hill', {'time': 'day', 'kid': 1}), at='The', ov=[buttons(w='Or', anim='pop')], sat=.6, z=(1.15, 1.2), f=(960, 600)),
          S(('hill', {'time': 'day', 'ball': 1}), at='stay', sat=.5, z=(1.1, 1.16), f=(960, 500), nosplit=True)]
