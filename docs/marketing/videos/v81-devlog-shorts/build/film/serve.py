# tiny server for the saved v81 page: no Next, about 30 MB of memory
import http.server, os, sys, urllib.parse
R=os.path.dirname(os.path.abspath(__file__))
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version="HTTP/1.1"
    def translate_path(self,p):
        p=urllib.parse.unquote(urllib.parse.urlparse(p).path)
        if p in('/v81','/'): return R+'/static/v81.html'
        if p.startswith('/_next/static/'): return R+'/static'+p
        if p=='/api/star/league-squads': return R+'/static/api/league-squads.json'
        if p=='/api/draft/roster': return R+'/static/api/roster.json'
        q=os.path.normpath(R+'/public'+p); return q if q.startswith(R+'/public') else R+'/none'
    def log_message(self,f,*a):
        if len(a)>1 and str(a[1]).startswith('4'): sys.stderr.write("404 %s\n"%a[0])
http.server.ThreadingHTTPServer(('127.0.0.1',3182),H).serve_forever()
