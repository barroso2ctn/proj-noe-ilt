import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

// Preenche um .docx que tenha marcadores no texto. O .docx é um zip com XMLs, então
// preencher é trocar texto nesses XMLs. Os modelos são gerados por
// server/scripts/preparar-modelos.ps1.
//
// Marcadores:
//   {{chave}}            vira o valor (quebras de linha viram quebras de linha do Word)
//   {{chave|reserva}}    se o valor for vazio, fica o texto "reserva" (ex.: os traços de preencher à mão)
//   {{@lista.campo}}     numa linha de tabela: a linha é repetida uma vez por item da lista
//   {{@@descartar}}      numa linha de tabela: a linha é removida
//
// Um parágrafo que contém só {{chave}} e recebe um valor de várias linhas é repetido, uma linha
// do valor por parágrafo, mantendo a formatação do parágrafo (recuo, espaçamento...).

const pastaModelos = fileURLToPath(new URL('../../modelos/preenchiveis/', import.meta.url));

const PARTES = /^word\/(document|header\d*|footer\d*)\.xml$/;
const LINHA_TABELA = /<w:tr[ >][\s\S]*?<\/w:tr>/g; // [ >] evita casar <w:trPr>
const PARAGRAFO = /<w:p[ >](?:(?!<w:p[ >])[\s\S])*?<\/w:p>/g; // só parágrafos sem outro dentro (caixas de texto)
const MARCADOR = /\{\{(\w+)(?:\|([^}]*))?\}\}/g;
const CARACTERES_INVALIDOS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;

const modelosLidos = new Map();

function lerModelo(nome) {
  if (!modelosLidos.has(nome)) {
    if (!/^[\w-]+$/.test(nome)) throw new Error(`Nome de modelo inválido: ${nome}`);
    modelosLidos.set(nome, unzipSync(readFileSync(`${pastaModelos}${nome}.docx`)));
  }
  return modelosLidos.get(nome);
}

const escapar = (texto) => String(texto)
  .replace(CARACTERES_INVALIDOS, '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

// Texto já escapado; dentro de um <w:t>, a quebra fecha o texto, insere <w:br/> e abre outro
const comQuebras = (texto) => escapar(texto)
  .replace(/\r\n?|\n/g, '</w:t><w:br/><w:t xml:space="preserve">');

const vazio = (valor) => valor === undefined || valor === null || valor === '';

function trocarMarcadores(xml, valores) {
  return xml.replace(MARCADOR, (_, chave, reserva = '') => (vazio(valores[chave]) ? reserva : comQuebras(valores[chave])));
}

function removerLinhasDescartadas(xml) {
  return xml.replace(LINHA_TABELA, (linha) => (linha.includes('{{@@descartar}}') ? '' : linha));
}

// Linhas consecutivas da mesma lista: a primeira é o modelo da 1ª linha e a segunda, das seguintes
// (a ficha de horas precisa disso por causa da coluna de assinatura mesclada)
function repetirLinhas(xml, valores, minimos) {
  const linhas = [...xml.matchAll(LINHA_TABELA)].map((m) => ({ texto: m[0], inicio: m.index }));
  const listaDe = (linha) => linha.texto.match(/\{\{@(\w+)\./)?.[1];

  let saida = '';
  let cursor = 0;
  for (let i = 0; i < linhas.length; i++) {
    const nome = listaDe(linhas[i]);
    if (!nome) continue;

    const modelos = [linhas[i]];
    while (linhas[i + 1] && listaDe(linhas[i + 1]) === nome && linhas[i + 1].inicio === modelos.at(-1).inicio + modelos.at(-1).texto.length) {
      modelos.push(linhas[++i]);
    }
    const itens = [...(valores[nome] ?? [])];
    while (itens.length < (minimos[nome] ?? 1)) itens.push({});

    const trocar = (modelo, item) => modelo.texto.replace(/\{\{@\w+\.(\w+)\}\}/g, (_, campo) => comQuebras(item[campo] ?? ''));
    const gerado = itens.map((item, n) => trocar(modelos[Math.min(n, modelos.length - 1)], item)).join('');

    saida += xml.slice(cursor, modelos[0].inicio) + gerado;
    cursor = modelos.at(-1).inicio + modelos.at(-1).texto.length;
  }
  return saida + xml.slice(cursor);
}

function repetirParagrafos(xml, valores) {
  return xml.replace(PARAGRAFO, (paragrafo) => {
    const texto = [...paragrafo.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('').trim();
    const chave = texto.match(/^\{\{(\w+)(?:\|[^}]*)?\}\}$/)?.[1];
    const valor = chave && valores[chave];
    if (typeof valor !== 'string' || !/[\r\n]/.test(valor)) return paragrafo;

    return valor.split(/\r\n?|\n/)
      .map((linha) => paragrafo.replace(/\{\{[^}]*\}\}/, () => escapar(linha)))
      .join('');
  });
}

// valores: { chave: texto, lista: [{ campo: texto }] }. minimos: { lista: nº de linhas mínimo }.
export function preencherDocx(modelo, valores, minimos = {}) {
  const arquivos = { ...lerModelo(modelo) };
  for (const [caminho, conteudo] of Object.entries(arquivos)) {
    if (!PARTES.test(caminho)) continue;
    let xml = strFromU8(conteudo);
    xml = removerLinhasDescartadas(xml);
    xml = repetirLinhas(xml, valores, minimos);
    xml = repetirParagrafos(xml, valores);
    xml = trocarMarcadores(xml, valores);
    arquivos[caminho] = strToU8(xml);
  }
  return Buffer.from(zipSync(arquivos));
}
