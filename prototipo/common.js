// Funções compartilhadas por todas as páginas do sistema de estágio.

const SESSION_KEY = 'facsi_estagio_session_v2';

// ---------------------------------------------------------------------------
// Sessão (localStorage)
// ---------------------------------------------------------------------------

function getSession() {
  const raw = localStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

function setSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = 'login.html';
}

// Redireciona para o login se não houver sessão com o papel exigido
function exigirSessao(role) {
  const sessao = getSession();
  if (!sessao || sessao.role !== role) {
    window.location.href = 'login.html';
    throw new Error('Sessão inválida');
  }
  return sessao;
}

// ---------------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------------

// Escapa texto antes de inserir via innerHTML (evita XSS)
function escapeHtml(valor) {
  const mapa = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(valor ?? '').replace(/[&<>"']/g, c => mapa[c]);
}

// Formata a data ISO salva no servidor ("Hoje, 14:10", "Ontem, 09:30" ou "05/12/2026, 16:00")
function formatarData(iso) {
  const data = new Date(iso);
  if (isNaN(data)) return iso || '';

  const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const hoje = new Date();
  const ontem = new Date();
  ontem.setDate(hoje.getDate() - 1);

  if (data.toDateString() === hoje.toDateString()) return `Hoje, ${hora}`;
  if (data.toDateString() === ontem.toDateString()) return `Ontem, ${hora}`;
  return `${data.toLocaleDateString('pt-BR')}, ${hora}`;
}

function nomeArquivo(url) {
  return (url || '').split('/').pop();
}

// Dados de progresso de horas usados nos painéis
function resumoHoras(est) {
  const pct = Math.min(100, Math.round((est.horasCumpridas / est.horasMeta) * 100));
  const faltam = Math.max(0, est.horasMeta - est.horasCumpridas);
  return {
    pct,
    faltam,
    texto: faltam === 0 ? 'Meta cumprida' : `Faltam ${faltam}h`,
    cor: faltam === 0 ? 'text-emerald-700' : 'text-amber-700'
  };
}

// Atualiza o rótulo de um campo de arquivo com o nome escolhido
function mostrarArquivoEscolhido(labelId, input) {
  const lbl = document.getElementById(labelId);
  if (lbl && input.files && input.files[0]) {
    lbl.textContent = input.files[0].name;
    lbl.classList.remove('text-gray-500');
    lbl.classList.add('text-gray-900', 'font-medium');
  }
}

// ---------------------------------------------------------------------------
// Comunicação com a API
// ---------------------------------------------------------------------------

// Faz a requisição enviando a matrícula da sessão e lança erro com a mensagem do servidor
async function api(caminho, { metodo = 'POST', json, formData } = {}) {
  const sessao = getSession();
  const headers = {};
  if (sessao) headers['X-Matricula'] = sessao.matricula;

  let body;
  if (formData) {
    body = formData;
  } else if (json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(json);
  }

  const res = await fetch(caminho, { method: metodo, headers, body });
  const dados = await res.json().catch(() => ({}));
  if (!res.ok) {
    const erro = new Error(dados.error || 'Erro inesperado no servidor.');
    erro.campo = dados.campo; // campo do formulário com problema, quando o servidor informa
    throw erro;
  }
  return dados;
}

function getDB() {
  return api('/api/db', { metodo: 'GET' });
}

// Executa uma ação e mostra o erro em um alerta, se houver
async function executar(acao) {
  try {
    return await acao();
  } catch (err) {
    alert(err.message);
  }
}

async function resetDB() {
  await executar(async () => {
    await api('/api/reset');
    alert('Dados de demonstração restaurados!');
    window.location.reload();
  });
}

// ---------------------------------------------------------------------------
// Cabeçalho
// ---------------------------------------------------------------------------

async function renderHeader(roleLabel) {
  const user = getSession();
  const headerEl = document.getElementById('app-header');
  if (!user || !headerEl) return;

  headerEl.innerHTML = `
    <div class="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-md bg-emerald-700 text-white font-bold flex items-center justify-center text-sm">SI</div>
        <div>
          <span class="font-semibold text-sm text-gray-900 block leading-tight">Estágio Supervisionado</span>
          <span class="text-xs text-gray-500 block">FACSI • Unifesspa</span>
        </div>
      </div>

      <div class="flex items-center gap-4">
        <div class="relative" id="notif-area"></div>

        <div class="hidden sm:block h-6 w-px bg-gray-200"></div>

        <div class="hidden sm:block text-right text-xs">
          <p class="font-semibold text-gray-900">${escapeHtml(user.nome)}</p>
          <p class="text-gray-500">Mat. ${escapeHtml(user.matricula)} • ${escapeHtml(roleLabel)}</p>
        </div>

        <button onclick="logout()" class="px-3 py-1.5 rounded-md border border-gray-300 hover:bg-gray-50 text-xs font-medium text-gray-700">
          Sair
        </button>
      </div>
    </div>
  `;

  notifState.aberto = false;
  await atualizarNotificacoes();
  iniciarMonitorNotificacoes();
}

// ---------------------------------------------------------------------------
// Notificações (sininho, lista e avisos flutuantes)
// ---------------------------------------------------------------------------

const INTERVALO_NOTIFICACOES = 10000; // consulta o servidor a cada 10 segundos
const TITULO_ORIGINAL = document.title;

const notifState = {
  lista: [],
  aberto: false,
  monitor: null
};

// Ícone e cores de cada tipo de notificação
const TIPOS_NOTIFICACAO = {
  convite:   { icone: '✉', classe: 'bg-amber-100 text-amber-700' },
  aceite:    { icone: '✓', classe: 'bg-emerald-100 text-emerald-700' },
  envio:     { icone: '↑', classe: 'bg-sky-100 text-sky-700' },
  aprovacao: { icone: '✓', classe: 'bg-emerald-100 text-emerald-700' },
  devolucao: { icone: '↩', classe: 'bg-rose-100 text-rose-700' },
  horas:     { icone: '⏱', classe: 'bg-indigo-100 text-indigo-700' },
  conclusao: { icone: '★', classe: 'bg-emerald-600 text-white' },
  info:      { icone: '•', classe: 'bg-gray-100 text-gray-600' }
};

function tipoNotificacao(n) {
  return TIPOS_NOTIFICACAO[n.tipo] || TIPOS_NOTIFICACAO.info;
}

function iconeNotificacao(n, tamanho = 'w-8 h-8 text-sm') {
  const t = tipoNotificacao(n);
  return `<span class="${tamanho} shrink-0 rounded-full flex items-center justify-center font-bold ${t.classe}">${t.icone}</span>`;
}

// IDs das notificações que já viraram aviso flutuante (guardado por usuário)
function chaveVistas() {
  const sessao = getSession();
  return 'facsi_notifs_vistas_' + (sessao ? sessao.matricula : '');
}

function lerVistas() {
  try { return new Set(JSON.parse(localStorage.getItem(chaveVistas()) || '[]')); }
  catch { return new Set(); }
}

function salvarVistas(ids) {
  localStorage.setItem(chaveVistas(), JSON.stringify([...ids].slice(-200)));
}

async function atualizarNotificacoes() {
  if (!getSession()) return;
  let lista;
  try {
    lista = await api('/api/notificacoes', { metodo: 'GET' });
  } catch {
    return; // servidor fora do ar: mantém o que já está na tela
  }
  const mudou = JSON.stringify(lista) !== JSON.stringify(notifState.lista);
  notifState.lista = lista;
  // Só redesenha se algo mudou (ou se o sininho ainda não foi desenhado), para não perder a rolagem da lista
  if (mudou || !document.querySelector('#notif-area button')) renderNotificacoes();
  avisarNovas();
}

function iniciarMonitorNotificacoes() {
  if (notifState.monitor) return;
  notifState.monitor = setInterval(() => {
    if (!document.hidden) atualizarNotificacoes();
  }, INTERVALO_NOTIFICACOES);
  // Ao voltar para a aba, atualiza na hora
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) atualizarNotificacoes();
  });
}

