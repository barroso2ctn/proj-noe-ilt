# Pessoa 2: demonstração, limitações e próximos passos

**Tempo:** cerca de 6 minutos (se precisar encurtar, pule a devolução do documento na parte 3).
**Seu papel:** mostrar o sistema funcionando e ser honesto sobre o que ainda falta. A Pessoa 1 já explicou o problema e a arquitetura.

As partes em citação (`>`) são a fala sugerida. Fale com as suas palavras, o texto serve de guia.

---

## Preparação (faça antes de começar)

1. Rode `npm start` e confirme que abre em **http://localhost:3333**.
2. Abra **três janelas, uma para cada perfil**. O sistema guarda o login no navegador, e abas (ou janelas anônimas) do mesmo navegador **compartilham o login**: se você entrar como professor em uma, a outra vira professor também. Por isso use **navegadores ou perfis diferentes**, por exemplo Chrome, Edge e uma janela anônima do Chrome (a anônima só conta como separada da janela normal, não de outra anônima):
   - Janela **Aluno**: ainda sem login, na tela inicial.
   - Janela **Professor**: entre com `PROF01` (Ricardo Augusto Nogueira).
   - Janela **Coordenação**: entre com `ADMIN01` (Márcio Antônio Teixeira).
3. Deixe dois PDFs prontos no computador, **com conteúdo diferente**: `anexo.pdf` e `anexo-assinado.pdf`. O segundo simula o documento assinado pelo professor. Se forem idênticos, o sistema recusa de propósito.
4. Escolha os dados do aluno novo e confira que **ainda não existem**: por exemplo, nome *Isabela Moura Rezende*, matrícula *2024010*, e-mail *isabela.rezende@unifesspa.edu.br* (precisa terminar em `@unifesspa.edu.br`).
5. Se quiser o sistema limpo, com os dados de teste: `npm run db:reset`. **Atenção: isso apaga tudo o que está no banco.**
6. Conheça as contas de teste (senha não é pedida, só a matrícula). Para improvisar numa pergunta, vale saber o que cada uma mostra:

| Matrícula | Quem | O que mostra |
|---|---|---|
| `PROF01` | Ricardo Augusto Nogueira | Orientador com 2 alunos; tem o "Meus dados" preenchido. Use este na demonstração |
| `PROF03` | Mariana Costa Albuquerque | Orientadora com a Beatriz (Ficha de Horas esperando assinatura) e o Thiago (Termo devolvido) |
| `PROF04` | Rafael Barbosa Menezes | Tem um pedido de orientação da Larissa para aceitar |
| `2021001` | Gabriel Martins Silva | Estágio andando, com os dados da empresa já preenchidos |
| `2022004` | Beatriz Almeida Nascimento | Estágio quase no fim, pronta para mostrar a Ficha de Horas |
| `2023005` | Thiago Henrique Pacheco | Documento devolvido, com o motivo visível |
| `2023006` | Larissa Monteiro Duarte | Sem estágio, pedido de orientação pendente |
| `PROF02` | Carlos Eduardo Lima | Aguardando a aprovação da coordenação |

**Se algo demorar:** as notificações chegam em até 10 segundos. Enquanto espera, fale. Se não aparecer, aperte **F5** na janela.

---

## 1. Passando a palavra e conta nova (1 min)

**Janela:** Aluno.

> Obrigado. Vou mostrar o caminho completo de um aluno.
>
> Aqui é a tela de entrada. Não tem senha ainda, o acesso é pela **matrícula**. Eu não tenho conta, então clico em **Criar conta de discente**.

**Faça:** preencha nome, matrícula e e-mail, e clique em **Cadastrar orientando**.

> A conta do aluno é liberada na hora e ele já entra. Agora ele precisa de um orientador: escolho o professor e informo a empresa onde vou estagiar.

**Faça:** escolha o professor **Ricardo Augusto Nogueira** (a lista mostra os orientadores ativos), digite a empresa (ex.: *Nexus Software*) e clique em **Pedir orientação**.

## 2. O professor responde (30 s)

**Janela:** Professor.

> Do lado do professor, o sininho já avisa. Em **Meus Orientandos** aparece o pedido, com o nome do aluno e a empresa. O professor Ricardo aceita.

**Faça:** clique em **Aceitar**. O aluno entra na tabela.

> Pronto: o aluno agora tem um estágio e o checklist dele foi liberado.

## 3. Documentos, formulário e assinatura (2 min 30 s)

**Janela:** Aluno (recarregue com F5 se preciso).

> No checklist o aluno vê os quatro documentos, e no alto estão o regulamento e a apólice do seguro. Em vez de abrir o Word e digitar tudo, o aluno clica em **Preencher e baixar pronto**.

**Faça:** no **Anexo IV (Ficha de Horas)**, clique em **Preencher e baixar pronto (.docx)**. Informe o **supervisor responsável** (ex.: *Juliana Prado Siqueira*), adicione um dia com horário e descrição e clique em **Gerar e baixar**.

