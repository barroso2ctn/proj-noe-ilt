# Pessoa 1: o problema e como o sistema é feito

**Tempo:** cerca de 5 minutos.
**Seu papel:** explicar por que o sistema existe e como ele foi construído. No fim, passar a palavra para a Pessoa 2, que mostra o sistema funcionando.

As partes em citação (`>`) são a fala sugerida. Fale com as suas palavras, o texto serve de guia.

---

## 1. Abertura e o problema (1 min)

**Na tela:** um slide só, com o título "Sistema de Acompanhamento de Estágio Supervisionado, FACSI/Unifesspa", e os números **170 horas** e **4 documentos**.

> Bom dia. Eu sou [nome] e este é o [colega]. A gente construiu um sistema para acompanhar o estágio supervisionado dos alunos de Sistemas de Informação.
>
> Pelo Regulamento de Estágio da FACSI, o estágio obrigatório tem **170 horas** e o aluno precisa entregar **quatro documentos**: o Termo de Compromisso, o Plano de Atividades, a Ficha de Horas e o Relatório Final.
>
> Hoje isso anda em papel, e-mail e planilha. O professor não sabe o que está pendente, e o aluno não sabe em que etapa está. Foi esse problema que a gente quis resolver.

## 2. O que o sistema faz (1 min)

**Na tela:** quatro tópicos curtos e os três perfis.

- Vincula o aluno a um orientador.
- Controla os 4 documentos.
- Preenche os documentos pelo formulário e entrega o .docx pronto.
- Conta as horas por certificados.
- Avisa quem precisa agir.

> O sistema faz cinco coisas. Primeiro, **vincula** o aluno a um professor orientador. Segundo, **controla os quatro documentos**: o aluno envia, a empresa assina, e o professor assina e aprova. Terceiro, **preenche os documentos**: o aluno responde um formulário e baixa o documento oficial já escrito, sem abrir o Word. Quarto, **conta as horas**, mas só com certificado que o professor aprova. E quinto, **avisa** cada pessoa quando alguma coisa depende dela.
>
> Existem três perfis: o **discente**, o **professor orientador** e a **coordenação**, que cuida das contas de professor.

## 3. Como foi construído (2 min)

**Na tela:** um desenho simples, três caixas ligadas por setas:

`Navegador (React)  →  Servidor (Express)  →  Banco (SQLite) + pasta de arquivos`

> Por baixo, o sistema tem três partes.
>
> A **interface** é feita em React. É o que o aluno e o professor veem no navegador.
>
> O **servidor** é feito em Express, que roda em Node. Ele recebe os pedidos da interface, aplica as regras e responde.
>
> Os dados ficam em um banco **SQLite**, que é só um arquivo no computador. Os documentos enviados ficam numa pasta, e o banco guarda apenas o nome de cada arquivo.
>
> Para preencher os documentos, a gente converteu os quatro modelos oficiais da FACSI para o formato .docx e marcou, dentro deles, os lugares de cada dado, por exemplo `{{aluno_nome}}`. Quando o aluno pede o documento, o servidor troca cada marcador pelo dado certo. O Word não precisa estar instalado para isso, e o documento sai idêntico ao modelo original.
>
> Um ponto importante: **quem decide o que é permitido é o servidor, não a tela**. Um professor só enxerga os próprios orientandos, e um aluno só enxerga o próprio estágio. Mesmo que alguém tente chamar o servidor direto, ele confere o perfil e a posse antes de fazer qualquer coisa.
>
> As telas também se atualizam sozinhas. O navegador pergunta ao servidor por notificações a cada 10 segundos, então, quando o professor aprova algo, o aluno vê o resultado sem precisar recarregar a página.
>
> E para rodar tudo é um comando só: `npm start`.

## 4. Passando a palavra (30 s)

> Agora o [colega] vai mostrar o sistema funcionando, do cadastro do aluno até a aprovação das horas.

---

## Se perguntarem (respostas para você)

| Pergunta | Resposta |
|---|---|
| Por que SQLite e não MySQL ou Postgres? | Porque o sistema roda localmente e SQLite é um arquivo só, sem instalar nada. Se um dia precisar de vários acessos, dá para trocar o banco sem mudar as telas. |
| Por que o servidor valida tudo, se a tela já valida? | A tela pode ser contornada. O servidor é a barreira de verdade. |
| Como as notificações chegam? | O navegador consulta o servidor a cada 10 segundos. É simples e funciona bem para este tamanho de sistema. |
| Os dados ficam seguros? | Ficam no computador local, e o servidor só aceita conexões da própria máquina. O login ainda não pede senha (a Pessoa 2 explica isso no fim). |
| Que tecnologias foram usadas? | React 19, Express 5, SQLite pelo Node 24, Tailwind para o visual e Vite para gerar o build. |
| Como o documento sai preenchido? | Os modelos oficiais viraram .docx com marcadores. O servidor abre o arquivo, troca os marcadores pelos dados e devolve o .docx. Um .docx é um zip com XML, então não precisa do Word. |
| De onde vêm os dados do documento? | Do cadastro (nome, matrícula, e-mail), do formulário do aluno, do que o professor registra uma vez em "Meus dados" (telefones, portaria, turma e turno) e, se o aluno tiver, dos dados da empresa. |
| Então o sistema não precisa mais de assinatura? | Precisa. O documento baixado é impresso, assinado e enviado pelo fluxo de sempre. O formulário só poupa a digitação. |

## Antes de apresentar

- Combinem quem fala primeiro e se a transição é "agora o [colega] mostra".
- Tenha o slide do desenho das três caixas pronto, é a parte que mais ajuda quem não é da área.
- Treine falar **"o servidor decide, não a tela"** sem ler, é a frase mais importante da sua parte.
