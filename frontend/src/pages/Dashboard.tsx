import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { BadgeDollarSign, CalendarCheck, Percent, RotateCcw, TicketCheck } from 'lucide-react'
import { obterIndicadoresDashboard } from '../servicos'
import type { IndicadoresDashboard as DadosDashboard } from '../tipos'
import type { RootState } from '../store'

const formatarMoeda = (valor: string) => new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
}).format(Number(valor))

const formatarPercentual = (valor: number) => `${valor.toFixed(2).replace('.', ',')}%`

function Dashboard() {
  const perfil = useSelector((estado: RootState) => estado.autenticacao.usuario?.perfil)
  const [dados, setDados] = useState<DadosDashboard | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (perfil !== 'GESTOR') {
      return
    }

    let ativo = true
    obterIndicadoresDashboard()
      .then((indicadores) => {
        if (ativo) setDados(indicadores)
      })
      .catch((falha: Error) => {
        if (ativo) setErro(falha.message)
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => { ativo = false }
  }, [perfil])

  return <section>
    <div className="titulo-secao">
      <div>
        <span className="sobretitulo"><span className="ponto-ao-vivo" /> VISÃO GERENCIAL</span>
        <h1>Dashboard</h1>
        <p>Acompanhe os principais resultados da casa de shows.</p>
      </div>
    </div>

    {perfil !== 'GESTOR' && <p className="mensagem-erro" role="alert">O dashboard é disponível apenas para gestores.</p>}
    {erro && <p className="mensagem-erro" role="alert">{erro}</p>}
    {perfil === 'GESTOR' && carregando && <p className="eventos-lista-vazia" role="status">Carregando indicadores...</p>}

    {dados && <div className="grade-kpis-dashboard" aria-label="Indicadores principais">
      <article className="cartao-kpi coral">
        <div className="kpi-cabecalho"><span>Faturamento total</span><BadgeDollarSign size={20} /></div>
        <strong>{formatarMoeda(dados.faturamentoTotal)}</strong>
        <small>Ingressos + consumo do bar</small>
      </article>
      <article className="cartao-kpi azul">
        <div className="kpi-cabecalho"><span>Taxa de ocupação</span><CalendarCheck size={20} /></div>
        <strong>{formatarPercentual(dados.taxaOcupacao)}</strong>
        <small>Ingressos confirmados</small>
      </article>
      <article className="cartao-kpi menta">
        <div className="kpi-cabecalho"><span>Taxa de check-in</span><TicketCheck size={20} /></div>
        <strong>{formatarPercentual(dados.taxaCheckin)}</strong>
        <small>Presentes entre os vendidos</small>
      </article>
      <article className="cartao-kpi ouro">
        <div className="kpi-cabecalho"><span>Ticket médio por presente</span><Percent size={20} /></div>
        <strong>{formatarMoeda(dados.ticketMedioPresente)}</strong>
        <small>Consumo dividido pelos presentes</small>
      </article>
      <article className="cartao-kpi coral">
        <div className="kpi-cabecalho"><span>Taxa de estorno</span><RotateCcw size={20} /></div>
        <strong>{formatarPercentual(dados.taxaEstorno)}</strong>
        <small>Estornos sobre todas as vendas</small>
      </article>
    </div>}
  </section>
}

export default Dashboard
