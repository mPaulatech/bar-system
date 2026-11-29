import { useEffect, useState, type FormEvent } from 'react'
import { Banknote, Check, CreditCard, LoaderCircle, Ticket, Wallet, X } from 'lucide-react'
import { listarEventos, listarTiposIngresso, obterClienteParaVenda, venderIngresso } from '../servicos/index'
import type { Evento, FormaPagamento, RespostaVenda, TipoIngresso } from '../tipos'

const pagamentos: { valor: FormaPagamento; nome: string; icone: typeof Wallet }[] = [
  { valor: 'PIX', nome: 'Pix', icone: Wallet },
  { valor: 'DINHEIRO', nome: 'Dinheiro', icone: Banknote },
  { valor: 'CARTAO_DEBITO', nome: 'Débito', icone: CreditCard },
  { valor: 'CARTAO_CREDITO', nome: 'Crédito', icone: CreditCard },
]
const formatarMoeda = (valor: string | number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(valor))
const mascararCpf = (valor: string) => valor.replace(/\D/g, '').slice(0, 11).replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1-$2')
const cpfValido = (valor: string) => {
  const cpfNormalizado = valor.replace(/\D/g, '')
  if (!/^\d{11}$/.test(cpfNormalizado) || /^(\d)\1{10}$/.test(cpfNormalizado)) return false
  let soma = 0
  for (let indice = 0; indice < 9; indice += 1) soma += Number(cpfNormalizado[indice]) * (10 - indice)
  let digito = (soma * 10) % 11
  if (digito === 10) digito = 0
  if (digito !== Number(cpfNormalizado[9])) return false
  soma = 0
  for (let indice = 0; indice < 10; indice += 1) soma += Number(cpfNormalizado[indice]) * (11 - indice)
  digito = (soma * 10) % 11
  if (digito === 10) digito = 0
  return digito === Number(cpfNormalizado[10])
}
const emailValido = (valor: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor.trim())
const mensagemClienteNaoEncontrado = 'Cliente não encontrado. Informe nome e e-mail para cadastrá-lo nesta venda.'

