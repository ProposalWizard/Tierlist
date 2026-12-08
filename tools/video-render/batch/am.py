# Arsenal v Real Madrid: every major trophy, by kind (tally.html engine). Counts to the end of 2025/26.
import json,os,subprocess
H=os.path.dirname(os.path.abspath(__file__));T=os.path.join(H,'..','tally');V=os.path.abspath(os.path.join(H,'..','..','..','docs','marketing','videos'))
D=dict(title='ARSENAL vs REAL MADRID: EVERY TROPHY',trophyDir=f'{H}/am',step=3.0,intro=1.0,outro=6,rh=300,pitch=420,row0=560,barMax=102,barW=500,barMin=120,
 clubs=[dict(code='ARS',name='Arsenal',color='#d1202f',badge=f'{H}/am/arsenal.png'),dict(code='RMA',name='Real Madrid',color='#6256d9',badge=f'{H}/am/realmadrid.png')],
 steps=[dict(name='LEAGUE\nTITLES',img='league',counts={'ARS':14,'RMA':36}),dict(name='FA CUP /\nCOPA DEL REY',img='facup',counts={'ARS':14,'RMA':20}),
  dict(name='LEAGUE\nCUPS',img='leaguecup',counts={'ARS':2,'RMA':1}),dict(name='SUPER\nCUPS',img='shield',counts={'ARS':17,'RMA':13}),
  dict(name='EUROPEAN\nCUP',img='cl',counts={'RMA':15}),dict(name='UEFA CUP /\nFAIRS CUP',img='uefa_cup',counts={'ARS':1,'RMA':2}),
  dict(name="CUP WINNERS'\nCUP",img='cwc2',counts={'ARS':1}),dict(name='UEFA\nSUPER CUP',img='uefa_sc',counts={'RMA':6}),dict(name='WORLD CLUB\nTITLES',img='cwc',counts={'RMA':9})],
 source="Major honours to the end of 2025/26 (super cups = Community Shield, Supercopa).")
import sys,players
players.run('am',D,sys.argv[1] if len(sys.argv)>1 else None)
