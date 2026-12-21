# Gera os modelos preenchíveis (server/modelos/preenchiveis/anexoN.docx) a partir dos .doc originais.
#
# Os .doc são o formato antigo do Word e o servidor não consegue editá-los. Este script usa o
# Word instalado no computador para: converter para .docx e trocar cada campo em branco por um
# marcador {{chave}} (ou {{chave|texto quando vazio}}). Em tempo de execução, o servidor só
# substitui os marcadores (server/src/services/docx.js), sem precisar do Word.
#
# Só precisa rodar de novo se os modelos originais mudarem:
#   powershell -ExecutionPolicy Bypass -File server\scripts\preparar-modelos.ps1

param([string]$Modelos = (Join-Path $PSScriptRoot '..\modelos'), [string[]]$Somente = @('1', '2', '3', '4'))
$ErrorActionPreference = 'Stop'
$Somente = @($Somente | ForEach-Object { $_ -split ',' })   # aceita -Somente 3,4 também via -File

$Modelos = (Resolve-Path $Modelos).Path
$Saida = Join-Path $Modelos 'preenchiveis'
New-Item -ItemType Directory -Force $Saida | Out-Null

$AUTOMATICO = -16777216   # cor de fonte automática (os textos de instrução do modelo são vermelhos)

# ---------- utilitários ----------

# Com $env:MODELOS_DEBUG = '1' mostra o tempo de cada passo (útil se o Word demorar)
$relogio = [Diagnostics.Stopwatch]::StartNew()
function Marca($texto) { if ($env:MODELOS_DEBUG) { Write-Host ('{0,7:N1}s  {1}' -f $relogio.Elapsed.TotalSeconds, $texto) } }

# Troca cada ocorrência de $padrao (regex) dentro de $rng pelo texto correspondente de $novos
function Substituir($rng, $padrao, [string[]]$novos) {
  Marca "Substituir $padrao"
  $ms = [regex]::Matches($rng.Text, $padrao)
  for ($k = [Math]::Min($ms.Count, $novos.Count) - 1; $k -ge 0; $k--) {
    $ini = $rng.Start + $ms[$k].Index
    # Duplicate (e não Document.Range) para continuar no mesmo trecho do documento, inclusive nas caixas de texto
    $r = $rng.Duplicate
    $r.SetRange($ini, $ini + $ms[$k].Length)
    $r.Text = $novos[$k]
    $r.Font.Bold = 0
    $r.Font.Color = $AUTOMATICO
  }
  if ($ms.Count -lt $novos.Count) { throw "Esperava $($novos.Count) ocorrências de '$padrao', achei $($ms.Count) em: $($rng.Text)" }
}

# Acrescenta o marcador no fim da célula, depois do rótulo ("Nome:" vira "Nome: {{chave}}")
function Campo($tabela, $linha, $coluna, $marcador) {
  Marca "Campo $linha,$coluna $marcador"
  $r = $tabela.Cell($linha, $coluna).Range
  [void]$r.MoveEnd(1, -1)
  $texto = $r.Text
  $r.Collapse(0)
  $prefixo = if ($texto.Length -gt 0 -and -not $texto.EndsWith(' ')) { ' ' } else { '' }
  $r.InsertAfter($prefixo + $marcador)
  $r.Font.Bold = 0
  $r.Font.Color = $AUTOMATICO
}

# Troca o texto inteiro de uma célula (menos a marca de fim de célula)
function Celula($tabela, $linha, $coluna, $marcador) {
  Marca "Celula $linha,$coluna $marcador"
  $r = $tabela.Cell($linha, $coluna).Range
  [void]$r.MoveEnd(1, -1)
  $r.Text = $marcador
  $r.Font.Bold = 0
  $r.Font.Color = $AUTOMATICO
}

# Marca linhas da tabela para o servidor remover (o Word não deixa apagar linhas de tabelas com células
# mescladas na vertical, como a coluna de assinatura da ficha de horas)
function Descartar($tabela, $de, $ate) {
  foreach ($l in $de..$ate) { Celula $tabela $l 1 '{{@@descartar}}' }
}

function ParagrafoPorTexto($rng, $comeco) {
  foreach ($p in $rng.Paragraphs) {
    if ($p.Range.Text.Trim().StartsWith($comeco)) { return $p }
  }
  throw "Parágrafo não encontrado: $comeco"
}

