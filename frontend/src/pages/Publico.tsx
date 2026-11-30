import { useEffect, useState, type FormEvent } from 'react'
import { CalendarDays, CheckCircle2, Clock3, Headphones, LoaderCircle, Minus, Plus, Ticket } from 'lucide-react'
import { criarCompraPublica, listarEventosPublicos, listarLotesPublicos, obterEstabelecimentoPublico } from '../servicos'
import type { EstabelecimentoPublico, EventoPublico, LoteIngressoPublico, RespostaCompraPublica } from '../tipos'

type PropriedadesPublico = {
  identificadorPublico: string
}

function decodificarIdentificador(identificadorPublico: string) {
  try {
    const identificador = decodeURIComponent(identificadorPublico)
    return /^[A-Za-z0-9_-]+$/.test(identificador) ? identificador : ''
  } catch {
    return ''
  }
}

function formatarData(dataHora: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(dataHora))
}

function formatarPreco(preco: string) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(preco))
}

function mascararCpf(valor: string) {
  return valor.replace(/\D/g, '').slice(0, 11)
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2')
}

function cpfValido(valor: string) {
  const cpf = valor.replace(/\D/g, '')
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false
  let soma = 0
  for (let indice = 0; indice < 9; indice += 1) soma += Number(cpf[indice]) * (10 - indice)
  let digito = (soma * 10) % 11
  if (digito === 10) digito = 0
  if (digito !== Number(cpf[9])) return false
  soma = 0
  for (let indice = 0; indice < 10; indice += 1) soma += Number(cpf[indice]) * (11 - indice)
  digito = (soma * 10) % 11
  if (digito === 10) digito = 0
  return digito === Number(cpf[10])
}

function emailValido(valor: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim())
}

