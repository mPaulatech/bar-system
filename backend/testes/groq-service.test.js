import assert from 'node:assert/strict';
import test from 'node:test';
import { getSugestao } from '../src/services/groqService.js';

const apiKeyOriginal = process.env.GROQ_API_KEY;
const fetchOriginal = globalThis.fetch;

test('getSugestao envia o cardápio à API Groq e retorna o texto', async () => {
  process.env.GROQ_API_KEY = 'gsk-chave-de-teste';
  let requisicao;
  globalThis.fetch = async (url, opcoes) => {
    requisicao = { url, opcoes };
    return new Response(JSON.stringify({
      choices: [{ message: { content: 'Experimente a cerveja da casa.' } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };

  try {
    const resposta = await getSugestao('Quero algo leve', {
      estabelecimentoId: 7,
      prisma: {
        vendaConsumoApi: {
          findMany: async (consulta) => {
            assert.equal(consulta.where.estabelecimentoId, 7);
            return [{ itens: [{ nome: 'Cerveja da casa', categoria: 'Bebida' }] }];
          },
        },
      },
    });

    assert.equal(resposta, 'Experimente a cerveja da casa.');
    assert.equal(requisicao.url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(requisicao.opcoes.headers.Authorization, 'Bearer gsk-chave-de-teste');
    const corpo = JSON.parse(requisicao.opcoes.body);
    assert.equal(corpo.model, 'openai/gpt-oss-20b');
    assert.match(corpo.messages[0].content, /Cerveja da casa \(Bebida\)/);
    assert.equal(corpo.messages[1].content, 'Quero algo leve');
  } finally {
    globalThis.fetch = fetchOriginal;
    if (apiKeyOriginal === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = apiKeyOriginal;
  }
});

test('getSugestao preserva o limite da API Groq como HTTP 429', async () => {
  process.env.GROQ_API_KEY = 'gsk-chave-de-teste';
  globalThis.fetch = async () => new Response('{}', { status: 429 });

  try {
    await assert.rejects(
      getSugestao('Uma sugestão'),
      (erro) => erro.status === 429,
    );
  } finally {
    globalThis.fetch = fetchOriginal;
    if (apiKeyOriginal === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = apiKeyOriginal;
  }
});

test('getSugestao informa configuração ausente sem chamar a API', async () => {
  delete process.env.GROQ_API_KEY;
  globalThis.fetch = async () => {
    assert.fail('A API não deve ser chamada sem a chave');
  };

  try {
    await assert.rejects(
      getSugestao('Uma sugestão'),
      (erro) => erro.status === 503 && /GROQ_API_KEY/.test(erro.message),
    );
  } finally {
    globalThis.fetch = fetchOriginal;
    if (apiKeyOriginal === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = apiKeyOriginal;
  }
});
