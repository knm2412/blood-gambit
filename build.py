#!/usr/bin/python3
"""Packs the whole game into one file, "Blood Gambit.html", that opens with a double-click and can be sent to a friend."""
import base64,json,os,re
here=os.path.dirname(os.path.abspath(__file__));web=os.path.join(here,'web')
rd=lambda p:open(os.path.join(web,p),'rb').read();b64=lambda p,t:f'data:{t};base64,'+base64.b64encode(rd(p)).decode()
page=re.sub(r'<link rel="(manifest|apple-touch-icon)"[^>]*>','',rd('index.html').decode());m=re.search(r'<script type="importmap">(.*?)</script>',page);mods=json.loads(m[1])['imports']
mods={k:b64(v[2:],'text/javascript') for k,v in mods.items()};art={f:b64('art/'+f,'image/jpeg' if f.endswith('jpg') else 'application/octet-stream') for f in sorted(os.listdir(os.path.join(web,'art'))) if not f.startswith('.')}
new='<script>window.ART='+json.dumps(art)+'</script><script type="importmap">'+json.dumps({'imports':mods})+'</script>'
out=os.path.join(here,'Blood Gambit.html');open(out,'w').write(page.replace(m[0],new));print('%s  %.1f MB'%(out,os.path.getsize(out)/1e6))