> O sistema já sabe o nome do aluno, a matrícula, a empresa e o nome do professor. A turma e o turno do cabeçalho vêm do professor, que preencheu uma vez em **Meus dados**. Nos documentos que pedem dados da empresa, o formulário pergunta se o aluno tem esses dados: se não tem, o documento sai com essa parte em branco.

**Faça:** abra o .docx baixado e mostre o cabeçalho e a linha do dia. Se o professor ainda não tiver cadastrado turma e turno, o formulário avisa e os dois campos saem em branco.

> O documento ainda precisa ser impresso e assinado. O formulário poupa a digitação, não a assinatura. Agora vou seguir com o **Anexo II**.

**Faça:** no **Anexo II**, escolha `anexo.pdf`, marque **Já assinado pela empresa** e clique em **Enviar para professor**.

**Janela:** Professor.

> O professor recebe o aviso e abre o orientando. Ele pode **devolver** o documento com um motivo, e o aluno vê o motivo e corrige.

**Faça (opcional, se houver tempo):** clique em **Devolver p/ correção**, escreva um motivo e confirme. Na janela do Aluno, mostre o motivo e reenvie o arquivo.

> Agora o ponto que eu quero destacar. Para aprovar, o professor **precisa anexar o documento assinado por ele**. Repare que o botão **Aprovar e assinar** está travado.

**Faça:** mostre o botão desabilitado, anexe `anexo-assinado.pdf` e clique em **Aprovar e assinar**.

> E se ele tentar anexar o mesmo arquivo que o aluno mandou, o servidor recusa. O sistema não lê o PDF para achar a assinatura, mas garante que veio uma versão diferente.

## 4. Horas por certificado (1 min)

**Janela:** Aluno.

> Para as horas, o aluno não digita um número. Ele **envia um certificado**: nome, quantidade de horas, informações sobre ele e o arquivo.

**Faça:** clique em **+ Enviar certificado**, preencha (ex.: *Curso de React*, 20 horas, uma descrição curta) e envie.

> Repare: as horas ficam como "aguardando aprovação", e **a barra ainda não mudou**.

**Janela:** Professor.

> O professor avalia. Pode recusar, com motivo, ou aprovar.

**Faça:** clique em **Aprovar**. Volte à janela do Aluno e mostre a barra de horas subindo.

## 5. Coordenação (30 s)

**Janela:** Coordenação.

> Por fim, a coordenação cuida das contas. Aqui ela aprova os cadastros de professores e cria contas novas, de professor ou de outro coordenador.

**Faça:** clique em **+ Criar conta** e mostre o formulário (pode fechar sem criar). Se sobrar tempo, mostre o Carlos Eduardo Lima (`PROF02`) esperando aprovação.

## 6. Limitações e próximos passos (30 s)

> Quero ser transparente sobre o que ainda falta. O principal: **o login ainda não pede senha**, o acesso é só pela matrícula. Por isso, por enquanto, o sistema serve para uso local e demonstração, e não para ser colocado na internet.
>
> O próximo passo é implementar a senha com sessão segura. Também faltam o aluno poder **recusar** um convite, a coordenação poder **desativar** contas e o sistema gerar o documento em PDF, além do .docx.
>
> Obrigado. Ficamos à disposição para perguntas.

---

## Se perguntarem (respostas para você)

| Pergunta | Resposta |
|---|---|
| O sistema confere se o documento está assinado? | Não lê o PDF. Exige um arquivo diferente do enviado pelo aluno, e a assinatura continua sendo responsabilidade do professor. |
| A empresa acessa o sistema? | Não. O aluno declara que a empresa já assinou. |
| E se o professor errar a aprovação? | Hoje o documento aprovado não volta atrás pela tela. É uma melhoria para o próximo passo. |
| Dá para mudar a meta de 170 horas? | Dá. A meta é uma coluna no banco. |
| O documento gerado já vale? | Não. É o modelo oficial preenchido. Ele ainda é impresso, assinado e enviado pelo fluxo normal. |
| E se o professor não cadastrou turma e turno? | O formulário avisa o aluno e esses dois campos saem em branco no documento. O professor preenche uma vez em "Meus dados" e vale para todos os orientandos. |
| Precisa de Word no servidor? | Não. O Word só foi usado uma vez para preparar os modelos. Para gerar o documento, o servidor só troca marcadores dentro do arquivo .docx. |
| A empresa precisa ter conta? | Não. Os dados da empresa são digitados pelo aluno, de forma opcional. |
| Por que não tem senha? | A prioridade foi o fluxo do estágio. A senha é o próximo passo, e a estrutura já está preparada. |
| O aluno pode digitar as horas direto? | Não. As horas só aumentam com certificado aprovado pelo professor. |

## Se algo der errado na demonstração

- **Notificação não apareceu:** espere até 10 segundos ou aperte F5.
- **Uma janela "virou" outro usuário:** o login foi compartilhado entre abas do mesmo navegador. Use um navegador ou perfil diferente para cada perfil.
- **O sistema recusou o arquivo assinado:** os dois PDFs estão idênticos. Use `anexo-assinado.pdf` com conteúdo diferente de `anexo.pdf`.
- **Matrícula ou e-mail já existe:** use outros dados no cadastro do aluno.
