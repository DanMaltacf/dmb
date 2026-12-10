# Dan Malta Tools

Utilidades gratuitas para o atleta (musculação, crossfit e Hyrox): timer, WODs com ranking, gerador de WOD, calculadoras, padrão de movimento em 3D e treino da semana. A consultoria está desligada até a chegada do CREF (`site/config.json`).

## Norte do projeto

Um aplicativo de utilidade para o atleta: tudo o que ele usa no dia a dia de treino, num lugar só (treino, dieta, calorias, rotina, timers, calculadoras, técnica). Cada módulo novo nasce de uma ideia do Dan e segue o mesmo ciclo: construir, testar com o grupo de amigos, ajustar. Site e app sempre com as mesmas funções. Dados pessoais (planilha, dieta, rotina) ficam só na área privada da conta de cada atleta. O app registra e mostra; não prescreve dieta (atribuição do nutricionista).

Módulos: Meu dia (dieta, calorias, rotina, prontidão, lista de compras), Minha planilha de treino, Evolução das cargas, Carga de treino, Prontidão, Evolução do corpo, Taxa de suor, Modo prova, Treino da semana, Gerador de WOD, Girls & Heroes, timers, calculadoras de força, Hyrox e condicionamento, Padrão de movimento 3D.

## Estrutura

| Pasta | O que tem |
|---|---|
| `site/` | Site completo (página única). `src.html` é a página, `tools.js` e `tools.css` as ferramentas, `planilha.js` a Minha planilha de treino, `meudia.js` o Meu dia (com `taco.json`: Tabela TACO e medidas caseiras do IBGE), `atleta.js` os módulos de evolução, carga de treino, prontidão, corpo, suor e provas, `week.js` o Treino da semana. |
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

## Ao voltar da pausa (10/01/2027)

Revisão combinada com o Dan antes da pausa da assinatura (dez/2026):
- Conferir se site e app continuaram no ar e se os dados (registros, planilhas, Meu dia) estão íntegros.
- Treino da semana: publicar a semana atual (o site ficou mostrando a última semana aprovada) e conferir se a tarefa de sábado voltou a rodar.
- Meu treino: fazer os resumos das semanas 1 a 4 do bloco (14/12 a 09/01) a partir dos registros, e conferir a tarefa de sábado.
- Gerador de WOD: rodar a revisão mensal que ficou para trás (02/01).
- Revisar tudo: rodar os testes, abrir todas as ferramentas no site e no app, e ver o retorno dos amigos.
- Pendências antigas: migração para domínio próprio (Supabase + Cloudflare), integrações da etapa 2 (Apple Health pelo Atalhos, Strava), reativar a consultoria quando o CREF chegar.
