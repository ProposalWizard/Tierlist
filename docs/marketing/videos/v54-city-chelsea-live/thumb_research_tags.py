#!/usr/bin/env python3
"""v54 thumb research: 323 real match/tactics/reaction thumbnails, tagged BY EYE (12 Dec 2026), counted.

Same shape as docs/marketing/videos/v50-dele/thumbs/research_tags.py.
Reads .recordings/v54-live/thumb-research/index.json (title, channel, views, age,
length, subscribers: all from public YouTube SEARCH pages, parsed from ytInitialData;
subscriber counts from the channel-filter search, 128 of 144 channels found).
Pictures: .recordings/v54-live/thumb-research/img/ and sheets/ (never in git).

THUMBNAIL tags (by eye, from 17 contact sheets of 20):
 subject  M manager, MM two+ managers, MP manager + player(s), P one player,
          PP two+ players, T team/group, S pundit/creator/fan only,
          SM pundit + manager, SP pundit + player, N no person
 face     size of the biggest face: H huge (>40% of height), B big (25-40),
          M medium (12-25), S small (<12), N none
 mood     S smug/smile, W worried/sad, A angry/shouting/shocked, N neutral, - none
 words    count of headline words (channel tags like "THE BREAKDOWN" and small
          name labels on the drawing are not counted)
 text     the headline text
 style    C claim, Q question, L label, # number-led, - none
 bg       F match footage, T tactics drawing on footage, G plain/graphic/cut-out
          (includes formation boards and drawings), S studio
 overlay  drawn lines/zones/arrows/rings: True/False
 badge    club or competition crest visible: True/False
 score    a score line shown: True/False
 colour   colour of the text box / headline ('-' = no box, plain white or none)

TITLE tags are computed below from the title text (title_tags()).
OFF: videos tagged but left out of the counts (not analysis/reaction: highlights,
115-charges news, a cartoon, foreign-language, a prediction stream).
"""
import json, re, statistics as st, sys
from collections import defaultdict
IDX = '.recordings/v54-live/thumb-research/index.json'
# id: (subject, face, mood, words, text, style, bg, overlay, badge, score, colour)
T = {
 'CjhWdaKn97Y': ('MM', 'M', 'N', 3, '2008 2015 2024', '#', 'G', True, False, False, 'yellow'),  # #1 Football Made Si
 '0IUV1VVKopI': ('M', 'H', 'S', 0, '', '-', 'T', True, False, False, '-'),  # #2 Premier League
 'Xw-ANi1xEjI': ('S', 'M', 'S', 0, '', '-', 'S', False, False, False, '-'),  # #3 Fiifi-Manfred Sp
 'g8jodih-wDk': ('M', 'H', 'S', 0, '', '-', 'T', True, False, False, '-'),  # #4 Premier League
 'HNpj-w_9U60': ('P', 'M', 'S', 0, '', '-', 'T', True, False, False, '-'),  # #5 Premier League
 'cSTY9Icc9gM': ('M', 'H', 'N', 1, 'DANGEROUS', 'C', 'T', True, False, False, 'white'),  # #6 Premier League
 'Owim8VHA1cU': ('M', 'H', 'N', 0, '', '-', 'G', True, False, False, '-'),  # #7 Premier League
 'J3zO45VdjNA': ('M', 'M', 'N', 2, 'TACTICAL FUTURE', 'L', 'T', True, True, False, 'yellow'),  # #8 Football Made Si
 'bMa6I3ocOmY': ('M', 'H', 'S', 0, '', '-', 'T', True, False, False, '-'),  # #9 Premier League
 'MNVenutyF6U': ('M', 'H', 'W', 0, '', '-', 'T', True, False, False, '-'),  # #10 Premier League
 'LDZN2wbyM4M': ('S', 'M', 'N', 3, 'CRACKING THE CODE', 'L', 'T', True, False, False, 'navy'),  # #11 CBS Sports Golaz
 'xwtiIMpiJJo': ('T', 'M', 'S', 0, '', '-', 'F', False, False, False, '-'),  # #12 Premier League
 'QnBZ2ffemEw': ('MM', 'B', 'N', 0, '', '-', 'T', True, True, False, '-'),  # #13 Bernabéu HQ
 'joi8wKGoHEM': ('M', 'H', 'W', 3, 'NOWHERE TO GO?', 'Q', 'F', False, False, False, 'red'),  # #14 Football Meta
 'unHjBUqFpFo': ('M', 'B', 'W', 4, "MBAPPE'S GOAL WAS CRAZY!", 'C', 'S', False, False, False, 'white'),  # #15 TNT Sports Footb
 'uM5Bc__y6tM': ('M', 'S', 'N', 1, 'GENIUS', 'C', 'T', True, False, False, 'white'),  # #16 The Eleventh
 'FzzIlRaTNVA': ('M', 'H', 'S', 2, 'THE PROBLEM', 'L', 'T', True, False, False, 'white'),  # #17 Premier League
 'zdEnopUk7IQ': ('P', 'B', 'N', 2, 'CONTROL LOST', 'C', 'G', False, False, False, 'yellow'),  # #18 Red Tactics with
 'SGOduYxGuEg': ('M', 'H', 'W', 2, 'THE PROBLEM', 'L', 'T', True, False, False, 'white'),  # #19 James Lawrence A
 'inVmHo_enw8': ('MM', 'M', 'A', 1, 'RISK', 'L', 'G', False, False, False, 'red'),  # #20 Tifo Football by
 'QJMR8-trfpY': ('M', 'H', 'A', 1, 'STUNNED', 'C', 'T', True, False, False, 'yellow'),  # #21 Min91
 'M5DOfg5y30I': ('M', 'H', 'N', 1, 'MISTAKE', 'C', 'T', True, False, False, 'yellow'),  # #22 Min91
 'GzI5g6MfvLs': ('M', 'H', 'W', 2, 'WRONG COMBINATION?', 'Q', 'G', True, True, False, 'red'),  # #23 Red Tactics with
 '3aquVwSOQ3s': ('M', 'H', 'N', 4, "KLOPP'S 2019/20 TACTICAL GENIUS", 'L', 'G', False, False, False, 'red'),  # #24 Football Made Si
 'Zq1b23ye9Vw': ('M', 'H', 'N', 4, 'THIS IS THE SOLUTION', 'C', 'T', True, False, False, 'red'),  # #25 FourFourTwo
 'xEbBEkwQo9k': ('MM', 'H', 'S', 3, 'THIS CHANGED EVERYTHING', 'C', 'T', True, False, False, 'red'),  # #26 Football Meta
 'e7Vbb_rITho': ('M', 'H', 'W', 4, 'NO SPACE TO BREATHE', 'C', 'T', True, False, False, 'red'),  # #27 Football Meta
 'e-JUhs_x5KA': ('M', 'H', 'N', 5, 'IF YOU PRESS YOU LOSE', 'C', 'T', True, False, False, 'red'),  # #28 Football Meta
 '6vAoChOjX-s': ('M', 'H', 'S', 5, 'YOU THINK YOU CAN MAN MARK?', 'Q', 'T', True, True, False, 'red'),  # #29 Football Meta
 'WyVWIBshnis': ('M', 'S', 'S', 4, 'HOW PEP CHANNELED CRUYFF', 'L', 'T', True, True, True, 'black'),  # #30 Football Made Si
 'F3ukgLdUIKA': ('M', 'M', 'S', 2, 'TACTICAL TRAP', 'L', 'T', True, True, False, 'navy'),  # #31 Football Made Si
 'S7Keh66htwc': ('M', 'M', 'N', 1, '2-4-3-1', '#', 'G', False, False, False, 'white'),  # #32 PedTalksSports
 'YRk3wVJp8gI': ('S', 'S', 'N', 0, '', '-', 'S', False, False, False, '-'),  # #33 Sky Sports Retro
 'r97WqheJVd4': ('M', 'H', 'N', 4, "IT'S NOT ABOUT PHYSICALITY", 'C', 'T', True, False, False, 'yellow'),  # #34 The Purist Footb
 'ZY7D3fv_Sn0': ('M', 'H', 'S', 2, 'INSANE TIKI-TAKA', 'C', 'T', True, False, False, 'white'),  # #35 DK FALCON
 'uBFzR04Thw0': ('M', 'M', 'S', 4, "GUARDIOLA'S 4-3-3 TACTICAL IDEAS", 'L', 'G', False, False, False, '-'),  # #36 Code Football
 'MuduVoonWiM': ('M', 'H', 'N', 2, 'TIKI TAKA', 'L', 'G', True, False, False, 'green'),  # #37 DK FALCON
 'sj1LiFCds7o': ('M', 'H', 'N', 4, "PEP GUARDIOLA'S TACTICAL EVOLUTION", 'L', 'G', True, True, False, 'red'),  # #38 Football Made Si
 '_PwpdV82F3A': ('SM', 'M', 'N', 3, "GUARDIOLA'S TACTICAL MASTERCLASS", 'L', 'S', False, False, False, '-'),  # #39 Sky Sports Premi
 'zH-Z4nOOEs0': ('M', 'M', 'N', 0, '', '-', 'S', False, False, False, '-'),  # #40 Cityzens TV
 '0A6fJ13J2Qk': ('MM', 'H', 'N', 0, '', '-', 'G', True, False, False, '-'),  # #41 Tifo Football by
 'BiXgQ28tfzY': ('M', 'M', 'S', 1, 'TIME', 'L', 'G', True, False, False, 'white'),  # #42 Football Made Si
 'o0znoDndT8A': ('M', 'S', 'N', 2, "MOURINHO'S MASTERPLAN", 'L', 'T', True, False, False, 'yellow'),  # #43 Football TacticD
 'MsOEwdAYJTg': ('M', 'H', 'N', 2, 'ARTIFICAL TRANSITIONS', 'L', 'T', True, False, False, 'yellow'),  # #44 Tactical Footbal
 '5ty20sdaAVk': ('M', 'H', 'N', 3, 'POSITION IS USELESS', 'C', 'G', True, False, False, 'yellow'),  # #45 DK FALCON
 'O3epiVoYRkw': ('M', 'H', 'N', 2, 'DEFENSIVE GENIUS', 'L', 'G', False, False, False, 'white'),  # #46 91cheef
 'Pw9IhqJhYHg': ('M', 'B', 'S', 3, 'THESE ARE HIDDEN', 'C', 'T', True, False, False, 'white'),  # #47 Atomic Analyst
 'to_0p8WQhP4': ('M', 'H', 'N', 4, 'THE PERFECT TACTICAL TRAP', 'L', 'T', True, False, False, 'red'),  # #48 Football Meta
 'n1jUXXcZLEY': ('M', 'H', 'N', 1, 'UNSTOPPABLE', 'C', 'T', True, False, False, 'white'),  # #49 Premier League
 'Qhl6i0dk_hU': ('M', 'H', 'N', 4, 'LIVERPOOL CREATES ADVANTAGES EVERYWHERE', 'C', 'T', True, False, False, 'red'),  # #50 iScout
 'eIQ6Qx8nTQ4': ('M', 'H', 'W', 2, 'DANGER ZONE!', 'C', 'T', True, False, False, 'yellow'),  # #51 DK FALCON
 'hLCWpjQ7e2g': ('S', 'H', 'W', 0, '', '-', 'S', False, False, False, '-'),  # #52 LeosGoals
 'fkA684m7r4Q': ('MP', 'M', 'N', 0, '', '-', 'G', True, True, False, '-'),  # #53 Football Made Si
 'hO4AZx7jpxw': ('MM', 'H', 'N', 5, 'THEY ARE NOT THE SAME', 'C', 'G', False, False, False, 'white'),  # #54 Tifo Football by
 'GQF0hm7-V9o': ('SM', 'M', 'N', 1, 'IMPRESSED!', 'C', 'S', True, False, False, 'white'),  # #55 How's Ye Touch R
 'wK8mh_xxWe4': ('T', 'S', 'S', 1, 'CHAMPIONS.', 'L', 'F', False, False, False, 'white'),  # #56 Holding Midfield
 'gN7gqmWEDwo': ('M', 'M', 'S', 2, 'EXPLOIT THIS!', 'C', 'T', True, False, False, 'white'),  # #57 Connor Holden Fo
 '_a-VvfY8sIY': ('M', 'M', 'N', 6, 'PALMER IS A GENIUS BETWEEN THE LINES', 'C', 'S', False, False, False, '-'),  # #58 TNT Sports Footb
 'L23y_uCmuho': ('M', 'M', 'N', 0, '', '-', 'S', True, False, False, '-'),  # #59 Sky Sports Premi
 'WmqLiEN53HE': ('PP', 'H', 'N', 0, '', '-', 'G', False, False, False, '-'),  # #60 Tifo Football by
 'qyUu1PN8ELA': ('M', 'M', 'N', 2, 'ENZO MARESCA MASTERCLASS', 'L', 'G', False, False, False, '-'),  # #61 Coaches' Voice
 'ZnlxCJUG54E': ('M', 'H', 'A', 3, "MARESCA'S ELITE TACTIC", 'L', 'G', True, True, False, '-'),  # #62 RDF Tactics
 'WDziB778_ko': ('M', 'B', 'S', 2, 'BREAKING SYSTEMS', 'L', 'T', True, True, False, 'navy'),  # #63 Football Made Si
 'b3n0GbhvLtU': ('MP', 'H', 'N', 5, 'HOW ALONSO CAN BEAT MARESCA', 'C', 'G', True, False, False, 'white'),  # #64 George Benson Fo
 'CAGh_JnFSzk': ('M', 'H', 'S', 3, 'ALL BY DESIGN', 'C', 'T', True, False, False, 'blue'),  # #65 Zekko Football
 'Mf27htBYeBA': ('S', 'B', 'S', 2, 'SPURS DOMINATE!', 'C', 'G', True, False, False, 'yellow'),  # #66 MoreJamesAllcott
 'xB-xdMZTzvA': ('M', 'H', 'N', 3, 'ALONSO OUTCLASSED HIM', 'C', 'T', True, True, False, 'red'),  # #67 Football Made Si
 'gVmb3JTFcKU': ('M', 'B', 'N', 4, 'ARSENAL WILL EXPOSE THIS', 'C', 'T', True, False, False, 'red'),  # #68 Tactical Analysi
 'braKEUC9kMw': ('MP', 'H', 'N', 0, '', '-', 'G', True, False, False, '-'),  # #69 The Athletic FC
 'GuEjiYc586k': ('M', 'H', 'S', 6, 'WHY EVERYONE SHOULD BE SCARED OF CHELSEA!', 'C', 'T', True, False, False, 'black'),  # #70 The Breakdown
 '6PVJItJFJc0': ('MM', 'H', 'N', 2, 'CTRL+C CTRL+V', 'L', 'G', False, True, False, 'red'),  # #71 Football Cabinet
 'qGhRAoZbfyM': ('M', 'H', 'N', 1, 'MISTAKE', 'C', 'T', True, False, False, 'yellow'),  # #72 Min91
 'mYvH0jNCZ3Y': ('PP', 'M', 'S', 0, '', '-', 'G', False, True, False, '-'),  # #73 The BallBoys and
 'gu93kFVJCUY': ('S', 'M', 'N', 4, 'MAN CITY VS CHELSEA', 'L', 'G', False, True, False, '-'),  # #74 Tin Bóng đá
 '1z-_SGeSRwU': ('S', 'M', 'W', 2, 'HATER REACTIONS!', 'L', 'G', False, True, True, 'red'),  # #75 FAN REACTION TV
 'oGQiOJyn6Jg': ('M', 'H', 'W', 3, 'NO WAY THROUGH?', 'Q', 'T', True, False, False, 'red'),  # #76 Football Meta
 'n8P2-sKLCSE': ('N', 'N', '-', 2, 'NO COUNTER', 'L', 'G', True, False, False, 'red'),  # #77 Football Meta
 'hRzd8CHl_hY': ('N', 'N', '-', 2, 'MASTER THESE', 'C', 'G', True, False, False, 'white'),  # #78 Football Meta
 'JFwKrB7F0Mk': ('M', 'H', 'W', 4, 'THERE IS NO PROTECTION', 'C', 'T', True, False, False, 'white'),  # #79 Football Meta
 'FmVQniDnqCg': ('N', 'N', '-', 4, 'THE PRINCIPLES OF BUILD-UP', 'L', 'G', True, False, False, 'white'),  # #80 Football Meta
 'oWWxoYRP-oM': ('N', 'N', '-', 2, "CAN'T PRESS", 'C', 'T', True, False, False, 'red'),  # #81 Football Meta
 'FvGKMjMVwAo': ('N', 'N', '-', 4, '4-2-3-1 TACTICAL PRINCIPLES', 'L', 'G', True, True, False, 'yellow'),  # #82 Football Meta
 'yD2u4N2jfG4': ('N', 'N', '-', 3, 'NO MORE SYSTEMS', 'C', 'T', True, False, False, 'yellow'),  # #83 Football Meta
 'LPnDLpaDUWc': ('P', 'M', 'N', 0, '', '-', 'G', False, False, False, '-'),  # #84 Tifo Football by
 'cdzR9K7Ckjk': ('N', 'N', '-', 0, '', '-', 'G', True, False, False, '-'),  # #85 Tifo Football by
 'lvkkYJ2YW-A': ('N', 'N', '-', 0, '', '-', 'G', True, False, False, '-'),  # #86 Tifo Football by
 'hfNDVz1LdMI': ('N', 'N', '-', 0, '', '-', 'G', True, False, False, '-'),  # #87 Tifo Football by
 '1W4bRAKfMeM': ('N', 'N', '-', 0, '', '-', 'G', True, False, False, '-'),  # #88 Tifo Football by
 'dhmCwI5vAlE': ('M', 'H', 'N', 2, 'POSITIONAL PLAY', 'L', 'G', False, False, False, 'yellow'),  # #89 Tifo Football by
 'EeZW_X-qklg': ('PP', 'M', 'N', 0, '', '-', 'G', True, False, False, '-'),  # #90 Tifo Football by
 'ppAYaL_aVuo': ('PP', 'S', 'A', 0, '', '-', 'G', False, False, False, '-'),  # #91 Tifo Football by
 '2W6WtswgtRA': ('PP', 'B', 'N', 3, 'HEAD TO HEAD', 'L', 'G', False, False, False, '-'),  # #92 The Athletic FC 
 '75pRcPIZyuU': ('MP', 'H', 'N', 0, '', '-', 'G', True, False, False, '-'),  # #93 The Athletic FC
 'KuYVgPQOemU': ('MP', 'H', 'N', 0, '', '-', 'G', True, False, False, '-'),  # #94 The Athletic FC
 'aXBEmz69XPs': ('M', 'H', 'N', 0, '', '-', 'G', True, False, False, '-'),  # #95 The Athletic FC
 'PbpJHJ6j_XI': ('PP', 'B', 'N', 2, 'TACTICAL PREVIEW', 'L', 'G', True, False, False, '-'),  # #96 The Athletic FC 
 'LCpo_XxWhA4': ('MP', 'H', 'N', 0, '', '-', 'G', True, False, False, '-'),  # #97 The Athletic FC
 'sXhUPHET83I': ('PP', 'B', 'N', 3, 'HEAD TO HEAD', 'L', 'G', False, False, False, '-'),  # #98 The Athletic FC 
 'GAtuuJt9QYA': ('MP', 'H', 'N', 0, '', '-', 'G', True, False, False, '-'),  # #99 The Athletic FC
 'YuXeg9DYI58': ('M', 'H', 'N', 1, 'CONTE', 'L', 'G', True, False, False, 'white'),  # #100 The Purist Footb
 'hkoosS6Xyfc': ('P', 'N', '-', 3, 'A DIFFERENT BEAST', 'C', 'G', False, False, False, 'gold'),  # #101 The Purist Footb
 'x1bh-MEbdC0': ('MP', 'H', 'W', 0, '', '-', 'T', True, False, False, '-'),  # #102 The Purist Footb
 'AMaVuIAXL2c': ('M', 'H', 'N', 2, 'PERFECT BALANCE', 'L', 'T', True, False, False, 'yellow'),  # #103 The Purist Footb
 'sDHVfE_oVIo': ('P', 'S', '-', 3, 'HAVE YOU NOTICED?', 'Q', 'T', True, False, False, '-'),  # #104 The Purist Footb
 'IevycgbLct0': ('M', 'M', 'N', 3, 'WHAT IS THIS?!', 'Q', 'T', True, False, False, 'yellow'),  # #105 The Purist Footb
 'U-o6_AgQqqQ': ('M', 'H', 'N', 4, 'THE ART OF REINVENTION', 'L', 'T', True, False, False, 'blue'),  # #106 The Purist Footb
 'oujAffYaE_E': ('P', 'H', 'N', 3, "CAN'T PASS HERE", 'C', 'T', True, False, False, '-'),  # #107 The Purist Footb
 'XHRhoYLuPNw': ('M', 'H', 'S', 4, 'YOU ATTACK WE WIN', 'C', 'T', True, False, False, 'yellow'),  # #108 DK FALCON
 '98BkEsAUr9k': ('M', 'H', 'N', 1, '2-0-8?', '#', 'G', True, False, False, 'red'),  # #109 DK FALCON
 'F0DoGmDje1g': ('M', 'H', 'S', 2, '3-0-7? NO MIDFIELD!', '#', 'T', True, False, False, 'yellow'),  # #110 DK FALCON
 'LSd2dBYT6Uo': ('M', 'H', 'N', 3, 'TOTAL FOOTBALL 2.0', 'L', 'G', True, False, False, 'red'),  # #111 DK FALCON
 'jG7hQRHWAfc': ('M', 'M', 'S', 3, "PEP'S GAME-CHANGING MOVE", 'L', 'T', True, True, True, 'yellow'),  # #112 DK FALCON
 'sCE52pv8TO0': ('P', 'H', 'S', 3, 'THIS IS UNUSUAL', 'C', 'T', True, False, False, 'yellow'),  # #113 DK FALCON
 'KgFGmWNWf78': ('N', 'N', '-', 2, 'MURDER BALL', 'L', 'G', True, False, False, 'red'),  # #114 DK FALCON
 'SKfV99LZBgw': ('N', 'N', '-', 3, 'THEY HACKED THIS', 'C', 'G', True, False, False, 'red'),  # #115 DK FALCON
 'ObxsPfDassA': ('SP', 'M', 'N', 3, 'MNF FULL POST-MATCH', 'L', 'S', False, False, False, '-'),  # #116 Sky Sports Premi
 'oB0F6cewrLg': ('S', 'M', 'N', 0, '', '-', 'S', False, False, False, '-'),  # #117 Sky Sports Premi
 'MMNwpgIb-kk': ('SP', 'M', 'N', 1, 'MNF', 'L', 'S', False, False, False, '-'),  # #118 Sky Sports Premi
 'O5MrlCDkpBY': ('SP', 'M', 'N', 3, 'MNF FULL POST-MATCH', 'L', 'S', False, False, False, '-'),  # #119 Sky Sports Premi
 'vx62WZbVq-o': ('S', 'S', 'N', 0, '', '-', 'S', False, False, False, '-'),  # #120 Sky Sports Retro
 '69ZFRjy0Dcg': ('S', 'B', 'A', 0, '', '-', 'S', False, False, False, '-'),  # #121 Sky Sports Premi
 'GxqO-4Z9KeU': ('SM', 'B', 'A', 0, '', '-', 'S', False, False, False, '-'),  # #122 Sky Sports Premi
 'dokUZttNpus': ('SP', 'B', 'N', 0, '', '-', 'S', False, False, False, '-'),  # #123 Sky Sports Premi
 'AV-jSwdYJS4': ('S', 'B', 'S', 1, 'MNF', 'L', 'S', False, False, False, '-'),  # #124 Sky Sports Premi
 'DCJNdMVbsoY': ('S', 'B', 'A', 4, "NEV & CARRA'S HEATED DEBATES", 'L', 'S', False, False, False, '-'),  # #125 Sky Sports Premi
 'TuIE6wC5tMU': ('SM', 'M', 'W', 5, 'GETTING TO THE POINT OF WORRY!', 'C', 'F', False, False, False, 'navy'),  # #126 Sky Sports Premi
 '5TZW3bFnCNs': ('SM', 'M', 'A', 3, 'MNF FULL POST-MATCH', 'L', 'S', False, False, False, '-'),  # #127 Sky Sports Premi
 'EBYVKakn1AU': ('S', 'H', 'A', 0, '', '-', 'S', False, False, False, '-'),  # #128 Sky Sports Premi
 'P7Chg8np8sY': ('S', 'H', 'A', 0, '', '-', 'S', False, False, False, '-'),  # #129 Sky Sports Premi
 'AMqz8436Fqk': ('S', 'B', 'S', 0, '', '-', 'S', False, False, False, '-'),  # #130 Sky Sports Premi
 'GsMnvgFWDNs': ('S', 'B', 'A', 5, 'BREAKING NEWS WATCH YOUR MOUTH!', 'C', 'S', False, False, False, 'white'),  # #131 Newswire Footbal
 'S9VGsGYNga4': ('S', 'S', 'N', 0, '', '-', 'T', True, False, False, '-'),  # #132 CBS Sports Golaz
 'k6KpfMo_rYk': ('S', 'H', 'N', 5, "ANALYZING ARSENAL & REAL MADRID'S ATTACKING SHAPE!", 'L', 'T', True, False, False, '-'),  # #133 CBS Sports Golaz
 'h3vhqpiW_x4': ('MP', 'H', 'N', 3, "MADRID'S ELITE LINEUP", 'C', 'F', False, False, False, 'navy'),  # #134 CBS Sports Golaz
 'VnGhvY1eJ8c': ('SP', 'B', 'A', 3, 'MADRID STAY PERFECT', 'C', 'F', False, False, False, 'navy'),  # #135 CBS Sports Golaz
 'tpjAK_wU0dc': ('PP', 'H', 'A', 4, 'CHELSEA MAKE A STATEMENT', 'C', 'F', False, False, False, 'teal'),  # #136 CBS Sports W Gol
 'yG7eF68qWhk': ('S', 'S', 'N', 6, "HENRY PRAISES BENZEMA HE'S THE COMPLETE PLAYER", 'C', 'T', True, False, False, 'navy'),  # #137 CBS Sports Golaz
 'I6qXr2oIwGg': ('SP', 'H', 'W', 4, "CAN'T WIN LIKE THIS", 'C', 'G', False, True, False, 'blue'),  # #138 CBS Sports Golaz
 'PHpP3JdmL6c': ('S', 'S', 'N', 7, 'HENRY EXPLAINS THE BRILLIANCE OF MODRIC & DE BRUYNE', 'L', 'T', False, False, False, 'navy'),  # #139 CBS Sports Golaz
 'i1hX_eclvRA': ('SP', 'B', 'N', 3, 'REAL MADRID DOMINANCE', 'L', 'S', False, False, False, '-'),  # #140 Sky Sports Footb
 '4L68cGu1jcw': ('PP', 'H', 'A', 2, 'TOO SCARY', 'C', 'G', False, True, False, 'red'),  # #141 Not Soccer
 'qRLgwCXYVqc': ('MP', 'B', 'S', 3, 'KINGS OF EUROPE', 'L', 'G', False, False, False, 'yellow'),  # #142 Top Bins
 '4iR8KDz8sSc': ('SM', 'B', 'N', 2, 'FULL-TIME 2-4', '#', 'S', False, True, True, 'yellow'),  # #143 talkSPORT World 
 'JmKKaZqE2XU': ('S', 'M', 'N', 4, 'ASI GANO EL REAL MADRID', 'C', 'T', True, True, False, '-'),  # #144 Mundo Maldini
 'RzlzLyhXjsA': ('SP', 'M', 'A', 5, 'GERRARD IS SHOCKED! BELLINGHAM REVEALS ALL!', 'C', 'S', False, True, True, 'navy'),  # #145 El khabar 24
 'KIclMMtGWJg': ('MM', 'B', 'N', 2, 'BIGGEST PROBLEM', 'C', 'T', True, True, False, 'yellow'),  # #146 JustFootballTalk
 'q4nttmhAqf4': ('S', 'B', 'W', 1, 'VS', 'L', 'S', False, True, False, 'yellow'),  # #147 talkSPORT Arsena
 'X6AwSBmPaL0': ('P', 'H', 'N', 2, 'CHAMPIONS LEAGUE', 'L', 'G', False, False, False, '-'),  # #148 PedTalksFutbol
 'Qk-E54H6NGg': ('SP', 'B', 'N', 2, 'NO STRUCTURE?', 'Q', 'T', True, True, False, 'red'),  # #149 IvarTalksBarca
 'WfPXRwXCX5c': ('M', 'B', 'A', 3, 'THIS IS SCARY', 'C', 'T', True, False, False, 'white'),  # #150 GOALATO
 'Y-SDYKQz-eU': ('T', 'M', 'S', 1, '0-7', '#', 'F', False, True, True, '-'),  # #151 DiegoProds
 '_mittybLx_8': ('MM', 'B', 'A', 3, "WHO'S AT FAULT?", 'Q', 'F', False, False, False, '-'),  # #152 BARCA MEDIA
 'u_9T7fgpUYM': ('M', 'H', 'S', 3, 'NOW I BELIEVE', 'C', 'T', True, False, False, 'red'),  # #153 CampNou TV
 'voQ176i7cqw': ('P', 'H', 'S', 0, '', '-', 'G', False, True, False, '-'),  # #154 PedTalksFutbol
 'eqotUdbj2dM': ('P', 'B', 'S', 3, 'THIS IS SCARY', 'C', 'G', False, False, False, '-'),  # #155 Escobarça
 'ydAKPeWqn5M': ('M', 'H', 'N', 4, 'THIS IS NOT MY SHAPE', 'C', 'T', True, False, False, '-'),  # #156 Football Meta
 'ZtkOQ3epV_o': ('N', 'N', '-', 3, 'RISE OF 3-4-3', 'L', 'G', True, False, False, 'red'),  # #157 DK FALCON
 '-cY0fTtJnqM': ('MM', 'M', 'N', 4, "EXCLUSIVE IT'S BASIC PRINCIPLES", 'C', 'S', False, False, False, 'white'),  # #158 Rabona Records
 '8wpyKsNtD4s': ('M', 'H', 'S', 2, '2026 2027', '#', 'G', True, True, False, '-'),  # #159 PedTalksFutbol
 'e6mMu7MfjWQ': ('M', 'H', 'N', 3, 'THIS WILL WIN GAMES', 'C', 'T', True, False, False, '-'),  # #160 Football Meta
 'mkDrQyGFD7c': ('M', 'B', 'S', 3, 'ESCAPED THE TRAP', 'C', 'T', True, True, False, 'red'),  # #161 Football Made Si
 'Dki5tjN0rDE': ('MM', 'S', 'N', 4, 'HOW TO KILL A GIANT', 'C', 'G', True, False, False, '-'),  # #162 Football Made Si
 'Zmr5vHODRC8': ('M', 'H', 'W', 0, '', '-', 'G', False, False, False, '-'),  # #163 Tifo Football by
 'Uv2yanbbtXk': ('M', 'H', 'W', 4, 'FOUR GAMES ZERO GOALS', '#', 'F', False, False, False, 'yellow'),  # #164 Lilywhite Lab
 'M4rI0ocw7JQ': ('MP', 'H', 'N', 0, '', '-', 'G', False, False, False, '-'),  # #165 Tifo Football by
 'MyPRLCmF2XU': ('M', 'H', 'W', 5, 'SOLUTIONS TO FIND THE FREE MAN', 'L', 'T', True, False, False, 'red'),  # #166 iScout
 'Aw9P3-fR5Hg': ('PP', 'B', 'A', 1, 'FORTRESS', 'L', 'G', False, False, False, 'white'),  # #167 Touchline Archiv
 'I9tCp95MW7M': ('M', 'B', 'W', 3, 'UNLOCKED OR STUCK...', 'Q', 'F', False, False, False, 'navy'),  # #168 Ryan Hurst
 'XVx0jj_mpCI': ('M', 'B', 'W', 4, "DE ZERBI'S TOTTENHAM TACTICAL IDENTITY", 'L', 'T', True, False, False, 'red'),  # #169 iScout
 'PQnwpskgLDY': ('M', 'H', 'W', 6, 'THE 3RD MAN IS IMPOSSIBLE TO DEFEND', 'C', 'T', True, False, False, 'red'),  # #170 iScout
 'tKydpb0z6i0': ('M', 'B', 'N', 5, 'THE NEW WAY TO ATTACK', 'C', 'T', True, False, False, 'yellow'),  # #171 The Purist Footb
 'HkxWYaECJtE': ('M', 'M', 'A', 2, 'BROKEN MIDFIELD?', 'Q', 'F', True, True, False, '-'),  # #172 HALF-SPACE THEOR
 'WZyucuECxps': ('M', 'M', 'S', 0, '', '-', 'G', True, False, False, '-'),  # #173 The Adam Clery F
 'XsixqT8q2rY': ('MP', 'H', 'N', 0, '', '-', 'G', False, False, False, '-'),  # #174 AsWatch
 'gemMCVg-M9U': ('M', 'H', 'N', 0, '', '-', 'G', True, False, False, '-'),  # #175 The Athletic FC
 'TOzMkbW-8sI': ('MP', 'B', 'N', 5, 'HIS TACTICS BLEW MY MIND', 'C', 'S', False, False, False, '-'),  # #176 High Performance
 'v2-kjV59-Bc': ('M', 'M', 'S', 4, 'INTENSE 6 MAN GEGENPRESS', 'L', 'T', True, True, False, 'red'),  # #177 Statman Dave
 'NhdlsA9UQkc': ('M', 'H', 'N', 3, "BREAKING DOWN NEWCASTLE'S TACTICS", 'L', 'G', False, False, False, 'white'),  # #178 The Overlap
 'dLmRuSGThBo': ('P', 'M', 'N', 0, '', '-', 'G', False, True, False, '-'),  # #179 Tactical-Breakdo
 'Zchhp47jUvo': ('SP', 'B', 'S', 3, 'POST-MATCH SUPER SUNDAY', 'L', 'S', False, False, False, '-'),  # #180 Sky Sports Premi
 'h8szHOHY7y4': ('SP', 'B', 'N', 3, 'POST-MATCH SUPER SUNDAY', 'L', 'S', False, True, False, '-'),  # #181 Sky Sports Premi
 'i1Ajd-esyi0': ('SM', 'B', 'W', 3, 'THE GARY NEVILLE PODCAST', 'L', 'S', False, False, False, '-'),  # #182 Sky Sports Premi
 'TFYA4fpz2EA': ('SM', 'B', 'W', 3, 'POST-MATCH SUPER SUNDAY', 'L', 'S', False, True, False, '-'),  # #183 Sky Sports Premi
 'Lk97MiZtp4A': ('S', 'S', 'N', 3, 'POST-MATCH SUPER SUNDAY', 'L', 'S', False, True, False, '-'),  # #184 Sky Sports Premi
 'E2v0Oo_qtVM': ('SP', 'B', 'W', 3, 'POST-MATCH SUPER SUNDAY', 'L', 'S', False, False, False, '-'),  # #185 Sky Sports Premi
 'SQ55ny4bfCs': ('SP', 'B', 'W', 3, 'POST-MATCH SUPER SUNDAY', 'L', 'S', False, False, False, '-'),  # #186 Sky Sports Premi
 '10LcE5QmIkA': ('SP', 'B', 'W', 4, 'FOREST STUN MAN CITY', 'C', 'S', False, False, False, '-'),  # #187 Sky Sports Premi
 'euEphOClCas': ('S', 'M', 'A', 4, 'THEY WERE A DISGRACE! 3:0', 'C', 'G', False, True, True, 'red'),  # #188 The Kop TV
 'wWEIr3DMCEc': ('S', 'M', 'W', 2, 'FAN REACTIONS! 1-4', 'L', 'G', False, True, True, 'yellow'),  # #189 FAN REACTION TV
 'Orwz8hKRU2c': ('S', 'M', 'W', 0, '', '-', 'F', False, True, True, '-'),  # #190 FAN REACTIONS TV
 '0YCdDnaeVl0': ('S', 'M', 'W', 2, 'FAN REACTIONS! 3-2', 'L', 'G', False, True, True, 'yellow'),  # #191 FAN REACTION TV
 'NwBJQUYEvr4': ('S', 'B', 'N', 0, '', '-', 'S', False, False, False, '-'),  # #192 DR Sports Clips
 'lI1Gj9BiXbg': ('MP', 'B', 'S', 0, '', '-', 'S', False, False, False, '-'),  # #193 TNT Sports Footb
 'sxHzatGksXQ': ('S', 'M', 'S', 0, '', '-', 'F', False, True, True, '-'),  # #194 FAN REACTIONS TV
 'i8vCmc2uEVQ': ('S', 'H', 'A', 2, '1 4', '#', 'S', False, True, True, 'white'),  # #195 Rory Jennings
 '03I2NLvUv1M': ('S', 'M', 'S', 2, 'FAN REACTIONS! 2-1', 'L', 'G', False, True, True, 'yellow'),  # #196 FAN REACTION TV
 'QUu-EcRvi3M': ('PP', 'B', 'A', 5, 'BARCELONA TAKE DOWN MAN CITY', 'C', 'G', False, False, False, '-'),  # #197 ESPN FC
 'sPr8SY7GuBg': ('P', 'B', 'A', 5, 'BARCELONA BEAT MAN CITY', 'C', 'G', False, False, False, '-'),  # #198 ESPN UK
 'H45r8DPwgx4': ('SP', 'B', 'S', 2, 'FINALLY HERE', 'C', 'S', False, False, False, 'navy'),  # #199 CBS Sports Golaz
 '8FjlVD9BnCQ': ('S', 'M', 'A', 2, 'CRAZY REACTIONS!!', 'C', 'G', False, True, True, 'red'),  # #200 REACTION CENTER 
 '2j5BvLY1LM0': ('S', 'M', 'W', 2, 'FAN REACTIONS! 1-1', 'L', 'G', False, True, True, 'yellow'),  # #201 FAN REACTION TV
 'ZObhf2uRWkk': ('S', 'M', 'W', 0, '', '-', 'F', False, True, True, '-'),  # #202 FAN REACTIONS TV
 'Zyq50FFuwZ8': ('S', 'M', 'W', 2, 'FAN REACTIONS! 2-2', 'L', 'G', False, True, True, 'yellow'),  # #203 FAN REACTION TV
 'r4SdaDqKmkg': ('P', 'M', 'S', 2, 'DIFFERENT BEAST', 'C', 'T', True, False, False, 'red'),  # #204 The Adam Clery F
 'O1-SP8uuq7s': ('MM', 'H', 'N', 6, 'THE TITLE RACE MAN CITY V ARSENAL', 'L', 'G', False, False, False, '-'),  # #205 Premier League
 'KGZTwDnqwwE': ('P', 'M', 'A', 3, 'THIS NEVER HAPPENS', 'C', 'T', True, False, False, 'red'),  # #206 The Adam Clery F
 'g2OIn8c9cRU': ('SP', 'B', 'N', 5, 'THAT IS A BIG CLAIM', 'C', 'S', False, False, False, 'black'),  # #207 The Football Ter
 'RODBKpuIs18': ('P', 'M', 'N', 3, 'MATCH REWIND 2 1', '#', 'G', False, True, True, '-'),  # #208 Premier League
 '99YdLwXaDqw': ('SP', 'H', 'W', 1, 'DISGRACEFUL!', 'C', 'S', False, False, False, 'white'),  # #209 Overlap Daily
 'DYCV_G0ORCQ': ('M', 'B', 'S', 3, 'THE END GAME.', 'L', 'T', True, False, False, 'white'),  # #210 Harvey Gration
 '0u_9Ukjgz8A': ('SP', 'M', 'A', 0, '', '-', 'S', False, True, False, '-'),  # #211 Football Tactics
 'OlILm09RJfM': ('MP', 'M', 'N', 5, 'THE GREATEST UCL TEAM EVER', 'C', 'G', False, True, False, 'black'),  # #212 Football Made Si
 '7cVKRuTq2Ss': ('M', 'S', 'N', 2, 'MASTERCLASS', 'L', 'G', False, False, False, '-'),  # #213 Coaches' Voice
 '6FCqzkV1_E8': ('M', 'M', 'A', 2, 'IT WORKED', 'C', 'T', True, False, False, 'white'),  # #214 The Futbol HQ
 't4mQUbwx9Q0': ('MM', 'S', 'N', 6, 'HOW TUCHEL TACTICALLY DOMINATED PEP 1-0', 'C', 'T', True, True, True, 'black'),  # #215 Football Made Si
 'ZfrYdR7pyvM': ('M', 'H', 'S', 3, 'GREATEST UCL PERFORMANCE', 'C', 'T', True, True, False, 'navy'),  # #216 Football Made Si
 'h7Oq3GcTMT0': ('T', 'N', '-', 0, '', '-', 'F', False, False, False, '-'),  # #217 TheNextManager
 'ahUtoY5z5Zo': ('SP', 'B', 'A', 0, '', '-', 'F', True, False, False, '-'),  # #218 TNT Sports Footb
 'TyfmKkciqB8': ('MP', 'S', 'S', 5, '3-1 DOWN 4-3 WIN! HOW?', 'Q', 'T', True, False, True, 'yellow'),  # #219 Football TacticD
 'uS8yzCmkXDk': ('M', 'H', 'N', 4, 'THERE ARE NO MIDFIELDS', 'C', 'T', True, True, False, 'purple'),  # #220 Football Made Si
 'DRJG5kRDBZI': ('N', 'N', '-', 4, '20 APRIL 2010 SAN SIRO FIRST LEG', 'L', 'G', False, False, False, '-'),  # #221 The Football Sec
 'Uh08nymIFuE': ('MM', 'M', 'A', 0, '', '-', 'F', False, True, False, '-'),  # #222 TheNextManager
 'jFl9Y-XpBNw': ('M', 'B', 'S', 2, 'RELENTLESS DRIVE', 'C', 'T', True, True, False, 'navy'),  # #223 Football Made Si
 'Uu5R3kxrwWk': ('MP', 'H', 'N', 4, 'THERE ARE NO MIDFIELDS', 'C', 'T', True, True, False, 'purple'),  # #224 WilgansTV
 'NL2JhJ4tnzk': ('P', 'M', 'N', 3, "BARCELONA'S 4-4-2 EXPLAINED", 'L', 'G', False, False, False, '-'),  # #225 Tifo Football by
 '4Ucz-MONJyg': ('MM', 'H', 'N', 2, 'HE KNEW', 'C', 'G', False, False, False, '-'),  # #226 WINTHLETIC
 'QRt6BEpq8FA': ('MP', 'S', 'A', 3, 'HOW INTER STOPPED BARCA!', 'C', 'G', False, False, False, 'yellow'),  # #227 Football IQ and 
 'WM-ZIlQkxvs': ('M', 'S', 'W', 1, 'BROKEN. PSG 5 0 INT', 'C', 'F', False, False, True, '-'),  # #228 Tactics Dojo
 'ziTc8zacPxA': ('M', 'H', 'S', 2, 'TACTICAL ADAPTATION', 'L', 'T', True, True, False, 'blue'),  # #229 Football Made Si
 '-fh8XeuBfz0': ('P', 'B', 'A', 3, 'EVERY PARIS GOAL!', 'L', 'T', True, False, False, '-'),  # #230 UEFA
 'r80MB9V-Q30': ('MP', 'H', 'N', 0, '', '-', 'G', False, False, False, '-'),  # #231 PedTalksFutbol
 'yTl3LwQCS-k': ('MP', 'H', 'W', 0, '', '-', 'G', False, False, False, '-'),  # #232 The Athletic FC
 'VGK-OnjDiiQ': ('MP', 'B', 'N', 1, 'UNSTOPPABLE', 'C', 'G', False, False, False, '-'),  # #233 Top Bins
 'F1vcer_wFPU': ('P', 'S', '-', 4, "EMERY'S TRAP PSG: 1 SHOT ON TARGET", '#', 'G', True, False, False, 'yellow'),  # #234 UP THE VILLA
 'Se182TSZkoc': ('M', 'B', 'S', 1, '4-3-3', '#', 'G', True, False, False, 'yellow'),  # #235 FM.addicted
 'TtqMrrWxf3g': ('P', 'B', 'A', 0, '', '-', 'T', True, False, False, '-'),  # #236 MitsoJR
 '-QpP6gAyyi8': ('P', 'B', 'N', 0, '', '-', 'T', True, False, False, '-'),  # #237 MitsoJR
 'Rh1su-yPPsw': ('P', 'B', 'N', 0, '', '-', 'T', True, False, False, '-'),  # #238 MitsoJR
 'NkPXGcWg9wM': ('N', 'N', '-', 2, 'PASSING ABILITY', 'L', 'T', True, False, False, '-'),  # #239 Football Analysi
 'M7iK90CldJI': ('P', 'M', 'N', 0, '', '-', 'T', True, False, False, '-'),  # #240 MitsoJR
 '30oq35AsD2k': ('P', 'M', 'N', 0, '', '-', 'T', True, False, False, '-'),  # #241 MitsoJR
 'FRnk8aY-11I': ('P', 'B', 'S', 3, 'LUKAKU PLAYER ANALYSIS', 'L', 'T', True, False, False, '-'),  # #242 GOALSIDE!
 'mFF_RQXZ5jw': ('P', 'H', 'N', 4, 'MORE THAN A WINGER', 'C', 'G', False, True, False, 'red'),  # #243 Pythagoras in Bo
 'hGDp7FmMUGc': ('MP', 'H', 'N', 2, 'HE KNEW', 'C', 'G', False, False, False, '-'),  # #244 Playmaker Storie
 'dELyG84z7ig': ('P', 'B', 'S', 3, 'HOLDING MIDFIELDER RODRI MASTERCLASS', 'L', 'G', False, True, False, 'navy'),  # #245 Man City
 'P0ny7_4AZ2s': ('P', 'H', 'N', 4, 'WHY RODRI IS IRREPLACEABLE', 'C', 'T', True, True, False, 'navy'),  # #246 Behind The Game
 '7oVDeB9aRPA': ('PP', 'S', 'N', 1, 'DOMINANCE.', 'L', 'G', False, False, False, 'yellow'),  # #247 NextLevelFootbal
 'E6oue427M-w': ('P', 'M', 'N', 2, 'I REMEMBER SUFFERING', 'C', 'G', False, True, False, 'blue'),  # #248 Sports Illustrat
 'Sn01bRCCEkY': ('MP', 'H', 'N', 4, 'THE SECRET NO ONE NOTICES', 'C', 'G', False, True, False, 'red'),  # #249 Let Talk Footbal
 'J6gFKtmTT84': ('P', 'H', 'N', 3, 'HE STAYS CALM', 'C', 'G', False, True, False, '-'),  # #250 Attem
 'ydgmnTy8eMU': ('P', 'S', '-', 5, '6 REASONS WHY RODRI IS SO GOOD', '#', 'T', True, True, False, 'yellow'),  # #251 Alex Burt Coachi
 'wdco2tEmc6A': ('P', 'H', 'N', 1, 'UNSTOPPABLE', 'C', 'T', True, False, False, 'white'),  # #252 Premier League
 'idORgPex5tk': ('P', 'B', 'N', 4, 'COLE PALMER TACTICAL ANALYSIS', 'L', 'F', False, True, False, '-'),  # #253 Pythagoras in Bo
 'zAOlBZOe1ns': ('P', 'S', 'S', 5, "WHY PSG COULDN'T HANDLE COLE PALMER", 'Q', 'F', False, False, False, '-'),  # #254 Chasing my poten
 'c8kjm8mwciM': ('P', 'M', 'S', 3, 'WHAT MAKES PALMER UNIQUE', 'L', 'T', True, True, False, 'navy'),  # #255 Behind The Game
 'w7HTpKufaBw': ('P', 'H', 'N', 3, "HE DOESN'T CARE", 'C', 'G', False, False, False, '-'),  # #256 The Football Nar
 'Z56D3EaPBkE': ('P', 'M', 'N', 2, 'COLE PALMER', 'L', 'G', False, False, False, 'white'),  # #257 The Final Third
 'sWIi_f0oNZM': ('P', 'B', 'N', 6, 'HOW MANY SCANS IN ONE GAME?', 'Q', 'T', True, False, False, 'blue'),  # #258 Be Your Best
 'o-XU2XHguNM': ('P', 'H', 'W', 4, 'THIS IS NOT GOOD', 'C', 'G', False, True, False, '-'),  # #259 Vizeh
 'nHQXAuL7DeI': ('P', 'M', 'N', 5, 'SMART AND LETHAL 300+ GOALS', 'L', 'T', True, False, False, '-'),  # #260 Football from Ab
 '8TyitLcCMms': ('P', 'B', 'S', 4, "THEY'RE NOT JUST TAP INS", 'C', 'T', True, False, False, 'blue'),  # #261 Be Your Best
 'BkZ4hOWUHec': ('P', 'H', 'S', 0, '', '-', 'T', True, False, False, '-'),  # #262 Premier League
 'kO9FqkAirYg': ('P', 'S', 'N', 5, '3 THINGS TO LEARN FROM HAALAND', '#', 'F', False, False, False, 'black'),  # #263 Unisport
 'ToE_E-CmLX4': ('PP', 'S', 'A', 4, "EVERY TOUCH ANALYSIS WORLD'S BEST STRIKER", 'L', 'F', False, False, False, 'orange'),  # #264 ProTouchAnalysis
 'EIqAhzHKuHk': ('PP', 'M', 'A', 1, 'VS', 'L', 'F', False, True, False, '-'),  # #265 Bundesliga
 'dW8gw8PrCBw': ('P', 'H', 'S', 4, '105 GAMES 100 GOALS', '#', 'T', True, False, False, 'white'),  # #266 Premier League
 'q3PmDM7zfIU': ('P', 'B', 'N', 2, 'TACTICAL ANALYSIS', 'L', 'T', True, True, False, '-'),  # #267 Bundesliga
 '6mH7fq5PeKQ': ('P', 'B', 'N', 4, 'MOISES CAICEDO TACTICAL ANALYSIS', 'L', 'F', False, True, False, '-'),  # #268 Pythagoras in Bo
 'HlUG7w7WHkM': ('P', 'B', 'N', 6, 'HOW TO BECOME A SMART DEFENSIVE MIDFIELDER', 'L', 'F', False, False, False, '-'),  # #269 FTF
 'NITCEe2ZfHg': ('PP', 'B', 'A', 0, '', '-', 'F', False, False, False, '-'),  # #270 Two45 TV
 '4bpifCyo83g': ('P', 'H', 'N', 2, 'MOISES CAICEDO', 'L', 'G', False, True, False, '-'),  # #271 Football Gihi
 'cCFaeqKpitk': ('P', 'M', 'N', 5, 'IS HE THE BEST CDM?', 'Q', 'F', False, False, False, '-'),  # #272 TalkFootball Tyr
 'La9S3a5q1pE': ('PP', 'H', 'S', 4, 'IT IS NOT CLOSE', 'C', 'G', False, False, False, '-'),  # #273 PedTalksSports
 '04fhY9bzu5w': ('P', 'B', 'N', 2, 'NEW KING', 'C', 'G', True, False, False, '-'),  # #274 PedTalksSports
 'IKvLdPUmkYg': ('SP', 'B', 'S', 1, '3-0', '#', 'S', False, True, True, '-'),  # #275 talkSPORT Chelse
 '22iSpEgwRsE': ('P', 'B', 'N', 0, '', '-', 'F', True, False, False, '-'),  # #276 Lefty Vibes
 'c3ccA6XZ5lg': ('P', 'B', 'N', 2, 'THE RISE', 'L', 'G', True, False, False, '-'),  # #277 Eleven Guards XI
 'NawZ73Jba44': ('P', 'B', 'N', 3, 'IMPOSSIBLE TO BEAT', 'C', 'G', False, False, False, '-'),  # #278 FootyZonedTV
 'hRkPg3KF3ZA': ('P', 'B', 'N', 3, "THIS ISN'T NORMAL", 'C', 'T', True, False, False, 'yellow'),  # #279 Woklz Football
 'BMOO9bU-xqw': ('PP', 'S', '-', 0, '', '-', 'F', False, False, False, '-'),  # #280 ASNLProds
 'XqqWhXYWS6Q': ('P', 'B', 'S', 4, 'DEFENSEUR DEVENIR LE MEILLEUR', 'L', 'G', False, False, False, '-'),  # #281 Unisport FR
 'rHijh-_VgTc': ('P', 'H', 'N', 2, 'WILLIAM SALIBA', 'L', 'G', False, False, False, '-'),  # #282 FZ Football
 'RyosESc1TM4': ('P', 'H', 'S', 3, 'THE REAL REASON', 'C', 'T', True, False, False, 'yellow'),  # #283 Woklz Football
 'yUvmssN2bt8': ('PP', 'M', 'S', 4, 'ARSENALS CORNER TACTICS EXPLAINED!', 'L', 'T', True, False, False, 'red'),  # #284 The Tactics Guy
 'dkwx1wVhurI': ('S', 'B', 'N', 0, '', '-', 'S', False, False, False, '-'),  # #285 Sky Sports Premi
 '2673EPsLR7U': ('P', 'S', 'N', 5, 'GENIUS OR ROBBERY? 24 SET-PIECE GOALS', 'Q', 'T', True, False, False, '-'),  # #286 ReplayHive
 'rbyonxxisw0': ('PP', 'M', 'N', 0, '', '-', 'F', False, False, False, '-'),  # #287 RED LDN
 'nxcHp75kIBk': ('N', 'N', '-', 8, 'TOP 10 CORNER GOALS SET-PIECE TACTICAL MASTERCLASS', '#', 'T', True, True, False, '-'),  # #288 Football from Ab
 'VHymL0kvIXQ': ('M', 'S', 'A', 2, 'BUILD-UP GENIUS?', 'Q', 'T', True, True, False, '-'),  # #289 HALF-SPACE THEOR
 'VrWWH44M4sU': ('PP', 'S', '-', 0, '', '-', 'F', False, False, False, '-'),  # #290 GunnerTV
 'fLeCe8m0IJo': ('P', 'B', 'N', 0, '', '-', 'T', True, False, False, '-'),  # #291 Premier League
 'ZQ451WonkBo': ('SP', 'M', 'N', 0, '', '-', 'G', False, False, False, '-'),  # #292 AllSportsGH
 'F57WYK7rKmQ': ('P', 'H', 'W', 0, '', '-', 'S', False, False, False, '-'),  # #293 Sky Sports Retro
 '_d2BHreNDM0': ('M', 'B', 'W', 2, 'WHAT HAPPENED?', 'Q', 'G', False, True, False, 'red'),  # #294 PedTalksSports
 'jUopPpPpkxw': ('N', 'N', '-', 1, 'WTF?!', 'Q', 'G', True, True, False, '-'),  # #295 The Rabona
 'Sy6CgSpB4V0': ('MP', 'H', 'W', 0, '', '-', 'F', False, False, False, '-'),  # #296 Sky Sports Premi
 '9BI9vRhjgHE': ('SP', 'B', 'A', 3, 'CHELSEA CANNOT DEFEND', 'C', 'S', False, False, False, '-'),  # #297 Sky Sports Premi
 'x_Xx5g11acY': ('MM', 'M', 'W', 3, '0 BIG CHANCES', '#', 'F', False, True, False, 'yellow'),  # #298 What The Camera 
 'XiPPeng8seU': ('P', 'H', 'W', 4, 'THIS IS A DISASTER', 'C', 'G', True, True, False, 'red'),  # #299 Goal 90 Extra an
 'Ah5SxW9vWTc': ('N', 'N', '-', 2, 'NO CREDIBILITY', 'C', 'G', False, True, False, '-'),  # #300 The Rest Is Foot
 'GQ9gwpCqLRA': ('P', 'H', 'W', 0, '', '-', 'G', False, True, False, '-'),  # #301 PedTalksSports
 'kTEuFtweolg': ('N', 'N', '-', 3, "IT'S OVER 115 CHARGES", 'C', 'G', False, True, False, 'red'),  # #302 DMac
 'hjxa0ysKuJQ': ('P', 'H', 'A', 3, 'THEY ARE BROKEN', 'C', 'G', False, True, False, 'red'),  # #303 Goal 90 Extra an
 '0Qr3OCZ2wwY': ('S', 'B', 'W', 3, '207 POINTS DEDUCTION?!', '#', 'G', False, True, False, 'yellow'),  # #304 Football Yannick
 'CqskvKhA5eA': ('MM', 'M', 'W', 0, '', '-', 'G', False, False, False, '-'),  # #305 FDOR
 'Kfrf6HWR1L8': ('MP', 'B', 'N', 1, 'RELEGATION?', 'Q', 'G', False, True, False, '-'),  # #306 AllThingsFootbal
 'A42ukrGusUg': ('N', 'N', '-', 4, 'THE FULL STORY 115', '#', 'G', False, True, False, '-'),  # #307 BBC Football and
 'NTQFCJTli5A': ('MP', 'M', 'S', 5, 'THE STORY OF LIVERPOOL VS BARCA', 'L', 'F', False, False, False, 'navy'),  # #308 Amazon Prime Vid
 'pkEpLtePJm0': ('SP', 'M', 'A', 1, '4-0', '#', 'F', False, True, True, '-'),  # #309 Liverpool FC
 'zlwVZTtR0zQ': ('M', 'S', 'S', 3, 'PEP LIJNDERS MASTERCLASS', 'L', 'G', False, False, False, '-'),  # #310 Coaches' Voice
 'W7GjQo6ZzMk': ('MP', 'B', 'S', 3, 'THEY BROKE FOOTBALL', 'C', 'G', False, False, False, 'yellow'),  # #311 Top Bins
 'b-o4_q2Y8-k': ('M', 'H', 'S', 4, 'HOW TO BUILD A LEGACY', 'C', 'G', False, True, False, '-'),  # #312 Football Iconic
 'KI00nuOb2m0': ('P', 'M', 'A', 2, 'DEFINING MOMENTS', 'L', 'F', False, False, False, '-'),  # #313 Liverpool FC
 'H8UNWHMldXg': ('MM', 'M', 'A', 6, 'LIVERPOOL V CITY PREMIER LEAGUE CLASSIC 4-3', 'L', 'F', False, False, True, 'blue'),  # #314 Amazon Prime Vid
 '54AOW4vAwSg': ('PP', 'M', 'S', 2, 'COUNTER PUNCH', 'L', 'F', False, False, False, 'white'),  # #315 Mark Baker
 'c3zzDOYvtJc': ('MM', 'S', 'N', 0, '', '-', 'G', False, False, False, '-'),  # #316 football explain
 '6qii5Jh4tVo': ('N', 'N', '-', 2, 'FOOTBALL TACTICS', 'L', 'G', False, False, False, '-'),  # #317 Top Corner
 'f69LTkgJVQ8': ('N', 'N', '-', 2, 'SECRET WEAKNESS', 'C', 'G', True, False, False, '-'),  # #318 Top Corner
 '_2HNmL-fp64': ('N', 'N', '-', 0, '', '-', 'G', True, False, False, '-'),  # #319 Top Corner
 'aJPP89X9GLw': ('N', 'N', '-', 2, 'FOOTBALL FORMATIONS', 'L', 'G', False, False, False, '-'),  # #320 Top Corner
 'PEsjp9sSSG0': ('N', 'N', '-', 2, 'DEFENSIVE TACTICS', 'L', 'G', False, False, False, '-'),  # #321 Top Corner
 'ecFuCntrKjI': ('N', 'N', '-', 2, 'ATTACKING TACTICS', 'L', 'G', False, False, False, '-'),  # #322 Top Corner
 'klIvgyDvdlk': ('N', 'N', '-', 2, 'MIDFIELD TACTICS', 'L', 'G', False, False, False, '-'),  # #323 Top Corner
}
OFF = {'Y-SDYKQz-eU', 'Ah5SxW9vWTc', 'kTEuFtweolg', '0Qr3OCZ2wwY', 'Kfrf6HWR1L8', 'A42ukrGusUg',
       'NTQFCJTli5A', 'pkEpLtePJm0', 'CqskvKhA5eA', 'H8UNWHMldXg', 'gu93kFVJCUY', 'XqqWhXYWS6Q',
       'JmKKaZqE2XU', 'VrWWH44M4sU', 'fLeCe8m0lJo'}