function Publico({ identificadorPublico }: PropriedadesPublico) {
  const [estabelecimento, setEstabelecimento] = useState<EstabelecimentoPublico | null>(null)
  const [eventos, setEventos] = useState<EventoPublico[]>([])
  const [eventoSelecionado, setEventoSelecionado] = useState<EventoPublico | null>(null)
  const [lotes, setLotes] = useState<LoteIngressoPublico[]>([])
  const [carregando, setCarregando] = useState(true)
  const [carregandoLotes, setCarregandoLotes] = useState(false)
  const [erro, setErro] = useState('')
  const [erroLotes, setErroLotes] = useState('')
  const [loteSelecionado, setLoteSelecionado] = useState<LoteIngressoPublico | null>(null)
  const [quantidade, setQuantidade] = useState(1)
  const [nome, setNome] = useState('')
  const [cpf, setCpf] = useState('')
  const [email, setEmail] = useState('')
  const [consentimentoMarketing, setConsentimentoMarketing] = useState(false)
  const [pagamentoSimulado, setPagamentoSimulado] = useState<'APROVADO' | 'RECUSADO'>('APROVADO')
  const [revisandoPedido, setRevisandoPedido] = useState(false)
  const [processandoPagamento, setProcessandoPagamento] = useState(false)
  const [respostaCompra, setRespostaCompra] = useState<RespostaCompraPublica | null>(null)
  const [chaveIdempotencia] = useState(() => crypto.randomUUID())
  const identificadorDecodificado = decodificarIdentificador(identificadorPublico)
  const identificadorInvalido = !identificadorDecodificado
  const mensagemErro = erro || (identificadorInvalido ? 'O identificador público informado é inválido.' : '')
  const carregandoAtual = !identificadorInvalido && carregando

  useEffect(() => {
    if (identificadorInvalido) return
    Promise.all([
      obterEstabelecimentoPublico(identificadorDecodificado),
      listarEventosPublicos(identificadorDecodificado),
    ])
      .then(([dadosEstabelecimento, dadosEventos]) => {
        setEstabelecimento(dadosEstabelecimento)
        setEventos(dadosEventos)
      })
      .catch((falha: Error) => setErro(falha.message))
      .finally(() => setCarregando(false))
  }, [identificadorDecodificado, identificadorInvalido])

  function selecionarEvento(evento: EventoPublico) {
    setEventoSelecionado(evento)
    setLotes([])
    setLoteSelecionado(null)
    setQuantidade(1)
    setRevisandoPedido(false)
    setRespostaCompra(null)
    setErroLotes('')
    setCarregandoLotes(true)
    listarLotesPublicos(identificadorDecodificado, evento.id)
      .then(setLotes)
      .catch((falha: Error) => setErroLotes(falha.message))
      .finally(() => setCarregandoLotes(false))
  }

  function selecionarLote(lote: LoteIngressoPublico) {
    setLoteSelecionado(lote)
    setQuantidade(1)
    setRevisandoPedido(false)
    setRespostaCompra(null)
    setErro('')
  }

  function ajustarQuantidade(valor: number) {
    if (!loteSelecionado) return
    setQuantidade(Math.max(1, Math.min(loteSelecionado.quantidadeDisponivel, valor || 1)))
    setRevisandoPedido(false)
  }

  function revisarPedido(eventoFormulario: FormEvent<HTMLFormElement>) {
    eventoFormulario.preventDefault()
    if (!eventoSelecionado || !loteSelecionado) return setErro('Selecione um lote disponível para continuar.')
    if (quantidade < 1 || quantidade > loteSelecionado.quantidadeDisponivel) {
      return setErro('Informe uma quantidade entre 1 e o estoque disponível.')
    }
    if (!nome.trim()) return setErro('Informe seu nome completo.')
    if (!cpfValido(cpf)) return setErro('Informe um CPF válido.')
    if (!emailValido(email)) return setErro('Informe um e-mail válido.')
    setErro('')
    setRevisandoPedido(true)
  }

  async function confirmarPagamento() {
    if (!eventoSelecionado || !loteSelecionado || processandoPagamento) return
    setErro('')
    setProcessandoPagamento(true)
    try {
      const resposta = await criarCompraPublica(identificadorDecodificado, {
        eventoId: eventoSelecionado.id,
        ingressoTipoId: loteSelecionado.id,
        quantidade,
        nome: nome.trim(),
        cpf,
        email: email.trim(),
        chaveIdempotencia,
        pagamentoSimulado,
        consentimentoMarketing,
      })
      setRespostaCompra(resposta)
    } catch (falha) {
      setErro((falha as Error).message)
    } finally {
      setProcessandoPagamento(false)
    }
  }

  const valorTotal = loteSelecionado ? Number(loteSelecionado.preco) * quantidade : 0

  return (
    <main className="min-h-screen bg-[#121214] px-4 py-8 text-[#FAFAFA]">
      <div className="mx-auto mb-6 flex max-w-2xl items-center justify-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F25C4D] text-white"><Headphones size={24} /></span>
        <span><strong className="block text-base">BACKSTAGE</strong><span className="block text-xs text-[#71717A]">GESTÃO DE EVENTOS</span></span>
      </div>
      <section className="mx-auto max-w-2xl rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5 md:p-8">
        {carregandoAtual && <div className="flex min-h-32 items-center justify-center gap-3 text-sm text-[#A1A1AA]" role="status"><LoaderCircle className="animate-spin" size={23} /><span>Carregando os dados do estabelecimento...</span></div>}
        {!carregandoAtual && mensagemErro && <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{mensagemErro}</p>}
        {!carregandoAtual && !mensagemErro && estabelecimento && (
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#71717A]">ESTABELECIMENTO</p>
            <h1 className="mt-2 text-3xl font-bold text-[#FAFAFA]">{estabelecimento.nomeFantasia}</h1>
            <section className="mt-6" aria-labelledby="eventos-titulo">
              <div className="mb-3">
                <p className="text-xs text-[#71717A]">PROGRAMAÇÃO</p>
                <h2 className="mt-1 text-xl font-semibold text-[#FAFAFA]" id="eventos-titulo">Escolha seu evento</h2>
              </div>
              {eventos.length === 0 && <p className="rounded-xl border border-[#27272C] bg-[#222227] p-4 text-sm text-[#71717A]">Nenhum evento disponível no momento.</p>}
              <div className="grid gap-3">
                {eventos.map((evento) => (
                  <button
                    className={`rounded-xl border p-4 text-left ${eventoSelecionado?.id === evento.id ? 'border-[#F25C4D] bg-[#F25C4D]/15' : 'border-[#27272C] bg-[#222227]'}`}
                    key={evento.id}
                    type="button"
                    onClick={() => selecionarEvento(evento)}
                  >
                    <span className="block text-xs text-[#F25C4D]">{evento.generoMusical}</span>
                    <strong className="mt-1 block text-[#FAFAFA]">{evento.nome}</strong>
                    <span className="mt-2 flex items-center gap-2 text-xs text-[#A1A1AA]"><CalendarDays size={14} />{formatarData(evento.dataHora)}</span>
                    <span className="mt-1 flex items-center gap-2 text-xs text-[#A1A1AA]"><Clock3 size={14} />{evento.duracaoHoras} horas de duração</span>
                    {evento.atracoes && <span className="mt-2 block text-xs text-[#71717A]">{evento.atracoes}</span>}
                  </button>
                ))}
              </div>
            </section>
            {eventoSelecionado && (
              <section className="mt-6" aria-labelledby="lotes-titulo">
                <div className="mb-3">
                  <p className="text-xs text-[#71717A]">INGRESSOS</p>
                  <h2 className="mt-1 text-xl font-semibold text-[#FAFAFA]" id="lotes-titulo">Lotes disponíveis</h2>
                </div>
                {carregandoLotes && <div className="flex items-center gap-2 text-sm text-[#71717A]" role="status"><LoaderCircle className="animate-spin" size={18} /><span>Carregando lotes...</span></div>}
                {!carregandoLotes && erroLotes && <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erroLotes}</p>}
                {!carregandoLotes && !erroLotes && lotes.length === 0 && <p className="rounded-xl border border-[#27272C] bg-[#222227] p-4 text-sm text-[#71717A]">Nenhum lote disponível para este evento.</p>}
                {!carregandoLotes && !erroLotes && lotes.length > 0 && (
                  <div className="grid gap-3">
                    {lotes.map((lote) => (
                      <button
                        className={`flex items-center gap-3 rounded-xl border p-4 text-left ${loteSelecionado?.id === lote.id ? 'border-[#F25C4D] bg-[#F25C4D]/15' : 'border-[#27272C] bg-[#222227]'}`}
                        key={lote.id}
                        type="button"
                        onClick={() => selecionarLote(lote)}
                      >
                        <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#F25C4D]/15 text-[#F25C4D]"><Ticket size={17} /></span>
                        <div className="flex-1">
                          <strong className="block text-sm text-[#FAFAFA]">{lote.nome}</strong>
                          <span className="text-xs text-[#71717A]">{lote.quantidadeDisponivel} disponíveis</span>
                        </div>
                        <b className="text-sm text-[#FAFAFA]">{formatarPreco(lote.preco)}</b>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}
            {respostaCompra && eventoSelecionado && loteSelecionado ? (
              <section className="mt-6 grid gap-4 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5 text-center" aria-live="polite">
                <CheckCircle2 className="mx-auto text-emerald-400" size={34} />
                <p className="text-xs font-semibold tracking-[0.16em] text-emerald-400">COMPRA CONFIRMADA</p>
                <h2 className="text-2xl font-bold text-[#FAFAFA]">Seu pedido foi aprovado</h2>
                <p className="text-xs text-[#A1A1AA]">Pagamento e envio de e-mail simulados para fins acadêmicos.</p>
                <div className="grid gap-2 text-left">
                  <p className="flex justify-between gap-3 text-sm text-[#A1A1AA]"><span>Evento</span><strong className="text-right text-[#FAFAFA]">{eventoSelecionado.nome}</strong></p>
                  <p><span>Lote</span><strong>{loteSelecionado.nome}</strong></p>
                  <p><span>Quantidade</span><strong>{respostaCompra.quantidade}</strong></p>
                  <p><span>Total</span><strong>{formatarPreco(respostaCompra.valorTotal)}</strong></p>
                  <p><span>Compra</span><strong>#{respostaCompra.compraId}</strong></p>
                  <p><span>Pagamento</span><strong>{respostaCompra.statusPagamento}</strong></p>
                </div>
                <div className="grid gap-2 border-t border-emerald-400/30 pt-4">
                  <span className="text-xs text-emerald-400">CÓDIGOS DOS INGRESSOS</span>
                  {respostaCompra.vendas.map((venda) => <strong className="rounded-lg bg-[#192B26] px-3 py-2 font-mono text-emerald-300" key={venda.id}>{venda.codigoIngresso}</strong>)}
                </div>
                <p className="text-xs text-[#A1A1AA]">Envio transacional simulado: concluído.</p>
              </section>
            ) : loteSelecionado && eventoSelecionado && (
              <form className="mt-6" onSubmit={revisarPedido}>
                <div className="mb-3">
                  <p className="text-xs text-[#71717A]">IDENTIFICAÇÃO</p>
                  <h2 className="mt-1 text-xl font-semibold text-[#FAFAFA]">Dados do comprador</h2>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="text-sm text-[#A1A1AA]">
                    Nome completo
                    <input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={nome} onChange={(evento) => { setNome(evento.target.value); setRevisandoPedido(false) }} placeholder="Seu nome completo" required />
                  </label>
                  <label className="text-sm text-[#A1A1AA]">
                    CPF
                    <input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={cpf} onChange={(evento) => { setCpf(mascararCpf(evento.target.value)); setRevisandoPedido(false) }} placeholder="000.000.000-00" inputMode="numeric" maxLength={14} required />
                  </label>
                  <label className="text-sm text-[#A1A1AA] md:col-span-2">
                    E-mail
                    <input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={email} onChange={(evento) => { setEmail(evento.target.value); setRevisandoPedido(false) }} placeholder="voce@exemplo.com" type="email" required />
                  </label>
                  <label className="flex items-start gap-2 text-xs text-[#A1A1AA] md:col-span-2">
                    <input className="mt-0.5 accent-[#F25C4D]" type="checkbox" checked={consentimentoMarketing} onChange={(evento) => setConsentimentoMarketing(evento.target.checked)} />
                    <span>Quero receber novidades e ofertas deste estabelecimento.</span>
                  </label>
                </div>
                <div className="mt-5 rounded-xl border border-[#27272C] bg-[#222227] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#71717A]">RESUMO DO PEDIDO</span>
                    <strong className="text-sm text-[#FAFAFA]">{loteSelecionado.nome}</strong>
                  </div>
                  <div className="mt-4 flex items-center gap-3 text-sm text-[#A1A1AA]">
                    <span>Quantidade</span>
                    <div className="flex items-center gap-1" aria-label="Quantidade de ingressos">
                      <button
                        type="button"
                        aria-label="Diminuir quantidade"
                        onClick={() => ajustarQuantidade(quantidade - 1)}
                        disabled={quantidade <= 1}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-[#2E2E34] bg-[#1A1A1E] disabled:opacity-40"
                      >
                        <Minus size={16} strokeWidth={2.5} />
                      </button>
                      <span className="grid h-8 w-8 place-items-center text-[#FAFAFA]" aria-live="polite">{quantidade}</span>
                      <button
                        type="button"
                        aria-label="Aumentar quantidade"
                        onClick={() => ajustarQuantidade(quantidade + 1)}
                        disabled={quantidade >= loteSelecionado.quantidadeDisponivel}
                        className="grid h-8 w-8 place-items-center rounded-lg border border-[#2E2E34] bg-[#1A1A1E] disabled:opacity-40"
                      >
                        <Plus size={16} strokeWidth={2.5} />
                      </button>
                    </div>
                    <small>máx. {loteSelecionado.quantidadeDisponivel}</small>
                  </div>
                  <div className="mt-4 flex justify-between text-sm text-[#A1A1AA]"><span>Preço unitário</span><strong className="text-[#FAFAFA]">{formatarPreco(loteSelecionado.preco)}</strong></div>
                  <div className="mt-2 flex justify-between text-sm text-[#A1A1AA]"><span>Total</span><strong className="text-lg text-[#F25C4D]">{formatarPreco(String(valorTotal))}</strong></div>
                </div>
                {erro && <p className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erro}</p>}
                <button className="mt-4 h-11 w-full rounded-xl bg-[#F25C4D] text-sm font-semibold text-white hover:bg-[#E04B3C]" type="submit">Continuar para revisão</button>
                {revisandoPedido && (
                  <div className="mt-4 grid gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-[#A1A1AA]" role="status">
                    <span className="text-xs text-emerald-400">PEDIDO PRONTO PARA A PRÓXIMA ETAPA</span>
                    <p><strong>{eventoSelecionado.nome}</strong> · {loteSelecionado.nome} · {quantidade} ingresso(s)</p>
                    <p>{nome.trim()} · {cpf} · {email.trim()}</p>
                    <strong>{formatarPreco(String(valorTotal))}</strong>
                    <p className="text-xs text-[#E7B864]">Esta é uma simulação acadêmica de pagamento.</p>
                    <label className="text-sm text-[#A1A1AA]">
                      Resultado da simulação
                      <select className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={pagamentoSimulado} onChange={(evento) => setPagamentoSimulado(evento.target.value as 'APROVADO' | 'RECUSADO')}>
                        <option value="APROVADO">Aprovado</option>
                        <option value="RECUSADO">Recusado (teste de falha)</option>
                      </select>
                    </label>
                    <button className="h-11 rounded-xl bg-[#F25C4D] text-sm font-semibold text-white hover:bg-[#E04B3C] disabled:opacity-50" type="button" onClick={confirmarPagamento} disabled={processandoPagamento}>
                      {processandoPagamento ? 'Processando simulação...' : 'Confirmar pagamento simulado'}
                    </button>
                  </div>
                )}
              </form>
            )}
          </div>
        )}
      </section>
    </main>
  )
}

export default Publico
