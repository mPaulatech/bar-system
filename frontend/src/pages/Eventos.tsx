import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useSelector } from 'react-redux'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Music2, Pencil, Plus, RefreshCw, Ticket, X } from 'lucide-react'
import { atualizarEvento, atualizarTipoIngresso, criarEvento, criarTipoIngresso, listarEventos, listarTiposIngresso, obterResumoConsumoEvento } from '../servicos/index'
import type { DadosEvento, Evento, ResumoConsumoEvento, TipoIngresso } from '../tipos'
import type { RootState } from '../store'

const formatarData = (valor: string) => new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(valor))
const formatarMoeda = (valor: string) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor))

function Eventos() {
  const perfil = useSelector((estado: RootState) => estado.autenticacao.usuario?.perfil)
  const [eventos, setEventos] = useState<Evento[]>([])
  const [tipos, setTipos] = useState<TipoIngresso[]>([])
  const [eventoSelecionado, setEventoSelecionado] = useState<Evento | null>(null)
  const [resultadoConsumo, setResultadoConsumo] = useState<
    { eventoId: number; resumo: ResumoConsumoEvento }
    | { eventoId: number; erro: string }
    | null
  >(null)
  const [atualizacaoConsumo, setAtualizacaoConsumo] = useState(0)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('')
  const [generoMusical, setGeneroMusical] = useState('')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [pagina, setPagina] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(1)
  const requisicaoAtual = useRef(0)
  const [modalEvento, setModalEvento] = useState(false)
  const [modalLote, setModalLote] = useState(false)
  const [eventoEmEdicao, setEventoEmEdicao] = useState<number | null>(null)
  const [loteEmEdicao, setLoteEmEdicao] = useState<number | null>(null)
  const [formulario, setFormulario] = useState<DadosEvento>({ nome: '', generoMusical: '', atracoes: '', dataHora: '', duracaoHoras: 12, status: 'RASCUNHO' })
  const [lote, setLote] = useState({ nome: '', preco: '', quantidadeDisponivel: '' })
  const carregar = () => {
    const numeroRequisicao = ++requisicaoAtual.current
    setCarregando(true)
    listarEventos({
      pagina,
      limite: 20,
      nome: busca.trim(),
      status: status ? status as Evento['status'] : undefined,
      generoMusical: generoMusical.trim(),
      dataInicio: dataInicio ? `${dataInicio}T00:00:00.000Z` : undefined,
      dataFim: dataFim ? `${dataFim}T23:59:59.999Z` : undefined,
    })
      .then((resposta) => {
        if (numeroRequisicao !== requisicaoAtual.current) return
        setEventos(resposta.dados)
        setTotal(resposta.total)
        setTotalPaginas(resposta.totalPaginas)
      }).catch((falha: Error) => {
        if (numeroRequisicao === requisicaoAtual.current) setErro(falha.message)
      }).finally(() => {
        if (numeroRequisicao === requisicaoAtual.current) setCarregando(false)
      })
  }
  useEffect(carregar, [pagina, status, busca, generoMusical, dataInicio, dataFim])
  useEffect(() => {
    if (eventoSelecionado) listarTiposIngresso(eventoSelecionado.id).then(setTipos).catch((falha: Error) => setErro(falha.message))
  }, [eventoSelecionado])
  useEffect(() => {
    if (!eventoSelecionado || perfil !== 'GESTOR') return undefined

    let ativo = true
    obterResumoConsumoEvento(eventoSelecionado.id)
      .then((resumo) => {
        if (ativo) setResultadoConsumo({ eventoId: eventoSelecionado.id, resumo })
      })
      .catch((falha: Error) => {
        if (ativo) setResultadoConsumo({ eventoId: eventoSelecionado.id, erro: falha.message })
      })
    return () => { ativo = false }
  }, [eventoSelecionado, perfil, atualizacaoConsumo])
  const salvarEvento = (evento: FormEvent) => {
    evento.preventDefault()
    if (formulario.nome.trim().length < 2 || formulario.generoMusical.trim().length < 2 || !formulario.dataHora) return setErro('Preencha nome, gênero e data do evento.')
    const dados = { ...formulario, dataHora: new Date(formulario.dataHora).toISOString() }
    const operacao = eventoEmEdicao ? atualizarEvento(eventoEmEdicao, dados) : criarEvento(dados)
    operacao.then((atualizado) => {
      if (eventoEmEdicao && eventoSelecionado?.id === atualizado.id) setEventoSelecionado({ ...eventoSelecionado, ...atualizado })
      setModalEvento(false)
      setEventoEmEdicao(null)
      carregar()
    }).catch((falha: Error) => setErro(falha.message))
  }
  const salvarLote = (evento: FormEvent) => {
    evento.preventDefault()
    if (!eventoSelecionado || !lote.nome || Number(lote.preco) < 0 || !Number.isInteger(Number(lote.quantidadeDisponivel)) || Number(lote.quantidadeDisponivel) < 0) return setErro('Preencha corretamente os dados do lote.')
    const dados = { nome: lote.nome, preco: Number(lote.preco), quantidadeDisponivel: Number(lote.quantidadeDisponivel) }
    const operacao = loteEmEdicao ? atualizarTipoIngresso(eventoSelecionado.id, loteEmEdicao, dados) : criarTipoIngresso(eventoSelecionado.id, dados)
    operacao.then(() => { setModalLote(false); setLoteEmEdicao(null); listarTiposIngresso(eventoSelecionado.id).then(setTipos) }).catch((falha: Error) => setErro(falha.message))
  }
  const abrirEdicaoEvento = () => {
    if (!eventoSelecionado) return
    setEventoEmEdicao(eventoSelecionado.id)
    setFormulario({ nome: eventoSelecionado.nome, generoMusical: eventoSelecionado.generoMusical, atracoes: eventoSelecionado.atracoes, dataHora: new Date(eventoSelecionado.dataHora).toISOString().slice(0, 16), duracaoHoras: eventoSelecionado.duracaoHoras, status: eventoSelecionado.status })
    setModalEvento(true)
  }
  const abrirEdicaoLote = (tipo: TipoIngresso) => {
    setLoteEmEdicao(tipo.id)
    setLote({ nome: tipo.nome, preco: tipo.preco, quantidadeDisponivel: String(tipo.quantidadeDisponivel) })
    setModalLote(true)
  }
  const resultadoConsumoAtual = resultadoConsumo?.eventoId === eventoSelecionado?.id
    ? resultadoConsumo
    : null
  const carregandoConsumo = Boolean(
    eventoSelecionado && perfil === 'GESTOR' && !resultadoConsumoAtual,
  )
  return <section>
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-1 text-xs font-semibold tracking-[0.16em] text-[#71717A]">AGENDA DE SHOWS</p><h1 className="text-3xl font-bold text-[#FAFAFA]">Eventos</h1><p className="mt-2 text-sm text-[#A1A1AA]">Organize a programação e acompanhe as vendas de cada evento.</p></div><button className="flex h-11 items-center gap-2 rounded-xl bg-[#F25C4D] px-4 text-sm font-semibold text-white hover:bg-[#E04B3C]" onClick={() => { setEventoEmEdicao(null); setFormulario({ nome: '', generoMusical: '', atracoes: '', dataHora: '', duracaoHoras: 12, status: 'RASCUNHO' }); setModalEvento(true) }}><Plus size={20} />Novo evento</button></div>
    {erro && <div className="mb-4 flex items-center justify-between rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erro}<button onClick={() => setErro('')}><X size={20} /></button></div>}
    <section className="overflow-hidden rounded-2xl border border-[#27272C] bg-[#1A1A1E]">
      <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1 rounded-xl border border-[#2E2E34] bg-[#222227] p-1">
          {[['', 'Todos'], ['ATIVO', 'Ativos'], ['ENCERRADO', 'Encerrados']].map(([valor, titulo]) => <button key={valor} type="button" onClick={() => { setStatus(valor); setPagina(1) }} className={`h-8 rounded-lg px-3 text-xs font-medium ${status === valor ? 'bg-[#F25C4D] text-white' : 'text-[#A1A1AA]'}`}>{titulo}</button>)}
        </div>
        <div className="grid flex-wrap gap-2 sm:grid-cols-2 lg:flex lg:justify-end">
          <input className="h-10 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-sm text-[#FAFAFA] outline-none focus:border-[#F25C4D] lg:w-52" value={busca} onChange={(evento) => { setBusca(evento.target.value); setPagina(1) }} placeholder="Buscar por nome" aria-label="Buscar por nome" />
          <input className="h-10 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-sm text-[#FAFAFA] outline-none focus:border-[#F25C4D] lg:w-44" value={generoMusical} onChange={(evento) => { setGeneroMusical(evento.target.value); setPagina(1) }} placeholder="Gênero musical" aria-label="Filtrar por gênero musical" />
          <input className="h-10 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-sm text-[#FAFAFA] outline-none focus:border-[#F25C4D]" type="date" value={dataInicio} onChange={(evento) => { setDataInicio(evento.target.value); setPagina(1) }} aria-label="Data inicial" />
          <input className="h-10 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-sm text-[#FAFAFA] outline-none focus:border-[#F25C4D]" type="date" value={dataFim} onChange={(evento) => { setDataFim(evento.target.value); setPagina(1) }} aria-label="Data final" />
        </div>
      </div>
      <div className="divide-y divide-[#27272C] border-t border-[#27272C]">
        {carregando ? <p className="py-12 text-center text-sm text-[#71717A]" role="status">Carregando eventos...</p>
          : eventos.length === 0 ? <div className="grid min-h-48 place-items-center gap-2 text-center"><CalendarDays className="text-[#F25C4D]" size={26} /><strong className="text-[#FAFAFA]">Nenhum evento encontrado</strong><span className="text-sm text-[#71717A]">Ajuste os filtros ou cadastre um novo evento.</span></div>
            : eventos.map((evento) => <button className={`grid w-full gap-3 px-5 py-4 text-left transition hover:bg-[#222227] md:grid-cols-[minmax(220px,1fr)_180px_120px] ${eventoSelecionado?.id === evento.id ? 'bg-[#F25C4D]/10' : ''}`} key={evento.id} onClick={() => setEventoSelecionado(evento)}>
              <span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F25C4D]/15 text-[#F25C4D]"><Music2 size={20} /></span><span className="min-w-0"><strong className="block truncate text-sm text-[#FAFAFA]">{evento.nome}</strong><small className="text-xs text-[#71717A]">{evento.generoMusical} · {evento.atracoes || 'Sem atrações'}</small></span></span>
              <span className="flex items-center gap-2 text-xs text-[#A1A1AA]"><CalendarDays size={18} />{formatarData(evento.dataHora)}</span>
              <span className={`ml-auto w-fit rounded-full px-3 py-1 text-xs font-semibold ${evento.esgotado ? 'bg-amber-500/15 text-amber-400' : evento.status === 'ATIVO' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-[#222227] text-[#A1A1AA]'}`}>• {evento.esgotado ? 'Esgotado' : evento.status}</span>
            </button>)}
      </div>
      <footer className="flex items-center justify-between border-t border-[#27272C] px-5 py-4 text-xs text-[#71717A]"><span>Exibindo <strong className="text-[#A1A1AA]">{eventos.length}</strong> de <strong className="text-[#A1A1AA]">{total}</strong> eventos</span><div className="flex items-center gap-2"><button className="grid h-8 w-8 place-items-center rounded-lg border border-[#2E2E34] bg-[#222227] disabled:opacity-40" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}><ChevronLeft size={18} /></button><span>{pagina} de {totalPaginas}</span><button className="grid h-8 w-8 place-items-center rounded-lg border border-[#2E2E34] bg-[#222227] disabled:opacity-40" disabled={pagina >= totalPaginas} onClick={() => setPagina(pagina + 1)}><ChevronRight size={18} /></button></div></footer>
    </section>
    {eventoSelecionado && <section className="mt-5 rounded-2xl border border-[#27272C] bg-[#1A1A1E]"><div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs text-[#71717A]">LOTES DE INGRESSO</p><h2 className="mt-1 text-xl font-semibold text-[#FAFAFA]">{eventoSelecionado.nome}</h2></div><div className="flex gap-2"><button className="h-10 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-sm text-[#FAFAFA]" onClick={abrirEdicaoEvento}><Pencil className="mr-2 inline" size={17} />Editar evento</button><button className="h-10 rounded-xl bg-[#F25C4D] px-3 text-sm text-white" onClick={() => { setLoteEmEdicao(null); setLote({ nome: '', preco: '', quantidadeDisponivel: '' }); setModalLote(true) }}><Plus className="mr-2 inline" size={17} />Novo lote</button></div></div>{tipos.length === 0 ? <p className="border-t border-[#27272C] py-10 text-center text-sm text-[#71717A]">Nenhum lote cadastrado.</p> : <div className="divide-y divide-[#27272C] border-t border-[#27272C]">{tipos.map((tipo) => <div className="grid items-center gap-3 px-5 py-4 md:grid-cols-[1fr_100px_160px_40px]" key={tipo.id}><span className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F25C4D]/15 text-[#F25C4D]"><Ticket size={20} /></span><strong className="text-sm text-[#FAFAFA]">{tipo.nome}</strong></span><span className="text-sm text-[#FAFAFA]">{formatarMoeda(tipo.preco)}</span><span className="text-xs text-[#71717A]">{tipo.quantidadeRestante} disponíveis</span><button className="grid h-9 w-9 place-items-center rounded-lg border border-[#2E2E34] bg-[#222227] text-[#A1A1AA]" onClick={() => abrirEdicaoLote(tipo)} aria-label={`Editar ${tipo.nome}`}><Pencil size={17} /></button></div>)}</div>}</section>}
    {eventoSelecionado && perfil === 'GESTOR' && <section className="mt-5 rounded-2xl border border-[#27272C] bg-[#1A1A1E]" aria-label="Resumo de consumo do evento">
      <div className="flex items-center justify-between p-5">
        <div><p className="text-xs text-[#71717A]">INTELIGÊNCIA DO EVENTO</p><h2 className="mt-1 text-xl font-semibold text-[#FAFAFA]">Consumo do bar</h2></div>
        <button className="flex h-10 items-center gap-2 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-sm text-[#FAFAFA]" type="button" disabled={carregandoConsumo} onClick={() => {
          setResultadoConsumo(null)
          setAtualizacaoConsumo((atual) => atual + 1)
        }}><RefreshCw size={18} /> Atualizar</button>
      </div>
      {carregandoConsumo && <p className="px-5 py-10 text-center text-sm text-[#71717A]" role="status">Carregando dados de consumo...</p>}
      {resultadoConsumoAtual && 'erro' in resultadoConsumoAtual && <p className="mx-5 mb-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{resultadoConsumoAtual.erro}</p>}
      {resultadoConsumoAtual && 'resumo' in resultadoConsumoAtual && <div className="grid gap-3 px-5 pb-5 md:grid-cols-3">
        <article className="rounded-xl border border-[#27272C] bg-[#222227] p-4"><span className="text-xs text-[#71717A]">Faturamento do bar</span><strong className="mt-2 block text-2xl font-bold text-[#FAFAFA]">{formatarMoeda(resultadoConsumoAtual.resumo.faturamentoBar)}</strong></article>
        <article className="rounded-xl border border-[#27272C] bg-[#222227] p-4"><span className="text-xs text-[#71717A]">Presentes no check-in</span><strong className="mt-2 block text-2xl font-bold text-[#FAFAFA]">{resultadoConsumoAtual.resumo.presentesCheckin}</strong></article>
        <article className="rounded-xl border border-[#27272C] bg-[#222227] p-4"><span className="text-xs text-[#71717A]">Ticket médio geral</span><strong className="mt-2 block text-2xl font-bold text-[#FAFAFA]">{resultadoConsumoAtual.resumo.ticketMedioGeral === null ? 'Sem check-ins' : formatarMoeda(resultadoConsumoAtual.resumo.ticketMedioGeral)}</strong></article>
      </div>}
    </section>}
    {modalEvento && <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4"><form className="grid max-h-[90vh] w-full max-w-lg gap-4 overflow-y-auto rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5" onSubmit={salvarEvento}><div className="flex items-center justify-between"><h2 className="text-xl font-semibold text-[#FAFAFA]">{eventoEmEdicao ? 'Editar evento' : 'Novo evento'}</h2><button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-[#2E2E34] bg-[#222227]" onClick={() => setModalEvento(false)}><X size={20} /></button></div>{([['Nome', 'nome'], ['Gênero musical', 'generoMusical'], ['Atrações', 'atracoes']] as const).map(([rotulo, campo]) => <label key={campo} className="text-sm text-[#A1A1AA]">{rotulo}<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={campo === 'atracoes' ? formulario.atracoes ?? '' : formulario[campo]} onChange={(e) => setFormulario({ ...formulario, [campo]: e.target.value })} required={campo !== 'atracoes'} /></label>)}<label className="text-sm text-[#A1A1AA]">Data e hora<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" type="datetime-local" value={formulario.dataHora} onChange={(e) => setFormulario({ ...formulario, dataHora: e.target.value })} required /></label><div className="grid grid-cols-2 gap-3"><label className="text-sm text-[#A1A1AA]">Duração em horas<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA]" type="number" min="1" max="72" value={formulario.duracaoHoras} onChange={(e) => setFormulario({ ...formulario, duracaoHoras: Number(e.target.value) })} /></label><label className="text-sm text-[#A1A1AA]">Status<select className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA]" value={formulario.status} onChange={(e) => setFormulario({ ...formulario, status: e.target.value as Evento['status'] })}><option value="RASCUNHO">Rascunho</option><option value="ATIVO">Ativo</option><option value="ENCERRADO">Encerrado</option></select></label></div><div className="flex justify-end gap-2"><button type="button" className="h-10 rounded-xl border border-[#2E2E34] bg-[#222227] px-4 text-sm text-[#FAFAFA]" onClick={() => setModalEvento(false)}>Cancelar</button><button className="h-10 rounded-xl bg-[#F25C4D] px-4 text-sm font-semibold text-white"><Check className="mr-2 inline" size={17} />Salvar</button></div></form></div>}
    {modalLote && eventoSelecionado && <div className="fixed inset-0 z-[60] grid place-items-center bg-black/70 p-4"><form className="grid w-full max-w-md gap-4 rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5" onSubmit={salvarLote}><div className="flex items-center justify-between"><h2 className="text-xl font-semibold text-[#FAFAFA]">{loteEmEdicao ? 'Editar lote' : 'Novo lote'}</h2><button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-[#2E2E34] bg-[#222227]" onClick={() => setModalLote(false)}><X size={20} /></button></div><p className="text-sm text-[#71717A]">Evento: {eventoSelecionado.nome}</p><label className="text-sm text-[#A1A1AA]">Nome do lote<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={lote.nome} onChange={(e) => setLote({ ...lote, nome: e.target.value })} required /></label><label className="text-sm text-[#A1A1AA]">Preço (R$)<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" inputMode="decimal" value={lote.preco} onChange={(e) => setLote({ ...lote, preco: e.target.value.replace(',', '.') })} required /></label><label className="text-sm text-[#A1A1AA]">Quantidade disponível<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" type="number" min="0" value={lote.quantidadeDisponivel} onChange={(e) => setLote({ ...lote, quantidadeDisponivel: e.target.value })} required /></label><div className="flex justify-end gap-2"><button type="button" className="h-10 rounded-xl border border-[#2E2E34] bg-[#222227] px-4 text-sm text-[#FAFAFA]" onClick={() => setModalLote(false)}>Cancelar</button><button className="h-10 rounded-xl bg-[#F25C4D] px-4 text-sm font-semibold text-white">{loteEmEdicao ? 'Salvar lote' : 'Criar lote'}</button></div></form></div>}
  </section>
}
export default Eventos