function Pdv() {
  const [eventos, setEventos] = useState<Evento[]>([])
  const [tipos, setTipos] = useState<TipoIngresso[]>([])
  const [eventoId, setEventoId] = useState(0)
  const [tipoId, setTipoId] = useState(0)
  const [quantidade, setQuantidade] = useState(1)
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('PIX')
  const [cpf, setCpf] = useState('')
  const [nomeCliente, setNomeCliente] = useState('')
  const [emailCliente, setEmailCliente] = useState('')
  const [clienteEncontrado, setClienteEncontrado] = useState(false)
  const [consultandoCliente, setConsultandoCliente] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [confirmacao, setConfirmacao] = useState<RespostaVenda | null>(null)
  const evento = eventos.find((item) => item.id === eventoId)
  const tipo = tipos.find((item) => item.id === tipoId)
  useEffect(() => { listarEventos().then((resposta) => { setEventos(resposta.dados); setEventoId(resposta.dados[0]?.id ?? 0) }).catch((falha: Error) => setErro(falha.message)).finally(() => setCarregando(false)) }, [])
  const carregarTipos = (idEvento: number, selecionarPrimeiro = true) => listarTiposIngresso(idEvento).then((dados) => {
    setTipos(dados)
    if (selecionarPrimeiro) setTipoId(dados.find((item) => !item.esgotado)?.id ?? 0)
  })
  useEffect(() => { if (eventoId) carregarTipos(eventoId).catch((falha: Error) => setErro(falha.message)) }, [eventoId])
  const consultarCliente = async () => {
    const cpfNormalizado = cpf.replace(/\D/g, '')
    if (cpfNormalizado.length !== 11) return
    setConsultandoCliente(true)
    try {
      const cliente = await obterClienteParaVenda(cpfNormalizado)
      setNomeCliente(cliente.nome)
      setEmailCliente(cliente.email)
      setClienteEncontrado(true)
      setErro('')
    } catch (falha) {
      const erroConsulta = falha as Error & { status?: number }
      if (erroConsulta.status === 404) {
        setNomeCliente('')
        setEmailCliente('')
        setClienteEncontrado(false)
        setErro(mensagemClienteNaoEncontrado)
      } else {
        setErro(erroConsulta.message)
      }
    } finally {
      setConsultandoCliente(false)
    }
  }
  const finalizarVenda = async (eventoFormulario: FormEvent) => {
    eventoFormulario.preventDefault()
    if (!tipo || tipo.esgotado || quantidade < 1 || quantidade > 20 || quantidade > tipo.quantidadeRestante) return setErro('Confira o lote e a quantidade informada.')
    if (!cpfValido(cpf)) return setErro('Informe um CPF válido.')
    if (!nomeCliente.trim()) return setErro('Informe o nome completo do cliente.')
    if (!emailValido(emailCliente)) return setErro('Informe um e-mail válido.')
    setEnviando(true)
    setErro('')
    try {
      const resposta = await venderIngresso({ eventoId, ingressoTipoId: tipoId, quantidade, formaPagamento, cpf: cpf.replace(/\D/g, ''), nomeCliente: nomeCliente.trim(), emailCliente: emailCliente.trim().toLowerCase() })
      setConfirmacao(resposta)
      setTipoId(0)
      setQuantidade(1)
      setCpf('')
      setNomeCliente('')
      setEmailCliente('')
      setClienteEncontrado(false)
      await carregarTipos(eventoId, false)
    } catch (falha) {
      const erroVenda = falha as Error
      setErro(erroVenda.message)
    } finally {
      setEnviando(false)
    }
  }
  const copiar = (codigo: string) => navigator.clipboard.writeText(codigo)
  const copiarTodos = () => confirmacao && copiar(confirmacao.vendas.map((venda) => venda.codigoIngresso).join(', '))
  const quantidadeMaxima = Math.min(20, tipo?.quantidadeRestante ?? 20)
  const ajustarQuantidade = (valor: number) => setQuantidade(Math.max(1, Math.min(quantidadeMaxima, valor)))
  if (carregando) return <div className="flex min-h-80 items-center justify-center rounded-2xl border border-[#27272C] bg-[#1A1A1E] text-[#A1A1AA]" role="status"><LoaderCircle className="mr-3 animate-spin" size={22} />Carregando venda de ingressos...</div>
  return (
    <section>
      <div className="mb-6"><p className="mb-1 text-xs font-semibold tracking-[0.16em] text-[#71717A]">PDV</p><h1 className="text-3xl font-bold text-[#FAFAFA]">Venda de ingressos</h1></div>
      {erro && erro !== mensagemClienteNaoEncontrado && <p className="mb-4 flex items-center justify-between rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erro}<button type="button" onClick={() => setErro('')} aria-label="Fechar erro"><X size={18} /></button></p>}
      {confirmacao && <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4" role="status"><Check className="mt-1 text-emerald-400" size={22} /><div className="flex-1"><strong className="text-[#FAFAFA]">Venda confirmada</strong><span className="ml-3 text-emerald-400">{formatarMoeda(confirmacao.valorTotal)}</span><div className="mt-3 flex flex-wrap gap-2">{confirmacao.vendas.map((venda) => <button type="button" key={venda.id} onClick={() => copiar(venda.codigoIngresso)} className="rounded-lg border border-[#396052] bg-[#192B26] px-3 py-2 font-mono text-xs text-[#D5F4E6]" title="Copiar código">{venda.codigoIngresso}</button>)}</div>{confirmacao.vendas.length > 1 && <button type="button" onClick={copiarTodos} className="mt-3 h-9 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-xs text-[#FAFAFA]">Copiar todos</button>}</div><button type="button" onClick={() => setConfirmacao(null)} aria-label="Fechar confirmação"><X size={20} /></button></div>}
      <div className="grid items-stretch gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="flex min-h-[420px] flex-col rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs text-[#71717A]">CATÁLOGO</p><h2 className="mt-1 text-xl font-semibold text-[#FAFAFA]">Ingressos disponíveis</h2></div><select className="h-10 min-w-48 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-sm text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={eventoId} onChange={(e) => setEventoId(Number(e.target.value))}>{eventos.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></div>
          {tipos.length === 0 ? <div className="flex flex-1 flex-col items-center justify-center text-center"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#F25C4D]/15 text-[#F25C4D]"><Ticket size={26} /></span><strong className="mt-4 text-[#FAFAFA]">Nenhum lote disponível</strong><span className="mt-2 max-w-sm text-sm text-[#71717A]">Cadastre ou selecione um lote de ingressos para iniciar uma venda.</span></div> : <div className="grid gap-3 sm:grid-cols-2">{tipos.map((item) => { const selecionado = tipoId === item.id; return <button type="button" key={item.id} disabled={item.esgotado} onClick={() => setTipoId(item.id)} className={`rounded-xl border p-4 text-left transition ${selecionado ? 'border-[#F25C4D] bg-[#F25C4D]/15' : 'border-[#27272C] bg-[#222227] hover:border-[#3F3F46]'} disabled:opacity-50`}><div className="flex items-start justify-between gap-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-[#F25C4D]/15 text-[#F25C4D]"><Ticket size={20} /></span><strong className="text-sm text-[#FAFAFA]">{formatarMoeda(item.preco)}</strong></div><strong className="mt-4 block text-[#FAFAFA]">{item.nome}</strong><span className="mt-1 block text-xs text-[#71717A]">{item.esgotado ? 'Esgotado' : `${item.quantidadeRestante} disponíveis`}</span></button> })}</div>}
        </section>
        <form className="min-h-[420px] rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5" onSubmit={finalizarVenda}>
          <p className="text-xs text-[#71717A]">VENDA ATUAL</p><h2 className="mt-1 text-xl font-semibold text-[#FAFAFA]">{evento?.nome ?? 'Venda'}</h2>
          {tipo && <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#27272C] bg-[#222227] p-3"><Ticket className="text-[#F25C4D]" size={20} /><div className="flex-1"><strong className="block text-sm text-[#FAFAFA]">{tipo.nome}</strong><small className="text-xs text-[#71717A]">{formatarMoeda(tipo.preco)} por ingresso</small></div><strong className="text-sm text-[#FAFAFA]">{formatarMoeda(Number(tipo.preco) * quantidade)}</strong></div>}
          <div className="mt-5 space-y-4">
            <label className="block text-sm text-[#A1A1AA]">Quantidade<div className="mt-2 flex gap-2"><input className="h-11 min-w-0 flex-1 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" type="number" min="1" max={quantidadeMaxima} value={quantidade} onChange={(e) => ajustarQuantidade(Number(e.target.value))} required /><button type="button" onClick={() => ajustarQuantidade(quantidade - 1)} disabled={quantidade <= 1} className="h-11 w-11 rounded-xl border border-[#2E2E34] bg-[#222227]">−</button><button type="button" onClick={() => ajustarQuantidade(quantidade + 1)} disabled={quantidade >= quantidadeMaxima} className="h-11 w-11 rounded-xl border border-[#2E2E34] bg-[#222227]">+</button></div></label>
            <label className="block text-sm text-[#A1A1AA]">CPF<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={cpf} onChange={(e) => setCpf(mascararCpf(e.target.value))} onBlur={() => { if (cpfValido(cpf)) void consultarCliente() }} placeholder="000.000.000-00" required /></label>
            <label className="block text-sm text-[#A1A1AA]">Nome do cliente<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={nomeCliente} onChange={(e) => setNomeCliente(e.target.value)} placeholder="Nome completo" required /></label>
            <label className="block text-sm text-[#A1A1AA]">E-mail do cliente<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" type="email" value={emailCliente} onChange={(e) => setEmailCliente(e.target.value)} placeholder="cliente@exemplo.com" required /></label>
            {consultandoCliente && <small className="text-xs text-[#71717A]">Consultando cliente...</small>}
            {erro === mensagemClienteNaoEncontrado && <p className="rounded-lg border border-[#E7B864]/30 bg-[#E7B864]/10 px-3 py-2 text-xs text-[#E7B864]" role="status">{mensagemClienteNaoEncontrado}</p>}
            {clienteEncontrado && <p className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">Cliente encontrado. Dados preenchidos automaticamente.</p>}
            <fieldset><legend className="mb-2 text-sm text-[#A1A1AA]">Forma de pagamento</legend><div className="grid grid-cols-2 gap-2">{pagamentos.map(({ valor, nome, icone: Icone }) => <button type="button" key={valor} onClick={() => setFormaPagamento(valor)} className={`flex h-12 items-center justify-center gap-2 rounded-xl border text-xs ${formaPagamento === valor ? 'border-[#F25C4D] bg-[#F25C4D]/15 text-white' : 'border-[#2E2E34] bg-[#222227] text-[#A1A1AA]'}`}><Icone size={18} />{nome}</button>)}</div></fieldset>
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-[#27272C] pt-4"><span className="text-sm text-[#A1A1AA]">Total</span><strong className="text-xl text-[#FAFAFA]">{formatarMoeda(tipo ? Number(tipo.preco) * quantidade : 0)}</strong></div>
          <button className="mt-4 h-11 w-full rounded-xl bg-[#F25C4D] text-sm font-semibold text-white hover:bg-[#E04B3C] disabled:opacity-50" type="submit" disabled={enviando || consultandoCliente || !tipo || tipo.esgotado}>{enviando ? 'Finalizando...' : 'Finalizar venda'}</button>
        </form>
      </div>
    </section>
  )
}
export default Pdv
