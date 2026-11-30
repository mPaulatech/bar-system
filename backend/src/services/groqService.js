const ENDPOINT_GROQ = 'https://api.groq.com/openai/v1/chat/completions';
const MODELO_GROQ = 'openai/gpt-oss-20b';

function extrairItens(valor, itens = []) {
  if (typeof valor === 'string' && valor.trim()) {
    itens.push({ nome: valor.trim(), categoria: null });
    return itens;
  }
  if (Array.isArray(valor)) {
    valor.forEach((item) => extrairItens(item, itens));
    return itens;
  }
  if (!valor || typeof valor !== 'object') return itens;
  const nome = valor.nome ?? valor.name ?? valor.produto ?? valor.item ?? valor.descricao;
  const categoria = valor.categoria ?? valor.category ?? valor.tipo ?? null;
  if (typeof nome === 'string' && nome.trim()) {
    itens.push({ nome: nome.trim(), categoria: typeof categoria === 'string' ? categoria.trim() : null });
    return itens;
  }
  Object.values(valor).forEach((filho) => extrairItens(filho, itens));
  return itens;
}

async function obterItensCardapio(prisma, estabelecimentoId) {
  if (!prisma?.vendaConsumoApi || !Number.isInteger(estabelecimentoId)) return [];
  const vendas = await prisma.vendaConsumoApi.findMany({
    where: { estabelecimentoId }, select: { itens: true }, orderBy: { criadoEm: 'desc' }, take: 500,
  });
  const unicos = new Map();
  vendas.flatMap((venda) => extrairItens(venda.itens)).forEach((item) => {
    const chave = `${item.nome.toLocaleLowerCase()}|${item.categoria?.toLocaleLowerCase() ?? ''}`;
    if (!unicos.has(chave)) unicos.set(chave, item);
  });
  return [...unicos.values()];
}

export async function getSugestao(mensagem, contexto = {}) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    const erro = new Error('GROQ_API_KEY não configurada.');
    erro.status = 503;
    throw erro;
  }
  const itens = await obterItensCardapio(contexto.prisma, contexto.estabelecimentoId);
  const cardapio = itens.length
    ? itens.map(({ nome, categoria }) => `- ${nome}${categoria ? ` (${categoria})` : ''}`).join('\n')
    : '(Nenhum item de cardápio foi registrado ainda.)';
  const systemPrompt = [
    'Você é o assistente de sugestões do bar Dona Bier.',
    'Sugira combinações e itens do cardápio de forma objetiva, simpática e em português brasileiro.',
    'Use exclusivamente os itens listados no cardápio abaixo. Nunca invente produtos, sabores ou categorias.',
    'Se o cardápio não tiver itens adequados ao pedido, diga isso claramente e peça outra preferência.',
    `Cardápio disponível:\n${cardapio}`,
  ].join('\n\n');
  let resposta;
  try {
    resposta = await fetch(ENDPOINT_GROQ, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODELO_GROQ,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: mensagem },
        ],
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    const erro = new Error('Não foi possível conectar à API Groq.');
    erro.status = 503;
    throw erro;
  }

  if (!resposta.ok) {
    const erro = new Error(`A API Groq respondeu com status ${resposta.status}.`);
    erro.status = resposta.status === 429 ? 429 : 503;
    throw erro;
  }

  let resultado;
  try {
    resultado = await resposta.json();
  } catch {
    const erro = new Error('A API Groq retornou uma resposta inválida.');
    erro.status = 503;
    throw erro;
  }
  const conteudo = resultado.choices?.[0]?.message?.content;
  if (typeof conteudo !== 'string' || !conteudo.trim()) {
    const erro = new Error('A API Groq não retornou uma sugestão.');
    erro.status = 503;
    throw erro;
  }
  return conteudo.trim();
}
