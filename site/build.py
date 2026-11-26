"""Monta o index.html a partir de src.html + tools.css + tools.js + logo."""
import base64, pathlib
d = pathlib.Path(__file__).parent
logo = base64.b64encode((d / 'logo.jpg').read_bytes()).decode()
s = (d / 'src.html').read_text()
s = s.replace('LOGO_SRC', 'data:image/jpeg;base64,' + logo)
s = s.replace('/*TOOLS_CSS*/', (d / 'tools.css').read_text())
s = s.replace('/*TOOLS_JS*/', (d / 'tools.js').read_text().replace('/*PADRAO_JS*/', (d / 'humano_mesh.js').read_text() + '\n' + (d / 'humano3d.js').read_text() + '\n' + (d / 'padrao.js').read_text()))
s = s.replace('/*WEEK_JS*/', (d / 'week.js').read_text())
(d / 'index.html').write_text(s)
print('index.html', len(s) // 1024, 'KB')
