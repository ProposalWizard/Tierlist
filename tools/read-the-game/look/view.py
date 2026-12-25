"""The one camera: the same numbers draw the ground in Blender, turn the little men and place everything in the game (lib/readTheGame/view.ts).
Pitch x 0..68, y 0 = the attacked goal line and growing towards us, z up. Metres."""
import math
TILT = 40.0; FAR = 160.0; MIDX, MIDY = 34.0, 16.0            # looking down 40 degrees at a spot 16 m out, from 160 m away
WIDE = 82.0                                                  # metres across the picture at that spot
TOP, BOTTOM = 34.0, 34.0                                     # metres of picture above and below that spot (measured across the line of sight)
c, s = math.cos(math.radians(TILT)), math.sin(math.radians(TILT))
def project(x, y, z=0.0):
    """-> (u, v, k): 0..1 across and down the picture, and how much bigger things are than at the middle spot"""
    dx, dy = x - MIDX, MIDY - y                              # dy: away from us
    depth = FAR + dy * c - z * s; up = dy * s + z * c; k = FAR / depth
    return .5 + dx * k / WIDE, (TOP - up * k) / (TOP + BOTTOM), k