function renderNotificacoes() {
  const area = document.getElementById('notif-area');
  if (!area) return;

  const lista = notifState.lista;
  const naoLidas = lista.filter(n => !n.lida).length;
  document.title = naoLidas > 0 ? `(${naoLidas}) ${TITULO_ORIGINAL}` : TITULO_ORIGINAL;

  area.innerHTML = `
    <button onclick="toggleNotifs()" class="relative p-2 rounded-lg ${notifState.aberto ? 'bg-gray-100 text-gray-900' : 'text-gray-600'} hover:bg-gray-100 focus:outline-none" title="Notificações" aria-label="Notificações (${naoLidas} não lidas)">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
        <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
      </svg>
      ${naoLidas > 0 ? `<span class="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">${naoLidas > 9 ? '9+' : naoLidas}</span>` : ''}
    </button>

    <div id="notif-dropdown" class="${notifState.aberto ? '' : 'hidden'} absolute right-0 mt-2 w-96 max-w-[calc(100vw-2rem)] bg-white rounded-lg border border-gray-200 shadow-lg z-50 overflow-hidden">
      <div class="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
        <div>
          <span class="text-sm font-semibold text-gray-900">Notificações</span>
          <span class="ml-1 text-xs text-gray-500">${naoLidas > 0 ? `${naoLidas} não lida${naoLidas > 1 ? 's' : ''}` : 'tudo em dia'}</span>
        </div>
        ${naoLidas > 0 ? '<button onclick="marcarTodasLidas()" class="text-xs text-emerald-700 hover:underline font-medium">Marcar todas como lidas</button>' : ''}
      </div>
      <div class="max-h-96 overflow-y-auto divide-y divide-gray-100">
        ${lista.length === 0
          ? `<div class="px-4 py-10 text-center">
              <p class="text-sm font-medium text-gray-700">Nenhuma notificação</p>
              <p class="text-xs text-gray-500 mt-1">Avisos de convites, envios e aprovações aparecem aqui.</p>
            </div>`
          : lista.map(n => `
            <button type="button" onclick="abrirNotificacao('${escapeHtml(n.id)}')"
              class="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-gray-50 ${n.lida ? '' : 'bg-emerald-50/50'}">
              ${iconeNotificacao(n)}
              <span class="flex-1 min-w-0">
                <span class="block text-xs leading-snug ${n.lida ? 'text-gray-600' : 'text-gray-900 font-medium'}">${escapeHtml(n.texto)}</span>
                <span class="block text-[11px] text-gray-400 mt-1">${escapeHtml(formatarData(n.data))}</span>
              </span>
              ${n.lida ? '' : '<span class="mt-1.5 w-2 h-2 shrink-0 rounded-full bg-emerald-600" title="Não lida"></span>'}
            </button>
          `).join('')}
      </div>
    </div>
  `;
}

