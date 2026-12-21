import { api } from '../services/api';
import { useAvisos } from '../contexts/AvisosContext';

// Abre PDF e imagem em outra aba; DOC/DOCX é baixado
export default function LinkArquivo({ url, children }) {
  const avisar = useAvisos();

  async function abrir() {
    // a aba precisa ser aberta já no clique, senão o navegador bloqueia como pop-up
    const aba = /Android|iPhone/.test(navigator.userAgent) ? null : window.open('', '_blank');
    try {
      const { blob, nome } = await api.documentos.baixar(url);
      const endereco = URL.createObjectURL(blob);
      if (aba && (blob.type === 'application/pdf' || blob.type.startsWith('image/'))) {
        aba.location.href = endereco;
      } else {
        aba?.close();
        const a = document.createElement('a');
        a.href = endereco;
        a.download = nome;
        a.click();
      }
      setTimeout(() => URL.revokeObjectURL(endereco), 60_000);
    } catch (e) {
      aba?.close();
      avisar({ tom: 'erro', texto: e.message });
    }
  }

  return (
    <button type="button" onClick={abrir} className="shrink-0 text-xs font-semibold text-emerald-700 hover:underline">
      {children}
    </button>
  );
}
