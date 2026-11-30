import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import bcrypt from 'bcryptjs';

if (existsSync('.env')) loadEnvFile('.env');
if (process.env.NODE_ENV === 'production') {
  throw new Error('O seed de teste nao pode ser executado em producao.');
}
if (process.env.SEED_TEST_DATA !== 'true') {
  throw new Error('Defina SEED_TEST_DATA=true para confirmar a carga de dados de teste.');
}
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL precisa estar configurada.');

const { prisma } = await import('../src/banco/prisma.js');

const marcadores = '[SEED BACKSTAGE]';
const senhaTeste = 'PessoaTeste2026!';
const diaEmMs = 24 * 60 * 60 * 1000;
const dataBase = new Date();
dataBase.setUTCHours(0, 0, 0, 0);

function dataComDeslocamento(dias, hora = 20, minuto = 0) {
  const data = new Date(dataBase);
  data.setUTCDate(data.getUTCDate() + dias);
  data.setUTCHours(hora, minuto, 0, 0);
  return data;
}

function codigoIngresso(indice) {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = createHash('sha256').update(`backstage-seed-v1:${indice}`).digest();
  return Array.from(bytes.subarray(0, 8), (byte) => alfabeto[byte % alfabeto.length]).join('');
}

function valorDecimal(valor) {
  return valor.toFixed(2);
}

async function obterOuCriarEvento(estabelecimentoId, especificacao) {
  const existente = await prisma.evento.findFirst({
    where: { estabelecimentoId, nome: especificacao.nome },
  });
  if (existente) {
    const evento = await prisma.evento.update({
      where: { id: existente.id },
      data: {
        generoMusical: especificacao.generoMusical,
        atracoes: especificacao.atracoes,
        duracaoHoras: especificacao.duracaoHoras,
        status: especificacao.status,
      },
    });
    return evento;
  }
  return prisma.evento.create({ data: { ...especificacao, estabelecimentoId } });
}

async function obterOuCriarTipo(estabelecimentoId, especificacao, quantidadeDisponivel) {
  const dados = {
    nome: especificacao.nome,
    preco: valorDecimal(especificacao.preco),
    quantidadeDisponivel,
  };
  const existente = await prisma.ingressoTipo.findFirst({
    where: {
      estabelecimentoId,
      eventoId: especificacao.eventoId,
      nome: especificacao.nome,
    },
  });
  if (existente) {
    return prisma.ingressoTipo.update({ where: { id: existente.id }, data: dados });
  }
  return prisma.ingressoTipo.create({
    data: { ...dados, estabelecimentoId, eventoId: especificacao.eventoId },
  });
}

async function obterOuCriarRestricao(estabelecimentoId, dados) {
  const existente = await prisma.restricaoCliente.findFirst({
    where: { estabelecimentoId, descricao: dados.descricao },
  });
  if (existente) {
    return prisma.restricaoCliente.update({ where: { id: existente.id }, data: dados });
  }
  return prisma.restricaoCliente.create({ data: { ...dados, estabelecimentoId } });
}

async function obterOuCriarRecomendacao(estabelecimentoId, dados) {
  const existente = await prisma.recomendacaoGestao.findFirst({
    where: { estabelecimentoId, titulo: dados.titulo },
  });
  if (existente) {
    return prisma.recomendacaoGestao.update({ where: { id: existente.id }, data: dados });
  }
  return prisma.recomendacaoGestao.create({ data: { ...dados, estabelecimentoId } });
}

