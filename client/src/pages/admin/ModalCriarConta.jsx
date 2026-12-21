import { useState } from 'react';
import Modal from '../../components/Modal';
import { botaoPrimario, botaoSecundario, campo } from '../../components/estilos';
import { useAvisos } from '../../contexts/AvisosContext';
import { api } from '../../services/api';

const PAPEIS = {
  professor: { nome: 'Professor', rotuloMatricula: 'Matrícula SIAPE', exemplo: 'Ex: PROF03' },
  admin: { nome: 'Coordenador', rotuloMatricula: 'Matrícula', exemplo: 'Ex: ADMIN02' },
};

export default function ModalCriarConta({ aoFechar, aoCriar }) {
  const avisar = useAvisos();
  const [dados, setDados] = useState({ papel: 'professor', nome: '', matricula: '', email: '' });
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const papel = PAPEIS[dados.papel];

  const mudar = (e) => {
    setDados({ ...dados, [e.target.name]: e.target.value });
    setErro(null);
  };

  async function criar(e) {
    e.preventDefault();
    setEnviando(true);
    try {
      const conta = await api.admin.criarUsuario(dados);
      avisar({ texto: `Conta criada. ${conta.nome} já pode entrar com a matrícula ${conta.matricula}.` });
      aoCriar(conta);
    } catch (e) {
      setErro(e);
      setEnviando(false);
    }
  }

  const campoDe = (nome, rotulo, props) => (
    <label className="block">
      {rotulo}
      <input name={nome} value={dados[nome]} onChange={mudar} required aria-invalid={erro?.campo === nome} className={`${campo(erro?.campo === nome)} mt-1.5 font-normal`} {...props} />
    </label>
  );

  return (
    <Modal titulo="Criar conta" aoFechar={aoFechar}>
      <form onSubmit={criar} className="space-y-4 text-xs font-semibold text-gray-700">
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de conta">
          {Object.entries(PAPEIS).map(([chave, p]) => (
            <button
              key={chave}
              type="button"
              role="radio"
              aria-checked={chave === dados.papel}
              onClick={() => { setDados({ ...dados, papel: chave }); setErro(null); }}
              className={`rounded-md border-2 px-3 py-2.5 transition ${chave === dados.papel ? 'border-emerald-600 bg-emerald-50/60 text-emerald-900' : 'border-gray-200 hover:border-gray-300'}`}
            >
              {p.nome}
            </button>
          ))}
        </div>

        {dados.papel === 'admin' && (
          <p className="rounded-md border border-amber-200 bg-amber-50 p-3 font-normal text-amber-900">Um coordenador tem o mesmo acesso que você: aprova professores e cria outras contas.</p>
        )}

        {campoDe('nome', 'Nome completo', { maxLength: 100, placeholder: 'Ex: Rita de Souza' })}
        {campoDe('matricula', papel.rotuloMatricula, { maxLength: 20, placeholder: papel.exemplo, autoComplete: 'off' })}
        {campoDe('email', 'E-mail institucional', { type: 'email', placeholder: 'nome.sobrenome@unifesspa.edu.br' })}

        {erro && <p role="alert" className="font-normal text-rose-600">{erro.message}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={aoFechar} disabled={enviando} className={botaoSecundario}>Cancelar</button>
          <button disabled={enviando} className={botaoPrimario}>{enviando ? 'Criando...' : 'Criar conta'}</button>
        </div>
      </form>
    </Modal>
  );
}
