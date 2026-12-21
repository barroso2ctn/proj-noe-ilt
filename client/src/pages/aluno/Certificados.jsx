import { useState } from 'react';
import CartaoCertificado from '../../components/CartaoCertificado';
import Modal from '../../components/Modal';
import SeletorArquivo from '../../components/SeletorArquivo';
import { botaoPrimario, botaoSecundario, campo, card } from '../../components/estilos';
import { useAvisos } from '../../contexts/AvisosContext';
import { api } from '../../services/api';

function ModalEnviar({ estagioId, aoFechar, aoMudar }) {
  const avisar = useAvisos();
  const [dados, setDados] = useState({ titulo: '', horas: '', descricao: '' });
  const [arquivo, setArquivo] = useState(null);
  const [erro, setErro] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const mudar = (e) => {
    setDados({ ...dados, [e.target.name]: e.target.value });
    setErro(null);
  };
  const classe = (nome) => `${campo(erro?.campo === nome)} mt-1.5 font-normal`;

  async function enviar(e) {
    e.preventDefault();
    if (!arquivo) return setErro({ campo: 'arquivo', message: 'Anexe o arquivo do certificado.' });
    setEnviando(true);
    try {
      aoMudar([await api.certificados.enviar(estagioId, arquivo, dados)]);
      avisar({ texto: 'Certificado enviado para o professor.' });
      aoFechar();
    } catch (e) {
      setErro(e);
      setEnviando(false);
    }
  }

  return (
    <Modal titulo="Enviar certificado de horas" aoFechar={aoFechar}>
      <form onSubmit={enviar} className="space-y-4 text-xs font-semibold text-gray-700">
        <label className="block">
          Nome do certificado
          <input name="titulo" value={dados.titulo} onChange={mudar} required autoFocus maxLength={150} placeholder="Ex: Curso de React" className={classe('titulo')} />
        </label>
        <label className="block">
          Horas do certificado
          <input name="horas" type="number" value={dados.horas} onChange={mudar} required min="1" max="300" step="1" placeholder="Ex: 20" className={classe('horas')} />
        </label>
        <label className="block">
          Informações sobre o certificado
          <textarea
            name="descricao"
            value={dados.descricao}
            onChange={mudar}
            required
            maxLength={1000}
            rows={3}
            placeholder="Ex: instituição, período e o que foi feito"
            className={`${classe('descricao')} !h-auto py-2.5`}
          />
        </label>
        <div>
          <span className="mb-1.5 block">Arquivo <span className="font-normal text-gray-500">(PDF, imagem ou Word, até 10 MB)</span></span>
          <div className="flex font-normal">
            <SeletorArquivo arquivo={arquivo} aoEscolher={(a) => { setArquivo(a); setErro(null); }} texto="Escolher o certificado..." />
          </div>
        </div>
        {erro && <p role="alert" className="font-normal text-rose-600">{erro.message}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={aoFechar} disabled={enviando} className={botaoSecundario}>Cancelar</button>
          <button disabled={enviando} className={botaoPrimario}>{enviando ? 'Enviando...' : 'Enviar para aprovação'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function Certificados({ estagio, aoMudar }) {
  const [aberto, setAberto] = useState(false);
  const lista = estagio.certificados;

  return (
    <section className={`${card} space-y-4 p-6`}>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-bold">Certificados de horas</h2>
          <p className="mt-1 text-xs text-gray-500">As horas só entram na sua carga horária depois que o professor aprovar o certificado.</p>
        </div>
        <button type="button" onClick={() => setAberto(true)} className={`${botaoPrimario} self-start whitespace-nowrap sm:self-auto`}>+ Enviar certificado</button>
      </div>

      {lista.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {lista.map((c) => <CartaoCertificado key={c.id} certificado={c} />)}
        </div>
      ) : (
        <p className="rounded-md border border-dashed border-gray-300 px-4 py-6 text-center text-xs text-gray-500">Nenhum certificado enviado ainda.</p>
      )}

      {aberto && <ModalEnviar estagioId={estagio.id} aoFechar={() => setAberto(false)} aoMudar={aoMudar} />}
    </section>
  );
}