# O Word trava de vez em quando ao converter .doc em .docx (e sempre que o .doc é editado antes de
# converter). Por isso a conversão roda antes de tudo, com prazo: se passar do prazo, fecha o Word
# que ela abriu e tenta de novo. Quem edita, depois, já trabalha com o .docx.
# Atenção: o Word é um só por usuário (um segundo New-Object reaproveita o aberto, e o Quit dele
# fecharia o outro), então a conversão não pode rodar com o Word de edição aberto.
function Converter($arquivo) {
  $destino = Join-Path $env:TEMP ('modelo-' + [IO.Path]::GetFileNameWithoutExtension($arquivo.Name) + '.docx')
  for ($tentativa = 1; $tentativa -le 5; $tentativa++) {
    Remove-Item $destino -ErrorAction SilentlyContinue
    $jaAbertos = @(Get-Process WINWORD -ErrorAction SilentlyContinue | ForEach-Object { $_.Id })
    $job = Start-Job -ArgumentList $arquivo.FullName, $destino -ScriptBlock {
      param($origem, $destino)
      $w = New-Object -ComObject Word.Application
      $w.Visible = $false
      $w.DisplayAlerts = 0
      try {
        $d = $w.Documents.Open($origem, $false, $true)
        $d.SaveAs2($destino, 16)
        $d.Close(0)
      } finally { $w.Quit() }
    }
    if (Wait-Job $job -Timeout 40) {
      Receive-Job $job | Out-Null
      Remove-Job $job
      if (Test-Path $destino) { return $destino }
    } else {
      Stop-Job $job
      Remove-Job $job -Force
      Get-Process WINWORD -ErrorAction SilentlyContinue | Where-Object { $jaAbertos -notcontains $_.Id } | Stop-Process -Force
      Marca "conversão travou, tentativa $tentativa"
    }
  }
  throw "Não consegui converter $($arquivo.Name)"
}

$PADROES = @{ '1' = 'Anexo_I_-_Termo*.doc'; '2' = 'Anexo_II_-*.doc'; '3' = 'Anexo_III_-*.doc'; '4' = 'Anexo_IV_-*.doc' }
$convertidos = @{}

function Abrir($word, $padrao) {
  Marca "Abrir $padrao"
  return $word.Documents.Open($convertidos[$padrao], $false, $false)
}

function Salvar($doc, $nome) {
  $caminho = $doc.FullName
  $doc.Save()
  $doc.Close(0)
  Copy-Item $caminho (Join-Path $Saida "$nome.docx") -Force
  Remove-Item $caminho
  Write-Host "ok  $nome.docx"
}

# ---------- Anexo I: Termo de Compromisso ----------

