import { useEffect, useState, type FormEvent } from 'react'
import { CheckCircle2, CircleAlert, LoaderCircle, LogIn, Users, UserRoundX } from 'lucide-react'
import { listarAusentes, listarEventos, listarPresentes, realizarCheckin } from '../servicos/index'
import type { Evento, ItemCheckin, ResultadoCheckin } from '../tipos'

const mensagens: Record<Exclude<ResultadoCheckin, 'AUTORIZADO'>, string> = {
  JA_UTILIZADO: 'Este ingresso já foi utilizado.',
  ESTORNADO: 'Ingresso estornado não pode realizar check-in.',
  EVENTO_INCORRETO: 'O ingresso pertence a outro evento.',
  EVENTO_INATIVO: 'O evento selecionado não está ativo.',
  INGRESSO_INVALIDO: 'Ingresso inválido.',
}

function Checkin() {
  const [eventos, setEventos] = useState<Evento[]>([])
  const [eventoId, setEventoId] = useState(0)
  const [codigo, setCodigo] = useState('')
  const [presentes, setPresentes] = useState<ItemCheckin[]>([])
  const [ausentes, setAusentes] = useState<ItemCheckin[]>([])
  const [resultado, setResultado] = useState<ItemCheckin | null>(null)
  const [mensagem, setMensagem] = useState('')
  const [tipoResultado, setTipoResultado] = useState<ResultadoCheckin | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [enviando, setEnviando] = useState(false)
  const [erroCarregamento, setErroCarregamento] = useState('')

  const carregarListas = (id: number) => {
    if (!id) return Promise.resolve()
    return Promise.all([listarPresentes(id), listarAusentes(id)])
      .then(([listaPresentes, listaAusentes]) => {
        setPresentes(listaPresentes.dados)
        setAusentes(listaAusentes.dados)
      })
  }

  useEffect(() => {
    listarEventos({ status: 'ATIVO', limite: 100 })
      .then((resposta) => {
        const primeiro = resposta.dados[0]?.id ?? 0
        setEventos(resposta.dados)
        setEventoId(primeiro)
        return carregarListas(primeiro)
      })
      .catch((erro: Error) => setErroCarregamento(erro.message))
      .finally(() => setCarregando(false))
  }, [])

  const selecionarEvento = (id: number) => {
    setEventoId(id)
    setResultado(null)
    setMensagem('')
    carregarListas(id).catch((erro: Error) => setMensagem(erro.message))
  }

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()
    if (!eventoId || codigo.trim().length !== 8) {
      setTipoResultado('INGRESSO_INVALIDO')
      setMensagem(mensagens.INGRESSO_INVALIDO)
      return
    }
    setEnviando(true)
    setResultado(null)
    setMensagem('')
    try {
      const resposta = await realizarCheckin(eventoId, codigo)
      setTipoResultado(resposta.resultado)
      setMensagem(resposta.mensagem)
      setResultado(resposta.ingresso)
      setCodigo('')
      await carregarListas(eventoId)
    } catch (erro) {
      const falha = erro as Error & { detalhes?: { resultado?: ResultadoCheckin } }
      const resultadoFalha = falha.detalhes?.resultado ?? 'INGRESSO_INVALIDO'
      setTipoResultado(resultadoFalha)
      setMensagem(resultadoFalha === 'AUTORIZADO' ? 'Check-in autorizado.' : mensagens[resultadoFalha])
    } finally {
      setEnviando(false)
    }
  }

  if (carregando) return <div className="flex min-h-80 items-center justify-center rounded-2xl border border-[#27272C] bg-[#1A1A1E] text-[#A1A1AA]" role="status"><LoaderCircle className="mr-3 animate-spin" size={22} />Carregando portaria...</div>
  return (
    <section>
      <div className="mb-6"><p className="mb-1 text-xs font-semibold tracking-[0.16em] text-[#71717A]">PORTARIA</p><h1 className="text-3xl font-bold text-[#FAFAFA]">Check-in</h1><p className="mt-2 text-sm text-[#A1A1AA]">Valide os ingressos e acompanhe a entrada do público.</p></div>
      {erroCarregamento && <p className="mb-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erroCarregamento}</p>}
      <section className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs text-[#71717A]">VALIDAÇÃO</p><h2 className="mt-1 text-xl font-semibold text-[#FAFAFA]">Autorizar entrada</h2></div><select className="h-10 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-sm text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={eventoId} onChange={(evento) => selecionarEvento(Number(evento.target.value))}><option value={0}>Selecione um evento</option>{eventos.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></div>
        <form className="flex flex-col gap-3 sm:flex-row" onSubmit={enviar}>
          <label className="flex-1 text-sm text-[#A1A1AA]">Código do ingresso<input autoFocus maxLength={8} value={codigo} onChange={(evento) => setCodigo(evento.target.value.toUpperCase())} placeholder="Ex.: X3QFHM87" className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 font-mono uppercase text-[#FAFAFA] outline-none focus:border-[#F25C4D]" /></label>
          <button className="mt-0 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#F25C4D] px-5 text-sm font-semibold text-white hover:bg-[#E04B3C] disabled:opacity-50 sm:mt-[26px]" type="submit" disabled={enviando || !eventoId}>{enviando ? 'Validando...' : 'Realizar check-in'}<LogIn size={17} /></button>
        </form>
        {mensagem && <div className={`mt-4 flex items-center gap-3 rounded-xl border px-4 py-3 ${tipoResultado === 'AUTORIZADO' ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-400' : 'border-red-400/30 bg-red-500/10 text-red-300'}`} role="status">{tipoResultado === 'AUTORIZADO' ? <CheckCircle2 size={22} /> : <CircleAlert size={22} />}<div><strong className="block text-sm">{mensagem}</strong>{resultado && <small className="text-[#A1A1AA]">{resultado.clienteNome || 'Ingresso válido'} · {resultado.ingressoTipo.nome}</small>}</div></div>}
      </section>
      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-[#27272C] bg-[#1A1A1E]"><div className="border-b border-[#27272C] p-5"><p className="text-xs text-[#71717A]">ENTRADAS CONFIRMADAS</p><h2 className="mt-1 flex items-center gap-2 text-lg font-semibold text-[#FAFAFA]"><Users size={18} />Presentes ({presentes.length})</h2></div>{presentes.length === 0 ? <p className="px-5 py-10 text-center text-sm text-[#71717A]">Nenhum ingresso utilizado.</p> : <div className="divide-y divide-[#27272C]">{presentes.map((item) => <div className="flex items-center gap-3 px-5 py-4" key={item.id}><CheckCircle2 className="text-emerald-400" size={18} /><div className="min-w-0 flex-1"><strong className="block truncate text-sm text-[#FAFAFA]">{item.clienteNome || 'Cliente não identificado'}</strong><small className="text-xs text-[#71717A]">{item.codigoIngresso} · {item.ingressoTipo.nome}</small></div><time className="text-xs text-[#71717A]">{item.checkinEm ? new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' }).format(new Date(item.checkinEm)) : ''}</time></div>)}</div>}</section>
        <section className="rounded-2xl border border-[#27272C] bg-[#1A1A1E]"><div className="border-b border-[#27272C] p-5"><p className="text-xs text-[#71717A]">ENTRADAS PENDENTES</p><h2 className="mt-1 flex items-center gap-2 text-lg font-semibold text-[#FAFAFA]"><UserRoundX size={18} />Ausentes ({ausentes.length})</h2></div>{ausentes.length === 0 ? <p className="px-5 py-10 text-center text-sm text-[#71717A]">Nenhum ingresso ausente.</p> : <div className="divide-y divide-[#27272C]">{ausentes.map((item) => <div className="flex items-center gap-3 px-5 py-4" key={item.id}><UserRoundX className="text-[#71717A]" size={18} /><div className="min-w-0"><strong className="block truncate text-sm text-[#FAFAFA]">{item.clienteNome || 'Cliente não identificado'}</strong><small className="text-xs text-[#71717A]">{item.codigoIngresso} · {item.ingressoTipo.nome}</small></div></div>)}</div>}</section>
      </div>
    </section>
  )
}

export default Checkin