async function executarSeed() {
  const totalEstabelecimentos = await prisma.estabelecimento.count();
  if (totalEstabelecimentos !== 1) {
    throw new Error(`Esperado exatamente um estabelecimento de teste; encontrados ${totalEstabelecimentos}.`);
  }
  const estabelecimento = await prisma.estabelecimento.findFirst({ select: { id: true } });
  const estabelecimentoId = estabelecimento.id;

  const senhaHash = await bcrypt.hash(senhaTeste, 12);
  const usuarios = [];
  for (const usuario of [
    { nome: 'Gestor de Teste', email: 'gestor.teste@example.invalid', perfil: 'GESTOR', ativo: true },
    { nome: 'Funcionaria de Teste', email: 'funcionaria.teste@example.invalid', perfil: 'FUNCIONARIO', ativo: true },
    { nome: 'Vendedor Seed', email: 'vendedor.seed@example.invalid', perfil: 'FUNCIONARIO', ativo: true },
    { nome: 'Funcionario Inativo Seed', email: 'inativo.seed@example.invalid', perfil: 'FUNCIONARIO', ativo: false },
  ]) {
    usuarios.push(await prisma.usuario.upsert({
      where: { email: usuario.email },
      create: { ...usuario, estabelecimentoId, senhaHash },
      update: {
        nome: usuario.nome,
        estabelecimentoId,
        senhaHash,
        perfil: usuario.perfil,
        ativo: usuario.ativo,
      },
    }));
  }
  const [gestor, funcionaria, vendedor] = usuarios;

  const nomesClientes = [
    'Ana Exemplo', 'Bruno Exemplo', 'Carla Teste', 'Diego Teste',
    'Elisa Exemplo', 'Fabio Exemplo', 'Giovana Teste', 'Heitor Teste',
    'Isabela Nogueira', 'Joao Ribeiro', 'Larissa Campos', 'Mateus Cardoso',
    'Natalia Freitas', 'Otavio Barros', 'Paula Monteiro', 'Rafael Duarte',
    'Sofia Martins', 'Thiago Azevedo', 'Vanessa Pires', 'William Costa',
    'Aline Ferreira', 'Caio Mendes', 'Daniela Rocha', 'Eduardo Lima',
    'Fernanda Alves', 'Gustavo Reis', 'Helena Castro', 'Igor Carvalho',
    'Juliana Moura', 'Leandro Teixeira', 'Mariana Lopes', 'Nicolas Prado',
    'Priscila Andrade', 'Renato Farias', 'Samara Dias', 'Victor Almeida',
    'Yasmin Oliveira', 'Andre Moreira', 'Beatriz Tavares', 'Cesar Martins',
  ];
  const clientesParaCriar = nomesClientes.map((nome, indice) => {
    const numero = String(indice + 1).padStart(3, '0');
    const emailsIniciais = [
      'ana.exemplo@example.invalid', 'bruno.exemplo@example.invalid', null, null,
      'elisa.exemplo@example.invalid', 'fabio.exemplo@example.invalid', null, null,
    ];
    const email = indice < emailsIniciais.length
      ? emailsIniciais[indice]
      : indice % 4 === 0 ? null : `pessoa${numero}@example.invalid`;
    const dataNascimento = [
      '1994-05-12', '1988-09-23', '2001-02-08', '1997-11-30',
      null, null, null, null,
    ][indice] ?? `${1980 + ((indice * 7) % 32)}-${String(1 + ((indice * 5) % 12)).padStart(2, '0')}-${String(1 + ((indice * 11) % 27)).padStart(2, '0')}`;
    return {
      estabelecimentoId,
      nome,
      cpf: `TESTE-BACKSTAGE-${numero}`,
      dataNascimento: dataNascimento ? new Date(`${dataNascimento}T00:00:00.000Z`) : null,
      telefone: `1190000${String(indice + 1).padStart(4, '0')}`,
      email,
      consentimentoMarketing: indice % 3 === 0,
    };
  });
  await prisma.cliente.createMany({ data: clientesParaCriar, skipDuplicates: true });
  const clientes = await prisma.cliente.findMany({
    where: {
      estabelecimentoId,
      cpf: { in: clientesParaCriar.map((cliente) => cliente.cpf) },
    },
    orderBy: { cpf: 'asc' },
  });
  const clientePorCpf = new Map(clientes.map((cliente) => [cliente.cpf, cliente]));

  const especificacoesEventos = [
    { chave: '01', nome: `${marcadores} Noite Pop`, generoMusical: 'Pop', atracoes: 'Banda Horizonte', dias: -84, status: 'ENCERRADO', duracaoHoras: 7 },
    { chave: '02', nome: `${marcadores} Samba de Sabado`, generoMusical: 'Samba', atracoes: 'Roda do Vale', dias: -72, status: 'ENCERRADO', duracaoHoras: 8 },
    { chave: '03', nome: `${marcadores} Rock Nacional`, generoMusical: 'Rock', atracoes: 'Frequencia Alta', dias: -60, status: 'ENCERRADO', duracaoHoras: 6 },
    { chave: '04', nome: `${marcadores} Festa Anos 2000`, generoMusical: 'Pop', atracoes: 'DJ Memoria', dias: -48, status: 'ENCERRADO', duracaoHoras: 7 },
    { chave: '05', nome: `${marcadores} Pagode ao Vivo`, generoMusical: 'Pagode', atracoes: 'Grupo Estacao', dias: -36, status: 'ENCERRADO', duracaoHoras: 8 },
    { chave: '06', nome: `${marcadores} Noite Eletronica`, generoMusical: 'Eletronica', atracoes: 'DJ Frequencia', dias: -24, status: 'ENCERRADO', duracaoHoras: 9 },
    { chave: '07', nome: `${marcadores} Especial Sertanejo`, generoMusical: 'Sertanejo', atracoes: 'Duo Caminhos', dias: 7, status: 'ATIVO', duracaoHoras: 8 },
    { chave: '08', nome: `${marcadores} Festival de Inverno`, generoMusical: 'Rock', atracoes: 'Varios artistas', dias: 21, status: 'ATIVO', duracaoHoras: 10 },
    { chave: '09', nome: `${marcadores} Festa das Cores`, generoMusical: 'Pop', atracoes: 'DJ Aurora', dias: 35, status: 'RASCUNHO', duracaoHoras: 7 },
    { chave: '10', nome: `${marcadores} Pagode de Primavera`, generoMusical: 'Pagode', atracoes: 'Grupo Raizes', dias: 49, status: 'RASCUNHO', duracaoHoras: 8 },
  ];
  const eventos = [];
  for (const especificacao of especificacoesEventos) {
    const evento = await obterOuCriarEvento(estabelecimentoId, {
      nome: especificacao.nome,
      generoMusical: especificacao.generoMusical,
      atracoes: especificacao.atracoes,
      dataHora: dataComDeslocamento(especificacao.dias, 20 + (Number(especificacao.chave) % 4), 30),
      duracaoHoras: especificacao.duracaoHoras,
      status: especificacao.status,
    });
    eventos.push({ ...evento, diasDoMarco: Math.round((evento.dataHora.getTime() - dataBase.getTime()) / diaEmMs) });
  }

  const faixasIngresso = [
    { nome: 'Pista', precoBase: 48, capacidadeBase: 80 },
    { nome: 'Area VIP', precoBase: 105, capacidadeBase: 40 },
    { nome: 'Mezanino', precoBase: 76, capacidadeBase: 28 },
  ];
  const tiposPlanejados = eventos.flatMap((evento, indiceEvento) => faixasIngresso.map((faixa, indiceFaixa) => ({
    chave: `${evento.id}:${indiceFaixa}`,
    eventoId: evento.id,
    indiceEvento,
    indiceFaixa,
    nome: `${faixa.nome} ${marcadores}`,
    preco: faixa.precoBase + ((indiceEvento * 7 + indiceFaixa * 13) % 31),
    capacidadeBase: faixa.capacidadeBase,
  })));
  const tipoPorChave = new Map(tiposPlanejados.map((tipo) => [tipo.chave, tipo]));

  const quantidades = [
    ...Array(15).fill(1),
    ...Array(15).fill(2),
    ...Array(30).fill(3),
    ...Array(15).fill(4),
    ...Array(15).fill(5),
  ];
  const eventosComVenda = eventos.slice(0, 8);
  const metodosPagamento = ['PIX', 'DINHEIRO', 'CARTAO_DEBITO', 'CARTAO_CREDITO'];
  const pedidosAprovados = quantidades.map((quantidade, indice) => {
    const evento = eventosComVenda[indice % eventosComVenda.length];
    const faixa = Math.floor(indice / eventosComVenda.length) % faixasIngresso.length;
    const tipo = tipoPorChave.get(`${evento.id}:${faixa}`);
    const cliente = clientes[indice * 13 % clientes.length];
    const valorUnitario = tipo.preco;
    const diasAteEvento = 1 + ((indice * 7) % 23);
    const diaVenda = Math.max(-89, Math.min(0, evento.diasDoMarco - diasAteEvento));
    const criadoEm = dataComDeslocamento(diaVenda, 11 + ((indice * 7) % 12), (indice * 11) % 60);
    return {
      indice,
      chave: `seed-v1-aprovada-${String(indice + 1).padStart(3, '0')}`,
      evento,
      tipo,
      cliente,
      quantidade,
      valorUnitario,
      valorTotal: valorUnitario * quantidade,
      origem: indice % 3 === 0 ? 'PUBLICA' : 'PDV',
      pagamento: metodosPagamento[indice % metodosPagamento.length],
      criadoEm,
    };
  });

  const vendasPlanejadas = [];
  let indiceVenda = 0;
  for (const pedido of pedidosAprovados) {
    for (let unidade = 0; unidade < pedido.quantidade; unidade += 1) {
      const estornada = indiceVenda % 15 === 0;
      const checkinRealizado = !estornada
        && pedido.evento.diasDoMarco < 0
        && (indiceVenda * 7) % 10 < 6;
      vendasPlanejadas.push({
        indice: indiceVenda,
        pedido,
        estornada,
        checkinRealizado,
        codigoIngresso: codigoIngresso(indiceVenda),
      });
      indiceVenda += 1;
    }
  }

  const vendasConfirmadasPorTipo = new Map();
  for (const venda of vendasPlanejadas) {
    if (!venda.estornada) {
      const chave = venda.pedido.tipo.chave;
      vendasConfirmadasPorTipo.set(chave, (vendasConfirmadasPorTipo.get(chave) ?? 0) + 1);
    }
  }
  const tipos = new Map();
  const capacidades = new Map();
  for (const especificacao of tiposPlanejados) {
    const vendidas = vendasConfirmadasPorTipo.get(especificacao.chave) ?? 0;
    const capacidade = especificacao.indiceEvento === 0 && especificacao.indiceFaixa === 0
      ? vendidas
      : Math.max(especificacao.capacidadeBase, vendidas + 12);
    const tipo = await obterOuCriarTipo(
      estabelecimentoId,
      especificacao,
      capacidade,
    );
    tipos.set(especificacao.chave, tipo);
    capacidades.set(especificacao.chave, capacidade);
  }

  const dadosPedidos = pedidosAprovados.map((pedido) => ({
    estabelecimentoId,
    clienteId: pedido.cliente.id,
    origem: pedido.origem,
    statusPagamento: 'APROVADO',
    chaveIdempotencia: pedido.chave,
    valorTotal: valorDecimal(pedido.valorTotal),
    criadoEm: pedido.criadoEm,
  }));
  const pedidosPendentesERecusados = Array.from({ length: 30 }, (_, indice) => {
    const rejeitado = indice < 20;
    const evento = eventosComVenda[indice % eventosComVenda.length];
    const tipo = tipoPorChave.get(`${evento.id}:${indice % faixasIngresso.length}`);
    const cliente = clientes[(indice * 9 + 3) % clientes.length];
    const quantidade = 1 + (indice % 4);
    const diaVenda = Math.max(-89, Math.min(0, evento.diasDoMarco - 1 - (indice % 18)));
    return {
      estabelecimentoId,
      clienteId: cliente.id,
      origem: indice % 2 === 0 ? 'PUBLICA' : 'PDV',
      statusPagamento: rejeitado ? 'RECUSADO' : 'PENDENTE',
      chaveIdempotencia: `seed-v1-${rejeitado ? 'recusada' : 'pendente'}-${String(rejeitado ? indice + 1 : indice - 19).padStart(3, '0')}`,
      valorTotal: valorDecimal(tipo.preco * quantidade),
      criadoEm: dataComDeslocamento(diaVenda, 12 + (indice % 10), (indice * 13) % 60),
    };
  });
  const todosPedidos = [...dadosPedidos, ...pedidosPendentesERecusados];
  await prisma.compra.createMany({ data: todosPedidos, skipDuplicates: true });
  const pedidosPersistidos = await prisma.compra.findMany({
    where: {
      estabelecimentoId,
      chaveIdempotencia: { in: todosPedidos.map((pedido) => pedido.chaveIdempotencia) },
    },
    select: { id: true, chaveIdempotencia: true },
  });
  const pedidoPorChave = new Map(pedidosPersistidos.map((pedido) => [pedido.chaveIdempotencia, pedido]));

  const dadosVendas = vendasPlanejadas.map((venda) => {
    const { pedido } = venda;
    const cliente = clientePorCpf.get(pedido.cliente.cpf);
    const compra = pedidoPorChave.get(pedido.chave);
    if (!cliente || !compra) throw new Error(`Relacionamento ausente para ${pedido.chave}.`);
    const checkinEm = venda.checkinRealizado
      ? new Date(pedido.evento.dataHora.getTime() + (2 + (venda.indice % 5)) * 60 * 60 * 1000)
      : null;
    return {
      estabelecimentoId,
      eventoId: pedido.evento.id,
      ingressoTipoId: tipos.get(pedido.tipo.chave).id,
      compraId: compra.id,
      clienteId: cliente.id,
      usuarioVendedorId: pedido.origem === 'PUBLICA' ? null : vendedor.id,
      codigoIngresso: venda.codigoIngresso,
      valorPago: valorDecimal(pedido.valorUnitario),
      formaPagamento: pedido.pagamento,
      statusVenda: venda.estornada ? 'ESTORNADA' : 'CONFIRMADA',
      estornadaEm: venda.estornada
        ? new Date(pedido.criadoEm.getTime() + (1 + (venda.indice % 6)) * 60 * 60 * 1000)
        : null,
      statusCheckin: venda.checkinRealizado ? 'UTILIZADO' : 'PENDENTE',
      checkinEm,
      checkinPorId: venda.checkinRealizado ? (venda.indice % 2 === 0 ? gestor.id : funcionaria.id) : null,
      criadoEm: pedido.criadoEm,
    };
  });
  await prisma.vendaIngresso.createMany({ data: dadosVendas, skipDuplicates: true });
  for (const especificacao of tiposPlanejados) {
    const tipo = tipos.get(especificacao.chave);
    const vendasConfirmadasAtuais = await prisma.vendaIngresso.count({
      where: { estabelecimentoId, ingressoTipoId: tipo.id, statusVenda: 'CONFIRMADA' },
    });
    await prisma.ingressoTipo.update({
      where: { id: tipo.id },
      data: { quantidadeDisponivel: Math.max(capacidades.get(especificacao.chave) - vendasConfirmadasAtuais, 0) },
    });
  }

  const produtosBar = [
    { nome: 'Chopp pilsen 500ml', preco: 14 },
    { nome: 'Refrigerante lata', preco: 8 },
    { nome: 'Agua sem gas', preco: 5 },
    { nome: 'Dose de gin', preco: 24 },
    { nome: 'Porcao da casa', preco: 32 },
    { nome: 'Energetico lata', preco: 16 },
  ];
  const vendasConsumo = Array.from({ length: 180 }, (_, indice) => {
    const evento = eventos[indice % 6];
    const itens = Array.from({ length: 1 + (indice % 3) }, (_, itemIndice) => {
      const produto = produtosBar[(indice + itemIndice * 2) % produtosBar.length];
      const quantidade = 1 + ((indice + itemIndice) % 3);
      return { produto: produto.nome, quantidade, valorUnitario: valorDecimal(produto.preco) };
    });
    const total = itens.reduce((soma, item) => soma + item.quantidade * Number(item.valorUnitario), 0);
    const diaTransacao = Math.max(-89, evento.diasDoMarco);
    const dataHoraTransacao = dataComDeslocamento(diaTransacao, 18 + (indice % 6), (indice * 17) % 60);
    const eventoId = indice % 12 === 0 ? null : evento.id;
    const clienteId = indice % 5 === 0 ? null : clientes[(indice * 17) % clientes.length].id;
    const idTransacaoExterna = `seed-v1-consumo-${String(indice + 1).padStart(3, '0')}`;
    return {
      estabelecimentoId,
      eventoId,
      clienteId,
      idTransacaoExterna,
      valorTotal: valorDecimal(total),
      dataHoraTransacao,
      itens,
      payloadOriginal: {
        origem: 'SEED_BACKSTAGE',
        idTransacaoExterna,
        dataHoraTransacao: dataHoraTransacao.toISOString(),
        eventoId,
        clienteId,
        itens,
      },
    };
  });
  await prisma.vendaConsumoApi.createMany({ data: vendasConsumo, skipDuplicates: true });

  const tiposRestricao = ['DEBITO', 'COMPORTAMENTO', 'OUTRO'];
  const statusRestricao = ['ATIVA', 'RESOLVIDA'];
  const restricoes = Array.from({ length: 12 }, (_, indice) => {
    const status = statusRestricao[indice % statusRestricao.length];
    const criadoEm = dataComDeslocamento(-((indice * 7) % 85), 10 + (indice % 10));
    const resolvidoEm = status === 'RESOLVIDA'
      ? new Date(criadoEm.getTime() + (1 + (indice % 5)) * diaEmMs)
      : null;
    return {
      clienteId: clientes[(indice * 3 + 2) % clientes.length].id,
      tipo: tiposRestricao[indice % tiposRestricao.length],
      descricao: `${marcadores} Restricao ${String(indice + 1).padStart(2, '0')}`,
      bloqueiaEntrada: status === 'ATIVA' && indice % 3 === 0,
      status,
      criadoPorId: indice % 2 === 0 ? gestor.id : vendedor.id,
      criadoEm,
      resolvidoPorId: status === 'RESOLVIDA' ? gestor.id : null,
      resolvidoEm,
    };
  });
  for (const restricao of restricoes) {
    await obterOuCriarRestricao(estabelecimentoId, restricao);
  }

  const tiposInsight = ['PROGRAMACAO', 'PRECIFICACAO', 'RECUPERACAO_CLIENTES', 'CONSUMO'];
  const statusRecomendacao = ['NOVA', 'VISTA', 'APLICADA', 'DESCARTADA'];
  const recomendacoes = Array.from({ length: 12 }, (_, indice) => ({
    tipoInsight: tiposInsight[indice % tiposInsight.length],
    titulo: `${marcadores} Insight ${String(indice + 1).padStart(2, '0')}`,
    descricao: [
      'Aumentar a frequencia de eventos aos sabados com maior procura.',
      'Testar uma faixa de preco intermediaria para o lote VIP.',
      'Criar uma acao de retorno para clientes sem visita recente.',
      'Reforcar a equipe do bar no periodo de maior movimento.',
    ][indice % 4],
    prioridade: 1 + (indice % 3),
    dadosSuporte: { periodoDias: 90, amostra: 20 + indice * 7, variacaoPercentual: (indice % 9) * 3 - 10 },
    status: statusRecomendacao[indice % statusRecomendacao.length],
    criadoEm: dataComDeslocamento(-((indice * 6) % 80), 9 + (indice % 10)),
  }));
  for (const recomendacao of recomendacoes) {
    await obterOuCriarRecomendacao(estabelecimentoId, recomendacao);
  }

  const resumo = await Promise.all([
    prisma.usuario.count({ where: { estabelecimentoId, email: { endsWith: '@example.invalid' } } }),
    prisma.evento.count({ where: { estabelecimentoId, nome: { startsWith: marcadores } } }),
    prisma.ingressoTipo.count({ where: { estabelecimentoId, nome: { endsWith: marcadores } } }),
    prisma.cliente.count({ where: { estabelecimentoId, cpf: { startsWith: 'TESTE-BACKSTAGE-' } } }),
    prisma.compra.count({ where: { estabelecimentoId, chaveIdempotencia: { startsWith: 'seed-v1-' } } }),
    prisma.vendaIngresso.count({ where: { estabelecimentoId, codigoIngresso: { in: dadosVendas.map((venda) => venda.codigoIngresso) } } }),
    prisma.vendaConsumoApi.count({ where: { estabelecimentoId, idTransacaoExterna: { startsWith: 'seed-v1-consumo-' } } }),
    prisma.restricaoCliente.count({ where: { estabelecimentoId, descricao: { startsWith: marcadores } } }),
    prisma.recomendacaoGestao.count({ where: { estabelecimentoId, titulo: { startsWith: marcadores } } }),
  ]);
  console.log(JSON.stringify({
    status: 'ok',
    estabelecimentoId,
    inseridosOuReutilizados: {
      usuarios: resumo[0],
      eventos: resumo[1],
      tiposIngresso: resumo[2],
      clientes: resumo[3],
      compras: resumo[4],
      vendasIngressos: resumo[5],
      vendasConsumo: resumo[6],
      restricoes: resumo[7],
      recomendacoes: resumo[8],
    },
  }, null, 2));
}

try {
  await executarSeed();
} catch (erro) {
  console.error('Falha ao executar seed:', erro);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}