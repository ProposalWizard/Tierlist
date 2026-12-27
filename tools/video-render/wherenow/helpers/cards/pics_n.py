import unicodedata,re
n=lambda t:''.join(c for c in unicodedata.normalize('NFKD',t.lower().replace('ø','o').replace('ı','i')) if not unicodedata.combining(c)).replace('-',' ')
sl=lambda t:re.sub(r'[^a-z]','',n(t))
