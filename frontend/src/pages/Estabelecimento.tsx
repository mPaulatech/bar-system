import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Building2, Check, FileUp, KeyRound, LoaderCircle, Save } from 'lucide-react'
import { atualizarEstabelecimento, gerarApiKeyEstabelecimento, importarVendasConsumo, obterEstabelecimento } from '../servicos'
import type { Estabelecimento, ResultadoImportacaoConsumo } from '../tipos'

type DadosFormulario = {
  nomeFantasia: string
  razaoSocial: string
}

const formularioVazio: DadosFormulario = { nomeFantasia: '', razaoSocial: '' }

function PaginaEstabelecimento() {
  const [dados, setDados] = useState<Estabelecimento | null>(null)
  const [formulario, setFormulario] = useState(formularioVazio)
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [apiKeyPrefixo, setApiKeyPrefixo] = useState<string | null>(null)
  const [gerandoApiKey, setGerandoApiKey] = useState(false)
  const [copiada, setCopiada] = useState(false)
  const [arquivoImportacao, setArquivoImportacao] = useState<File | null>(null)
  const [importando, setImportando] = useState(false)
  const [erroImportacao, setErroImportacao] = useState('')
  const [resultadoImportacao, setResultadoImportacao] = useState<ResultadoImportacaoConsumo | null>(null)
  const campoArquivoRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    obterEstabelecimento()
      .then((estabelecimento) => {
        setDados(estabelecimento)
        setFormulario({ nomeFantasia: estabelecimento.nomeFantasia, razaoSocial: estabelecimento.razaoSocial })
      })
      .catch((falha: Error) => setErro(falha.message))
      .finally(() => setCarregando(false))
  }, [])

  const alterarCampo = (campo: keyof DadosFormulario, valor: string) => {
    setFormulario((atual) => ({ ...atual, [campo]: valor }))
    setErro('')
    setSucesso('')
  }

  const salvar = (evento: FormEvent) => {
    evento.preventDefault()
    if (!formulario.nomeFantasia.trim() || !formulario.razaoSocial.trim()) {
      setErro('Preencha o nome fantasia e a razão social.')
      setSucesso('')
      return
    }

    setSalvando(true)
    setErro('')
    setSucesso('')
    atualizarEstabelecimento({ nomeFantasia: formulario.nomeFantasia.trim(), razaoSocial: formulario.razaoSocial.trim() })
      .then((estabelecimento) => {
        setDados(estabelecimento)
        setFormulario({ nomeFantasia: estabelecimento.nomeFantasia, razaoSocial: estabelecimento.razaoSocial })
        setSucesso('Dados do estabelecimento atualizados com sucesso.')
      })
      .catch((falha: Error) => setErro(falha.message))
      .finally(() => setSalvando(false))
  }

  const gerarChave = async () => {
    if (dados?.apiKeyPrefixo && !window.confirm('Gerar uma nova chave invalida a chave atual e interrompe a integração que a utiliza. Deseja continuar?')) return
    setGerandoApiKey(true)
    setErro('')
    setSucesso('')
    setApiKey('')
    setCopiada(false)
    try {
      const resultado = await gerarApiKeyEstabelecimento()
      setApiKey(resultado.apiKey)
      setApiKeyPrefixo(resultado.apiKeyPrefixo)
      setDados((atual) => atual ? { ...atual, apiKeyPrefixo: resultado.apiKeyPrefixo } : atual)
      setSucesso('Chave gerada. Copie e guarde-a agora; ela não será exibida novamente.')
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível gerar a chave de integração.')
    } finally {
      setGerandoApiKey(false)
    }
  }

  const copiarApiKey = async () => {
    try {
      await navigator.clipboard.writeText(apiKey)
      setCopiada(true)
    } catch {
      setErro('Não foi possível copiar a chave. Selecione e copie o valor exibido.')
    }
  }

  const enviarImportacao = async () => {
    if (!arquivoImportacao) return
    setImportando(true)
    setErroImportacao('')
    setResultadoImportacao(null)
    try {
      setResultadoImportacao(await importarVendasConsumo(arquivoImportacao))
      setArquivoImportacao(null)
      if (campoArquivoRef.current) campoArquivoRef.current.value = ''
    } catch (falha) {
      setErroImportacao(falha instanceof Error ? falha.message : 'Não foi possível importar o arquivo.')
    } finally {
      setImportando(false)
    }
  }

  return (
    <section>
      <div className="mb-6"><p className="mb-1 text-xs font-semibold tracking-[0.16em] text-[#71717A]">CONFIGURAÇÕES</p><h1 className="text-3xl font-bold text-[#FAFAFA]">Meu estabelecimento</h1><p className="mt-2 text-sm text-[#A1A1AA]">Consulte e mantenha atualizados os dados cadastrais da sua casa.</p></div>
      {carregando && <div className="flex min-h-32 items-center justify-center rounded-2xl border border-[#27272C] bg-[#1A1A1E] text-[#A1A1AA]" role="status"><LoaderCircle className="mr-3 animate-spin" size={22} />Carregando os dados do estabelecimento...</div>}
      {!carregando && <div className="space-y-5">
        <section className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5"><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F25C4D]/15 text-[#F25C4D]"><Building2 size={20} /></span><div><h2 className="text-xl font-semibold text-[#FAFAFA]">Dados cadastrais</h2><p className="text-sm text-[#71717A]">Altere somente os campos permitidos.</p></div></div>{erro && <p className="mb-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erro}</p>} {sucesso && <p className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400" role="status"><Check size={18} />{sucesso}</p>}
          <form className="grid gap-4 md:grid-cols-2" onSubmit={salvar}>
            <label className="text-sm text-[#A1A1AA]">Nome fantasia<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" type="text" value={formulario.nomeFantasia} onChange={(evento) => alterarCampo('nomeFantasia', evento.target.value)} required /></label>
            <label className="text-sm text-[#A1A1AA]">Razão social<input className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" type="text" value={formulario.razaoSocial} onChange={(evento) => alterarCampo('razaoSocial', evento.target.value)} required /></label>
            <div className="grid gap-3 rounded-xl border border-[#27272C] bg-[#222227] p-4 md:col-span-2 md:grid-cols-2"><div><span className="block text-xs text-[#71717A]">CNPJ</span><strong className="mt-1 block text-sm text-[#FAFAFA]">{dados?.cnpj || 'Não informado'}</strong></div><div><span className="block text-xs text-[#71717A]">E-mail de contato</span><strong className="mt-1 block text-sm text-[#FAFAFA]">{dados?.emailContato || 'Não informado'}</strong></div></div>
            <div className="md:col-span-2 md:text-right"><button className="flex h-11 items-center gap-2 rounded-xl bg-[#F25C4D] px-5 text-sm font-semibold text-white hover:bg-[#E04B3C] disabled:opacity-50" type="submit" disabled={salvando}>{salvando ? <LoaderCircle className="animate-spin" size={18} /> : <Save size={18} />}Salvar alterações</button></div>
          </form>
        </section>
        <section className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5"><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F25C4D]/15 text-[#F25C4D]"><KeyRound size={20} /></span><div><h2 className="text-xl font-semibold text-[#FAFAFA]">Integração de consumo</h2><p className="text-sm text-[#71717A]">Conecte o sistema do bar para registrar vendas.</p></div></div><div className="flex items-center justify-between rounded-xl border border-[#27272C] bg-[#222227] p-4"><span className="text-sm text-[#A1A1AA]">Chave cadastrada</span><code className="text-sm text-[#FAFAFA]">{apiKeyPrefixo ?? dados?.apiKeyPrefixo ?? 'Nenhuma chave gerada'}</code></div>{apiKey && <div className="mt-4 rounded-xl border border-[#F25C4D]/40 bg-[#F25C4D]/15 p-4"><label className="text-sm text-[#FAFAFA]" htmlFor="api-key-gerada">Nova chave — copie e guarde agora</label><div className="mt-2 flex gap-2"><input id="api-key-gerada" value={apiKey} readOnly className="h-10 min-w-0 flex-1 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-sm text-[#FAFAFA]" /><button type="button" onClick={copiarApiKey} className="rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-xs text-[#FAFAFA]">{copiada ? 'Copiada' : 'Copiar'}</button></div></div>}<button type="button" disabled={gerandoApiKey} onClick={gerarChave} className="mt-4 h-11 rounded-xl border border-[#2E2E34] bg-[#222227] px-4 text-sm text-[#FAFAFA]">{gerandoApiKey ? 'Gerando...' : dados?.apiKeyPrefixo ? 'Gerar nova chave' : 'Gerar chave de integração'}</button></section>
        <section className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5"><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F25C4D]/15 text-[#F25C4D]"><FileUp size={20} /></span><div><h2 className="text-xl font-semibold text-[#FAFAFA]">Importar vendas do bar</h2><p className="text-sm text-[#71717A]">Envie CSV ou JSON com até 1 MB.</p></div></div><label className="block text-sm text-[#A1A1AA]" htmlFor="arquivo-consumo">Arquivo CSV ou JSON<input id="arquivo-consumo" ref={campoArquivoRef} type="file" accept=".csv,.json,text/csv,application/json" disabled={importando} onChange={(evento) => { setArquivoImportacao(evento.target.files?.[0] ?? null); setErroImportacao(''); setResultadoImportacao(null) }} className="mt-2 h-11 w-full rounded-xl border border-[#2E2E34] bg-[#222227] px-3 py-2 text-sm text-[#A1A1AA] file:mr-3 file:border-0 file:bg-transparent file:text-[#A1A1AA]" /></label>{erroImportacao && <p className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erroImportacao}</p>} {resultadoImportacao && <p className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400" role="status">Importação concluída: {resultadoImportacao.criadas} importadas e {resultadoImportacao.repetidas} já existentes.</p>}<button type="button" disabled={!arquivoImportacao || importando} onClick={enviarImportacao} className="mt-4 h-11 rounded-xl bg-[#F25C4D] px-5 text-sm font-semibold text-white hover:bg-[#E04B3C] disabled:opacity-50">{importando ? 'Importando...' : 'Importar arquivo'}</button></section>
      </div>}
    </section>
  )
}

export default PaginaEstabelecimento
