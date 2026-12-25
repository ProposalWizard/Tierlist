SK=["porcelain","fair","light","tan","olive","brown","deep","dark"]; HA=["black","brown","fair","blond"]; M=0xffffffff
def imul(a,b): return (a*b)&M
def g(seed,i,k):
    h=(seed & M) ^ imul((i+1)&M,0x9e3779b1) ^ imul((k+7)&M,0x85ebca6b); h&=M
    h=imul(h^(h>>15),0x2c1b3c6d); h=imul(h^(h>>12),0x297a2d39); return ((h^(h>>15))&M)/4294967296
def look(seed,id):
    k=int(g(seed,len(id),5)*1000)+ord(id[0]); return SK[int(g(k,2,2)*8)],HA[int(g(k,3,3)*4)]
K="Abdukodir Khusanov|Manchester City"; I="Igor Thiago|Brentford"
for y in range(2020,2028):
    for s in range(1,16):
        a,b=look(y*37+s,K),look(y*37+s,I); ok=a[0] in("fair","light","porcelain","tan") and a[1] in("black","brown") and b[0] in("deep","dark","brown") and b[1] in("black","brown")
        if ok or (y in (2025,2026) and s<=3): print(y,s,K.split("|")[0],a,I.split("|")[0],b,"<<<" if ok else "")