MANAGERS = ('guardiola', 'pep', 'arteta', 'slot', 'klopp', 'maresca', 'alonso', 'xabi', 'mourinho', 'amorim',
            'carrick', 'iraola', 'de zerbi', 'howe', 'postecoglou', 'ange', 'flick', 'luis enrique', 'enrique',
            'zidane', 'conte', 'tuchel', 'fabregas', 'emery', 'pochettino', 'nagelsmann', 'italiano', 'diniz',
            'mancini', 'parker', 'still', 'ferguson', 'terzic', 'lijnders', 'inzaghi', 'farke', 'simeone', 'ancelotti')
PUNDITS = ('carragher', 'carra', 'neville', 'nev', 'henry', 'keane', 'micah', 'sturridge', 'wright', 'redknapp',
           'ferdinand', 'rio', 'gerrard', 'balague', 'leboeuf', 'young', 'saha', 'murphy', 'jordan')
PLAYERS = ('rodri', 'palmer', 'haaland', 'caicedo', 'saliba', 'enzo', 'fernandez', 'salah', 'bellingham', 'mbappe',
           'pedri', 'kroos', 'modric', 'lukaku', 'olise', 'xavi', 'neuer', 'immobile', 'robertson', 'benzema',
           'kdb', 'de bruyne', 'raphinha', 'yamal', 'vini', 'isak', 'ekitike', 'rice', 'saka', 'ngumoha', 'messi')
