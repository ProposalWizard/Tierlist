import sys
from PIL import Image
from rembg import remove
import onnxruntime as o
from rembg.sessions.birefnet_general import BiRefNetSessionGeneral as B
so=o.SessionOptions();so.enable_cpu_mem_arena=False;so.enable_mem_pattern=False
remove(Image.open(f"ph/{sys.argv[1]}.jpg").convert("RGB"),session=B("birefnet-general",so)).save(f"cut/{sys.argv[1]}.png");print(sys.argv[1])
