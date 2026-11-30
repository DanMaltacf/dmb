# Dan Malta Tools

Utilidades gratuitas para o atleta (musculação, crossfit e Hyrox): timer, WODs com ranking, gerador de WOD, calculadoras, padrão de movimento em 3D e treino da semana. A consultoria está desligada até a chegada do CREF (`site/config.json`).

## Estrutura

| Pasta | O que tem |
|---|---|
| `site/` | Site completo (página única). `src.html` é a página, `tools.js` e `tools.css` as ferramentas, `planilha.js` a Minha planilha de treino, `week.js` o Treino da semana. |
| `site/app.html` | Versão app: o mesmo código do site (`build.py` gera `index.html` e `app.html`), com abas embaixo e layout de celular. |
| `app-prototipo/` | Protótipo clicável antigo (dados de exemplo, telas da consultoria e do treinador). Guardado como referência; o link do protótipo agora mostra a versão app funcional. |
| `dados/` | Periodização da programação gratuita e as semanas de treino em JSON. |

## Como gerar as páginas

Os arquivos `index.html` são gerados juntando as partes (e embutindo a logo):

```bash
python3 site/build.py
```

```bash
python3 app-prototipo/build.py
```

## Onde está publicado hoje

- Site: https://claude.ai/artifact/LYsuzGBHMGGFajwzt8HyLY
- App: https://claude.ai/artifact/QMVx7HCibDVBjJTqMYK6Zy (banco de dados próprio: treino da semana e gerador/config são publicados nos dois; ranking e retornos ficam separados até a migração para o Supabase)

O site é publicado como artifact do Claude. O ranking, os recordes, o Treino da semana (`program/current`) e a periodização (`planning/periodizacao`) ficam no banco de dados desse artifact. Os arquivos em `dados/` são uma cópia de referência.

## Em standby

- **Site:** nada. Treino da semana, WODs e ferramentas estão ativos.
- **App:** login de usuários e alunos, visão "Aluno da consultoria" (modo treino, check-in) e visão "Treinador" (painel, alunos, montar treino, vídeos). Para religar, remova `standby:1` das visões em `app-prototipo/app.js`.

## Próximos passos

1. Banco de dados e login próprios (Supabase) para tirar o site de dentro do Claude.
2. Site no domínio próprio (ex.: danmalta.com.br).
3. App com Expo (React Native), gerando iPhone, Android e web a partir do mesmo código.