function toggleNotifs() {
  notifState.aberto = !notifState.aberto;
  renderNotificacoes();
}

// Fecha a lista de notificações ao clicar fora dela
document.addEventListener('click', e => {
  if (!e.target.isConnected) return; // elemento já foi redesenhado (clique dentro da própria lista)
  const area = document.getElementById('notif-area');
  if (notifState.aberto && area && !area.contains(e.target)) {
    notifState.aberto = false;
    renderNotificacoes();
  }
});

async function marcarTodasLidas() {
  await executar(async () => {
    await api('/api/notificacoes/lidas');
    await atualizarNotificacoes();
  });
}

// Marca como lida e abre a página/documento relacionado
async function abrirNotificacao(id) {
  const notif = notifState.lista.find(n => n.id === id);
  if (!notif) return;
  if (!notif.lida) {
    try { await api(`/api/notificacoes/${encodeURIComponent(id)}/lida`); } catch { /* segue mesmo assim */ }
  }
  if (!notif.link) {
    notifState.aberto = false;
    await atualizarNotificacoes();
    return;
  }
  const destino = new URL(notif.link, window.location.href);
  const mesmaPagina = destino.pathname === window.location.pathname && destino.search === window.location.search;
  window.location.assign(destino.href);
  if (mesmaPagina) window.location.reload(); // só o #hash mudou: recarrega para trazer dados novos
}

