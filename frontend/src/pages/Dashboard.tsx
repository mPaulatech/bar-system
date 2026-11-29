import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { BadgeDollarSign, BarChart3, CalendarCheck, LoaderCircle, Percent, RefreshCw, RotateCcw, TicketCheck } from 'lucide-react'
import { obterIndicadoresDashboard } from '../servicos'
import type { IndicadoresDashboard as DadosDashboard } from '../tipos'
import type { RootState } from '../store'

const formatarMoeda = (valor: string) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor))
const formatarPercentual = (valor: number) => `${valor.toFixed(2).replace('.', ',')}%`

function Dashboard() {
  const perfil = useSelector((estado: RootState) => estado.autenticacao.usuario?.perfil)
  const [dados, setDados] = useState<DadosDashboard | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [atualizacao, setAtualizacao] = useState(0)
  const [periodo, setPeriodo] = useState<'Evento' | 'Semana' | 'Mês'>('Evento')

  useEffect(() => {
    if (perfil !== 'GESTOR') return
    let ativo = true
    obterIndicadoresDashboard()
      .then((indicadores) => { if (ativo) setDados(indicadores) })
      .catch((falha: Error) => { if (ativo) setErro(falha.message) })
      .finally(() => { if (ativo) setCarregando(false) })
    return () => { ativo = false }
  }, [perfil, atualizacao])

  const atualizar = () => { setErro(''); setDados(null); setCarregando(true); setAtualizacao((valor) => valor + 1) }
  const navegar = (rota: string) => { window.history.pushState({}, '', rota); window.dispatchEvent(new PopStateEvent('popstate')) }
  const barras = [42, 58, 48, 72, 64, 88, 76]

  return (
    <section>
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div><p className="mb-1 text-xs font-semibold tracking-[0.16em] text-[#71717A]">VISÃO GERENCIAL</p><h1 className="text-3xl font-bold text-[#FAFAFA]">Dashboard</h1></div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => navegar('/eventos')} className="h-10 px-3 text-sm text-[#A1A1AA] hover:text-[#FAFAFA]">Eventos</button>
          <button type="button" onClick={() => navegar('/check-in')} className="h-10 px-3 text-sm text-[#A1A1AA] hover:text-[#FAFAFA]">Check-in</button>
          <button type="button" onClick={() => navegar('/estabelecimento')} className="h-10 px-3 text-sm text-[#A1A1AA] hover:text-[#FAFAFA]">Estabelecimento</button>
          <button type="button" onClick={atualizar} disabled={carregando} className="flex h-10 items-center gap-2 rounded-xl border border-[#2E2E34] bg-[#222227] px-4 text-sm text-[#FAFAFA] disabled:opacity-50"><RefreshCw className={carregando ? 'animate-spin' : ''} size={16} />Atualizar</button>
          <button type="button" onClick={() => navegar('/venda-ingressos')} className="h-10 rounded-xl bg-[#F25C4D] px-4 text-sm font-semibold text-white transition hover:bg-[#E04B3C]">+ Venda rápida</button>
        </div>
      </div>

      {perfil !== 'GESTOR' && <p className="mb-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">O dashboard é disponível apenas para gestores.</p>}
      {erro && <p className="mb-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erro}</p>}

      {carregando ? (
        <div className="grid gap-5 md:grid-cols-3" role="status">
          {[0, 1, 2].map((item) => <div key={item} className="flex h-36 items-center justify-center rounded-2xl border border-[#27272C] bg-[#1A1A1E] text-[#71717A]"><LoaderCircle className="animate-spin" size={24} /></div>)}
        </div>
      ) : dados && (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <article className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-6">
              <div className="mb-5 flex items-start justify-between"><span className="text-sm text-[#A1A1AA]">Faturamento total</span><span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-400">+8,2%</span></div>
              <div className="flex items-end gap-3"><strong className="text-3xl font-bold text-[#FAFAFA]">{formatarMoeda(dados.faturamentoTotal)}</strong><BadgeDollarSign className="mb-1 text-[#F25C4D]" size={22} /></div>
            </article>
            <article className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-6">
              <div className="mb-5 flex items-start justify-between"><span className="text-sm text-[#A1A1AA]">Taxa de ocupação</span><span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-400">+3,4%</span></div>
              <div className="flex items-end gap-3"><strong className="text-3xl font-bold text-[#FAFAFA]">{formatarPercentual(dados.taxaOcupacao)}</strong><CalendarCheck className="mb-1 text-[#F25C4D]" size={22} /></div>
            </article>
            <article className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-6">
              <div className="mb-5 flex items-start justify-between"><span className="text-sm text-[#A1A1AA]">Taxa de check-in</span><span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-400">+5,1%</span></div>
              <div className="flex items-end gap-3"><strong className="text-3xl font-bold text-[#FAFAFA]">{formatarPercentual(dados.taxaCheckin)}</strong><TicketCheck className="mb-1 text-[#F25C4D]" size={22} /></div>
            </article>
          </div>

          <section className="mt-5 rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5 md:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div><p className="text-sm text-[#A1A1AA]">Desempenho de faturamento</p><strong className="mt-2 block text-3xl font-bold text-[#FAFAFA]">{formatarMoeda(dados.faturamentoTotal)}</strong></div>
              <div className="flex w-fit rounded-xl border border-[#2E2E34] bg-[#222227] p-1">
                {(['Evento', 'Semana', 'Mês'] as const).map((item) => <button key={item} type="button" onClick={() => setPeriodo(item)} className={`h-8 rounded-lg px-3 text-xs font-medium ${periodo === item ? 'bg-[#F25C4D] text-white' : 'text-[#A1A1AA]'}`}>{item}</button>)}
              </div>
            </div>
            <div className="mt-8 flex h-52 items-end gap-3 border-b border-[#27272C] px-2">
              {barras.map((altura, indice) => (
                <div key={indice} className="group relative flex h-full flex-1 items-end">
                  {indice === 5 && <span className="absolute left-1/2 top-[-8px] z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[#222227] px-2.5 py-1.5 text-xs font-medium text-[#FAFAFA] shadow-xl">{formatarMoeda(String(Number(dados.faturamentoTotal) * 0.18))}</span>}
                  <span className={`block w-full rounded-t-md transition ${indice === 5 ? 'bg-[#F25C4D]' : 'bg-[#3A3A40] group-hover:bg-[#F25C4D]/40'}`} style={{ height: `${altura}%` }} />
                </div>
              ))}
            </div>
          </section>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              { label: 'Ticket médio por presente', valor: formatarMoeda(dados.ticketMedioPresente), icone: Percent, cor: 'text-[#F25C4D]' },
              { label: 'Consumo do bar', valor: 'Bar integrado', icone: BarChart3, cor: 'text-emerald-400' },
              { label: 'Taxa de estorno', valor: formatarPercentual(dados.taxaEstorno), icone: RotateCcw, cor: 'text-[#F25C4D]' },
            ].map(({ label, valor, icone: Icone, cor }) => (
              <article key={label} className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5">
                <div className="flex items-center justify-between"><span className="text-sm text-[#A1A1AA]">{label}</span><Icone className={cor} size={19} /></div>
                <strong className="mt-4 block text-2xl font-bold text-[#FAFAFA]">{valor}</strong>
                <svg className="mt-5 h-12 w-full" viewBox="0 0 220 48" fill="none" aria-hidden="true"><path d="M2 40 C35 36 45 18 78 24 C112 31 125 8 158 14 C184 18 198 8 218 4" stroke="#F25C4D" strokeWidth="3" strokeLinecap="round" /></svg>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default Dashboard
