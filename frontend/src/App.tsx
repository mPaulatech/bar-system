import { useEffect, useState, type FormEvent } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  Building2, CalendarDays, ChevronLeft, ChevronRight, Headphones,
  LayoutDashboard, LogIn, LogOut, MessageCircle, ShoppingCart, Users,
} from 'lucide-react'
import Checkin from './pages/Checkin'
import Chatbot from './pages/Chatbot'
import Clientes from './pages/Clientes'
import PaginaEstabelecimento from './pages/Estabelecimento'
import Eventos from './pages/Eventos'
import Pdv from './pages/Pdv'
import Publico from './pages/Publico'
import Dashboard from './pages/Dashboard'
import { cadastrarCasa, entrar } from './servicos/index'
import { entrar as entrarSessao, sair, type AppDispatch, type RootState } from './store'

type PropriedadesAcesso = {
  cadastro?: boolean
  mensagemSucesso?: string
  aoCadastrar?: () => void
  aoIniciarEnvio?: () => void
}

function Acesso({ cadastro = false, mensagemSucesso = '', aoCadastrar, aoIniciarEnvio }: PropriedadesAcesso) {
  const dispatch = useDispatch<AppDispatch>()
  const [dados, setDados] = useState<Record<string, string>>({})
  const [erro, setErro] = useState('')
  const alterar = (campo: string, valor: string) => setDados({ ...dados, [campo]: valor })
  const enviar = (evento: FormEvent) => {
    evento.preventDefault()
    setErro('')
    aoIniciarEnvio?.()
    if (cadastro && dados.senhaGestor !== dados.confirmarSenha) return setErro('As senhas não conferem.')
    const camposObrigatorios = cadastro
      ? ['nomeFantasia', 'razaoSocial', 'cnpj', 'emailContato', 'nomeGestor', 'emailGestor', 'senhaGestor']
      : ['email', 'senha']
    if (camposObrigatorios.some((campo) => !dados[campo]?.trim())) return setErro('Preencha todos os campos obrigatórios.')
    const acao = cadastro
      ? cadastrarCasa(dados).then(() => { aoCadastrar?.() })
      : entrar(dados.email, dados.senha).then((resposta) => {
          dispatch(entrarSessao(resposta))
          window.history.pushState({}, '', '/dashboard')
          window.dispatchEvent(new PopStateEvent('popstate'))
        })
    acao.catch((falha: Error) => setErro(falha.message))
  }
  const campo = (nome: string, rotulo: string, tipo = 'text', opcional = false) => (
    <label className="flex flex-col gap-2 text-sm text-[#A1A1AA]">
      {rotulo}{opcional && ' (opcional)'}
      <input className="h-11 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none transition focus:border-[#F25C4D]" type={tipo} value={dados[nome] ?? ''} onChange={(e) => alterar(nome, e.target.value)} />
    </label>
  )
  return (
    <main className="grid min-h-screen place-items-center bg-[#121214] p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-6 shadow-2xl md:p-8">
        <div className="mb-8 flex items-center justify-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F25C4D] text-white"><Headphones size={24} /></span>
          <div><strong className="block text-lg text-[#FAFAFA]">BACKSTAGE</strong><span className="text-xs text-[#71717A]">GESTÃO DE EVENTOS</span></div>
        </div>
        <div className="mb-6 text-center"><h1 className="text-3xl font-bold text-[#FAFAFA]">{cadastro ? 'Cadastre sua casa' : 'Entrar'}</h1><p className="mt-2 text-sm text-[#A1A1AA]">{cadastro ? 'Crie o acesso da sua casa de shows.' : 'Acesse o painel de gestão da sua casa.'}</p></div>
        {erro && <p className="mb-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erro}</p>}
        {mensagemSucesso && <p className="mb-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300" role="status">{mensagemSucesso}</p>}
        <form className={cadastro ? 'grid gap-4 md:grid-cols-2' : 'grid gap-4'} onSubmit={enviar}>
          {cadastro
            ? <>{campo('nomeFantasia', 'Nome fantasia *')}{campo('razaoSocial', 'Razão social *')}{campo('cnpj', 'CNPJ *')}{campo('emailContato', 'E-mail de contato *', 'email')}{campo('nomeGestor', 'Nome do gestor *')}{campo('cpfGestor', 'CPF do gestor', 'text', true)}{campo('emailGestor', 'E-mail do gestor *', 'email')}{campo('senhaGestor', 'Senha *', 'password')}{campo('confirmarSenha', 'Confirmar senha *', 'password')}</>
            : <>{campo('email', 'E-mail', 'email')}{campo('senha', 'Senha', 'password')}</>}
          <button className="mt-2 h-11 rounded-xl bg-[#F25C4D] text-sm font-semibold text-white transition hover:bg-[#E04B3C] md:col-span-2" type="submit">{cadastro ? 'Cadastrar casa' : 'Entrar'}</button>
        </form>
        <button className="mt-3 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] text-sm font-medium text-[#FAFAFA]" type="button" onClick={() => { aoIniciarEnvio?.(); window.history.pushState({}, '', cadastro ? '/login' : '/cadastro'); window.dispatchEvent(new PopStateEvent('popstate')) }}>{cadastro ? 'Já tenho uma conta' : 'Cadastrar uma casa'}</button>
      </div>
    </main>
  )
}

function App() {
  const caminho = window.location.pathname
  const [rota, setRota] = useState(caminho)
  const [mensagemSucesso, setMensagemSucesso] = useState('')
  const [recolhida, setRecolhida] = useState(false)
  const sessao = useSelector((estado: RootState) => estado.autenticacao)
  const dispatch = useDispatch<AppDispatch>()
  useEffect(() => {
    const atualizarRota = () => setRota(window.location.pathname)
    window.addEventListener('popstate', atualizarRota)
    return () => window.removeEventListener('popstate', atualizarRota)
  }, [])
  if (rota === '/login') return <Acesso mensagemSucesso={mensagemSucesso} aoIniciarEnvio={() => setMensagemSucesso('')} />
  if (rota === '/cadastro') return <Acesso cadastro aoIniciarEnvio={() => setMensagemSucesso('')} aoCadastrar={() => { setMensagemSucesso('Cadastro realizado com sucesso. Você já pode entrar com o e-mail do gestor.'); window.history.pushState({}, '', '/login'); setRota('/login') }} />
  const partesRotaPublica = rota.split('/')
  if (partesRotaPublica[1] === 'publico') return <Publico identificadorPublico={partesRotaPublica.length === 3 ? partesRotaPublica[2] : ''} />
  if (!sessao.token) { window.history.replaceState({}, '', '/login'); return <Acesso aoIniciarEnvio={() => setMensagemSucesso('')} /> }

  const dashboard = rota === '/dashboard' || rota === '/'
  const eventos = rota === '/eventos'
  const clientes = rota === '/clientes'
  const pdv = rota === '/pdv' || rota === '/venda-ingressos'
  const checkin = rota === '/checkin' || rota === '/check-in'
  const chatbot = rota === '/chatbot' || rota === '/sugestoes'
  const estabelecimento = rota === '/estabelecimento'
  const navegar = (destino: string) => { window.history.pushState({}, '', destino); setRota(destino) }
  const tituloPagina = dashboard ? 'Dashboard' : clientes ? 'Clientes' : pdv ? 'Venda de ingressos' : checkin ? 'Check-in' : estabelecimento ? 'Estabelecimento' : chatbot ? 'Sugestões' : 'Eventos'
  const nomeUsuario = sessao.usuario?.nome?.trim() || 'Marina Gestora'
  const cargoUsuario = sessao.usuario?.perfil === 'GESTOR' ? 'Gestora · Dona Bier' : 'Funcionário · Dona Bier'
  const inicialUsuario = nomeUsuario.split(' ').slice(0, 2).map((parte) => parte[0]).join('').toUpperCase()
  const itens = [
    { ativo: dashboard, destino: '/dashboard', titulo: 'Dashboard', icone: LayoutDashboard },
    { ativo: eventos, destino: '/eventos', titulo: 'Eventos', icone: CalendarDays },
    { ativo: clientes, destino: '/clientes', titulo: 'Clientes', icone: Users },
    { ativo: pdv, destino: '/venda-ingressos', titulo: 'Venda de ingressos', icone: ShoppingCart },
    { ativo: checkin, destino: '/check-in', titulo: 'Check-in', icone: LogIn },
    { ativo: chatbot, destino: '/sugestoes', titulo: 'Sugestões', icone: MessageCircle },
  ] as const
  const itensVisiveis = itens.filter(({ destino }) => destino !== '/clientes' || sessao.usuario?.perfil === 'GESTOR')

  return (
    <div className="min-h-screen bg-[#121214] text-[#FAFAFA]">
      <aside className={`fixed bottom-0 left-0 top-0 z-40 hidden flex-col bg-[#18181B] transition-[width] duration-200 md:flex ${recolhida ? 'w-20' : 'w-64'}`}>
        <div className="flex h-[72px] items-center gap-3 px-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F25C4D] text-white"><Headphones size={24} /></span>
          {!recolhida && <div className="min-w-0"><strong className="block text-sm tracking-wide text-[#FAFAFA]">BACKSTAGE</strong><span className="block text-xs text-[#71717A]">Dona Bier</span></div>}
        </div>
        <button type="button" title={recolhida ? 'Expandir menu' : 'Recolher menu'} aria-label={recolhida ? 'Expandir menu' : 'Recolher menu'} onClick={() => setRecolhida((valor) => !valor)} className="absolute -right-3.5 top-[58px] grid h-7 w-7 place-items-center rounded-full border border-[#2E2E34] bg-[#222227] text-[#A1A1AA]">
          {recolhida ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
        <nav className="flex-1 space-y-1 px-3 pt-5">
          {!recolhida && <span className="mb-2 block px-3 text-[11px] font-semibold tracking-[0.12em] text-[#71717A]">OPERACIONAL</span>}
          {itensVisiveis.map(({ ativo, destino, titulo, icone: Icone }) => (
            <button key={destino} type="button" title={recolhida ? titulo : undefined} onClick={() => navegar(destino)} className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm transition ${ativo ? recolhida ? 'justify-center bg-[#F25C4D] text-white' : 'bg-[#F25C4D]/15 text-[#F25C4D]' : recolhida ? 'justify-center text-[#A1A1AA] hover:bg-[#222227]' : 'text-[#A1A1AA] hover:bg-[#222227] hover:text-[#FAFAFA]'}`}>
              <Icone size={20} />{!recolhida && <span>{titulo}</span>}
            </button>
          ))}
          {sessao.usuario?.perfil === 'GESTOR' && (
            <button type="button" title={recolhida ? 'Estabelecimento' : undefined} onClick={() => navegar('/estabelecimento')} className={`flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm ${estabelecimento ? recolhida ? 'justify-center bg-[#F25C4D] text-white' : 'bg-[#F25C4D]/15 text-[#F25C4D]' : recolhida ? 'justify-center text-[#A1A1AA] hover:bg-[#222227]' : 'text-[#A1A1AA] hover:bg-[#222227] hover:text-[#FAFAFA]'}`}><Building2 size={20} />{!recolhida && <span>Estabelecimento</span>}</button>
          )}
        </nav>
        <div className="px-3 pb-3">
          {!recolhida && (
            <>
              <div className="mb-2 flex items-center gap-3 border-t border-[#27272C] px-1 py-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#3A332E] text-sm font-bold text-[#F6CDB3]">{inicialUsuario}</span>
                <div className="min-w-0"><strong className="block truncate text-sm text-[#FAFAFA]">{nomeUsuario}</strong><span className="block truncate text-xs text-[#71717A]">{cargoUsuario}</span></div>
              </div>
              <div className="rounded-2xl border border-[#27272C] bg-[#202024] p-2">
                <button type="button" onClick={() => navegar('/sugestoes')} className="flex h-9 w-full items-center gap-2 rounded-lg px-2 text-xs text-[#A1A1AA] hover:bg-[#222227] hover:text-[#FAFAFA]"><MessageCircle size={16} />Assistente Dona Bier</button>
                <button type="button" onClick={() => { dispatch(sair()); setMensagemSucesso(''); navegar('/login') }} className="flex h-9 w-full items-center gap-2 rounded-lg px-2 text-xs text-[#F25C4D] hover:bg-[#F25C4D]/10"><LogOut size={16} />Sair</button>
              </div>
            </>
          )}
        </div>
      </aside>

      <main className={`min-h-screen transition-[margin] duration-200 ${recolhida ? 'md:ml-20' : 'md:ml-64'}`}>
        <header className="sticky top-0 z-30 flex h-[72px] items-center border-b border-transparent bg-[#18181B] px-5 md:px-8">
          <div className="text-sm text-[#71717A]">Backstage <span className="mx-2 text-[#3F3F46]">/</span> <strong className="font-medium text-[#FAFAFA]">{tituloPagina}</strong></div>
        </header>
        <div className="min-h-[calc(100vh-72px)] rounded-tl-3xl border-l border-t border-[#27272C] bg-[#121214] pb-24 md:pb-8">
          <div className="mx-auto max-w-[1600px] px-4 py-6 md:px-8 md:py-8">
            {dashboard ? <Dashboard /> : clientes ? (sessao.usuario?.perfil === 'GESTOR' ? <Clientes /> : <Dashboard />) : pdv ? <Pdv /> : checkin ? <Checkin /> : estabelecimento ? <PaginaEstabelecimento /> : chatbot ? <Chatbot /> : <Eventos />}
          </div>
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-50 grid h-16 grid-cols-6 border-t border-[#27272C] bg-[#18181B] px-1 md:hidden">
        {itensVisiveis.map(({ ativo, destino, titulo, icone: Icone }) => (
          <button key={destino} type="button" title={titulo} onClick={() => navegar(destino)} className={`flex flex-col items-center justify-center gap-1 text-[10px] ${ativo ? 'text-[#F25C4D]' : 'text-[#71717A]'}`}><Icone size={20} /><span>{titulo === 'Venda de ingressos' ? 'Vendas' : titulo}</span></button>
        ))}
      </nav>
    </div>
  )
}

export default App
