# Sistema de Acompanhamento de Estágio Supervisionado

FACSI / Unifesspa, disciplina de Desenvolvimento Web I.

O sistema acompanha o estágio supervisionado de um discente do começo ao fim:

- **vincula** o discente a um professor orientador;
- **controla os 4 documentos** do estágio (Termo de Compromisso, Plano de Atividades, Ficha de Horas e Relatório Final);
- **preenche os documentos** por formulário e entrega o `.docx` pronto, sem abrir o Word;
- **conta as 170 horas** a partir de certificados que o professor aprova;
- **avisa** cada pessoa quando algo depende dela.

Roda inteiro no seu computador, **com Docker (um comando) ou direto com Node.js**. Não precisa instalar banco de dados nem usar a internet depois da instalação.

> Para entender o código por dentro (arquitetura, banco, API, telas), leia o [RELATORIO.md](RELATORIO.md). Os roteiros de apresentação estão em [apresentacao/](apresentacao/).

## Sumário

1. [O que você precisa](#1-o-que-você-precisa)
2. [Instalar](#2-instalar)
3. [Rodar](#3-rodar)
4. [Entrar no sistema](#4-entrar-no-sistema)
5. [Passo a passo de uso](#5-passo-a-passo-de-uso)
6. [Modo de desenvolvimento](#6-modo-de-desenvolvimento)
7. [Comandos](#7-comandos)
8. [Pastas do projeto](#8-pastas-do-projeto)
9. [Se algo der errado](#9-se-algo-der-errado)
10. [O que ainda não existe](#10-o-que-ainda-não-existe)

---

## 1. O que você precisa

Escolha **um** dos dois caminhos:

| Caminho | Precisa de | Quando usar |
|---|---|---|
| **A. Docker** (mais simples) | [Docker Desktop](https://www.docker.com/products/docker-desktop/) (ou Docker Engine com o plugin Compose) | Só quer ver o sistema funcionando. Não instala Node nem nada no computador |
| **B. Node.js** | Node.js 24 ou mais novo | Vai mexer no código (modo de desenvolvimento) |

Nos dois casos, um navegador atual (Chrome, Edge ou Firefox). O **Word** só é necessário para refazer os modelos dos documentos (veja o passo 9.5). Para usar o sistema, não precisa.

Para conferir o que você tem instalado:

```bash
docker compose version   # caminho A
node --version           # caminho B: tem que começar com v24 ou maior
```

Se o Node for mais antigo, instale o mais novo em https://nodejs.org e abra um terminal novo.

## 2. Instalar

Em qualquer caminho, primeiro: se recebeu o projeto em `.zip`, extraia o arquivo. Vai aparecer a pasta `proj-noe-w1`. Abra um terminal **dentro dessa pasta** (a que tem o `package.json`, o `Dockerfile` e o `README.md`).

### 2.1. Caminho A: Docker

Não tem instalação separada: o passo 3.1 monta a imagem e sobe o sistema de uma vez.

### 2.2. Caminho B: Node.js

Faça isto **uma vez**:

```bash
npm run setup
```

Esse comando faz três coisas, em ordem:

1. instala as dependências do servidor (`server/`);
2. instala as dependências da interface (`client/`);
3. cria o banco de dados com as contas e os dados de teste.

Leva alguns minutos na primeira vez. Ao fim, aparece uma tabela com as contas criadas e a frase `Senha de todas as contas de teste: facsi123`.

## 3. Rodar

### 3.1. Caminho A: Docker

```bash
docker compose up --build
```

Na primeira vez ele baixa o Node, instala as dependências e monta a interface (alguns minutos). Quando aparecer `Sistema rodando em http://localhost:3333`, abra esse endereço no navegador. No primeiro início o banco é criado com as contas de teste, e a tabela delas aparece no terminal.

Para deixar rodando em segundo plano, use `docker compose up --build -d`.

| O que fazer | Comando |
|---|---|
| Ver os logs | `docker compose logs -f` |
| Desligar (os dados ficam guardados) | `docker compose down` |
| Ligar de novo, sem refazer a imagem | `docker compose up -d` |
| Refazer a imagem depois de mexer no código | `docker compose up --build -d` |
| **Apagar tudo** (banco e arquivos enviados) e começar do zero | `docker compose down -v` |
| Usar outra porta | `PORT=4000 docker compose up` (no PowerShell: `$env:PORT=4000; docker compose up`) |

O banco e os arquivos enviados ficam em um volume do Docker chamado `dados` e **sobrevivem** a `docker compose down` e a reinícios. O volume só é apagado com `down -v`.

A porta é publicada **só em `127.0.0.1`** (somente o seu computador acessa), porque o login ainda não pede senha. Veja a seção 10.

### 3.2. Caminho B: Node.js

Na mesma pasta, rode:

```bash
npm start
```

O comando monta a interface e sobe o sistema. Quando aparecer `Sistema rodando em http://localhost:3333`, abra esse endereço no navegador.

Para **desligar**, volte ao terminal e aperte `Ctrl + C`.

## 4. Entrar no sistema

Hoje o login **não pede senha**: basta digitar a **matrícula**. Essas contas já existem depois do `npm run setup`:

| Matrícula | Nome | Perfil | O que tem |
|---|---|---|---|
| `ADMIN01` | Márcio Antônio Teixeira | Coordenação | Cria contas e aprova professores |
| `PROF01` | Ricardo Augusto Nogueira | Professor | 2 orientandos, "Meus dados" preenchido |
| `PROF02` | Carlos Eduardo Lima | Professor | Aguardando aprovação da coordenação |
| `PROF03` | Mariana Costa Albuquerque | Professor | Orientadora da Beatriz e do Thiago |
| `PROF04` | Rafael Barbosa Menezes | Professor | Um pedido de orientação para aceitar |
| `2021001` | Gabriel Martins Silva | Discente | Estágio ativo, 85h, empresa já preenchida |
| `2021002` | Camila Ferreira Santos | Discente | Convite de orientação pendente |
| `2022003` | Lucas Andrade Oliveira | Discente | Sem estágio |
| `2022004` | Beatriz Almeida Nascimento | Discente | Estágio quase no fim, 150h |
| `2023005` | Thiago Henrique Pacheco | Discente | Termo devolvido para correção |
| `2023006` | Larissa Monteiro Duarte | Discente | Pedido de orientação aguardando o Rafael |

Para voltar a esse estado inicial: `npm run db:reset` (Node) ou `docker compose down -v` seguido de `docker compose up --build` (Docker).

**Dica:** o login fica guardado no navegador, e abas do mesmo navegador **compartilham** o login. Para testar dois perfis ao mesmo tempo, use navegadores diferentes (por exemplo Chrome e Edge) ou uma janela anônima.

## 5. Passo a passo de uso

### 5.1. O discente cria a conta e pede um orientador

1. Na tela de entrada, clique em **Criar conta de discente**.
2. Preencha nome, matrícula e e-mail (o e-mail precisa terminar em `@unifesspa.edu.br`) e clique em **Cadastrar orientando**. A conta é liberada na hora e o discente já entra.
3. Escolha o professor orientador, informe a empresa onde vai estagiar e clique em **Pedir orientação**.

### 5.2. O professor aceita o pedido

1. Entre como professor (por exemplo `PROF01`). O sininho avisa do pedido.
2. Em **Meus Orientandos**, o pedido aparece com o nome do aluno e a empresa. Clique em **Aceitar**.
3. O aluno passa a ter um estágio, e o checklist dele é liberado.

O professor também pode convidar um aluno direto, pelo formulário de vínculo na mesma tela, informando a matrícula do aluno.

### 5.3. O professor cadastra os próprios dados (uma vez)

Em **Meus Orientandos** fica o cartão **Meus dados**. O professor preenche:

- **Telefone 1** e **Telefone 2** (opcional) e **Portaria**: saem no Termo de Compromisso e no Plano de Atividades.
- **Turma da disciplina** e **Turno da disciplina**: o código da turma de Estágio Supervisionado que ele leciona (por exemplo `2026.1 (T01)`) e o turno dela. Saem no cabeçalho da Ficha de Horas. **Não têm relação com o supervisor da empresa.**

Esses dados valem para todos os orientandos. Se o professor ainda não preencheu, o aluno vê um aviso no formulário e esses campos saem em branco no documento.

### 5.4. O discente preenche e baixa o documento

No checklist, cada um dos 4 documentos tem estes botões:

- **Preencher e baixar pronto (.docx)**: abre o formulário.
- **Baixar modelo em branco (.doc)**: o arquivo oficial da FACSI, sem dados.

Ao abrir o formulário:

1. O quadro verde mostra o que o sistema já sabe sozinho (nome, matrícula, e-mail do aluno e do orientador).
2. Preencha os campos do aluno. Eles são salvos e reaproveitados nos outros documentos: o período, por exemplo, só precisa ser digitado uma vez.
3. Nos documentos que pedem dados da empresa (Termo e Plano), o sistema pergunta **"Você tem os dados da empresa?"**:
   - **Sim**: aparece o passo 2, com os dados da empresa e do supervisor.
   - **Não**: o documento sai com a parte da empresa em branco, e só o nome da empresa vem preenchido.
4. Clique em **Gerar e baixar (.docx)**. Se quiser continuar depois, use **Salvar rascunho**.

Particularidades de cada documento:

| Documento | O que o formulário pede |
|---|---|
| Anexo I, Termo de Compromisso | Dados do aluno, duração, carga semanal (20, 30 ou 40 h), empresa, representante, supervisor, remuneração e apólice |
| Anexo II, Plano de Atividades | Área, justificativa, objetivos, atividades, adequação e cronograma de 4 meses |
| Anexo IV, Ficha de Horas | **Supervisor responsável** (pedido direto, sem a pergunta da empresa), período e uma lista de dias com entrada, saída e atividade. O total de horas é somado sozinho |
| Anexo III, Relatório Final | Título e as 8 seções do relatório. Não tem dados de empresa |

O documento baixado **ainda precisa ser impresso, assinado e enviado** pelo fluxo normal (passo seguinte). O formulário poupa a digitação, não a assinatura.

### 5.5. O discente envia o documento assinado

1. No documento, escolha o arquivo (PDF) com as assinaturas.
2. Marque **Já assinado pela empresa**, se for o caso.
3. Clique em **Enviar para professor**.

O professor recebe o aviso.

### 5.6. O professor aprova ou devolve

1. O professor abre o orientando e vê o documento enviado.
2. Para **devolver**, clique em **Devolver p/ correção** e escreva o motivo. O aluno vê o motivo e reenvia o arquivo corrigido.
3. Para **aprovar**, ele precisa **anexar o documento assinado por ele**. Enquanto não anexar, o botão **Aprovar e assinar** fica travado. O arquivo anexado precisa ser **diferente** do que o aluno mandou, senão o sistema recusa.

### 5.7. As horas, por certificado

O aluno **não digita** horas. Ele envia um certificado:

1. Clique em **+ Enviar certificado**.
2. Informe o título, a quantidade de horas, uma descrição e o arquivo.
3. As horas ficam "aguardando aprovação", e a barra de progresso ainda **não muda**.
4. O professor **aprova** (a barra sobe) ou **recusa** com um motivo.

A meta é de 170 horas.

### 5.8. A coordenação cuida das contas

1. Entre como `ADMIN01`.
2. Aprove ou recuse os cadastros de professores que estão aguardando (por exemplo o `PROF02`).
3. Clique em **+ Criar conta** para criar uma conta de professor ou de outro coordenador.

Professores que se cadastram sozinhos ficam **pendentes** até a coordenação aprovar.

### 5.9. Roteiro rápido para ver tudo funcionando

Com dois navegadores abertos (um para o aluno, outro para o professor):

1. Aluno `2023006` (Larissa) já tem um pedido pendente. Entre como `PROF04` e clique em **Aceitar**.
2. Entre como `2022004` (Beatriz) e clique em **Preencher e baixar pronto (.docx)** na Ficha de Horas. O supervisor e o período já vêm preenchidos. Gere e abra o arquivo no Word.
3. Entre como `PROF03` (Mariana), abra a Beatriz e aprove um documento anexando um PDF assinado diferente do enviado.
4. Entre como `2023005` (Thiago) e veja o Termo devolvido, com o motivo.
5. Entre como `ADMIN01` e aprove o `PROF02`.

## 6. Modo de desenvolvimento

Use o **caminho B** (Node.js). O Docker serve para rodar o sistema pronto, não para editar com atualização instantânea.

Para mexer no código e ver o resultado na hora, sem refazer o build, use **dois terminais** na pasta do projeto:

```bash
# terminal 1: API, reinicia sozinha quando um arquivo muda
npm run dev --prefix server

# terminal 2: interface com atualização instantânea
npm run dev --prefix client
```

Nesse modo o sistema abre em **http://localhost:5173** (e não na 3333).

## 7. Comandos

Todos na pasta do projeto. Os do Docker estão na seção 3.1.

| Comando (Node.js) | O que faz |
|---|---|
| `npm run setup` | Primeira vez: instala tudo e cria o banco com os dados de teste |
| `npm start` | Monta a interface e sobe o sistema em http://localhost:3333 |
| `npm run build` | Só monta a interface, em `client/dist/` |
| `npm run db:reset` | **Apaga todos os dados** e recria os dados de teste |

Para trocar a porta: `PORT=4000 npm start` (no PowerShell: `$env:PORT=4000; npm start`).

Variáveis que o servidor entende (o Docker já define as suas):

| Variável | Padrão | Para que serve |
|---|---|---|
| `PORT` | `3333` | Porta do sistema |
| `HOST` | `127.0.0.1` | Endereço em que o servidor escuta. No Docker é `0.0.0.0` dentro do contêiner |
| `DB_PATH` | `server/data/estagio.db` | Onde fica o arquivo do banco |
| `UPLOADS_DIR` | `server/uploads` | Onde ficam os arquivos enviados |

## 8. Pastas do projeto

```
proj-noe-w1/
├── README.md              este arquivo
├── RELATORIO.md           relatório técnico completo
├── Dockerfile             imagem do sistema (monta o React e roda o servidor)
├── docker-compose.yml     sobe o sistema com um volume para o banco e os uploads
├── .dockerignore          o que não entra na imagem (node_modules, banco, uploads...)
├── apresentacao/          roteiros da apresentação (Pessoa 1 e Pessoa 2)
├── client/                interface em React + Vite + Tailwind
│   └── src/               páginas, componentes e chamadas à API
├── server/                API em Express + SQLite
│   ├── src/               rotas, regras, banco e geração dos .docx
│   ├── modelos/           modelos oficiais (.doc) e, em preenchiveis/, os .docx com marcadores
│   ├── scripts/           preparar-modelos.ps1 (refaz os .docx; precisa do Word)
│   ├── data/              banco de dados (criado pelo setup)
│   └── uploads/           arquivos enviados pelos usuários
└── prototipo/             protótipo antigo, só de consulta
```

## 9. Se algo der errado

**9.1. `npm run setup` reclama da versão do Node.**
O projeto exige Node 24 ou mais novo. Veja `node --version` e atualize.

**9.2. A porta 3333 já está em uso.**
Outro programa está nela. Feche-o ou rode em outra porta (seção 3.1 para o Docker, seção 7 para o Node).

**9.2.1. `docker compose` não é reconhecido, ou diz que o Docker não está rodando.**
Abra o Docker Desktop e espere ele ficar pronto (o ícone para de animar). Se o comando `docker compose` não existir, atualize o Docker: versões antigas usam `docker-compose` (com hífen).

**9.2.2. No Docker, mudei o código e nada mudou.**
A imagem guarda uma cópia do código. Refaça com `docker compose up --build -d`.

**9.2.3. No Docker, a tela não abre em http://localhost:3333.**
Veja o estado com `docker compose ps` (a coluna de saúde deve dizer `healthy`) e os erros com `docker compose logs`. Se você trocou a porta, use a nova no endereço.

**9.3. A tela abre mas não carrega nada ou dá erro.**
Confira se o terminal do `npm start` continua aberto e sem erro. Se mexeu no código, rode `npm run build` de novo.

**9.4. Uma janela "virou" outro usuário.**
O login é compartilhado entre abas do mesmo navegador. Use navegadores diferentes, um para cada perfil.

**9.5. O documento gerado mudou depois que troquei um modelo.**
Os modelos preenchíveis ficam guardados na memória do servidor. Depois de trocar um arquivo em `server/modelos/preenchiveis/`, reinicie o servidor. Para refazer os `.docx` a partir dos `.doc` originais, é preciso ter o **Word** instalado e rodar, no PowerShell, dentro de `server/`:

```powershell
.\scripts\preparar-modelos.ps1
```

**9.6. O sistema recusou o arquivo que o professor anexou.**
O arquivo é idêntico ao que o aluno enviou. Anexe uma versão diferente (a assinada pelo professor).

**9.7. A notificação não apareceu.**
Elas chegam em até 10 segundos. Aguarde ou aperte `F5`.

**9.8. Quero voltar tudo ao começo.**
- **Node.js:** `npm run db:reset`. **Isso apaga tudo** o que está no banco (os arquivos enviados em `server/uploads/` continuam na pasta).
- **Docker:** `docker compose down -v` e depois `docker compose up --build`. **Isso apaga o banco e os arquivos enviados.**

**9.9. Matrícula ou e-mail já existe ao cadastrar um aluno.**
Use outros dados. O e-mail precisa terminar em `@unifesspa.edu.br`.

## 10. O que ainda não existe

- **O login não pede senha.** Basta a matrícula. Por isso o sistema serve para uso local e demonstração, **não para ser colocado na internet**. Por isso o `docker-compose.yml` publica a porta só em `127.0.0.1`. Não troque isso por `0.0.0.0` nem exponha o contêiner em servidor público enquanto o login não tiver senha. Implementar senha com sessão segura é o próximo passo.
- O aluno ainda não pode **recusar** um convite, e a coordenação ainda não pode **desativar** contas.
- A empresa não tem acesso ao sistema: o aluno declara que ela já assinou.
- O sistema não lê o PDF para conferir a assinatura. Ele só garante que o arquivo do professor é diferente do enviado pelo aluno.
- Os documentos preenchidos saem em `.docx`, não em PDF.
- Um documento aprovado não volta atrás pela tela.

A lista completa, com a lógica de cada ponto, está na seção 14 do [RELATORIO.md](RELATORIO.md).