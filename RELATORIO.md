# Relatório do projeto: Sistema de Acompanhamento de Estágio Supervisionado

FACSI / Unifesspa — Desenvolvimento Web I
Descreve o estado do projeto em 16/12/2026.

## Índice

1. [O que o sistema faz](#1-o-que-o-sistema-faz)
2. [Tecnologias](#2-tecnologias)
3. [Como rodar](#3-como-rodar)
4. [Arquitetura](#4-arquitetura)
5. [Estrutura de pastas](#5-estrutura-de-pastas)
6. [Banco de dados](#6-banco-de-dados)
7. [Perfis de usuário](#7-perfis-de-usuário)
8. [Fluxos do sistema](#8-fluxos-do-sistema)
9. [Backend em detalhes](#9-backend-em-detalhes)
10. [Referência da API](#10-referência-da-api)
11. [Frontend em detalhes](#11-frontend-em-detalhes)
12. [O caminho completo de uma ação](#12-o-caminho-completo-de-uma-ação)
13. [Segurança: o que já tem e o que falta](#13-segurança-o-que-já-tem-e-o-que-falta)
14. [Limitações conhecidas e próximos passos](#14-limitações-conhecidas-e-próximos-passos)
15. [Onde mexer para cada coisa](#15-onde-mexer-para-cada-coisa)

---

## 1. O que o sistema faz

O sistema acompanha o estágio supervisionado de um discente do começo ao fim. Ele resolve quatro problemas:

- **Vincular** um discente a um professor orientador (por convite do professor ou por pedido do discente).
- **Controlar os documentos** do estágio: quatro anexos que passam pelo aluno, pela empresa e pelo professor.
- **Contabilizar a carga horária** (meta de 170 horas) por meio de certificados que o professor aprova ou recusa.
- **Avisar as pessoas** quando algo depende delas, com notificações dentro do sistema.

Roda inteiro no computador local. Não depende de servidor externo nem de banco de dados instalado à parte.

## 2. Tecnologias

| Camada | Tecnologia | Para que serve |
|---|---|---|
| Interface | React 19 | Monta as telas em componentes |
| Navegação | React Router 8 | Troca de tela sem recarregar a página |
| Estilo | Tailwind CSS 4 | Estilização por classes utilitárias |
| Build do front | Vite 8 | Servidor de desenvolvimento e geração do build |
| Servidor | Node.js 24 + Express 5 | API REST e entrega do build do React |
| Banco de dados | SQLite (módulo `node:sqlite`) | Guarda tudo em um único arquivo local |
| Upload | Multer 2 | Recebe os arquivos enviados pelos formulários |
| Senhas | bcryptjs 3 | Hoje só é usado no seed; o login ainda não confere senha |

## 3. Como rodar

Requisito: **Node.js 24 ou mais novo** (o `node:sqlite` vem embutido nele).

Todos os comandos são na raiz do projeto.

| Comando | O que faz |
|---|---|
| `npm run setup` | Primeira vez: instala as dependências do `server` e do `client` e cria o banco com dados de teste |
| `npm start` | Gera o build do React e sobe o sistema em **http://localhost:3333** |
| `npm run build` | Só gera o build do React, em `client/dist/` |
| `npm run db:reset` | **Apaga todos os dados do banco** e recria os dados de teste |

### Modo de desenvolvimento

Para ver as alterações na hora, sem rodar o build, use dois terminais:

```bash
# terminal 1: API, reinicia sozinha quando um arquivo muda
npm run dev --prefix server

# terminal 2: front com atualização instantânea
npm run dev --prefix client
```

Nesse modo o sistema abre em **http://localhost:5173**, e o Vite repassa as chamadas `/api` para a porta 3333.

### Contas de teste

Criadas pelo seed. O acesso é só digitando a matrícula.

| Matrícula | Nome | Perfil | Situação inicial |
|---|---|---|---|
| `ADMIN01` | Márcio Antônio Teixeira | Coordenação | Ativa |
| `PROF01` | Ricardo Augusto Nogueira | Professor | Ativa, com 2 orientandos (Gabriel e Camila) |
| `PROF02` | Carlos Eduardo Lima | Professor | Aguardando aprovação da coordenação |
| `PROF03` | Mariana Costa Albuquerque | Professor | Ativa, com 2 orientandos (Beatriz e Thiago) |
| `PROF04` | Rafael Barbosa Menezes | Professor | Ativa, com 1 pedido de orientação (Larissa) |
| `2021001` | Gabriel Martins Silva | Discente | Estágio ativo, 85h; Termo aprovado e Plano aguardando o professor |
| `2021002` | Camila Ferreira Santos | Discente | Com convite de orientação pendente |
| `2022003` | Lucas Andrade Oliveira | Discente | Sem estágio e sem pedido |
| `2022004` | Beatriz Almeida Nascimento | Discente | Estágio ativo, 150h; Termo e Plano aprovados e Ficha de Horas aguardando o professor |
| `2023005` | Thiago Henrique Pacheco | Discente | Estágio ativo, 40h; Termo devolvido para correção |
| `2023006` | Larissa Monteiro Duarte | Discente | Sem estágio, com pedido de orientação aguardando o Rafael |

As contas dão pontos de partida diferentes para testar cada tela. Os professores e os discentes Gabriel e Beatriz já têm os dados dos formulários preenchidos (telefones, portaria, turma e turno; empresa, supervisor e período), então o botão de preencher o documento abre o formulário quase pronto.

Essa é a situação logo após o seed. Ela muda conforme o sistema é usado.

## 4. Arquitetura

```
                          NAVEGADOR
        ┌──────────────────────────────────────┐
        │               React                  │
        │  páginas → componentes → contextos   │
        │                  │                   │
        │           services/api.js            │
        └──────────────────┬───────────────────┘
                           │  HTTP  /api/...
                           │  cabeçalho X-Matricula
        ┌──────────────────▼───────────────────┐
        │         Express  (porta 3333)        │
        │                                      │
        │  1. middlewares   quem é? pode?      │
        │  2. routes        valida e executa   │
        │  3. services      consultas comuns   │
        └─────────┬────────────────────┬───────┘
                  │                    │
                  ▼                    ▼
          ┌──────────────┐     ┌───────────────┐
          │    SQLite    │     │  Disco local  │
          │  estagio.db  │     │   uploads/    │
          │   (dados)    │     │  (arquivos)   │
          └──────────────┘     └───────────────┘
```

Três ideias explicam quase todo o projeto:

1. **O front não guarda dados de negócio.** Ele pede à API, mostra o resultado e, depois de uma ação, usa a resposta ou busca de novo.
2. **Toda regra importante está no backend.** O front esconde botões por comodidade, mas quem decide se uma ação é permitida é o Express.
3. **O banco guarda informações; o disco guarda arquivos.** O SQLite tem só o *nome* de cada arquivo enviado. O arquivo em si fica em `server/uploads/`.

Em produção (`npm start`) existe um processo só: o Express responde à API e também entrega o build do React.

## 5. Estrutura de pastas

```
proj-noe-w1/
├── package.json                 comandos da raiz (setup, start, build, db:reset)
├── RELATORIO.md                 este arquivo
│
├── server/                      BACKEND
│   ├── package.json
│   ├── data/estagio.db          o banco (fora do git)
│   ├── uploads/                 arquivos enviados (fora do git)
│   ├── modelos/                 anexos em branco, regulamento e apólice, para download
│   │   └── preenchiveis/        os 4 anexos em .docx com marcadores {{campo}}, usados para gerar o documento pronto
│   ├── scripts/
│   │   └── preparar-modelos.ps1 gera os .docx marcados a partir dos .doc (usa o Word; só se o modelo mudar)
│   └── src/
│       ├── index.js             ponto de entrada: monta o Express
│       ├── erros.js             classe ErroApi
│       ├── db/
│       │   ├── index.js         abre o banco, cria tabelas, função transacao()
│       │   ├── schema.sql       definição das tabelas
│       │   └── seed.js          dados de teste e reset
│       ├── middlewares/
│       │   ├── autenticacao.js  identifica o usuário e confere o perfil
│       │   └── upload.js        configuração do Multer
│       ├── routes/
│       │   ├── auth.js          login
│       │   ├── usuarios.js      cadastro e ações da coordenação
│       │   ├── solicitacoes.js  pedidos de orientação
│       │   ├── estagios.js      vínculos de estágio e convites
│       │   ├── documentos.js    os 4 anexos
│       │   ├── certificados.js  certificados de horas
│       │   ├── modelos.js       download dos modelos
│       │   ├── formularios.js   formulário dos anexos, geração do .docx e "Meus dados"
│       │   └── notificacoes.js  sininho
│       └── services/
│           ├── estagios.js      consultas e permissão sobre um estágio
│           ├── formularios.js   campos de cada anexo, validação, gravação e montagem dos dados do documento
│           ├── docx.js          preenche um .docx trocando os marcadores
│           └── notificacoes.js  criação de notificações e seus links
│
├── client/                      FRONTEND
│   ├── package.json
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx             ponto de entrada do React
│       ├── App.jsx              mapa de rotas
│       ├── index.css            Tailwind + fonte
│       ├── services/api.js      único lugar que fala com o backend
│       ├── contexts/            estado global: sessão, avisos, notificações
│       ├── hooks/               useDados, useDestaque
│       ├── utils/               formatação de datas
│       ├── components/          peças reutilizáveis (modal, barra de horas...)
│       └── pages/
│           ├── Login.jsx
│           ├── Cadastro.jsx
│           ├── admin/           telas da coordenação
│           ├── professor/       telas do professor
│           └── aluno/           telas do discente
│
└── prototipo/                   primeira versão (HTML + db.json), só de referência
```

A pasta `prototipo/` **não faz parte do sistema atual**. É a versão anterior, mantida para consulta, junto com as telas usadas no Figma.

## 6. Banco de dados

O banco é o arquivo `server/data/estagio.db`. As tabelas estão definidas em [schema.sql](server/src/db/schema.sql) e são criadas automaticamente quando o servidor inicia, caso ainda não existam.

### Relacionamentos

```
                    ┌────────────┐
          ┌─────────┤  usuarios  ├──────────┐
          │         └─────┬──────┘          │
          │ aluno e       │ aluno e         │ destinatário
          │ professor     │ professor       │
          ▼               ▼                 ▼
   ┌──────────────┐  ┌──────────┐   ┌──────────────┐
   │ solicitacoes │  │ estagios │   │ notificacoes │
   └──────────────┘  └────┬─────┘   └──────────────┘
                          │ 1 para N
                 ┌────────┴────────┐
                 ▼                 ▼
          ┌────────────┐    ┌──────────────┐
          │ documentos │    │ certificados │
          └─────┬──────┘    └──────────────┘
                │ N para 1
                ▼
        ┌─────────────────┐
        │ tipos_documento │
        └─────────────────┘
```

### Tabelas

#### `usuarios` — todas as pessoas do sistema

| Coluna | Descrição |
|---|---|
| `id` | Identificador |
| `nome` | Nome completo |
| `matricula` | Única, sem diferenciar maiúsculas de minúsculas. É o que se digita no login |
| `email` | Único |
| `senha_hash` | Hash da senha. Vazio nas contas criadas pelo sistema, porque a senha ainda não foi implementada |
| `papel` | `admin`, `professor` ou `aluno` |
| `situacao` | `pendente`, `ativo` ou `recusado` |
| `criado_em` | Data de criação |

#### `estagios` — o vínculo entre um aluno e um professor

| Coluna | Descrição |
|---|---|
| `aluno_id` | O discente. É **único**: cada aluno tem no máximo um estágio |
| `professor_id` | O orientador |
| `empresa` | Empresa concedente |
| `modalidade` | Padrão: `Obrigatório` |
| `status` | `pendente` (convite ainda não aceito) ou `ativo` |
| `horas_cumpridas` | De 0 a 300. Só aumenta quando um certificado é aprovado |
| `horas_meta` | Padrão: 170 |

#### `tipos_documento` — os quatro anexos (dados fixos)

| id | Código | Título | Fase |
|---|---|---|---|
| `anexo1` | Anexo I | Termo de Compromisso de Estágio | Início do Estágio |
| `anexo2` | Anexo II | Plano de Atividades do Estágio | Início do Estágio |
| `anexo4` | Anexo IV | Ficha de Horas (Registro de Frequência) | Encerramento |
| `anexo3` | Anexo III | Relatório Final de Estágio | Encerramento |

A ordem de exibição é a da tabela: o Anexo IV vem antes do Anexo III.

#### `documentos` — a situação de cada anexo em cada estágio

Quando um estágio é criado, ele ganha quatro linhas aqui, uma por tipo.

| Coluna | Descrição |
|---|---|
| `estagio_id`, `tipo_id` | De qual estágio e de qual anexo. O par é único |
| `status` | `pendente`, `aguardando_empresa`, `aguardando_professor`, `devolvido` ou `aprovado` |
| `arquivo_aluno` | Nome do arquivo enviado pelo aluno |
| `arquivo_professor` | Nome do arquivo final, após a aprovação |
| `observacao` | Motivo da devolução. O banco exige que esteja preenchido se o status for `devolvido` |

#### `certificados` — comprovantes de horas

| Coluna | Descrição |
|---|---|
| `estagio_id` | A qual estágio pertence |
| `titulo`, `descricao` | Nome e informações do certificado |
| `horas` | Horas declaradas, de 1 a 300 |
| `arquivo` | Nome do arquivo anexado |
| `status` | `pendente`, `aprovado` ou `recusado` |
| `observacao` | Motivo da recusa (obrigatório se recusado) |
| `enviado_em`, `avaliado_em` | Datas de envio e de avaliação |

#### `solicitacoes` — pedidos de orientação feitos pelo discente

| Coluna | Descrição |
|---|---|
| `aluno_id`, `professor_id` | Quem pediu e para quem |
| `empresa` | Onde o aluno vai estagiar |
| `status` | `pendente`, `aceita`, `recusada` ou `cancelada` |
| `motivo` | Motivo da recusa (obrigatório se recusada) |

Um índice único parcial garante que o aluno tenha **no máximo um pedido pendente por vez**.

#### `notificacoes`

| Coluna | Descrição |
|---|---|
| `usuario_id` | Quem recebe |
| `tipo` | `info`, `convite`, `aceite`, `envio`, `aprovacao`, `devolucao`, `horas` ou `conclusao`. Define o ícone |
| `texto` | A mensagem |
| `link` | Rota do front para onde o clique leva |
| `lida` | 0 ou 1 |

#### `perfis`

Dados que o aluno e o professor preenchem uma vez e o sistema reaproveita (aluno: curso, endereço, telefones; professor: dois telefones, portaria, turma e turno). Uma linha por usuário.

| Coluna | Descrição |
|---|---|
| `usuario_id` | Dono (chave primária) |
| `dados` | JSON com os campos |

#### `estagio_dados`

Respostas dos formulários que geram os anexos. Uma linha por estágio e escopo.

| Coluna | Descrição |
|---|---|
| `estagio_id`, `escopo` | Chave primária. Escopos: `estagio` (período e carga horária, usados em vários anexos), `empresa` (concedente e supervisor) e `anexo2`, `anexo3`, `anexo4` (o que só aquele documento usa) |
| `dados` | JSON com os campos |

#### `sessoes`

Já existe no schema, mas **ainda não é usada**. Foi preparada para o login com senha e cookie.

## 7. Perfis de usuário

| Ação | Discente | Professor | Coordenação |
|---|:---:|:---:|:---:|
| Criar a própria conta | ✅ | ✅ (fica pendente) | ❌ |
| Pedir orientação a um professor | ✅ | | |
| Responder pedidos de orientação | | ✅ | |
| Vincular um orientando pela matrícula | | ✅ | |
| Aceitar um convite de orientação | ✅ | | |
| Enviar documentos | ✅ | | |
| Aprovar ou devolver documentos | | ✅ | |
| Enviar certificados de horas | ✅ | | |
| Aprovar ou recusar certificados | | ✅ | |
| Aprovar ou recusar cadastro de professor | | | ✅ |
| Criar conta de professor ou de coordenador | | | ✅ |
| Receber notificações | ✅ | ✅ | ✅ |

Além do perfil, existe a regra de **posse**: um professor só enxerga e altera os estágios dos *seus* orientandos, e um aluno só o *seu* estágio. A coordenação não acessa os estágios.

## 8. Fluxos do sistema

### 8.1. Criação de conta

```
DISCENTE
  "Criar conta de discente" → nome, matrícula, e-mail
         │
         ▼
  conta ATIVA → entra automaticamente → tela "Escolha seu orientador"


PROFESSOR, por conta própria
  "Solicitar cadastro de orientador" → nome, matrícula SIAPE, e-mail
         │
         ▼
  conta PENDENTE → coordenação é notificada
         │
         ├── coordenação aprova  → ATIVA    → pode entrar
         └── coordenação recusa  → RECUSADA → não entra


PROFESSOR ou COORDENADOR, criado pela coordenação
  "+ Criar conta" → tipo, nome, matrícula, e-mail
         │
         ▼
  conta ATIVA → já pode entrar
```

Validações em todos os casos: nome e sobrenome, matrícula de 4 a 20 letras ou números, e-mail terminando em `unifesspa.edu.br`, e matrícula e e-mail que ainda não existam.

### 8.2. Vínculo entre discente e orientador

Há dois caminhos para chegar ao mesmo resultado.

```
CAMINHO A: o discente pede

  discente escolhe o professor e informa a empresa
         │
         ▼
  pedido PENDENTE ──── discente cancela ───▶ CANCELADO
         │
         │  professor é notificado e responde
         │
         ├── recusa (com motivo) ──▶ RECUSADO
         │                           discente vê o motivo e pode pedir de novo
         │
         └── aceita ──▶ estágio criado já ATIVO
                        4 documentos criados como "pendente"


CAMINHO B: o professor convida

  professor digita a matrícula do aluno e a empresa
         │
         ▼
  estágio criado como PENDENTE, com os 4 documentos
  (se o aluno tinha um pedido em aberto, o pedido é cancelado)
         │
         │  aluno é notificado
         ▼
  aluno clica em "Aceitar orientação" ──▶ estágio ATIVO
                                          professor é notificado
```

No caminho A não existe etapa de aceite do aluno, porque foi ele quem pediu.

### 8.3. Ciclo de vida de um documento

Cada um dos quatro anexos passa por este fluxo de forma independente:

```
                    ┌──────────┐
                    │ pendente │  nada foi enviado
                    └────┬─────┘
                         │ aluno envia o arquivo
              ┌──────────┴───────────┐
              │                      │
     sem marcar "já assinado    marcando "já assinado
         pela empresa"               pela empresa"
              │                      │
              ▼                      │
   ┌────────────────────┐            │
   │ aguardando_empresa │            │
   └─────────┬──────────┘            │
             │ aluno reenvia         │
             │ marcando a opção      │
             ▼                       ▼
         ┌──────────────────────────────┐
         │     aguardando_professor     │ ◀────────────┐
         └──────┬────────────────┬──────┘              │
                │                │                     │
         professor          professor devolve          │
          aprova              (com motivo)             │
                │                │                     │
                ▼                ▼                     │
          ┌──────────┐     ┌───────────┐               │
          │ aprovado │     │ devolvido │ ──────────────┘
          └──────────┘     └───────────┘   aluno envia um
            estado final                   arquivo corrigido
```

Regras:

- O professor **só pode aprovar ou devolver** quando o status é `aguardando_professor`.
- Um documento devolvido **exige um arquivo novo** para ser reenviado.
- Para aprovar, o professor **precisa anexar o documento assinado por ele**. A API recusa a aprovação sem arquivo ou com um arquivo idêntico ao que o aluno enviou. O sistema não lê o documento para conferir se a assinatura está lá.
- Um documento aprovado não pode mais ser alterado.
- Quando os quatro estão aprovados, o aluno recebe a notificação de checklist concluído.

A assinatura da empresa é **declarada pelo aluno** (a caixa "Já assinado pela empresa"). A empresa não acessa o sistema.

### 8.3.1. Preencher o documento pelo sistema

Em vez de abrir o Word, o aluno clica em **Preencher e baixar pronto (.docx)** no anexo. O formulário junta dados de três donos:

| Dono | O que preenche | De onde vem |
|---|---|---|
| Aluno | Curso, endereço, telefones, período, carga horária e o conteúdo do documento (plano, relatório, dias da ficha de horas) | Formulário do aluno. Nome, matrícula e e-mail vêm do cadastro |
| Professor | Telefones, portaria, e turma e turno da disciplina de Estágio (código e turno da turma que ele leciona, que saem no cabeçalho da Ficha de Horas; não são do supervisor) | Formulário "Meus dados", na tela de orientandos, preenchido uma vez e reaproveitado em todos os orientandos. Nome e e-mail vêm do cadastro. No Termo, se ele não cadastrar telefones, saem os da instituição |
| Empresa | Concedente, representante, supervisor, remuneração e apólice | Segundo formulário, **opcional** |

Ao fim do formulário do aluno, o sistema pergunta **"Você tem os dados da empresa?"**. Se sim, abre o formulário da empresa; se não, baixa direto o documento com a parte da empresa em branco (só o nome da empresa sai, porque já vem do vínculo). O Relatório Final (Anexo III) não tem dados de empresa e não faz a pergunta. A Ficha de Horas (Anexo IV) também não faz: o nome do supervisor, que assina cada linha, é pedido direto no formulário do aluno, e vem pronto se já foi informado no Termo ou no Plano.

Os dados ficam salvos: preencher o período ou a empresa em um anexo já deixa pronto nos outros, e dá para voltar e gerar de novo. O documento baixado ainda precisa ser impresso, assinado e enviado pelo fluxo normal (8.3). O sistema não envia o documento sozinho.

Detalhes que o documento trata sozinho: só a carga semanal escolhida é marcada no Termo; a apólice institucional (nº 105) entra na cláusula 6 quando o estágio não é remunerado; os objetivos específicos do Plano são numerados; o total da Ficha de Horas é somado a partir dos horários.

### 8.4. Certificados e carga horária

```
  aluno clica em "+ Enviar certificado"
  (nome, horas, informações e arquivo, tudo obrigatório)
                │
                ▼
         ┌────────────┐
         │  pendente  │   professor é notificado
         └─────┬──────┘   as horas NÃO contam ainda
               │
        professor avalia
               │
        ┌──────┴────────────┐
        ▼                   ▼
  ┌──────────┐        ┌──────────┐
  │ aprovado │        │ recusado │
  └────┬─────┘        └────┬─────┘
       │                   │
  soma as horas       não soma nada
  ao estágio          aluno vê o motivo
  aluno é avisado     e pode enviar outro
```

- Não existe forma de editar as horas diretamente. O único caminho é um certificado aprovado.
- Um certificado só pode ser avaliado uma vez, então as horas não são somadas em dobro.
- O total é limitado a 300 horas.
- Quando o total alcança a meta, o aluno recebe uma notificação extra.

### 8.5. Notificações

| Acontecimento | Quem recebe |
|---|---|
| Professor se cadastra por conta própria | Todos os coordenadores ativos |
| Discente pede orientação | O professor escolhido |
| Professor aceita ou recusa o pedido | O discente |
| Professor convida um aluno | O discente |
| Aluno aceita o convite | O professor |
| Aluno envia um documento | O professor |
| Professor aprova ou devolve um documento | O aluno |
| Os 4 documentos ficam aprovados | O aluno |
| Aluno envia um certificado | O professor |
| Professor aprova ou recusa um certificado | O aluno |
| Carga horária atinge a meta | O aluno |

## 9. Backend em detalhes

### 9.1. Inicialização

[server/src/index.js](server/src/index.js) faz, nesta ordem:

1. Cria o app Express e habilita leitura de JSON.
2. Pendura os arquivos de rotas debaixo de `/api`.
3. Responde 404 em JSON para qualquer `/api/...` que não exista.
4. Se `client/dist` existir, serve os arquivos do React. Endereços sem extensão (como `/aluno/estagio`) recebem o `index.html`, para o React Router resolver a tela. É isso que faz o F5 funcionar em qualquer página.
5. Registra o tratamento de erros.
6. Escuta em `127.0.0.1:3333`, ou seja, **só aceita conexões do próprio computador**.

Variáveis de ambiente opcionais: `PORT` (porta), `DB_PATH` (caminho do banco) e `UPLOADS_DIR` (pasta dos arquivos).

### 9.2. O caminho de uma requisição

Uma rota típica é declarada assim:

```js
router.post('/:id/certificados/:certificado/aprovar', professor, (req, res) => { ... });
```

O `professor` é uma lista com dois middlewares, executados antes da rota:

1. **`autenticar`** lê o cabeçalho `X-Matricula`, procura o usuário no banco e o coloca em `req.usuario`. Se não achar, ou se a conta não estiver ativa, responde 401.
2. **`exigirPapel('professor')`** confere o perfil. Se for outro, responde 403.

Só então a rota roda. Dentro dela, `estagioDoUsuario()` faz a checagem de posse: confere se aquele estágio pertence a quem está pedindo.

### 9.3. Transações

Muitas ações alteram mais de uma tabela. Aprovar um certificado, por exemplo, muda o certificado, soma as horas no estágio e cria uma notificação. Essas operações ficam dentro de `transacao()`, definida em [db/index.js](server/src/db/index.js): **ou tudo é gravado, ou nada é**. Se algo falhar no meio, o banco volta ao estado anterior.

### 9.4. Tratamento de erros

As rotas não montam respostas de erro na mão. Elas lançam um `ErroApi`:

```js
throw new ErroApi(400, 'Informe o motivo da recusa.', 'motivo');
```

O tratador no fim do `index.js` converte isso em:

```json
{ "erro": "Informe o motivo da recusa.", "campo": "motivo" }
```

O `campo` permite ao front destacar o input com problema. Se a requisição trazia um arquivo e falhou, o mesmo tratador apaga o arquivo do disco.

### 9.5. Uploads

Configurados em [middlewares/upload.js](server/src/middlewares/upload.js):

- Um arquivo por requisição, de até **10 MB**.
- Extensões aceitas: `.pdf`, `.doc`, `.docx`, `.png`, `.jpg`, `.jpeg`.
- O arquivo é salvo com um **nome aleatório** (UUID), nunca com o nome original.
- A pasta não é pública. Para baixar um arquivo, é preciso passar por uma rota que confere se você é o aluno ou o professor daquele estágio.

## 10. Referência da API

Todas as rotas começam com `/api`. Com exceção do login e do cadastro público, todas exigem o cabeçalho `X-Matricula`.

### Acesso e contas

| Método | Rota | Quem | Corpo | O que faz |
|---|---|---|---|---|
| POST | `/login` | público | `{ matricula }` | Devolve os dados do usuário |
| GET | `/eu` | logado | | Devolve o usuário atual |
| POST | `/usuarios` | público | `{ papel, nome, matricula, email }` | Cadastro de `aluno` ou `professor` |

### Coordenação

| Método | Rota | Corpo | O que faz |
|---|---|---|---|
| GET | `/admin/orientadores?situacao=` | | Lista professores por situação |
| POST | `/admin/orientadores/:id/aprovar` | | Ativa um professor pendente |
| POST | `/admin/orientadores/:id/recusar` | | Recusa um professor pendente |
| GET | `/admin/coordenadores` | | Lista os coordenadores |
| POST | `/admin/usuarios` | `{ papel, nome, matricula, email }` | Cria `professor` ou `admin` |

### Pedidos de orientação

| Método | Rota | Quem | Corpo | O que faz |
|---|---|---|---|---|
| GET | `/orientadores` | aluno | | Professores ativos, para escolher |
| GET | `/solicitacoes` | aluno ou professor | | Aluno: seu último pedido. Professor: pedidos pendentes para ele |
| POST | `/solicitacoes` | aluno | `{ professorId, empresa }` | Faz um pedido |
| POST | `/solicitacoes/:id/cancelar` | aluno | | Cancela o próprio pedido |
| POST | `/solicitacoes/:id/aceitar` | professor | | Aceita e cria o estágio |
| POST | `/solicitacoes/:id/recusar` | professor | `{ motivo }` | Recusa |

### Estágios

| Método | Rota | Quem | Corpo | O que faz |
|---|---|---|---|---|
| GET | `/estagios` | aluno ou professor | | Aluno: o seu estágio. Professor: os dos orientandos |
| GET | `/estagios/:id` | aluno ou professor do estágio | | Um estágio, com documentos e certificados |
| POST | `/estagios` | professor | `{ alunoMatricula, empresa }` | Convida um orientando |
| POST | `/estagios/:id/aceitar` | aluno | | Aceita o convite |

### Documentos

`:tipo` é `anexo1`, `anexo2`, `anexo3` ou `anexo4`.

| Método | Rota | Quem | Corpo | O que faz |
|---|---|---|---|---|
| POST | `/estagios/:id/documentos/:tipo/enviar` | aluno | `multipart`: `arquivo`, `empresaAssinou` | Envia ou reenvia |
| POST | `/estagios/:id/documentos/:tipo/aprovar` | professor | `multipart`: `arquivo` (obrigatório, assinado) | Aprova |
| POST | `/estagios/:id/documentos/:tipo/devolver` | professor | `{ motivo }` | Devolve para correção |
| GET | `/estagios/:id/documentos/:tipo/arquivo/:quem` | aluno ou professor do estágio | | Baixa o arquivo. `:quem` é `aluno` ou `professor` |

### Certificados

| Método | Rota | Quem | Corpo | O que faz |
|---|---|---|---|---|
| POST | `/estagios/:id/certificados` | aluno | `multipart`: `arquivo`, `titulo`, `horas`, `descricao` | Envia um certificado |
| POST | `/estagios/:id/certificados/:certificado/aprovar` | professor | | Aprova e soma as horas |
| POST | `/estagios/:id/certificados/:certificado/recusar` | professor | `{ motivo }` | Recusa |
| GET | `/estagios/:id/certificados/:certificado/arquivo` | aluno ou professor do estágio | | Baixa o arquivo |

### Formulários dos anexos e "Meus dados"

| Método | Rota | Quem | Corpo | O que faz |
|---|---|---|---|---|
| GET | `/estagios/:id/formularios/:tipo` | aluno | | Campos do formulário, valores já salvos e dados do orientador |
| PUT | `/estagios/:id/formularios/:tipo` | aluno | `{ valores, comEmpresa }` | Salva um rascunho |
| POST | `/estagios/:id/formularios/:tipo/gerar` | aluno | `{ valores, comEmpresa }` | Salva e devolve o `.docx` preenchido |
| GET | `/perfil` | aluno ou professor | | Campos e valores do perfil de quem está logado |
| PUT | `/perfil` | aluno ou professor | `{ valores }` | Salva o perfil |

`valores` é um objeto com chaves `escopo.campo` (ex.: `empresa.cnpj`). Com `comEmpresa: false`, os campos da empresa são ignorados. Erros de validação voltam com `campo` apontando a chave.

### Modelos

| Método | Rota | Quem | O que faz |
|---|---|---|---|
| GET | `/modelos/:id` | logado | Baixa um modelo. `:id` é `anexo1`, `anexo2`, `anexo3`, `anexo4`, `regulamento` ou `apolice` |

### Notificações

| Método | Rota | O que faz |
|---|---|---|
| GET | `/notificacoes` | Notificações do usuário logado, da mais nova para a mais antiga |
| POST | `/notificacoes/:id/lida` | Marca uma como lida |
| POST | `/notificacoes/lidas` | Marca todas como lidas |

### Códigos de resposta

| Código | Significado |
|---|---|
| 200 / 201 / 204 | Deu certo (ok / criado / sem conteúdo) |
| 400 | Dado inválido ou faltando |
| 401 | Não está logado, ou a conta não está ativa |
| 403 | Está logado, mas não pode fazer isso |
| 404 | Não existe |
| 409 | Conflito com o estado atual (já aprovado, já vinculado, matrícula repetida...) |
| 500 | Erro interno |

## 11. Frontend em detalhes

### 11.1. Telas

O mapa está em [client/src/App.jsx](client/src/App.jsx).

| Endereço | Perfil | Arquivo | O que tem |
|---|---|---|---|
| `/login` | público | [Login.jsx](client/src/pages/Login.jsx) | Campo de matrícula e links de cadastro |
| `/cadastro` | público | [Cadastro.jsx](client/src/pages/Cadastro.jsx) | Cadastro de discente ou de orientador |
| `/aluno/estagio` | discente | [MeuEstagio.jsx](client/src/pages/aluno/MeuEstagio.jsx) | Depende da situação: pedir orientador, aceitar convite ou checklist com certificados |
| `/professor/orientandos` | professor | [Orientandos.jsx](client/src/pages/professor/Orientandos.jsx) | Pedidos recebidos, formulário de vínculo, tabela de orientandos e [MeusDados.jsx](client/src/pages/professor/MeusDados.jsx) (telefones, portaria, turma e turno) |
| `/professor/estagios/:id` | professor | [Revisao.jsx](client/src/pages/professor/Revisao.jsx) | Certificados e documentos de um orientando, para avaliar |
| `/admin/orientadores` | coordenação | [Orientadores.jsx](client/src/pages/admin/Orientadores.jsx) | Aprovação de professores, criação de contas, lista de coordenadores |

`RotaProtegida` envolve as telas internas: quem não está logado vai para o login, e quem tenta abrir a tela de outro perfil vai para a própria tela inicial.

### 11.2. Estado global (contextos)

São três, em [client/src/contexts/](client/src/contexts/):

- **`SessaoContext`** guarda quem está logado e oferece `entrar()` e `sair()`. A matrícula fica no `localStorage`, por isso o login sobrevive ao F5.
- **`AvisosContext`** oferece a função `avisar()`, que mostra as caixinhas no canto da tela (sucesso, erro ou notificação). Elas somem sozinhas após 6 segundos.
- **`NotificacoesContext`** consulta `/api/notificacoes` **a cada 10 segundos** (e quando você volta para a aba), alimenta o sininho e mantém um número chamado `versao`, que aumenta sempre que chega uma notificação nova.

### 11.3. Como as telas se atualizam sozinhas

As páginas buscam dados com o hook `useDados`, passando `versao` como dependência:

```js
const { dados, erro } = useDados(api.estagios.listar, [versao]);
```

Daí sai o efeito de "tempo real":

```
professor aprova um certificado
        │
        ▼
backend grava e cria uma notificação para o aluno
        │
        ▼  (em até 10 segundos)
navegador do aluno consulta /notificacoes e vê que há uma nova
        │
        ▼
versao aumenta
        │
        ▼
useDados roda de novo → a barra de horas sobe sem dar F5
```

### 11.4. Comunicação com a API

Nenhum componente chama `fetch` diretamente. Tudo passa por [services/api.js](client/src/services/api.js), que:

- adiciona o cabeçalho `X-Matricula`;
- converte objetos em JSON ou monta o `FormData` quando há arquivo;
- transforma respostas de erro em exceções com `status`, mensagem e `campo`;
- expõe as chamadas agrupadas por assunto: `api.estagios`, `api.documentos`, `api.certificados`, `api.solicitacoes`, `api.admin`...

### 11.5. Componentes reutilizáveis

| Componente | Função |
|---|---|
| `Layout` | Cabeçalho, sininho, nome do usuário, botão de sair e rodapé |
| `Sininho` | Contador de não lidas e lista de notificações |
| `Modal` | Janela de diálogo, sobre o `<dialog>` nativo do navegador |
| `BarraHoras` | Barra de progresso da carga horária |
| `CartaoCertificado` | Um certificado, usado nas telas do aluno e do professor |
| `SeletorArquivo` | Botão de escolher arquivo |
| `LinkArquivo` | Abre PDF e imagem em outra aba e baixa Word |
| `FormularioDocumento` | Janela em dois passos que preenche um anexo (aluno e, se houver, empresa) e baixa o `.docx` |
| `CampoFormulario` | Um campo de formulário de qualquer tipo (texto, data, lista editável...), montado pela descrição vinda da API |
| `RotaProtegida` | Barra o acesso por perfil |

### 11.6. Links das notificações

Uma notificação pode apontar para um item específico, como `/professor/estagios/1#doc-anexo2` ou `/aluno/estagio#doc-cert-3`. O hook `useDestaque` lê o trecho depois do `#`, rola a página até o item e o destaca por alguns segundos.

## 12. O caminho completo de uma ação

Para juntar tudo, este é o trajeto de **o professor aprovar um certificado de 20 horas**:

1. O professor clica em **Aprovar +20h** em `pages/professor/Certificados.jsx`.
2. O componente chama `api.certificados.aprovar(estagioId, certificadoId)`.
3. `services/api.js` faz `POST /api/estagios/1/certificados/5/aprovar` com o cabeçalho `X-Matricula: PROF01`.
4. No servidor, `autenticar` identifica o usuário e `exigirPapel('professor')` confere o perfil.
5. A rota em `routes/certificados.js` abre uma **transação** e:
   1. confere se o estágio é de um orientando desse professor;
   2. confere se o certificado ainda está `pendente`;
   3. muda o certificado para `aprovado`;
   4. soma 20 em `horas_cumpridas`;
   5. cria a notificação para o aluno, com link para o certificado.
6. A transação é confirmada e a API responde com o estágio inteiro, já atualizado.
7. O front coloca essa resposta na tela: o cartão fica verde, a barra de horas sobe e aparece o aviso "Certificado aprovado (+20h)".
8. Em até 10 segundos, o navegador do aluno encontra a notificação nova e atualiza a tela dele.

## 13. Segurança: o que já tem e o que falta

### Já implementado

- Permissão por perfil e por posse, conferida no backend.
- Consultas ao banco com parâmetros (`?`), o que protege contra SQL injection.
- Validação dos dados no servidor, além da validação no formulário.
- Restrições no próprio banco (`CHECK`, `UNIQUE`, chaves estrangeiras).
- Uploads com limite de tamanho, lista de extensões permitidas e nome aleatório.
- Arquivos acessíveis só pelo aluno e pelo professor do estágio.
- Servidor escutando apenas em `127.0.0.1`.

### Ainda não implementado

- **O login não confere senha.** Basta digitar a matrícula de alguém para entrar como essa pessoa. Digitando `ADMIN01`, entra-se como coordenação, com poder de criar outros coordenadores.
- **A API confia no cabeçalho `X-Matricula`**, que qualquer cliente HTTP pode preencher com o valor que quiser.

> **O sistema, como está, é adequado para uso local, estudo e apresentação. Não deve ser colocado na internet ou em uma rede compartilhada antes de ter login com senha e sessão no servidor.**

## 14. Limitações conhecidas e próximos passos

Em ordem de importância:

1. **Login com senha e sessão por cookie.** A tabela `sessoes` e o bcrypt já estão no projeto. As mudanças se concentram em `routes/auth.js`, `middlewares/autenticacao.js`, `routes/usuarios.js`, `services/api.js` e nas telas de login, cadastro e criação de conta. As contas já criadas sem senha vão precisar definir uma.
2. **O aluno não pode recusar um convite** de orientação, só aceitar. Se o professor digitar a matrícula errada, o aluno fica preso ao convite.
3. **A coordenação não edita, desativa nem exclui contas**, e não existe troca de orientador.
4. **Arquivos substituídos continuam no disco.** Ao reenviar um documento com arquivo novo, o antigo não é apagado. O `db:reset` também não limpa a pasta `uploads/`.
5. **Não há ordem obrigatória entre os anexos.** É possível enviar o Relatório Final antes do Termo de Compromisso.
6. **A conclusão do checklist não olha as horas.** O aviso de "checklist concluído" depende só dos quatro documentos, mesmo que faltem horas.
7. **O professor não corrige as horas de um certificado.** Se o aluno declarou um número errado, o caminho é recusar e pedir o reenvio.
8. **Não há testes automatizados dentro do repositório.**
9. **O projeto está dentro do OneDrive.** A sincronização pode disputar o arquivo do SQLite enquanto o sistema roda. Vale pausar o OneDrive durante o uso ou mover o projeto para fora dele.
10. **Não há backup automático.** Os dados são `server/data/` mais `server/uploads/`, e os dois estão fora do git. Para fazer backup, pare o servidor e copie as duas pastas.

## 15. Onde mexer para cada coisa

| Quero... | Arquivo |
|---|---|
| Mudar a meta de 170 horas | `horas_meta` em [schema.sql](server/src/db/schema.sql) (vale para bancos novos; estágios existentes guardam o próprio valor) e o texto fixo em [Orientandos.jsx](client/src/pages/professor/Orientandos.jsx) |
| Adicionar ou renomear um anexo | `tipos_documento` em [schema.sql](server/src/db/schema.sql), além dos textos que citam "4 documentos" |
| Mudar os tipos de arquivo aceitos ou o limite de 10 MB | [upload.js](server/src/middlewares/upload.js) e o `accept` em [SeletorArquivo.jsx](client/src/components/SeletorArquivo.jsx) |
| Mudar o domínio de e-mail aceito | `validarConta` em [usuarios.js](server/src/routes/usuarios.js) |
| Mudar o texto de uma notificação | A rota correspondente em [server/src/routes/](server/src/routes/) |
| Mudar de quanto em quanto tempo busca notificações | `INTERVALO` em [NotificacoesContext.jsx](client/src/contexts/NotificacoesContext.jsx) |
| Criar uma tela nova | Um arquivo em [client/src/pages/](client/src/pages/) e uma rota em [App.jsx](client/src/App.jsx) |
| Criar um endpoint novo | Um arquivo ou rota em [server/src/routes/](server/src/routes/) e a chamada em [api.js](client/src/services/api.js) |
| Mudar o estilo dos botões e campos | [estilos.js](client/src/components/estilos.js) |
| Mudar os dados de teste | [seed.js](server/src/db/seed.js) |
| Adicionar ou mudar um campo de um formulário de anexo | `CAMPOS` e `FORMULARIOS` em [formularios.js](server/src/services/formularios.js) (a tela se monta sozinha a partir disso), `tagsDoDocumento` no mesmo arquivo e o marcador no modelo |
| Trocar a versão de um modelo de anexo | Coloque o `.doc` novo em `server/modelos`, rode [preparar-modelos.ps1](server/scripts/preparar-modelos.ps1) (precisa do Word) e confira se os campos ainda batem |
