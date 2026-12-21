export default function SeletorArquivo({ arquivo, aoEscolher, texto }) {
  return (
    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md border border-dashed border-gray-400 bg-white px-3 py-2 text-xs hover:bg-gray-50">
      <svg className="h-4 w-4 shrink-0 text-emerald-700" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
      </svg>
      <span className={`truncate ${arquivo ? 'font-medium text-gray-900' : 'text-gray-500'}`}>{arquivo ? arquivo.name : texto}</span>
      <input
        type="file"
        accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
        className="hidden"
        onChange={(e) => { aoEscolher(e.target.files[0] ?? null); e.target.value = ''; }}
      />
    </label>
  );
}
