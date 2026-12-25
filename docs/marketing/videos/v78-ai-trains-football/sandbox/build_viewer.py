"""One self-contained page. python3 build_viewer.py out.html [match.json]   (open it in any browser, nothing to install)"""
import base64, sys
from pathlib import Path
H = Path(__file__).parent; R = H.parents[4]; b = lambda p: base64.b64encode((R / p).read_bytes()).decode()
t = (H / 'viewer.src.html').read_text()
t = t.replace('__THREE__', 'data:text/javascript;base64,' + b('node_modules/three/build/three.module.min.js'))
t = t.replace('__ANTON__', 'data:font/ttf;base64,' + b('tools/video-factory/assets/Anton.ttf'))
t = t.replace('__MONT__', 'data:font/woff2;base64,' + b('tools/video-factory/assets/montserrat-latin-900-normal.woff2'))
t = t.replace('__MATCH__', Path(sys.argv[2]).read_text() if len(sys.argv) > 2 else 'null')
Path(sys.argv[1]).write_text(t)
