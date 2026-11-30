import { erroHttp } from '../../utilitarios/erro-http.js';
import { Prisma } from '@prisma/client';

const camposEvento = {
  id: true,
  estabelecimentoId: true,
  nome: true,
  generoMusical: true,
  atracoes: true,
  dataHora: true,
  duracaoHoras: true,
  status: true,
  criadoEm: true,
  atualizadoEm: true,
  ingressosTipos: { select: { quantidadeDisponivel: true } },
};

function comEsgotado(evento) {
  const { ingressosTipos, ...dados } = evento;
  const lotes = ingressosTipos ?? [];
  return {
    ...dados,
    esgotado: lotes.length > 0
      && lotes.every((tipo) => tipo.quantidadeDisponivel === 0),
  };
}

function filtroBase(estabelecimentoId, filtros = {}) {
  const where = { estabelecimentoId };
  if (filtros.nome) {
    where.nome = { contains: filtros.nome, mode: 'insensitive' };
  }
  if (filtros.status) where.status = filtros.status;
  if (filtros.generoMusical) {
    where.generoMusical = { contains: filtros.generoMusical, mode: 'insensitive' };
  }
  if (filtros.dataInicio || filtros.dataFim) {
    where.dataHora = {
      ...(filtros.dataInicio ? { gte: filtros.dataInicio } : {}),
      ...(filtros.dataFim ? { lte: filtros.dataFim } : {}),
    };
  }
  return where;
}

export function criarEvento(prisma, estabelecimentoId, dados) {
  return prisma.evento.create({
    data: { ...dados, estabelecimentoId },
    select: camposEvento,
  });
}

export async function listarEventos(prisma, estabelecimentoId, filtros) {
  const pagina = filtros.pagina ?? 1;
  const limite = filtros.limite ?? 20;
  const where = filtroBase(estabelecimentoId, filtros);
  const [total, dados] = await Promise.all([
    prisma.evento.count({ where }),
    prisma.evento.findMany({
      where,
      select: camposEvento,
      orderBy: { dataHora: 'asc' },
      skip: (pagina - 1) * limite,
      take: limite,
    }),
  ]);
  return { dados: dados.map(comEsgotado), pagina, limite, total, totalPaginas: Math.ceil(total / limite) };
}

export async function listarEventosAtivos(prisma, estabelecimentoId) {
  const eventos = await prisma.evento.findMany({
    where: { estabelecimentoId, status: 'ATIVO' },
    select: camposEvento,
    orderBy: { dataHora: 'asc' },
  });
  const agora = Date.now();
  return eventos.filter((evento) => (
    new Date(evento.dataHora).getTime() + evento.duracaoHoras * 60 * 60 * 1000 >= agora
  )).map(comEsgotado);
}

export async function obterIndicadoresDashboard(prisma, estabelecimentoId) {
  const [
    ingressos,
    consumo,
    vendidosConfirmados,
    presentes,
    vendasTotais,
    vendasEstornadas,
    ingressosRestantes,
  ] = await Promise.all([
    prisma.vendaIngresso.aggregate({
      where: { estabelecimentoId, statusVenda: 'CONFIRMADA' },
      _sum: { valorPago: true },
    }),
    prisma.vendaConsumoApi.aggregate({
      where: { estabelecimentoId },
      _sum: { valorTotal: true },
    }),
    prisma.vendaIngresso.count({
      where: { estabelecimentoId, statusVenda: 'CONFIRMADA' },
    }),
    prisma.vendaIngresso.count({
      where: { estabelecimentoId, statusVenda: 'CONFIRMADA', statusCheckin: 'UTILIZADO' },
    }),
    prisma.vendaIngresso.count({ where: { estabelecimentoId } }),
    prisma.vendaIngresso.count({
      where: { estabelecimentoId, statusVenda: 'ESTORNADA' },
    }),
    prisma.ingressoTipo.aggregate({
      where: { estabelecimentoId },
      _sum: { quantidadeDisponivel: true },
    }),
  ]);

  const receitaIngressos = ingressos._sum.valorPago ?? new Prisma.Decimal(0);
  const faturamentoBar = consumo._sum.valorTotal ?? new Prisma.Decimal(0);
  const faturamentoTotal = receitaIngressos.add(faturamentoBar);
  const capacidadeEstimada = (ingressosRestantes._sum.quantidadeDisponivel ?? 0) + vendidosConfirmados;
  const taxaOcupacao = capacidadeEstimada > 0
    ? vendidosConfirmados / capacidadeEstimada * 100
    : 0;
  const taxaCheckin = vendidosConfirmados > 0
    ? presentes / vendidosConfirmados * 100
    : 0;
  const ticketMedioPresente = presentes > 0
    ? faturamentoBar.div(presentes).toDecimalPlaces(2)
    : new Prisma.Decimal(0);
  const taxaEstorno = vendasTotais > 0
    ? vendasEstornadas / vendasTotais * 100
    : 0;

  return {
    faturamentoTotal: faturamentoTotal.toFixed(2),
    taxaOcupacao: Number(taxaOcupacao.toFixed(2)),
    taxaCheckin: Number(taxaCheckin.toFixed(2)),
    ticketMedioPresente: ticketMedioPresente.toFixed(2),
    taxaEstorno: Number(taxaEstorno.toFixed(2)),
  };
}

export async function obterEvento(prisma, estabelecimentoId, id) {
  const evento = await prisma.evento.findFirst({
    where: { id, estabelecimentoId },
    select: camposEvento,
  });
  if (!evento) throw erroHttp(404, 'Evento não encontrado.');
  return comEsgotado(evento);
}

export async function atualizarEvento(prisma, estabelecimentoId, id, dados) {
  await obterEvento(prisma, estabelecimentoId, id);
  return prisma.evento.update({
    where: { id },
    data: dados,
    select: camposEvento,
  });
}

export async function excluirEvento(prisma, estabelecimentoId, id) {
  await obterEvento(prisma, estabelecimentoId, id);
  const vendas = await prisma.vendaIngresso.count({
    where: { estabelecimentoId, eventoId: id },
  });
  if (vendas > 0) {
    throw erroHttp(409, 'O evento possui vendas registradas e não pode ser excluído.');
  }
  await prisma.evento.delete({ where: { id } });
  return { id, excluido: true };
}
