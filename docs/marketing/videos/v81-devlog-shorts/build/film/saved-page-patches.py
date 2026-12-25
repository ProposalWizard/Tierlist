"""Run once on the saved page (static/), in the throwaway copy only: lets a slow machine film the 3D awards room.
Every change is about waiting, sharpness and the clock. The room, the walk, the camera and the words stay the game's own."""
import os, re
R = os.environ.get("COPY", "/dev/shm/v81") + "/static/_next/static/chunks/"


def patch(name, pairs):
    s = open(R + name, encoding="utf8").read()
    for a, b, n in pairs:
        s, k = re.subn(a, b, s); assert k == n, (name, a, k)
    open(R + name, "w", encoding="utf8").write(s); print(name, "ok")


patch("app/v81/page.js", [
    (r"LOAD_LIMIT_MS = 20000;", "LOAD_LIMIT_MS = 9000000;", 2),                                   # wait for the 3D, however long it takes
    (r"(const clock = \(0,react__WEBPACK_IMPORTED_MODULE_2__\.useRef\)\(\(\)=>\{\\n\s*)(var _frozenRef_current;)", r"\1if (window.__v81t !== undefined) return window.__v81t;\\n        \2", 1),   # the night's clock, set by hand
    (r"setInterval\(\(\)=>setT\(clock\(\)\), 100\)", "setInterval(()=>setT(clock()), 15)", 1),       # the words follow every picture, not ten a second
    (r"return Math\.min\(want, dpr, Math\.max\(1\.5, rung\.pixelRatio\)\);", "return (window.__v81pr || Math.min(want, dpr, Math.max(1.5, rung.pixelRatio)));", 1),   # full video sharpness
])
patch("_app-pages-browser_lib_star_awardsNight3d_ts.js", [
    (r"(governed\.frame\(now\);(?:\\n|\s)*)draw\(\);", r"\1if (!window.__v81nodraw) draw();", 1),   # draw only the pictures we keep
    (r"setPixelRatio\(Math\.min\(prof\.maxPixelRatio, window\.devicePixelRatio \|\| 1\)\);", "setPixelRatio(window.__v81pr || 1.25);", 1),
    (r"const minFrame = [^;]{0,60};", "const minFrame = 0;", 1),
])
