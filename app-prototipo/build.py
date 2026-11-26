"""Monta o index.html do protótipo a partir de src.html + app.js + logo do site."""
import base64, pathlib
d = pathlib.Path(__file__).parent
logo = base64.b64encode((d.parent / 'site' / 'logo.jpg').read_bytes()).decode()
js = (d / 'app.js').read_text().replace('LOGO_SRC', 'data:image/jpeg;base64,' + logo)
s = (d / 'src.html').read_text().replace('/*APP_JS*/', js)
(d / 'index.html').write_text(s)
print('index.html', len(s) // 1024, 'KB')