function Anexo1($word) {
  $d = Abrir $word 'Anexo_I_-_Termo*.doc'
  $t = $d.Tables

  # Concedente (empresa)
  $c = $t.Item(1)
  Campo $c 1 1 '{{empresa_nome}}'
  Campo $c 2 1 '{{empresa_endereco}}'; Campo $c 2 2 '{{empresa_telefone}}'
  Campo $c 3 1 '{{rep_nome}}';         Campo $c 3 2 '{{rep_cargo}}'
  Campo $c 4 1 '{{empresa_cnpj}}';     Campo $c 4 2 '{{rep_fone1}}'
  Campo $c 5 1 '{{rep_cpf}}';          Campo $c 5 2 '{{rep_fone2}}'

  # Estagiário (aluno)
  $c = $t.Item(2)
  Campo $c 1 1 '{{aluno_nome}}'
  Campo $c 2 1 '{{aluno_curso}}';    Campo $c 2 2 '{{aluno_matricula}}'
  Campo $c 3 1 '{{aluno_endereco}}'; Campo $c 3 2 '{{aluno_fone1}}'
  Campo $c 4 1 '{{aluno_email}}';    Campo $c 4 2 '{{aluno_fone2}}'

  # Duração: uma linha por carga semanal (20, 30 ou 40 h); só a escolhida é marcada e preenchida
  $c = $t.Item(3)
  $periodo = '____/____/___ a ____/____/____'
  foreach ($par in @(@(3, 20), @(4, 30), @(5, 40))) {
    Celula $c $par[0] 1 "({{x$($par[1])|    }})"
    Celula $c $par[0] 3 "{{p$($par[1])|$periodo}}"
  }
  Substituir $c.Cell(5, 4).Range '____/____/___ a ____/____/____' @("{{recesso|$periodo}}")
  Substituir $c.Cell(6, 3).Range '_{5,}' @('{{horas_totais|_______________}}')

  # Supervisor indicado pela empresa
  $c = $t.Item(4)
  Campo $c 1 1 '{{sup_nome}}'
  Campo $c 2 1 '{{sup_profissao}}';  Campo $c 2 2 '{{sup_cpf}}'
  Campo $c 3 1 '{{sup_registro}}';   Campo $c 3 2 '{{sup_fone1}}'
  Campo $c 4 1 '{{sup_email}}';      Campo $c 4 2 '{{sup_fone2}}'
  Campo $c 5 1 '{{sup_endereco}}'

  # Orientador (professor)
  $c = $t.Item(5)
  Campo $c 1 1 '{{prof_nome}}'
  Campo $c 2 1 '{{prof_portaria}}'
  Campo $c 3 1 '{{prof_email}}'
  # os telefones da instituição ficam como reserva, se o professor não cadastrar os dele
  Substituir $c.Cell(2, 2).Range '\(94\) 2101-7114' @('{{prof_fone1|(94) 2101-7114}}')
  Substituir $c.Cell(3, 2).Range '\(94\) 2101-7100' @('{{prof_fone2|(94) 2101-7100}}')

  # Cláusulas 5 (remunerado) e 6 (não remunerado)
  $p = ParagrafoPorTexto $d.Content 'Por conta e a cargo'
  Substituir $p.Range 'R\$ \.{10,}' @('R$ {{remuneracao|...............................................................}}')
  Substituir $p.Range 'R\$ \.{5,}' @('R$ {{auxilio|..............}}')
  Substituir $p.Range 'APÓLICE nº \.+' @('APÓLICE nº {{apolice_empresa|..........................}}')
  $p = ParagrafoPorTexto $d.Content 'A Instituição ficará responsável'
  Substituir $p.Range 'APÓLICE nº \.+' @('APÓLICE nº {{apolice_instituicao|..........................}}')

  Salvar $d 'anexo1'
}

# ---------- Anexo II: Plano de Atividades ----------

function Anexo2($word) {
  $d = Abrir $word 'Anexo_II_-*.doc'
  $t = $d.Tables

  $c = $t.Item(1)
  Campo $c 2 1 '{{aluno_nome}}';  Campo $c 2 2 '{{aluno_matricula}}'
  Campo $c 3 1 '{{aluno_email}}'; Campo $c 3 2 '{{aluno_fone1}}'

  $c = $t.Item(2)
  Campo $c 2 1 '{{prof_nome}}'
  Campo $c 3 1 '{{prof_email}}'; Campo $c 3 2 '{{prof_fone}}'

  $c = $t.Item(3)
  Campo $c 2 1 '{{empresa_nome}}'
  Campo $c 3 1 '{{empresa_endereco}}'
  Campo $c 4 1 '{{empresa_telefone}}'
  Campo $c 5 1 '{{sup_nome}}';  Campo $c 5 2 '{{sup_cargo}}'
  Campo $c 6 1 '{{sup_email}}'; Campo $c 6 2 '{{sup_fone1}}'

  # Período e carga horária
  $r = $t.Item(4).Cell(2, 1).Range
  Substituir $r 'xx/xx/xxxx' @('{{data_inicio|xx/xx/xxxx}}', '{{data_fim|xx/xx/xxxx}}')
  Substituir $t.Item(4).Cell(2, 1).Range '(?<!x)xx horas' @('{{horas_semanais|xx}} horas')
  Substituir $t.Item(4).Cell(2, 1).Range 'xxx horas' @('{{horas_totais|xxx}} horas')

  # Quadros de texto: a instrução em vermelho vira o texto de quando o campo está vazio
  Substituir $t.Item(5).Cell(2, 1).Range 'Descreva qual área profissional se enquadra o estágio\.' @('{{area|Descreva qual área profissional se enquadra o estágio.}}')
  Substituir $t.Item(6).Cell(2, 1).Range 'Por que fazer o estágio\?' @('{{justificativa|Por que fazer o estágio?}}')
  Substituir $t.Item(7).Cell(4, 1).Range 'Descreva sumariamente as atividades previstas no estágio\.' @('{{atividades|Descreva sumariamente as atividades previstas no estágio.}}')
  Substituir $t.Item(8).Cell(2, 1).Range 'Descreva a relação do estágio com as disciplinas ou atividades curriculares do curso de graduação\.' @('{{adequacao|Descreva a relação do estágio com as disciplinas ou atividades curriculares do curso de graduação.}}')

  # Objetivos: instrução, Geral, Específicos (lista numerada)
  $cel = $t.Item(7).Cell(2, 1)
  $ps = $cel.Range.Paragraphs
  # trabalha de baixo para cima para os índices não mudarem
  $ini = $ps.Item(7).Range.Start
  $fim = $ps.Item(9).Range.End - 1
  $r = $d.Range($ini, $fim); $r.Text = '{{obj_especificos}}'; $r.Font.Bold = 0; $r.Font.Color = $AUTOMATICO
  $ps = $cel.Range.Paragraphs
  $ps.Item(5).Range.Delete() | Out-Null
  $ps = $cel.Range.Paragraphs
  $r = $ps.Item(4).Range; [void]$r.MoveEnd(1, -1); $r.Text = '{{obj_geral}}'; $r.Font.Bold = 0; $r.Font.Color = $AUTOMATICO
  $r = $cel.Range.Paragraphs.Item(1).Range; [void]$r.MoveEnd(1, -1)
  $r.Text = '{{obj_instrucao|Descreva os objetivos a serem cumpridos durante o estágio}}'; $r.Font.Color = $AUTOMATICO

  # Cronograma: uma linha-modelo; o servidor repete conforme as atividades informadas
  $c = $t.Item(9)
  Descartar $c 3 5
  Celula $c 2 1 '{{@crono.atividade}}'
  foreach ($m in 1..4) {
    Celula $c 2 ($m + 1) "{{@crono.m$m}}"
    $c.Cell(2, $m + 1).Range.ParagraphFormat.Alignment = 1
  }

  Salvar $d 'anexo2'
}

