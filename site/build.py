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
s = s.replace('/*TOOLS_JS*/', (d / 'tools.js').read_text().replace('/*PLANILHA_JS*/', (d / 'planilha.js').read_text()).replace('/*ATLETA_JS*/', (d / 'atleta.js').read_text()).replace('/*MEUDIA_JS*/', (d / 'meudia.js').read_text().replace('/*TACO_JSON*/{f:[],m:{}}', (d / 'taco.json').read_text().replace('<', '\\u003c'))).replace('/*GERADOR_DADOS*/null', gdados).replace('/*PADRAO_JS*/', (d / 'humano_mesh.js').read_text() + '\n' + (d / 'humano3d.js').read_text() + '\n' + (d / 'padrao.js').read_text()))
s = s.replace('/*WEEK_JS*/', (d / 'week.js').read_text())

import re
def mobile_css(html):
    """Regras de celular (@media max-width) repetidas com o prefixo body.app, para a versão app
    ter o layout de celular também no computador."""
    css = ''.join(re.findall(r'<style>(.*?)</style>', html, flags=re.S))
    out = []
    for m in re.finditer(r'@media\s*\(max-width:\s*(\d+)px\)\s*\{', css):
        if int(m.group(1)) < 430:
            continue
        i, depth = m.end(), 1
        j = i
        while depth:
            if css[j] == '{': depth += 1
            elif css[j] == '}': depth -= 1
            j += 1
        inner = css[i:j - 1]
        for rule in re.finditer(r'([^{}]+)\{([^{}]*)\}', inner):
            sels = []
            for sel in rule.group(1).split(','):
                sel = sel.strip()
                if not sel or sel.startswith(('html', ':root')):
                    continue
                sels.append('body.app' + sel[4:] if sel.startswith('body') else 'body.app ' + sel)
            if sels:
                out.append(','.join(sels) + '{' + rule.group(2) + '}')
    return '\n'.join(out)

# arquivo do plano do Meu treino: cada artifact tem o seu (asset enviado em cada um)
site = s.replace('/*APP_MODE*/false', 'false').replace('/*MT_BLOB*/', '985e075681312c59d1c49ef794beefa2')
(d / 'index.html').write_text(site)
print('index.html', len(site) // 1024, 'KB')
app = s.replace('/*APP_MODE*/false', 'true').replace('/*MT_BLOB*/', 'fc8335ed5e3048103677167e3f8d3da4').replace('<title>Dan Malta Tools</title>', '<title>Dan Malta Tools · App</title>')
app = app.replace('/*APP_MOBILE_CSS*/', mobile_css(app))
(d / 'app.html').write_text(app)
print('app.html', len(app) // 1024, 'KB')
