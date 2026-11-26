# DMB Performance

Site e protótipo de app do Dan Malta: ferramentas gratuitas para musculação, crossfit, Hyrox e retorno ao treino, treino da semana e divulgação da consultoria.

## Estrutura

| Pasta | O que tem |
|---|---|
| `site/` | Site completo (página única). `src.html` é a página, `tools.js` e `tools.css` as 25 ferramentas, `week.js` o Treino da semana. |
| `app-prototipo/` | Protótipo clicável do app (dados de exemplo). As telas da consultoria e do treinador estão em standby no código. |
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
- Protótipo do app: https://claude.ai/artifact/QMVx7HCibDVBjJTqMYK6Zy

O site é publicado como artifact do Claude. O ranking, os recordes, o Treino da semana (`program/current`) e a periodização (`planning/periodizacao`) ficam no banco de dados desse artifact. Os arquivos em `dados/` são uma cópia de referência.

## Em standby

- **Site:** nada. Treino da semana, WODs e ferramentas estão ativos.
- **App:** login de usuários e alunos, visão "Aluno da consultoria" (modo treino, check-in) e visão "Treinador" (painel, alunos, montar treino, vídeos). Para religar, remova `standby:1` das visões em `app-prototipo/app.js`.

## Próximos passos

1. Banco de dados e login próprios (Supabase) para tirar o site de dentro do Claude.
2. Site no domínio próprio (ex.: danmalta.com.br).
3. App com Expo (React Native), gerando iPhone, Android e web a partir do mesmo código.
