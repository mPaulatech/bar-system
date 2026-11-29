import { useState, type FormEvent } from 'react'
import { LoaderCircle, MessageCircle, Send } from 'lucide-react'
import { enviarMensagemChatbot } from '../servicos'

type Mensagem = { autor: 'Você' | 'Dona Bier'; texto: string }

export default function Chatbot() {
  const [mensagem, setMensagem] = useState('')
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState('')

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault()
    const texto = mensagem.trim()
    if (!texto || carregando) return
    setMensagem('')
    setErro('')
    setMensagens((atuais) => [...atuais, { autor: 'Você', texto }])
    setCarregando(true)
    try {
      const resposta = await enviarMensagemChatbot(texto)
      setMensagens((atuais) => [...atuais, { autor: 'Dona Bier', texto: resposta.resposta }])
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível obter uma sugestão.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <section>
      <div className="mb-6"><p className="mb-1 text-xs font-semibold tracking-[0.16em] text-[#71717A]">SUGESTÕES DO CARDÁPIO</p><h1 className="text-3xl font-bold text-[#FAFAFA]">Assistente Dona Bier</h1><p className="mt-2 text-sm text-[#A1A1AA]">Peça uma sugestão usando os itens disponíveis no cardápio.</p></div>
      <div className="rounded-2xl border border-[#27272C] bg-[#1A1A1E] p-5">
        <div className="flex min-h-[420px] flex-col gap-3" aria-live="polite">
          {mensagens.length === 0 && <div className="m-auto grid place-items-center gap-2 text-center"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#F25C4D]/15 text-[#F25C4D]"><MessageCircle size={26} /></span><strong className="text-[#FAFAFA]">Como posso ajudar a escolher?</strong><small className="text-[#71717A]">Experimente: “Quero algo leve para acompanhar uma cerveja”.</small></div>}
          {mensagens.map((item, indice) => <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${item.autor === 'Você' ? 'ml-auto border border-[#F25C4D]/40 bg-[#F25C4D]/15' : 'border border-[#27272C] bg-[#222227]'}`} key={`${item.autor}-${indice}`}><small className="text-xs text-[#71717A]">{item.autor}</small><p className="mt-1 text-sm text-[#FAFAFA]">{item.texto}</p></div>)}
          {carregando && <div className="flex items-center gap-2 text-sm text-[#A1A1AA]"><LoaderCircle className="animate-spin" size={16} />Consultando o cardápio...</div>}
        </div>
        {erro && <p className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-300" role="alert">{erro}</p>}
        <form className="mt-4 flex gap-3" onSubmit={enviar}><input className="h-11 min-w-0 flex-1 rounded-xl border border-[#2E2E34] bg-[#222227] px-3 text-[#FAFAFA] outline-none focus:border-[#F25C4D]" aria-label="Mensagem para o chatbot" value={mensagem} onChange={(evento) => setMensagem(evento.target.value)} placeholder="Digite sua preferência..." maxLength={2000} /><button className="flex h-11 items-center gap-2 rounded-xl bg-[#F25C4D] px-4 text-sm font-semibold text-white hover:bg-[#E04B3C] disabled:opacity-50" type="submit" disabled={carregando || !mensagem.trim()}><Send size={14} />Enviar</button></form>
      </div>
    </section>
  )
}