LAB = re.compile(r'reaction|react|fan|post-match|full-time|post match|mnf|super sunday|podcast|meltdown|fuming|haters|panel', re.I)
MATCHY = re.compile(r'\d\s*[-–:]\s*\d|\bbeat|\blost\b|\blose\b|destroy|outclass|broke|stopp|expos|tore|demolish|toyed|controlled|rescued|defeat|\bvs?\.?\b|\bwin\b', re.I)
SCORE = re.compile(r'\b\d\s*[-–:]\s*\d\b')

def has(t, words):
    t = ' ' + re.sub(r"[^a-z0-9 ]", ' ', t.lower().replace('’', "'").replace("'s", '')) + ' '
    return any(f' {w} ' in t for w in words)

def title_tags(t):
    main = re.split(r'\s+\|\s+', t)[0]
    low = main.strip().lower()
    if low.startswith('how '): form = 'How'
    elif low.startswith('why '): form = 'Why'
    elif re.match(r"(i|we|i've|i'm)\b", low) or re.search(r"\b(i|we) (watched|counted|can't|need|cloned|exposed)", low): form = 'I'
    elif re.match(r'(\d|top \d|every |\d+ )', low): form = 'list'
    elif main.strip().endswith('?') or re.match(r'(what|is|are|has|can|could|who|will|does)\b', low): form = 'question'
    else: form = 'claim'
    if has(t, MANAGERS): subj = 'manager'
    elif has(t, PLAYERS): subj = 'player'
    elif has(t, PUNDITS): subj = 'pundit'
    elif re.search(r'arsenal|chelsea|city|liverpool|madrid|barcelona|barca|psg|inter|united|utd|spurs|tottenham|newcastle|bayern|leeds|forest|villa', t, re.I): subj = 'team'
    else: subj = 'concept'
    caps = [w for w in re.findall(r"\b[A-Z][A-Z']{2,}\b", main) if w not in ('UCL', 'MNF', 'PSG', 'VAR', 'FC', 'PL', 'EPL', 'AGT', 'HD', 'CDM', 'CAM', 'BBC', 'ESPN', 'TNT', 'USA', 'UEFA')]
    if LAB.search(t): genre = 'reaction'
    elif MATCHY.search(main) and subj != 'concept': genre = 'match'
    elif subj == 'player': genre = 'player'
    elif subj == 'concept': genre = 'explainer'
    else: genre = 'tactics'
    return dict(form=form, tsubj=subj, tscore=bool(SCORE.search(t)), tmanager=has(t, MANAGERS),
                tlen=len(main), caps=bool(caps), genre=genre)

