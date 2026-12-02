"""Joins ratings2.main.js with the shared drawing helpers of ratings.html (v1: text, rounded boxes, cover, the Discord end card, the safe box)
into ratings2.html. Run after editing ratings2.main.js:  python3 tools/video-render/ranking/build_ratings2.py"""
import os
d = os.path.dirname(os.path.abspath(__file__)); L = open(d + "/ratings.html").read().split("\n")
ln = lambda a, b=None: "\n".join(L[a - 1:(b or a)])
find = lambda s: next(i + 1 for i, x in enumerate(L) if x.startswith(s))
head = ln(1, find("body{margin:0")) ; assert "<canvas" in head
consts = ln(find("const W = "), find("const pop")) + "\n" + ln(find("const GOLD1")) + "\n" + ln(find("const SL = "))
helpers = ln(find("function rr("), find("const load")) + "\n" + ln(find("function cover("))
end = ln(find("function endCard("), find("// timeline") - 1).replace("IM.st[0]", "IM.st") + "\n" + ln(find("function safe("))
open(d + "/ratings2.html", "w").write(head + "\n// BUILT by build_ratings2.py from ratings2.main.js + ratings.html helpers. Edit those, not this file.\n" + consts + "\n" + helpers + "\n" + end + "\n" + open(d + "/ratings2.main.js").read() + "</script></body></html>\n")
print("built ratings2.html")
