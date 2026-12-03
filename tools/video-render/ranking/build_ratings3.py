"""Team of the Night v3: Mikey's ranking page (ranking.html) + one more mode (ratings3.main.js) = ratings3.html.
Run after editing ratings3.main.js:  python3 tools/video-render/ranking/build_ratings3.py"""
import os
d = os.path.dirname(os.path.abspath(__file__)); s = open(d + "/ranking.html").read(); a = s.index('window.draw = t =>')
open(d + "/ratings3.html", "w").write(s[:a] + "// BUILT by build_ratings3.py from ranking.html + ratings3.main.js. Edit those, not this file.\n" + open(d + "/ratings3.main.js").read() + "</script></body></html>\n")
print("built ratings3.html")
