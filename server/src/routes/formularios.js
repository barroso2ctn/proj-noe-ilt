import { Router } from 'express';
import { ErroApi } from '../erros.js';
import { autenticar, exigirPapel } from '../middlewares/autenticacao.js';
import { estagioDoUsuario } from '../services/estagios.js';
import {
  descreverFormulario, descreverPerfil, formularioDoTipo, gerarDocumento, salvarPerfil, salvarValores,
} from '../services/formularios.js';

const router = Router();
const aluno = [autenticar, exigirPapel('aluno')];

function estagioDoAluno(req) {
  const e = estagioDoUsuario(req.params.id, req.usuario);
  if (e.status !== 'ativo') throw new ErroApi(409, 'Aceite o vínculo antes de preencher documentos.');
  formularioDoTipo(req.params.tipo);
  return e;
}

// Campos do formulário, com os valores já salvos
router.get('/:id/formularios/:tipo', aluno, (req, res) => {
  res.json(descreverFormulario(estagioDoAluno(req), req.params.tipo));
});

// Salva sem gerar o documento (rascunho)
router.put('/:id/formularios/:tipo', aluno, (req, res) => {
  const e = estagioDoAluno(req);
  salvarValores(e, req.params.tipo, req.body?.valores, req.body?.comEmpresa === true);
  res.json({ salvo: true });
});

// Salva e devolve o .docx preenchido
router.post('/:id/formularios/:tipo/gerar', aluno, (req, res) => {
  const e = estagioDoAluno(req);
  const comEmpresa = req.body?.comEmpresa === true;
  salvarValores(e, req.params.tipo, req.body?.valores, comEmpresa);
  const { nome, conteudo } = gerarDocumento(e, req.params.tipo, comEmpresa);
  res.set({
    'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'Content-Disposition': `attachment; filename="${nome}"`,
  });
  res.send(conteudo);
});

export default router;

// "Meus dados": telefone, portaria... que ficam salvos e entram nos documentos
export const perfil = Router();
perfil.get('/perfil', autenticar, (req, res) => res.json(descreverPerfil(req.usuario)));
perfil.put('/perfil', autenticar, (req, res) => {
  salvarPerfil(req.usuario, req.body?.valores);
  res.json(descreverPerfil(req.usuario));
});