// ---- Avisos flutuantes (toasts) ----

// Mostra aviso para notificações não lidas que o usuário ainda não viu
function avisarNovas() {
  const vistas = lerVistas();
  const novas = notifState.lista.filter(n => !n.lida && !vistas.has(n.id));
  if (novas.length === 0) return;

  novas.slice(0, 3).reverse().forEach((n, i) => setTimeout(() => mostrarToast(n), i * 250));
  if (novas.length > 3) {
    setTimeout(() => mostrarToast({ id: '', tipo: 'info', texto: `E mais ${novas.length - 3} notificações novas no sininho.` }), 800);
  }
  novas.forEach(n => vistas.add(n.id));
  salvarVistas(vistas);
}

function containerToasts() {
  let el = document.getElementById('toast-container');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast-container';
    el.className = 'fixed bottom-6 right-6 z-[60] flex flex-col gap-3 w-80 max-w-[calc(100vw-3rem)]';
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  return el;
}

function mostrarToast(n, duracao = 6000) {
  const toast = document.createElement('div');
  toast.className = 'bg-white rounded-lg border border-gray-200 shadow-lg p-4 flex items-start gap-3 transition duration-300 opacity-0 translate-y-2';
  toast.innerHTML = `
    ${iconeNotificacao(n)}
    <div class="flex-1 min-w-0">
      <p class="text-[11px] font-semibold uppercase tracking-wide text-gray-400">Nova notificação</p>
      <p class="text-xs text-gray-900 font-medium leading-snug mt-0.5">${escapeHtml(n.texto)}</p>
      ${n.link ? `<button type="button" class="toast-abrir mt-2 text-xs font-semibold text-emerald-700 hover:underline">Ver agora →</button>` : ''}
    </div>
    <button type="button" class="toast-fechar text-gray-400 hover:text-gray-700 text-lg leading-none" aria-label="Fechar">×</button>
  `;

  const fechar = () => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  };
  toast.querySelector('.toast-fechar').addEventListener('click', fechar);
  const abrir = toast.querySelector('.toast-abrir');
  if (abrir) abrir.addEventListener('click', () => abrirNotificacao(n.id));

  containerToasts().appendChild(toast);
  requestAnimationFrame(() => toast.classList.remove('opacity-0', 'translate-y-2'));
  setTimeout(fechar, duracao);
}

// ---------------------------------------------------------------------------
// Destaque do documento vindo de uma notificação (#doc-anexo2)
// ---------------------------------------------------------------------------

function destacarDocumentoDaUrl() {
  if (!window.location.hash.startsWith('#doc-')) return;
  const el = document.getElementById(window.location.hash.slice(1));
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.add('ring-2', 'ring-emerald-500', 'ring-offset-2', 'ring-offset-gray-100');
  setTimeout(() => el.classList.remove('ring-2', 'ring-emerald-500', 'ring-offset-2', 'ring-offset-gray-100'), 2500);
}

// ---------------------------------------------------------------------------
// Rodapé
// ---------------------------------------------------------------------------

function renderFooter() {
  const footerEl = document.getElementById('app-footer');
  if (!footerEl) return;
  footerEl.innerHTML = `
    <div class="max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-500">
      <span>Universidade Federal do Sul e Sudeste do Pará (Unifesspa) — Desenvolvimento Web I</span>
      <button onclick="resetDB()" class="text-gray-400 hover:text-gray-700 underline">Restaurar dados de teste</button>
    </div>
  `;
}