# ---------- Anexo III: Relatório Final ----------

function Anexo3($word) {
  $d = Abrir $word 'Anexo_III_-*.doc'

  # As caixas, setas e medidas do modelo (2 cm, 1,5 de espaçamento...) são anotações para o aluno.
  # Só a capa (Group 33) faz parte do documento.
  for ($i = $d.Shapes.Count; $i -ge 1; $i--) {
    if ($d.Shapes.Item($i).Name -ne 'Group 33') { $d.Shapes.Item($i).Delete() }
  }

  # Capa
  foreach ($gi in $d.Shapes.Item('Group 33').GroupItems) {
    if ($gi.TextFrame.HasText -and $gi.TextFrame.TextRange.Text -match 'NOME DO ACAD') {
      $r = $gi.TextFrame.TextRange
      Substituir $r 'NOME DO ACADÊMICO' @('{{aluno_nome_maiusculo}}')
      Substituir $gi.TextFrame.TextRange 'TÍTULO DO PROJETO' @('{{titulo_maiusculo}}')
      Substituir $gi.TextFrame.TextRange '2022' @('{{ano}}')
    }
  }

  # Folha de rosto
  Substituir (ParagrafoPorTexto $d.Content 'NOME DO ALUNO').Range 'NOME DO ALUNO' @('{{aluno_nome_maiusculo}}')
  Substituir (ParagrafoPorTexto $d.Content 'TÍTULO DO PROJETO').Range 'TÍTULO DO PROJETO' @('{{titulo_maiusculo}}')
  Substituir (ParagrafoPorTexto $d.Content 'Orientador:').Range '_{5,}' @('{{prof_nome|______________________}}')
  Substituir (ParagrafoPorTexto $d.Content '2022').Range '2022' @('{{ano}}')

  # Corpo: o texto de orientação de cada seção é trocado pelo texto do aluno (de baixo para cima)
  $secoes = @(
    @('8.  REFERÊNCIAS', 'referencias', $null),
    @('7. CONCLUSÃO', 'conclusao', '8.  REFERÊNCIAS'),
    @('6. DIFICULDADE', 'dificuldades', '7. CONCLUSÃO'),
    @('5. ATIVIDADES FINALIZADAS', 'atividades', '6. DIFICULDADE'),
    @('4. METODOLOGIA', 'metodologia', '5. ATIVIDADES FINALIZADAS'),
    @('3. OBJETIVOS', 'objetivos', '4. METODOLOGIA'),
    @('JUSTIFICATIVA', 'justificativa', '3. OBJETIVOS'),
    @('1. TEMA', 'tema', 'JUSTIFICATIVA')
  )
  foreach ($s in $secoes) {
    $cab = ParagrafoPorTexto $d.Content $s[0]
    $inicio = $cab.Range.End
    if ($s[2]) { $fim = (ParagrafoPorTexto $d.Content $s[2]).Range.Start } else { $fim = $d.Content.End }
    # seção sem nenhum parágrafo entre o título e o próximo: cria um
    if ($fim - $inicio -lt 1) { $cab.Range.InsertParagraphAfter(); $fim = $inicio + 1 }
    # o último parágrafo do documento não pode ser apagado: sobra uma marca de parágrafo no fim
    $r = $d.Range($inicio, $fim - 1)
    $r.Text = "{{$($s[1])}}"
    $p = $r.Paragraphs.Item(1)
    $p.Range.ListFormat.RemoveNumbers()
    $f = $p.Range.ParagraphFormat
    $f.Alignment = 3; $f.LineSpacingRule = 1; $f.FirstLineIndent = 35.45; $f.LeftIndent = 0; $f.SpaceAfter = 12; $f.SpaceBefore = 6
    $p.Range.Font.Name = 'Times New Roman'; $p.Range.Font.Bold = 0; $p.Range.Font.Size = 12; $p.Range.Font.Color = $AUTOMATICO
    # no modelo os títulos começavam página nova (quebra manual no início do parágrafo) para o aluno
    # ter espaço de escrever; agora o texto do aluno já ocupa o lugar
    $cab.Range.ParagraphFormat.PageBreakBefore = 0
    if ($s[1] -ne 'tema' -and $cab.Range.Text.StartsWith([string][char]12)) { $cab.Range.Characters.Item(1).Delete() | Out-Null }
  }

  Salvar $d 'anexo3'
}

