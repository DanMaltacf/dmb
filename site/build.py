"""Monta o index.html a partir de src.html + tools.css + tools.js + logo."""
import base64, pathlib
d = pathlib.Path(__file__).parent
logo = base64.b64encode((d / 'logo.jpg').read_bytes()).decode()
s = (d / 'src.html').read_text()
# Consultoria e tudo que depende do CREF: liga/desliga em config.json
import json
cfg = json.loads((d / 'config.json').read_text())
on = bool(cfg.get('consultoria_ativa'))
if on and not cfg.get('cref'):
    raise SystemExit('config.json: informe o número do CREF para ativar a consultoria')
s = s.replace('/*CONSULT_CSS*/', '[data-c="%s"]{display:none!important}' % ('off' if on else 'on'))
s = s.replace('/*CONSULT_ON*/false', 'true' if on else 'false').replace('{{CREF}}', cfg.get('cref') or '')
s = s.replace('LOGO_SRC', 'data:image/jpeg;base64,' + logo)
s = s.replace('/*TOOLS_CSS*/', (d / 'tools.css').read_text())
gdados = json.dumps(json.loads((d / 'gerador_dados.json').read_text()), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
s = s.replace('/*TOOLS_JS*/', (d / 'tools.js').read_text().replace('/*GERADOR_DADOS*/null', gdados).replace('/*PADRAO_JS*/', (d / 'humano_mesh.js').read_text() + '\n' + (d / 'humano3d.js').read_text() + '\n' + (d / 'padrao.js').read_text()))
s = s.replace('/*WEEK_JS*/', (d / 'week.js').read_text())
(d / 'index.html').write_text(s)
print('index.html', len(s) // 1024, 'KB')
