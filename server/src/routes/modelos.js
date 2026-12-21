import { Router } from 'express';
import { fileURLToPath } from 'node:url';
import { ErroApi } from '../erros.js';
import { autenticar } from '../middlewares/autenticacao.js';

const router = Router();
const pasta = fileURLToPath(new URL('../../modelos', import.meta.url));

// Modelos em branco e documentos de consulta. Para trocar por uma versão nova,
// coloque o arquivo em server/modelos e atualize o nome aqui.
const MODELOS = {
  anexo1:      { arquivo: 'Anexo_I_-_Termo_de_Compromisso_VERSO_2022.doc',          nome: 'Anexo I - Termo de Compromisso.doc' },
  anexo2:      { arquivo: 'Anexo_II_-_Plano_de_Atividades_do_Estgio-VERSO-2022.doc', nome: 'Anexo II - Plano de Atividades.doc' },
  anexo3:      { arquivo: 'Anexo_III_-_Relatrio_Final__VERSO_2022.doc',              nome: 'Anexo III - Relatorio Final.doc' },
  anexo4:      { arquivo: 'Anexo_IV_-_Ficha_de_Horas-VERSO-2022.doc',                nome: 'Anexo IV - Ficha de Horas.doc' },
  regulamento: { arquivo: 'Regulamento_de_Estagio_-_FACEEL_VERSAO_ATUAL_2022.pdf',   nome: 'Regulamento de Estagio.pdf' },
  apolice:     { arquivo: 'Apolice_105_R25_Com_Reajuste.pdf',                        nome: 'Apolice SURA 105.pdf' },
};

router.get('/:id', autenticar, (req, res, next) => {
  if (!Object.hasOwn(MODELOS, req.params.id)) throw new ErroApi(404, 'Modelo não encontrado.');
  const { arquivo, nome } = MODELOS[req.params.id];
  res.download(arquivo, nome, { root: pasta }, (erro) => {
    if (erro && !res.headersSent) next(erro.code === 'ENOENT' ? new ErroApi(404, 'Arquivo do modelo não encontrado.') : erro);
  });
});

export default router;
