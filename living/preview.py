from pathlib import Path
import base64
p=Path(__file__).resolve().parents[1] / 'public'
h=(p/'redesign/index.html').read_text().replace('<link rel="stylesheet" href="/lab/style.css" />','<style>'+(p/'lab/style.css').read_text()+'</style>').replace('<script defer src="/lab/app.js"></script>','<script>/*'+(p/'lab/LICENSE.txt').read_text()+'*/\n'+(p/'lab/app.js').read_text()+'</script>')
h=h.replace('/lab/signal.svg','data:image/svg+xml;base64,'+base64.b64encode((p/'lab/signal.svg').read_bytes()).decode())
for f in (p/'lab').glob('*.webp'):
 h=h.replace('/lab/'+f.name,'data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode())
h=h.replace('/Ram-Golladi-Resume.pdf','data:application/pdf;base64,'+base64.b64encode((p/'Ram-Golladi-Resume.pdf').read_bytes()).decode())
Path('Aixion-Portfolio.html').write_text(h)
