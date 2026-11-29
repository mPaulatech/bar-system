import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { randomUUID } from 'node:crypto';
import { prisma as prismaPadrao } from './banco/prisma.js';
import { autenticacao } from './middlewares/autenticacao.js';
import { tratamentoErros } from './middlewares/tratamento-erros.js';
import { criarRotasAutenticacao } from './modulos/autenticacao/autenticacao.rotas.js';
import { criarRotasUsuarios } from './modulos/usuarios/usuarios.rotas.js';
import { criarRotasEventos } from './modulos/eventos/eventos.rotas.js';
import { criarRotasIngressosTipos } from './modulos/ingressos-tipos/ingressos-tipos.rotas.js';
import { criarRotasEstabelecimento } from './modulos/estabelecimento/estabelecimento.rotas.js';
import { criarRotasVendasIngressos } from './modulos/vendas-ingressos/vendas-ingressos.rotas.js';
import { criarRotasClientes } from './modulos/clientes/clientes.rotas.js';
import { criarRotasConsultaPublica } from './modulos/consulta-publica/consulta-publica.rotas.js';
import { criarRotasCheckin } from './modulos/checkin/checkin.rotas.js';
import {
  criarRotasImportacaoVendasConsumo,
  criarRotasVendasConsumo,
} from './modulos/vendas-consumo/vendas-consumo.rotas.js';
import { criarRotasChatbot } from './routes/chatbot.js';

/**
 * Monta a aplicação Express com os middlewares e as rotas iniciais.
 * @param {{frontendUrl: string}} configuracao Configuração necessária para o CORS.
 * @returns {import('express').Express} Aplicação Express pronta para uso.
 */
export function criarAplicacao(configuracao, dependencias = {}) {
  const aplicacao = express();
  const prisma = dependencias.prisma ?? prismaPadrao;
  const configuracaoCompleta = {
    jwtSecret: configuracao.jwtSecret ?? process.env.JWT_SECRET ?? 'chave-local-desenvolvimento-32',
    jwtExpiraEm: configuracao.jwtExpiraEm ?? process.env.JWT_EXPIRA_EM ?? '8h',
    loginLimiteTentativas: configuracao.loginLimiteTentativas ?? 10,
    loginJanelaMinutos: configuracao.loginJanelaMinutos ?? 15,
  };

  aplicacao.use(helmet());
  aplicacao.use(cors({ origin: configuracao.frontendUrl }));
  aplicacao.use(express.json({ limit: '1mb' }));
  aplicacao.use((req, res, next) => {
    const requestId = randomUUID();
    const inicio = Date.now();
    res.setHeader('x-request-id', requestId);
    res.on('finish', () => {
      console.info(JSON.stringify({
        requestId,
        metodo: req.method,
        rota: req.originalUrl.split('?')[0],
        status: res.statusCode,
        duracaoMs: Date.now() - inicio,
      }));
    });
    next();
  });
  aplicacao.get('/v1/saude', (req, res) => {
    res.json({ status: 'ok' });
  });

  aplicacao.use('/v1/autenticacao', criarRotasAutenticacao({ prisma, configuracao: configuracaoCompleta }));
  const limitePublico = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { status: 'falha', mensagem: 'Limite de consultas públicas excedido. Tente novamente mais tarde.' },
  });
  aplicacao.use('/v1/publico', limitePublico, criarRotasConsultaPublica({ prisma }));
  // O limitador geral fica depois das rotas públicas para nunca contar saúde,
  // registro ou login; o login possui um limitador próprio por IP.
  aplicacao.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      status: 'falha',
      mensagem: 'Limite de requisições excedido. Tente novamente mais tarde.',
    },
  }));
  aplicacao.use('/v1/integracoes/consumo', criarRotasVendasConsumo({ prisma }));
  aplicacao.use(autenticacao({ ...configuracaoCompleta, prisma }));
  aplicacao.use('/v1/vendas-consumo', criarRotasImportacaoVendasConsumo({ prisma }));
  aplicacao.use('/v1/chatbot', criarRotasChatbot({ prisma }));
  aplicacao.use('/v1/usuarios', criarRotasUsuarios({ prisma }));
  aplicacao.use('/v1/eventos', criarRotasEventos({ prisma }));
  aplicacao.use('/v1/eventos', criarRotasIngressosTipos({ prisma }));
  aplicacao.use('/v1/estabelecimento', criarRotasEstabelecimento({ prisma }));
  aplicacao.use('/v1/clientes', criarRotasClientes({ prisma }));
  aplicacao.use('/v1/vendas-ingressos', criarRotasVendasIngressos({ prisma }));
  aplicacao.use('/v1/checkin', criarRotasCheckin({ prisma }));
  aplicacao.use(tratamentoErros);

  return aplicacao;
}
