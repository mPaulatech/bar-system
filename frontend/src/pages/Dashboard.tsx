import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { BadgeDollarSign, CalendarCheck, LoaderCircle, Percent, RefreshCw, RotateCcw, TicketCheck } from 'lucide-react'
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
              <div className="mb-5 flex items-start justify-between"><span className="text-sm text-[#A1A1AA]">Faturamento total</span></div>
              <div className="flex items-end gap-3"><strong className="text-3xl font-bold text-[#FAFAFA]">{formatarMoeda(dados.faturamentoTotal)}</strong><BadgeDollarSign className="mb-1 text-[#F25C4D]" size={22} /></div>
            </article>
            <article className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-6">
              <div className="mb-5 flex items-start justify-between"><span className="text-sm text-[#A1A1AA]">Taxa de ocupação</span></div>
              <div className="flex items-end gap-3"><strong className="text-3xl font-bold text-[#FAFAFA]">{formatarPercentual(dados.taxaOcupacao)}</strong><CalendarCheck className="mb-1 text-[#F25C4D]" size={22} /></div>
            </article>
            <article className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-6">
              <div className="mb-5 flex items-start justify-between"><span className="text-sm text-[#A1A1AA]">Taxa de check-in</span></div>
              <div className="flex items-end gap-3"><strong className="text-3xl font-bold text-[#FAFAFA]">{formatarPercentual(dados.taxaCheckin)}</strong><TicketCheck className="mb-1 text-[#F25C4D]" size={22} /></div>
            </article>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              { label: 'Ticket médio por presente', valor: formatarMoeda(dados.ticketMedioPresente), icone: Percent, cor: 'text-[#F25C4D]' },
              { label: 'Taxa de estorno', valor: formatarPercentual(dados.taxaEstorno), icone: RotateCcw, cor: 'text-[#F25C4D]' },
            ].map(({ label, valor, icone: Icone, cor }) => (
              <article key={label} className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5">
                <div className="flex items-center justify-between"><span className="text-sm text-[#A1A1AA]">{label}</span><Icone className={cor} size={19} /></div>
                <strong className="mt-4 block text-2xl font-bold text-[#FAFAFA]">{valor}</strong>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

export default Dashboard
