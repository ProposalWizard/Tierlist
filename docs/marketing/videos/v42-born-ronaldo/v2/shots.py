"""v2 shot list (script-v2.md). One entry per line (lines.json index). A new picture every 2-3 s.
Helpers come from ../shotlib.py (S, ST, I, CR, MAN, KID, FAM, SPLIT, pill, stamp, tag, age, score, counter, count, cal, textR, small ...).
New here:
  PH(name, f=(x,y), z=(z0,z1), crop=(x0,y0,x1,y1))  a real broadcast/press still from .recordings/v42/stills_v2/<name>.jpg
                                                      (never altered: crop + slow push only; credited on screen by build.py)
  FACE()                                              the 'HARRY ON CAMERA' placeholder card for a to-camera line
  crowd='crowd'|'applause' in a shot's fx             the only sound effects allowed (real crowd), kept low by mix.py
Cuts: default hard. cut='fade' = the house cross-fade (0.35 s). No other transitions exist."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from shotlib import *

L = {}
_textR = textR
def textR(text, x, y, fs=60, w=None, **k):
    o = _textR(text, x, y, fs=fs, **k); o['w'] = w; return o
def PH(name, **o): o['name'] = name; return ('photo', o)
def FACE(): return ('facecam', {})
def baby(**o): return ('room', o)
def stadium(crowd=None, night=True, **k):
    b = {'crowd': crowd or RED_CROWD, 'night': night}; b.update(k); return b
def seq(a, b, n): return [a + (b - a) * k / (n - 1) for k in range(n)]

RED_CROWD = ['#c8202a', '#e8e4da', '#2a2a2a']
LIV_CROWD = ['#b0151e', '#d8262e', '#f2ece0', '#9a1219']
PT_CROWD = ['#c8202a', '#1f7a3a', '#e8e4da', '#c8202a']
GREEN_CROWD = ['#1f7a3a', '#f4f1ea', '#2a2a2a', '#1f7a3a']
CHE_CROWD = ['#c8202a', '#1f4fb0', '#e8e4da', '#c8202a', '#1f4fb0']
ENG_CROWD = ['#f4f4f4', '#c8202a', '#f4f4f4', '#2a2a2a']
FR_CROWD = ['#c8202a', '#1f7a3a', '#1d2d5c', '#1d2d5c', '#f4f4f4']
RAIN = ('bg.ph', [0, .25, .5, .75], 10)
JUG = ('b', [0, .17, .33, .5, .67, .83], 8)
SC = ('scarves.ph', [0, .5, 1, .5], 4)
CAB = ('<g transform="translate(960 560)"><rect x="-520" y="-380" width="1040" height="760" fill="#3a2a20" stroke="#1b1411" stroke-width="10"/>'
       '<rect x="-480" y="-340" width="960" height="680" fill="#1d1612"/><path d="M-480 -110 H480 M-480 120 H480" stroke="#5a4636" stroke-width="16"/>'
       '<rect x="-480" y="-340" width="960" height="680" fill="#9cc0d0" opacity=".12"/><path d="M-420 -320 L-260 330" stroke="#fff" stroke-width="10" opacity=".15"/>'
       '<g transform="translate(0 -230)"><rect x="-110" y="-60" width="220" height="120" fill="#1f7a3a"/><rect x="-20" y="-60" width="130" height="120" fill="#c8202a"/></g></g>')
SHIRT7 = ST('dressing', {'col': '#5a1414'}, I('shirt', x=960, y=560, kit='united', num='7', hanger=1, s=1.1))

# ================================================================ COLD OPEN
L[0] = [S(('plane', {'iou': 1}), tint=('#2e7d4f', .16), f=(960, 760), z=(1.0, 1.06)),
        S(('plane', {'iou': 1}), at='debt', ov=[tag('PAID OFF: A DEBT', t=.15)], z=(1.55, 1.62), f=(980, 760), tint=('#2e7d4f', .16))]
L[1] = [S(ST('dressing', {'col': '#7a1a1a'}, CR(hx=900, hy=330, u=44, kit='portugal', expr='shock', arms='down'),
             MAN(hx=1620, hy=300, u=46, kit='suit', expr='sad', arms='phone', crop=True)), drain=0.0, z=(1.3, 1.38), f=(1150, 420))]
L[2] = [S(PH('anfield', f=(570, 330), z=(1.0, 1.07)), ov=[pill('7th MINUTE', x=1480, y=860, ang=-4, w='stand')])]
L[3] = [S(FACE(), ov=[raw('titlebar', {'text': 'BORN AS RONALDO'}, t=1.0, anim='fade')])]
L[4] = [S(baby(expr='wonder'), ov=[age('AGE 0', w='baby', t=.1),
            pill('GOALS', x=380, y=330, w='got', ang=-6), cross(380, 330, w='got', t=.25, r=60),
            pill('MONEY', x=380, y=560, w='got', t=.35, ang=4), cross(380, 560, w='got', t=.6, r=60),
            pill('BOOTS', x=380, y=790, w='nothing.', ang=-3), cross(380, 790, w='nothing.', t=.25, r=60)],
          sat=.55, f=(1060, 560), z=(1.0, 1.05))]

# ================================================================ I. THE CHILD NOBODY PLANNED
L[5] = [S(('hill', {'time': 'dawn'}), ov=[pill('FUNCHAL, MADEIRA', x=520, y=200, t=.1), stamp('5 FEB 1985', x=1440, y=860, w='fifth')], sat=.75, z=(1.0, 1.06)),
        S(baby(expr='neutral'), at="You're", ov=[tag('YOUNGEST OF 4', t=.2)], sat=.6, z=(1.15, 1.2), f=(1060, 540))]
L[6] = [S(baby(expr='neutral'), ov=[stamp('NOT PLANNED', x=1300, y=820, fs=96, w='planned.')], z=(1.45, 1.5), f=(1060, 540), sat=.45)]
L[7] = [S(('kitchen', {'mode': 'coins'}), sat=.35, z=(1.0, 1.05)),
        S(('kitchen', {'mode': 'coins'}), at='mum', z=(1.6, 1.66), f=(600, 600), sat=.35),
        S(('book', {}), at='Years', ov=[tag('HER BOOK, 2014', t=.3)], sat=.4, z=(1.0, 1.05)),
        S(('book', {}), at='abortion,', z=(1.4, 1.46), f=(1200, 420), sat=.35)]
L[8] = [S(('runner', {}), ov=[pill('WARM BEER', x=520, y=260, w='warm')], sat=.6, pan=(-60, 0)),
        S(baby(expr='closed'), at='You', sat=.5, z=(1.05, 1.15), f=(1060, 560), cut='fade')]
L[9] = [S(('laughTable', {}), ov=[tag('HIS JOKE, PARAPHRASED', t=.3)], sat=1.0, z=(1.0, 1.04)),
        S(('laughTable', {}), at="didn't", z=(1.5, 1.56), f=(1500, 560), sat=1.0),
        S(('laughTable', {}), at='now', z=(1.5, 1.56), f=(780, 560), sat=.85)]
L[10] = [S(('tv', {}), sat=.6, z=(1.0, 1.05)),
         S(('tv', {}), at='Ronald', ov=[pill('RONALD → RONALDO', x=960, y=150, ang=-3, t=.1)], z=(1.3, 1.36), f=(1180, 640), sat=.6),
         S(('dadWork', {'mode': 'rake'}), at=('Your', 1), sat=.6, f=(960, 600), z=(1.1, 1.15))]
L[11] = [S(FACE())]
L[12] = [S(('dadWork', {'mode': 'rake'}), ov=[pill('JOSÉ', x=1400, y=220, w='José,')], sat=.65, f=(960, 600)),
         S(('dadWork', {'mode': 'bag'}), at='side', ov=[tag('KIT MAN', w='kit')], sat=.65),
         S(('pitch', {'mode': 'dad'}), at='little', ov=[pill('ANDORINHA', x=1420, y=220, w='Andorinha.')], sat=.7, z=(1.0, 1.05)),
         S(('kitchen', {'mode': 'cooker'}), at='mum,', ov=[pill('DOLORES', x=480, y=220, w='Dolores,')], sat=.6, f=(1300, 560), z=(1.2, 1.26))]
L[13] = [S(('hill', {'time': 'day', 'pin': 1}), ov=[tag('SANTO ANTÓNIO', t=.4)], sat=.7, z=(1.12, 1.0)),
         S(('house', {}), at='White', sat=.65, z=(1.0, 1.04)),
         S(('house', {}), at='staircase', z=(1.6, 1.68), f=(1230, 520), sat=.6),
         S(('house', {}), at='tin', z=(1.6, 1.66), f=(980, 290), sat=.6),
         S(('house', {'faces': 1}), at='six', ov=[pill('6 PEOPLE', x=420, y=200, t=.1)], sat=.65, z=(1.3, 1.36), f=(920, 520))]
L[14] = [S(('house', {'dadNight': 1, 'night': 1}), ov=[tag('ANGOLA', w='Angola.')], sat=.25, cut='fade'),
         S(('house', {'dadNight': 1, 'night': 1}), at='Some', z=(1.6, 1.68), f=(1250, 460), sat=.2)]

# ================================================================ II. THE LITTLE BEE WHO CRIED
L[15] = [S(('lane', {'mode': 'juggle', 'b': 0}), sat=.95, anim=JUG, z=(1.3, 1.1), f=(1000, 600)),
         S(('lane', {'mode': 'juggle', 'b': 0}), at='six,', ov=[age('AGE 6', t=0)], anim=JUG, sat=.95, f=(960, 640)),
         S(('house', {'faces': 1}), at='neighbour', sat=.75, z=(1.2, 1.25), f=(900, 560)),
         S(('lane', {'mode': 'juggle', 'b': 0}), at='says', ov=[pill('NEVER TOUCHED THE GROUND', x=960, y=180, ang=-3, w='never')], anim=('b', seq(0, .9, 10), 5), z=(1.45, 1.52), f=(980, 560))]
L[16] = [S(('dadWork', {'mode': 'bag'}), sat=.75, z=(1.1, 1.16)),
         S(('hands', {}), at='takes', sat=.75, pan=(80, 0), f=(960, 560))]
L[17] = [S(('hands', {}), ov=[textR('REMEMBER THAT HAND', 960, 200, fs=84, t=.05, anim='fade')], z=(1.7, 1.72), f=(900, 600), sepia=.4)]
L[18] = [S(('pitch', {'mode': 'wide'}), ov=[age('AGE 7', t=.1)], sat=.85, z=(1.0, 1.05)),
         S(('pitch', {'mode': 'zip'}), at='tiny', sat=.95, pan=(140, 0)),
         S(('pitch', {'mode': 'bee'}), at='Abelhinha.', ov=[pill('ABELHINHA = LITTLE BEE', x=960, y=170, ang=-4, t=.1)], sat=.95, z=(1.15, 1.22))]
L[19] = [S(('pitch', {'mode': 'bee'}), sat=.9, z=(1.3, 1.36), f=(960, 540)),
         S(('pitch', {'mode': 'cry'}), at='Crybaby.', ov=[stamp('CRYBABY', x=1420, y=300, t=0, fs=96)], sat=.8),
         S(('pitch', {'mode': 'cry'}), at=('If', 1), z=(1.4, 1.46), f=(760, 640), sat=.75),
         S(('pitch', {'mode': 'lost'}), at='lose,', ov=[pill('LOST', x=1400, y=220, t=0)], sat=.7)]
L[20] = [S(('pitch', {'mode': 'tear'}), ov=[textR('REMEMBER THOSE TEARS', 960, 200, fs=84, t=.05, anim='fade')], z=(1.3, 1.32), sepia=.4)]
L[21] = [S(('pitch', {'mode': 'nacional'}), ov=[age('AGE 10', t=.1), tag('CD NACIONAL', w='Nacional.')], sat=.85),
         S(('sea', {'p': .1}), at='two', anim=('p', seq(.1, .9, 26), 8), sat=.6),
         S(('sea', {'p': .6}), at='Sort', ov=[textR('SORT OF.', 1500, 900, fs=90, t=0, anim='pop')], anim=('p', seq(.6, .9, 10), 8), sat=.6, z=(1.2, 1.25))]
L[22] = [S(('desk', {}), ov=[tag('THE DEBT', w='owe')], sat=.7, z=(1.0, 1.05)),
         S(('desk', {}), at='twenty-five', ov=[count(0, 25000, '€{v:,.0f}', y=600, fs=180, dur=1.2, t=0)], sat=.6, z=(1.1, 1.14)),
         S(('desk', {'torn': 1, 'kid': 1}), at='wiped', sat=.75),
         S(('desk', {'torn': 1, 'kid': 1}), at='payment.', ov=[stamp('PAID IN FULL', x=1350, y=330, t=0, fs=96)], z=(1.25, 1.3), f=(960, 620), sat=.6)]

# ================================================================ III. ALONE IN LISBON
L[23] = [S(ST('room', {'wall': '#d6cdbd'}), ov=[cal('YEAR', '1997', t=.05), age('AGE 12', t=.4)], sat=.8),
         S(('planeWindow', {}), at='godfather', sat=.8, z=(1.1, 1.2)),
         S(('training', {}), at='three', ov=[pill('3-DAY TRIAL', x=520, y=220, t=.1), tick(1600, 300, w='keep')], sat=.9)]
L[24] = [S(('laugh', {}), sat=.75, z=(1.0, 1.05)),
         S(('dorm', {'night': 1}), at='cry', ov=[tag('HOMESICK', t=.2)], sat=.55),
         S(('map', {'kind': 'pt', 'dir': -1, 'p': 0}), at='send', anim=('p', seq(0, 1, 20), 8), sat=.7)]
L[25] = [S(('classroom', {}), sat=.75, z=(1.0, 1.05)),
         S(('classroom', {}), at='throw', z=(1.35, 1.4), f=(700, 520), sat=.75),
         S(('classroom', {}), at='expelled.', ov=[stamp('EXPELLED', x=1350, y=820, t=0, fs=96)], z=(1.15, 1.2), f=(960, 520), sat=.7)]
L[26] = [S(('alley', {'mode': 'door'}), sat=.8, z=(1.0, 1.12), f=(960, 420)),
         S(('alley', {'mode': 'boys'}), at='back', sat=.8),
         S(ST('room', {'wall': '#3a2c26'}, I('glow', x=960, y=480, rx=600, ry=500, op=.9), FAM('edna', 960, 1060, scale=1.7)), at='worker',
           ov=[pill('EDNA', x=1400, y=300, w='Edna')], z=(1.1, 1.16), f=(960, 400), sat=.9),
         S(('alley', {'mode': 'boys'}), at='leftover', z=(1.45, 1.5), f=(960, 600), sat=.8)]
L[27] = [S(('bench15', {'beat': 0}), ov=[age('AGE 15', t=.1)], anim=('beat', [0, 1, .4, 0], 8), sat=.9),
         S(('bench15', {'beat': 0}), at='sitting', ov=[pill('RACING HEART', x=700, y=200, t=.1)], anim=('beat', [0, 1, .4, 0], 8), sat=.85, z=(1.3, 1.36), f=(1100, 600)),
         S(('doctor', {}), at='end', ov=[textR('CAREER OVER?', 1400, 900, fs=84, t=.1, anim='pop')], sat=.75)]
L[28] = [S(('heartDiagram', {'glow': 0}), anim=('glow', [0, .5, 1, .5], 6), sat=.85),
         S(('clock', {'h': 8, 'm': 0}), at='surgery', anim=('h', [8, 9, 10, 11, 12, 1, 2, 3, 4, 5], 4), sat=.8),
         S(('training', {}), at='training', sat=.9, pan=(120, 0))]
L[29] = [S(ST('stadium', {'crowd': GREEN_CROWD}, KID(x=960, y=1000, h=560, pose='run', kit='sporting', expr='determined')), ov=[age('AGE 17', t=.1), pill('14 AUG 2002', x=1460, y=200, w='first-team')], sat=1.1),
         S(ST('stadium', {'crowd': GREEN_CROWD}, KID(x=960, y=1000, h=560, pose='run', kit='sporting', expr='determined')), at='Champions', ov=[pill('v INTER · UCL QUALIFIER', x=600, y=860, t=.1)], z=(1.4, 1.46), f=(960, 560), sat=1.1)]

# ================================================================ IV. THE NUMBER SEVEN
L[30] = [S(ST('stadium', stadium(GREEN_CROWD), KID(x=960, y=1000, h=560, pose='stand', kit='sporting', expr='neutral')), sat=1.0),
         S(ST('stadium', stadium(GREEN_CROWD), CR(hx=960, hy=300, u=48, kit='sporting', expr='determined', arms='hips')), at='open', ov=[age('AGE 18', t=.1)], cut='fade', sat=1.05),
         S(PH('alvalade', f=(500, 450), z=(1.0, 1.06)), at='Manchester', ov=[pill('AUG 2003', x=1500, y=200, t=.1)]),
         S(PH('alvalade2', f=(700, 315), z=(1.05, 1.0)), at="O'Shea"),
         S(PH('alvalade2', f=(700, 315), z=(1.2, 1.24)), at=('Sporting', 2), ov=[score('SPORTING', '3-1', 'MAN UTD', t=0)])]
L[31] = [S(ST('room', {'wall': '#d9d0c0'}), ov=[cal('AUG', '6 → 12', t=.05)], sat=.9),
         S(ST('desk', {}, I('contract', x=820, y=560, head='CONTRACT'), I('pen', x=1180, y=520)), at='twelve', ov=[counter('£12M', x=1450, y=860, fs=160, t=.2)], sat=1.0),
         S(ST('dressing', {'col': '#5a1414'}, I('shirt', x=960, y=560, kit='united', num='28', hanger=1, s=1.1)), at='ask', ov=[pill('28?', x=1400, y=260, w='twenty-eight.')], sat=1.0),
         S(SHIRT7, at='They', ov=[textR('BEST', 420, 860, fs=70, w='seven.', anim='fade'), textR('CANTONA', 960, 940, fs=70, w='seven.', t=.25, anim='fade'), textR('BECKHAM', 1500, 860, fs=70, w='seven.', t=.5, anim='fade')], sat=1.0, z=(1.0, 1.05))]
L[32] = [S(FACE())]
L[33] = [S(PH('lis04_crowd', f=(470, 315), z=(1.0, 1.06)), ov=[age('AGE 19', t=.1), pill('EURO 2004 FINAL · LISBON', x=1300, y=860, w='Euro')]),
         S(PH('lis04_crowd', f=(470, 250), z=(1.3, 1.34)), at='Greece', ov=[score('GREECE', '1-0', 'PORTUGAL', w=('Greece', 2))]),
         S(PH('lis04_tears', f=(1500, 800), z=(1.0, 1.05)), at='pitch,'),
         S(PH('lis04_tears2', f=(600, 400), z=(1.0, 1.05)), at='cry.')]
L[34] = [S(SPLIT(('pitch', {'mode': 'cry'}), PH('lis04_tears', f=(1500, 900))), ov=[textR('AGE 7', 480, 900, fs=56, t=.2), textR('AGE 19', 1440, 900, fs=56, t=.2)])]
L[35] = [S(PH('lis04_tears', f=(1400, 800), z=(1.25, 1.28)), ov=[textR('REMEMBER LISBON', 960, 200, fs=84, t=.05, anim='fade')])]
L[36] = [S(ST('londonWindow', {'ph': 0}), ov=[tag('LONDON', w='London.')], anim=('bg.ph', seq(0, 1, 8), 8), sat=.35),
         S(ST('londonWindow', {'ph': 0}), at='pay', anim=('bg.ph', seq(0, 1, 8), 8), sat=.3, z=(1.3, 1.36), f=(960, 500))]
L[37] = [S(ST('moscow', {}), ov=[pill('SEPT 2005 · MOSCOW', x=600, y=200, t=.1)], sat=.4, z=(1.15, 1.1)),
         S(ST('corridor', {}), at='manager', ov=[pill('SCOLARI', x=1400, y=220, w='Scolari')], sat=.55),
         S(ST('corridor', {}), at='talk', z=(1.6, 1.7), f=(1080, 600), sat=.5)]
L[38] = [S(BLACK(), ov=[small('SEPT 2005', y=560, t=.4)]),
         S(ST('corridor', {}), at='He', sat=0.0, z=(1.6, 1.62), f=(1080, 600), cut='fade')]
L[39] = [S(('hands', {'bigFade': 1}), anim=('bigFade', seq(1, 0, 22) + [0] * 30, 8), sepia=.85, z=(1.25, 1.3), f=(960, 580), cut='fade')]
L[40] = [S(ST('tunnel', {}, CR(hx=960, hy=360, u=42, kit='portugal', expr='sad', arms='down')), ov=[age('AGE 20', t=.1)], sat=.12),
         S(ST('tunnel', {}, CR(hx=960, hy=360, u=42, kit='portugal', expr='determined', arms='down')), at='choose', z=(1.6, 1.66), f=(960, 400), sat=.12),
         S(ST('stadium', stadium(PT_CROWD)), at='ends', ov=[score('RUSSIA', '0-0', 'PORTUGAL', t=.1)], sat=.2)]
L[41] = [S(('house', {}), sepia=.8, z=(1.0, 1.05)),
         S(('house', {}), at='knocked', sepia=.85, z=(1.4, 1.46), f=(960, 500)),
         S(('house', {'carpark': 1}), at='Today', sat=.45, cut='fade', z=(1.0, 1.06))]

# ================================================================ V. THE VILLAIN WHO WON EVERYTHING
L[42] = [S(ST('stadium', stadium(PT_CROWD + ENG_CROWD, night=False), MAN(hx=1300, hy=330, u=40, kit='england', expr='neutral', arms='hips', flip=True), CR(hx=640, hy=330, u=40, kit='portugal', expr='determined', arms='hips')),
           ov=[age('AGE 21', t=.1), pill('WORLD CUP 2006', x=960, y=860, w='World')], sat=1.0),
         S(PH('rooney_red', f=(960, 500), z=(1.0, 1.06)), at='Wayne', ov=[pill('SENT OFF', x=1500, y=220, w='sent')]),
         S(ST('stadium', stadium(PT_CROWD + ENG_CROWD, night=False), CR(hx=960, hy=600, u=96, kit='portugal', expr='wink', arms='down', crop=True)), at='wink',
           ov=[pill('THE WINK', x=520, y=800, t=.1)], sat=1.0, z=(1.0, 1.06), f=(960, 420))]
L[43] = [S(FACE())]
L[44] = [S(ST('stadium', stadium(PT_CROWD + ENG_CROWD, night=False), I('goal', x=960, y=640, bulge=1), I('ball', x=1060, y=560, r=26)), ov=[pill('THE WINNING PENALTY', x=960, y=200, t=.1)], sat=1.0),
         S(ST('desk', {}, I('paper', x=820, y=560, rot=-4, head='BETRAYAL'), I('paper', x=1260, y=600, rot=6, head='THE WINK')), at='papers', sat=.9),
         S(ST('stadium', stadium(ENG_CROWD, night=False), CR(hx=960, hy=330, u=42, kit='united', expr='sad', arms='down')), at='crowds', ov=[pill('BOOED FOR A SEASON', x=960, y=180, w='boo')], sat=.7),
         S(ST('studio', {}, MAN(hx=960, hy=420, u=80, kit='united', expr='smile', arms='down', crop=True)), at='Rooney', ov=[tag('ROONEY: THE WINK WAS NOTHING', t=.2)], sat=.9)]
L[45] = [S(ST('room', {'wall': '#c9c2b4'}, FAM('mum', 760, 1000, scale=1.4, expr='neutral'), CR(hx=1220, hy=330, u=40, kit='tee', expr='sad', arms='down')), ov=[textR('2007', 1600, 200, fs=96, t=.1, anim='pop')], sat=.3),
         S(ST('room', {'wall': '#c9c2b4'}, FAM('mum', 760, 1000, scale=1.4, expr='happy'), CR(hx=1220, hy=330, u=40, kit='tee', expr='smile', arms='down')), at='She', sat=.55, z=(1.2, 1.26), f=(960, 500))]
L[46] = [S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0)), ov=[age('AGE 23', t=.1), pill('UCL FINAL 2008', x=960, y=860, w='Champions')], anim=RAIN, sat=1.0, z=(1.0, 1.06)),
         S(ST('moscow', {}), at='Moscow.', ov=[textR('MOSCOW. AGAIN.', 960, 900, fs=100, t=.1, anim='pop')], sat=.5)]
L[47] = [S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), I('goal', x=960, y=640, bulge=1), I('ball', x=900, y=540, r=26)), ov=[pill('HIS HEADER, 26th MIN', x=960, y=200, t=.1)], anim=RAIN, sat=1.0),
         S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), I('goal', x=960, y=640), CR(hx=960, hy=330, u=44, kit='united', back=True, arms='down', num='7')), at='penalties,', anim=RAIN, sat=.9),
         S(ST('stadium', stadium(CHE_CROWD, rain=1, ph=0), CR(hx=960, hy=600, u=96, kit='united', expr='sad', arms='down', crop=True)), at='miss.', anim=RAIN, sat=.35),
         S(PH('moscow_terry', f=(400, 400), z=(1.0, 1.06)), at='Terry'),
         S(PH('moscow_end', f=(560, 200), z=(1.0, 1.05)), at='United', ov=[score('UNITED', '6-5 PENS', 'CHELSEA', t=.1)])]
L[48] = [S(ST('corridor', {}), sepia=.85, z=(1.4, 1.45), f=(1080, 600)),
         S(PH('moscow_cup', f=(560, 450), z=(1.0, 1.06)), at='This')]
L[49] = [S(ST('black', {}, I('glow', x=960, y=500, rx=600, ry=500, op=.9), I('goldBall', x=960, y=520, s=1.6)), ov=[textR("BALLON D'OR 2008", 960, 920, fs=70, w='Ballon', anim='fade')], sat=1.0),
         S(SHIRT7, at='first', ov=[pill('FIRST SINCE 1968', x=960, y=180, w='George')], sepia=.7),
         S(ST('white', {}, CR(hx=960, hy=330, u=46, kit='madrid', expr='smile', arms='wave')), at='Real', ov=[age('AGE 24', t=.1), pill('WORLD RECORD', x=520, y=860, w='world'), counter('£80M', x=1460, y=820, fs=170, w='eighty')], sat=1.0)]
L[50] = [S(PH('bernabeu2', f=(384, 216), z=(1.0, 1.06)), ov=[count(0, 80000, '{v:,.0f}', y=300, fs=150, dur=1.4, w='Eighty')], crowd='crowd'),
         S(PH('bernabeu', f=(720, 300), z=(1.0, 1.06)), at='watch')]
L[51] = [S(FACE(), ov=[raw('subnudge', {}, w='subscribe.', anim='fade')])]

# ================================================================ VI. THE KNEE IN PARIS
CUPS = [I('cup', x=360 + k * 400, y=560, s=1.0) for k in range(4)]
BALLS = [I('goldBall', x=360 + k * 400, y=600, s=0.9) for k in range(4)]
L[52] = [S(ST('white', {}, CR(hx=960, hy=330, u=46, kit='tee', expr='smile', arms='cradle'), I('babyArms', x=960, y=690, r=70)), ov=[age('AGE 25', t=.1), pill('CRISTIANO JR', x=1460, y=300, w='Cristiano.')], sat=1.0, z=(1.2, 1.28), f=(960, 520)),
         S(ST('white', {}, *CUPS), at='four', ov=[pill('4 CHAMPIONS LEAGUES', x=960, y=160, ang=-3, t=.1)], sat=1.0),
         S(ST('white', {}, *BALLS), at=('four', 2), ov=[pill("4 MORE BALLON D'ORS", x=960, y=160, ang=3, t=.1)], sat=1.0)]
L[53] = [S(ST('room', {'wall': '#3a3430'}, I('raw', svg=CAB)), ov=[textR('EMPTY', 960, 1000, fs=64, w='never', anim='fade')], sat=.85, z=(1.05, 1.12))]
L[54] = [S(PH('paris_coach2', f=(800, 450), z=(1.0, 1.05)), ov=[age('AGE 31', t=.1), pill('EURO 2016 FINAL · PARIS', x=1300, y=860, w='France')]),
         S(PH('paris_hurt', f=(960, 540), z=(1.0, 1.06)), at='eighth', ov=[pill('8th MIN', x=520, y=220, t=.1)]),
         S(PH('paris_down', crop=(0, 0, 754, 395), f=(377, 200), z=(1.0, 1.05)), at='crashes')]
L[55] = [S(PH('paris_tears', f=(500, 340), z=(1.0, 1.06)), ov=[]),
         S(PH('paris_stretcher', f=(800, 450), z=(1.0, 1.05)), at='Twenty-five', ov=[pill('25th MIN', x=1500, y=220, t=.1)])]
L[56] = [S(PH('paris_coach', f=(380, 166), z=(1.0, 1.05))),
         S(PH('paris_coach2', f=(800, 300), z=(1.15, 1.2)), at='shouting')]
L[57] = [S(PH('paris_eder', f=(306, 200), z=(1.0, 1.05)), ov=[pill('109th MIN', x=520, y=200, t=.1), small('ÉDER, 109th MINUTE', y=960, t=.3)]),
         S(PH('paris_eder2', f=(500, 280), z=(1.0, 1.05)), at='Portugal', ov=[score('PORTUGAL', '1-0', 'FRANCE', t=.1)]),
         S(PH('paris_joy', f=(600, 315), z=(1.0, 1.05)), at='first')]
L[58] = [S(SPLIT(PH('lis04_tears', f=(1500, 900)), PH('paris_cup', f=(330, 175))), ov=[textR('LISBON 2004', 480, 900, fs=54, t=.2), textR('PARIS 2016', 1440, 900, fs=54, t=.2)])]

# ================================================================ VII. THIRTY-SEVEN
L[59] = [S(ST('white', {}, CR(hx=960, hy=330, u=46, kit='juve', expr='smile', arms='hips')), ov=[age('AGE 33', t=.1)], sat=1.0),
         S(ST('stadium', stadium(RED_CROWD, night=False)), at='August', ov=[pill('AUG 2021', x=1460, y=200, t=.1)], sat=.8, rise=1.1),
         S(ST('stadium', stadium(RED_CROWD, night=False), CR(hx=960, hy=330, u=44, kit='united', expr='smile', arms='hips')), at='Manchester', ov=[textR('12 YEARS LATER', 960, 960, fs=70, t=.1, anim='fade')], sat=1.1),
         S(ST('stadium', stadium(RED_CROWD, night=False), CR(hx=960, hy=600, u=96, kit='united', expr='grin', arms='down', crop=True)), at='yes.', sat=1.1)]
L[60] = [S(PH('newc2', f=(960, 400), z=(1.0, 1.06)), ov=[pill('SEPT 2021 · v NEWCASTLE', x=960, y=860, t=.1)]),
         S(PH('newc', f=(500, 400), z=(1.0, 1.06)), at='score', ov=[score('UNITED', '4-1', 'NEWCASTLE', w='four-one,')]),
         S(PH('moscow_cup', f=(560, 450), z=(1.15, 1.2)), at='moment', ov=[small('MOSCOW, 2008', y=960, t=.1)])]
L[61] = [S(ST('white', {}, I('shoe', x=760, y=560, col='#7fa8d8', s=1.6), I('shoe', x=1160, y=560, col='#e8a0b4', s=1.6)), ov=[age('AGE 37', w='thirty-seven.'), pill('TWINS', x=960, y=240, w='twins,')], sat=.9, z=(1.05, 1.12))]
L[62] = [S(ST('black', {}, I('glow', x=960, y=560, rx=420, ry=320, op=.35), I('shoe', x=960, y=580, col='#7fa8d8', s=1.4, op=.9)), sat=.6, cut='fade', z=(1.0, 1.06))]
L[63] = [S(BLACK(), ov=[quote('THE GREATEST PAIN|ANY PARENT CAN FEEL', t=.3, fs=72, font='Inter')], cut='fade')]
L[64] = [S(ST('stadium', stadium(LIV_CROWD + RED_CROWD)), ov=[pill('19 APR 2022 · ANFIELD', x=960, y=200, t=.2)], sat=.4, z=(1.0, 1.06), cut='fade'),
         S(ST('coach', {'seat': 1}), at='leave,', sat=.35, z=(1.05, 1.12)),
         S(PH('anfield', f=(570, 330), z=(1.0, 1.06)), at='seventh', ov=[pill('7th MINUTE', x=1480, y=860, ang=-4, t=.1)], crowd='applause'),
         S(PH('anfield', f=(570, 260), z=(1.35, 1.4)), at='clap'),
         S(ST('stadium', stadium(LIV_CROWD), I('scarves', cols=['#c8102e', '#f2ece0'], ph=0), I('glow', x=960, y=420, rx=900, ry=420, op=.55)), at='Liverpool',
           ov=[pill("YOU'LL NEVER WALK ALONE", x=960, y=860, ang=-2, t=.1)], anim=SC, sat=.9)]
L[65] = [S(SHIRT7, drain=0.0, sat=1.0, z=(1.0, 1.08)),
         S(ST('stadium', stadium(RED_CROWD)), at="doesn't", ov=[textR("IT DOESN'T STOP", 960, 560, fs=110, t=0, anim='pop')], sat=.25)]
L[66] = [S(PH('bench22', f=(600, 400), z=(1.0, 1.05)), ov=[pill('NEW MANAGER', x=1500, y=200, w='Erik')]),
         S(ST('stadium', stadium(['#f4f4f4', '#1b2a4a'] + RED_CROWD), I('board', x=1400, y=420, out='?', **{'in': '7'})), at='October,', ov=[pill('OCT 2022 · v SPURS', x=520, y=200, t=.1)], sat=.7),
         S(ST('stadium', stadium(['#f4f4f4', '#1b2a4a'] + RED_CROWD), CR(hx=960, hy=600, u=96, kit='united', expr='angry', arms='down', crop=True)), at='refuse,', ov=[stamp('REFUSED', x=1450, y=800, t=0, fs=90)], sat=.65),
         S(PH('tunnel22', f=(356, 222), z=(1.0, 1.05)), at='walk', ov=[pill('~89th MIN', x=1500, y=860, t=.1)])]
L[67] = [S(ST('studio', {}, I('chair', x=620, y=820), I('chair', x=1300, y=820), MAN(hx=1300, hy=420, u=34, kit='suit', expr='smile', arms='down', legs='sit', hair='grey', flip=True), CR(hx=620, hy=420, u=34, kit='suit', expr='neutral', arms='down', legs='sit')),
           ov=[pill('NOV 2022 · THE INTERVIEW', x=960, y=180, t=.1)], sat=.8),
         S(ST('studio', {}, CR(hx=960, hy=600, u=96, kit='suit', expr='angry', arms='down', crop=True)), at='betrayed,', ov=[tag('HIS WORDS, PARAPHRASED', t=.1), pill('BETRAYED', x=420, y=300, t=.05)], sat=.85),
         S(ST('studio', {}, CR(hx=960, hy=600, u=96, kit='suit', expr='angry', arms='down', crop=True)), at='respect', ov=[pill('NO RESPECT', x=1500, y=380, ang=5, t=.05)], z=(1.2, 1.26), f=(960, 450), sat=.85),
         S(ST('studio', {}, CR(hx=960, hy=600, u=96, kit='suit', expr='neutral', arms='down', crop=True)), at='zero', ov=[pill('ZERO PROGRESS', x=480, y=800, ang=-3, t=.05)], z=(1.05, 1.1), sat=.85)]
L[68] = [S(FACE())]
L[69] = [S(ST('desk', {}, I('contract', x=960, y=560, head='CONTRACT', col='#c8231e')), sat=.9),
         S(ST('desk', {}, I('contract', x=960, y=560, head='CONTRACT', col='#c8231e'), I('dim', op=.2)), at='immediate', ov=[stamp('ENDED', x=960, y=560, t=0, fs=120)], sat=.8, z=(1.2, 1.24)),
         S(SHIRT7, at='club', drain=0.0, sat=1.0, z=(1.0, 1.15))]
L[70] = [S(ST('stadium', stadium(PT_CROWD)), ov=[pill('WORLD CUP 2022', x=960, y=200, w='World')], sat=.6),
         S(PH('ghana2', f=(1300, 400), z=(1.0, 1.06)), at='score', ov=[pill('v GHANA · PENALTY', x=520, y=200, t=.1)]),
         S(PH('ghana', f=(640, 300), z=(1.0, 1.05)), at='first', ov=[pill('5 WORLD CUPS', x=1480, y=860, t=.1)])]
L[71] = [S(PH('swiss_bench', f=(1771, 968), z=(1.0, 1.05)), ov=[pill('v SWITZERLAND', x=480, y=200, t=.1)]),
         S(PH('swiss_bench', f=(1900, 700), z=(1.3, 1.34)), at='twenty-one-year-old,', ov=[pill('GONÇALO RAMOS, 21', x=1440, y=220, t=.1)]),
         S(ST('stadium', stadium(PT_CROWD), MAN(hx=960, hy=330, u=44, kit='portugal', expr='shout', arms='siu', hair='curly')), at='hat-trick,', ov=[pill('HAT-TRICK', x=1480, y=820, t=0)], sat=.8),
         S(ST('stadium', stadium(PT_CROWD)), at='Portugal', ov=[score('PORTUGAL', '6-1', 'SWITZERLAND', t=.1)], sat=.8),
         S(ST('stadium', stadium(PT_CROWD), MAN(hx=360, hy=420, u=30, kit='portugal', expr='shout', arms='up'), MAN(hx=1560, hy=420, u=30, kit='portugal', expr='grin', arms='up', hair='curly'),
              CR(hx=960, hy=470, u=28, kit='portugal', back=True, arms='down', legs='walk', num='7')), at='end,', sat=.5)]
L[72] = [S(ST('stadium', stadium(['#c1272d', '#1f7a3a', '#c1272d']), MAN(hx=960, hy=330, u=44, kit='morocco', expr='shout', arms='up')), ov=[pill('QUARTER-FINAL', x=480, y=200, t=.1)], sat=.8),
         S(ST('stadium', stadium(['#c1272d', '#1f7a3a', '#c1272d'])), at=('Morocco', 2), ov=[score('MOROCCO', '1-0', 'PORTUGAL', t=.1)], sat=.6),
         S(PH('morocco', f=(400, 300), z=(1.0, 1.06)), at='walk'),
         S(PH('morocco2', f=(250, 262), z=(1.0, 1.05)), at='tears.')]
L[73] = [S(SPLIT(('pitch', {'mode': 'cry'}), PH('morocco', f=(330, 300))), ov=[textR('AGE 7', 480, 900, fs=56, t=.2), textR('AGE 37', 1440, 900, fs=56, t=.2)])]
L[74] = [S(ST('black', {}, I('shoe', x=960, y=560, col='#7fa8d8', s=1.4, op=.9)), ov=[pill('YOUR SON', x=960, y=860, t=.1)], sat=.5),
         S(ST('black', {}, I('shirt', x=960, y=560, kit='united', num='7', s=.9)), at='club', ov=[pill('YOUR CLUB', x=960, y=860, t=.05)], sat=.4),
         S(ST('black', {}, I('sheet', x=960, y=560, rot=0)), at='place', ov=[pill('YOUR PLACE', x=960, y=860, t=.05)], sat=.3)]

# ================================================================ VIII. THE DESERT AND THE LAST GOALS
L[75] = [S(PH('nassr23b', f=(600, 337), z=(1.0, 1.06)), ov=[pill('RIYADH · JAN 2023', x=480, y=200, t=.1)]),
         S(PH('nassr23', f=(650, 320), z=(1.1, 1.16)), at='twenty-five', ov=[count(0, 25000, '{v:,.0f}', y=560, fs=170, dur=1.3, t=0)])]
L[76] = [S(ST('stadium', stadium(PT_CROWD + ['#f4f4f4', '#c8202a'])), ov=[age('AGE 39', t=.1), pill('SEPT 2024 · LISBON', x=1400, y=200, t=.1)], sat=1.0),
         S(PH('g900', f=(600, 315), z=(1.0, 1.06)), at='score', ov=[count(1, 900, '{v:,.0f}', x=1480, y=520, fs=170, dur=1.2, w='nine')], crowd='crowd'),
         S(PH('g900_tears', f=(800, 450), z=(1.0, 1.05)), at='cry.')]
L[77] = [S(FACE())]
L[78] = [S(PH('nl25', f=(960, 500), z=(1.0, 1.06)), ov=[pill('NATIONS LEAGUE 2025', x=1400, y=200, t=.1)]),
         S(PH('nassr26', f=(600, 337), z=(1.0, 1.06)), at='May', ov=[pill('MAY 2026 · LEAGUE CHAMPIONS', x=960, y=860, t=.1)])]
L[79] = [S(ST('black', {}, I('glow', x=960, y=500, rx=900, ry=400, op=.4)), ov=[age('AGE 41', w='forty-one.'), wcs(6, y=560, t=.1, anim='pop')], sat=1.0),
         S(PH('uzb', f=(600, 315), z=(1.0, 1.06)), at='Uzbekistan,', ov=[score('PORTUGAL', '5-0', 'UZBEKISTAN', t=0)]),
         S(PH('uzb2', f=(720, 480), z=(1.05, 1.0)), at='six', ov=[pill('6 WORLD CUPS', x=1480, y=860, t=.1)]),
         S(PH('cro26', f=(647, 364), z=(1.0, 1.06)), at='penalty', ov=[pill('v CROATIA · PENALTY', x=520, y=200, t=.1)]),
         S(PH('cro26b', f=(800, 450), z=(1.0, 1.05)), at='knockout', ov=[pill('FIRST WORLD CUP KNOCKOUT GOAL', x=960, y=860, t=.1)])]
L[80] = [S(('map', {'kind': 'tx', 'p': 1}), ov=[textR('ROUND OF 16 · 6 JUL 2026', 960, 960, fs=64, w='Texas,', anim='pop')], sat=.9),
         S(PH('merino', f=(350, 233), z=(1.0, 1.06)), at='Merino', ov=[score('SPAIN', '1-0', 'PORTUGAL', w='one-nil.')]),
         S(PH('ft26', f=(600, 337), z=(1.0, 1.06)), at='say', ov=[pill('HIS WORDS, PARAPHRASED', x=1420, y=860, t=.2)])]
L[81] = [S(ST('sea', {}, I('glow', x=960, y=500, rx=900, ry=500, op=.6), MAN(hx=1180, hy=360, u=40, kit='tee', expr='smile', arms='down', female=True, hair='longF', jaw='soft'), CR(hx=760, hy=340, u=42, kit='suit', expr='smile', arms='down')),
           ov=[pill('CASCAIS · AUG 2026', x=960, y=180, t=.1)], sat=1.0, tint=('#e0b43a', .08)),
         S(ST('black', {}, I('shirt', x=960, y=560, kit='portugal', num='7', s=1.0)), at='November', ov=[pill('NOV 2026 · RETIRES FROM PORTUGAL', x=960, y=160, t=.1)], sat=1.0),
         S(ST('black', {}, I('dim', op=.3), I('shirt', x=960, y=560, kit='portugal', num='7', s=1.0)), at='thirty-four', ov=[counter('234 CAPS', x=960, y=440, fs=130, t=0, anim='pop'), counter('146 GOALS', x=960, y=680, fs=130, w='forty-six', anim='pop'), small('BOTH RECORDS', y=860, w='records.')], sat=.9, z=(1.05, 1.1))]
L[82] = [S(BLACK(), ov=[counter('982', x=960, y=600, fs=260, t=.1, anim='pop'), small('982 GOALS (23 OCT 2026)', y=800, t=.4)])]
L[83] = [S(('plane', {'iou': 1}), z=(1.55, 1.6), f=(980, 760), tint=('#2e7d4f', .16), sepia=.3),
         S(PH('lis04_tears', f=(1500, 900), z=(1.0, 1.04)), at='Lisbons,'),
         S(PH('g900_tears', f=(800, 450), z=(1.0, 1.04)), at='nine'),
         S(('hands', {}), at='father', sepia=.6, z=(1.3, 1.34), f=(960, 580)),
         S(ST('black', {}, I('glow', x=960, y=560, rx=420, ry=320, op=.35), I('shoe', x=960, y=580, col='#7fa8d8', s=1.4, op=.9)), at='son', sat=.6),
         S(PH('anfield', f=(570, 330), z=(1.0, 1.05)), at='stadium')]
L[84] = [S(FACE())]