def rows():
    L = json.load(open(IDX)); by = {v['id']: v for v in L}
    out = []
    for i, t in T.items():
        if i in OFF: continue
        r = dict(by[i]); r.update(subject=t[0], face=t[1], mood=t[2], words=t[3], text=t[4], style=t[5], bg=t[6],
                                 overlay=t[7], badge=t[8], score=t[9], colour=t[10])
        r.update(title_tags(r['title']))
        r['vpd'] = r['v'] / max(r['age_days'], 1)
        # per-subscriber only for channels with 1,000+ subscribers (tiny channels give silly ratios)
        r['vps'] = r['v'] / r['subs'] if r.get('subs') and r['subs'] >= 1000 else None
        out.append(r)
    chan = defaultdict(list)
    for r in out: chan[r['ch']].append(r['v'])
    for r in out:
        vs = chan[r['ch']]
        r['rel'] = r['v'] / st.median(vs) if len(vs) >= 3 and st.median(vs) > 0 else None
    return out

def main():
    R = rows(); n = len(R)
    med = lambda xs: st.median(xs) if xs else 0
    def line(label, sel):
        s = [r for r in R if sel(r)]
        rel = [r['rel'] for r in s if r['rel'] is not None]
        vps = [r['vps'] for r in s if r['vps'] is not None]
        print(f"{label:<40} {len(s):>3}/{n}  views {med([r['v'] for r in s]):>10,.0f}  /day {med([r['vpd'] for r in s]):>7,.0f}"
              f"  vs-own-channel {med(rel):5.2f} (n={len(rel):>3})  per-sub {med(vps):5.2f}")
        return s
    print('== genre'); [line(f'genre {g}', lambda r, g=g: r['genre'] == g) for g in ('match', 'tactics', 'player', 'reaction', 'explainer')]
    print('== thumbnail subject')
    for k in ('M', 'MM', 'MP', 'P', 'PP', 'T', 'S', 'SM', 'SP', 'N'): line(f'subject {k}', lambda r, k=k: r['subject'] == k)
    line('any manager on it (M/MM/MP/SM)', lambda r: r['subject'] in ('M', 'MM', 'MP', 'SM'))
    line('manager alone (M)', lambda r: r['subject'] == 'M')
    line('player-led (P/PP/SP)', lambda r: r['subject'] in ('P', 'PP', 'SP'))
    line('pundit/fan-led (S/SM/SP)', lambda r: r['subject'] in ('S', 'SM', 'SP'))
    print('== face'); [line(f'face {k}', lambda r, k=k: r['face'] == k) for k in 'HBMSN']
    print('== mood'); [line(f'mood {k}', lambda r, k=k: r['mood'] == k) for k in 'SWAN-']
    print('== words'); line('0 words', lambda r: r['words'] == 0); line('1-3 words', lambda r: 1 <= r['words'] <= 3)
    line('4-5 words', lambda r: 4 <= r['words'] <= 5); line('6+ words', lambda r: r['words'] >= 6)
    print('== word style'); [line(f'style {k}', lambda r, k=k: r['style'] == k) for k in 'CQL#-']
    print('== background'); [line(f'bg {k}', lambda r, k=k: r['bg'] == k) for k in 'FTGS']
    print('== overlays / badges / score')
    line('drawn overlay', lambda r: r['overlay']); line('no overlay', lambda r: not r['overlay'])
    line('badge shown', lambda r: r['badge']); line('no badge', lambda r: not r['badge'])
    line('score on thumbnail', lambda r: r['score']); line('no score on thumbnail', lambda r: not r['score'])
    print('== text colour'); [line(f'colour {k}', lambda r, k=k: r['colour'] == k) for k in ('red', 'yellow', 'white', 'navy', 'black', '-')]
    print('== combos')
    line('M + huge face + tactics-on-footage', lambda r: r['subject'] == 'M' and r['face'] == 'H' and r['bg'] == 'T')
    line('huge face + 1-3 words', lambda r: r['face'] == 'H' and 1 <= r['words'] <= 3)
    line('huge face + 0 words', lambda r: r['face'] == 'H' and r['words'] == 0)
    line('match genre: manager-led', lambda r: r['genre'] == 'match' and r['subject'] in ('M', 'MM', 'MP', 'SM'))
    line('match genre: not manager-led', lambda r: r['genre'] == 'match' and r['subject'] not in ('M', 'MM', 'MP', 'SM'))
    line('match genre: score on thumb', lambda r: r['genre'] == 'match' and r['score'])
    line('match genre: two managers', lambda r: r['genre'] == 'match' and r['subject'] == 'MM')
    line('player genre: player alone', lambda r: r['genre'] == 'player' and r['subject'] == 'P')
    line('worried/sad face + claim', lambda r: r['mood'] == 'W' and r['style'] == 'C')
    line('smile + claim', lambda r: r['mood'] == 'S' and r['style'] == 'C')
    print('== title form'); [line(f'form {k}', lambda r, k=k: r['form'] == k) for k in ('How', 'Why', 'claim', 'question', 'I', 'list')]
    print('== title subject'); [line(f'title subj {k}', lambda r, k=k: r['tsubj'] == k) for k in ('manager', 'player', 'pundit', 'team', 'concept')]
    line('score in title', lambda r: r['tscore']); line('names a manager', lambda r: r['tmanager'])
    line('title <= 40 chars', lambda r: r['tlen'] <= 40); line('title 41-60', lambda r: 41 <= r['tlen'] <= 60); line('title > 60', lambda r: r['tlen'] > 60)
    line('a CAPS word in title', lambda r: r['caps'])
    MGR = lambda r: r['subject'] in ('M', 'MM', 'MP', 'SM')
    print('== within the same channel: manager-led vs not (channels with 3+ videos and both kinds)')
    by = defaultdict(list); wins = tot = 0
    for r in R: by[r['ch']].append(r)
    for ch, rs in sorted(by.items()):
        a = [r['v'] for r in rs if MGR(r)]; b = [r['v'] for r in rs if not MGR(r)]
        if len(rs) >= 3 and a and b:
            tot += 1; wins += med(a) > med(b)
            print(f"  {ch[:24]:<24} manager-led n={len(a):>2} median {med(a):>10,.0f} | other n={len(b):>2} median {med(b):>10,.0f}")
    print(f'  manager-led wins in {wins} of {tot} channels')
    print('== the last 2 months only (age <= 62 days): views per day is the fair number here')
    rec = [r for r in R if r['age_days'] <= 62]
    for lab, f in [('manager-led', MGR), ('not manager-led', lambda r: not MGR(r)), ('pundit/fan-led', lambda r: r['subject'] in ('S', 'SM', 'SP')),
                   ('score on thumbnail', lambda r: r['score']), ('0 words', lambda r: r['words'] == 0),
                   ('1-3 words', lambda r: 1 <= r['words'] <= 3), ('4+ words', lambda r: r['words'] >= 4), ('face huge', lambda r: r['face'] == 'H'),
                   ('mood worried', lambda r: r['mood'] == 'W'), ('mood angry/shocked', lambda r: r['mood'] == 'A'), ('mood smile', lambda r: r['mood'] == 'S'),
                   ('bg tactics drawing', lambda r: r['bg'] == 'T'), ('bg studio', lambda r: r['bg'] == 'S'), ('bg graphic', lambda r: r['bg'] == 'G'),
                   ('bg plain footage', lambda r: r['bg'] == 'F'), ('title How/Why', lambda r: r['form'] in ('How', 'Why')), ('title claim', lambda r: r['form'] == 'claim')]:
        s = [r for r in rec if f(r)]
        print(f"  {lab:<22} {len(s):>3}/{len(rec)}  median views {med([r['v'] for r in s]):>9,.0f}  per day {med([r['vpd'] for r in s]):>8,.0f}")
    print('== post-match (match genre, last 2 months) by views per day')
    for r in sorted([r for r in R if r['genre'] == 'match' and r['age_days'] <= 62], key=lambda r: -r['vpd'])[:15]:
        print(f"  {r['vpd']:>8,.0f}/day {r['v']:>9,} {r['ch'][:16]:<16} {r['subject']:<2} face {r['face']} mood {r['mood']} words {r['words']} {r['text'][:24]:<24} | {r['title'][:55]}")
    print('== top 15 vs own channel (channels with 3+ videos)')
    for r in sorted([r for r in R if r['rel']], key=lambda r: -r['rel'])[:15]:
        print(f"  {r['rel']:5.1f}x {r['v']:>10,} {r['ch'][:18]:<18} {r['subject']:<2} face {r['face']} words {r['words']} {r['text'][:26]:<26} | {r['title'][:55]}")
    print('== top 15 views per subscriber')
    for r in sorted([r for r in R if r['vps']], key=lambda r: -r['vps'])[:15]:
        print(f"  {r['vps']:6.1f}x {r['v']:>10,} {r['ch'][:18]:<18} {r['subject']:<2} face {r['face']} words {r['words']} {r['text'][:26]:<26} | {r['title'][:55]}")
    if '--json' in sys.argv:
        json.dump(R, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=0)

if __name__ == '__main__':
    main()