# ---------- Anexo IV: Ficha de Horas ----------

function Anexo4($word) {
  $d = Abrir $word 'Anexo_IV_-*.doc'
  $sublinhado = '_{20,}'

  $p = ParagrafoPorTexto $d.Content 'Disciplina:'
  Substituir $p.Range '_{10,}' @('{{prof_nome|________________________________________________}}', '{{turma|______________}}', '{{turno|____________}}')
  $p = ParagrafoPorTexto $d.Content 'Local'
  Substituir $p.Range '_{20,}' @('{{empresa_nome|____________________________________________________________________________}}')
  Substituir $p.Range '___/___/_____\s+a\s+___/___/______' @('{{periodo|___/___/_____  a ___/___/______}}')
  Substituir (ParagrafoPorTexto $d.Content 'Nome do').Range $sublinhado @('{{aluno_nome|____________________________________________}}')
  Substituir (ParagrafoPorTexto $d.Content 'Empresa/').Range $sublinhado @('{{empresa_nome|____________________________________________}}')
  Substituir (ParagrafoPorTexto $d.Content 'Supervisor').Range $sublinhado @('{{sup_nome|____________________________________________}}')

  # Tabela: as linhas 2 e 3 viram modelo (a 1ª abre a coluna de assinatura, a 2ª continua) e as demais são descartadas.
  $c = $d.Tables.Item(1)
  Celula $c 19 2 '{{total_horas}}'
  Descartar $c 4 18
  foreach ($l in 2, 3) {
    Celula $c $l 1 '{{@registros.data}}'
    Celula $c $l 2 '{{@registros.horario}}'
    Celula $c $l 3 '{{@registros.descricao}}'
    foreach ($col in 1..3) { $c.Cell($l, $col).Range.Font.Size = 10 }   # a data não cabe na coluna em 12 pt
  }

  Salvar $d 'anexo4'
}

# (ao ser incluído com ponto - . .\preparar-modelos.ps1 - só define as funções)
if ($MyInvocation.InvocationName -ne '.') {
  foreach ($n in $Somente) {
    $arquivo = Get-ChildItem $Modelos -Filter $PADROES[$n] | Select-Object -First 1
    if (-not $arquivo) { throw "Modelo não encontrado: $($PADROES[$n])" }
    $convertidos[$PADROES[$n]] = Converter $arquivo
  }

  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0
  try {
    if ($Somente -contains '1') { Anexo1 $word }
    if ($Somente -contains '2') { Anexo2 $word }
    if ($Somente -contains '3') { Anexo3 $word }
    if ($Somente -contains '4') { Anexo4 $word }
  } finally {
    $word.Quit()
  }
}
