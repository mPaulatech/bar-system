import { useEffect, useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, LoaderCircle, MessageSquareText, Search, Users, X } from 'lucide-react'
import { atualizarCliente, listarClientes } from '../servicos'
import type { Cliente } from '../tipos'

const limitePorPagina = 20
const formatarData = (valor: string | null) => valor
  ? new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(valor))
  : '—'

function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [termo, setTermo] = useState('')
  const [filtro, setFiltro] = useState('')
  const [pagina, setPagina] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPaginas, setTotalPaginas] = useState(0)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null)
  const [anotacao, setAnotacao] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erroAnotacao, setErroAnotacao] = useState('')

  useEffect(() => {
    let ativa = true
    setCarregando(true)
    setErro('')
    listarClientes(pagina, limitePorPagina, filtro)
      .then((resposta) => {
        if (!ativa) return
        setClientes(resposta.dados)
        setTotal(resposta.total)
        setTotalPaginas(resposta.totalPaginas)
      })
      .catch((falha: Error) => {
        if (!ativa) return
        setErro(falha.message)
        setClientes([])
        setTotal(0)
        setTotalPaginas(0)
      })
      .finally(() => {
        if (ativa) setCarregando(false)
      })
    return () => { ativa = false }
  }, [pagina, filtro])

  const buscar = (evento: FormEvent) => {
    evento.preventDefault()
    setPagina(1)
    setFiltro(termo.trim())
  }

  const abrirAnotacao = (cliente: Cliente) => {
    setClienteSelecionado(cliente)
    setAnotacao(cliente.anotacao ?? '')
    setErroAnotacao('')
  }

  const salvarAnotacao = async (evento: FormEvent) => {
    evento.preventDefault()
    if (!clienteSelecionado) return

    setSalvando(true)
    setErroAnotacao('')
    try {
      const atualizada = await atualizarCliente(clienteSelecionado.id, {
        anotacao: anotacao.trim() || null,
      })
      setClientes((atuais) => atuais.map((cliente) => cliente.id === atualizada.id ? atualizada : cliente))
      setClienteSelecionado(null)
    } catch (falha) {
      setErroAnotacao(falha instanceof Error ? falha.message : 'Não foi possível salvar a anotação.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <section>
      <div className="mb-6">
        <p className="mb-1 text-xs font-semibold tracking-[0.16em] text-[#71717A]">CADASTROS</p>
        <h1 className="text-3xl font-bold text-[#FAFAFA]">Clientes</h1>
        <p className="mt-2 text-sm text-[#A1A1AA]">Consulte as pessoas cadastradas neste estabelecimento.</p>
      </div>

      <section className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F25C4D]/15 text-[#F25C4D]"><Users size={20} /></span>
            <div>
              <h2 className="text-lg font-semibold text-[#FAFAFA]">Pessoas cadastradas</h2>
              <p className="text-sm text-[#71717A]">{total} {total === 1 ? 'cliente' : 'clientes'}</p>
            </div>
          </div>
          <form className="flex w-full gap-2 sm:w-auto" onSubmit={buscar}>
            <label className="relative min-w-0 flex-1 sm:w-72">
              <span className="sr-only">Buscar cliente pelo nome</span>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" size={17} />
              <input className="h-10 w-full rounded-xl border border-[#2E2E34] bg-[#222227] pl-9 pr-3 text-sm text-[#FAFAFA] outline-none focus:border-[#F25C4D]" value={termo} onChange={(evento) => setTermo(evento.target.value)} placeholder="Buscar por nome" />
            </label>
            <button className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F25C4D] text-white hover:bg-[#E04B3C]" type="submit" title="Buscar" aria-label="Buscar"><Search size={17} /></button>
          </form>
        </div>

        {erro && <p className="mb-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erro}</p>}
        {carregando && <div className="flex min-h-40 items-center justify-center text-sm text-[#A1A1AA]" role="status"><LoaderCircle className="mr-3 animate-spin" size={20} />Carregando clientes...</div>}
        {!carregando && !erro && clientes.length === 0 && <p className="py-12 text-center text-sm text-[#A1A1AA]">Nenhum cliente encontrado.</p>}

        {!carregando && clientes.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#2E2E34] text-xs uppercase text-[#71717A]">
                  <th className="px-3 py-3 font-medium">Nome</th>
                  <th className="px-3 py-3 font-medium">E-mail</th>
                  <th className="px-3 py-3 font-medium">Nascimento</th>
                  <th className="px-3 py-3 font-medium">Cadastro</th>
                  <th className="px-3 py-3 font-medium">Anotações</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((cliente) => {
                  const registroTeste = cliente.cpf.startsWith('TESTE-BACKSTAGE-')
                  return (
                    <tr className="border-b border-[#27272C] last:border-0" key={cliente.id}>
                      <td className="px-3 py-4 font-medium text-[#FAFAFA]">
                        <span className="flex items-center gap-2">{cliente.nome}{registroTeste && <span className="rounded-md border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">Teste</span>}</span>
                      </td>
                      <td className="px-3 py-4 text-[#A1A1AA]">{cliente.email || 'Não informado'}</td>
                      <td className="px-3 py-4 text-[#A1A1AA]">{formatarData(cliente.dataNascimento)}</td>
                      <td className="px-3 py-4 text-[#A1A1AA]">#{cliente.id}</td>
                      <td className="px-3 py-4">
                        <button type="button" onClick={() => abrirAnotacao(cliente)} className="flex items-center gap-2 rounded-lg border border-[#2E2E34] px-3 py-2 text-xs text-[#FAFAFA] hover:border-[#F25C4D]/60 hover:text-[#F25C4D]" title={cliente.anotacao ? 'Editar anotação' : 'Adicionar anotação'}>
                          <MessageSquareText size={15} />
                          {cliente.anotacao ? 'Ver anotação' : 'Adicionar'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {!carregando && totalPaginas > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-[#27272C] pt-4">
            <span className="text-xs text-[#71717A]">Página {pagina} de {totalPaginas}</span>
            <div className="flex gap-2">
              <button className="grid h-9 w-9 place-items-center rounded-lg border border-[#2E2E34] text-[#FAFAFA] disabled:opacity-40" type="button" title="Página anterior" aria-label="Página anterior" disabled={pagina <= 1} onClick={() => setPagina((atual) => atual - 1)}><ChevronLeft size={17} /></button>
              <button className="grid h-9 w-9 place-items-center rounded-lg border border-[#2E2E34] text-[#FAFAFA] disabled:opacity-40" type="button" title="Próxima página" aria-label="Próxima página" disabled={pagina >= totalPaginas} onClick={() => setPagina((atual) => atual + 1)}><ChevronRight size={17} /></button>
            </div>
          </div>
        )}
      </section>

      {clienteSelecionado && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="titulo-anotacao">
          <form onSubmit={salvarAnotacao} className="w-full max-w-lg rounded-2xl border border-[#2E2E34] bg-[#1A1A1E] p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#71717A]">Anotação do cliente</p>
                <h2 id="titulo-anotacao" className="text-lg font-semibold text-[#FAFAFA]">{clienteSelecionado.nome}</h2>
              </div>
              <button type="button" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#2E2E34] text-[#A1A1AA] hover:text-[#FAFAFA]" onClick={() => setClienteSelecionado(null)} aria-label="Fechar">
                <X size={17} />
              </button>
            </div>

            {erroAnotacao && <p className="mb-3 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300" role="alert">{erroAnotacao}</p>}
            <label className="block">
              <span className="mb-2 block text-sm text-[#A1A1AA]">Observação interna</span>
              <textarea
                className="min-h-36 w-full resize-y rounded-xl border border-[#2E2E34] bg-[#222227] px-3 py-3 text-sm text-[#FAFAFA] outline-none focus:border-[#F25C4D]"
                value={anotacao}
                onChange={(evento) => setAnotacao(evento.target.value)}
                maxLength={2000}
                placeholder="Ex.: Prefere atendimento próximo ao balcão..."
              />
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="h-10 rounded-xl border border-[#2E2E34] px-4 text-sm text-[#A1A1AA] hover:text-[#FAFAFA]" onClick={() => setClienteSelecionado(null)} disabled={salvando}>Cancelar</button>
              <button type="submit" className="h-10 rounded-xl bg-[#F25C4D] px-4 text-sm font-semibold text-white disabled:opacity-60" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar anotação'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}

export default Clientes