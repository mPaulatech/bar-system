# Tratamento de dados pessoais e LGPD

## Dados tratados

O sistema pode tratar:

- nome, CPF, e-mail e telefone de clientes;
- nome, CPF e e-mail de usuários;
- dados de cadastro de estabelecimentos;
- histórico de compras, consumo, estornos e check-ins;
- consentimento de marketing registrado pelo cliente.

## Finalidades

Os dados são usados para identificar compradores e frequentadores, cumprir operações de venda e check-in, registrar consumo, gerar indicadores e enviar comunicações apenas quando houver consentimento válido.

## Segurança

- senhas e API Keys são armazenadas por hash;
- dados sensíveis não devem aparecer em logs;
- consultas administrativas devem respeitar isolamento por estabelecimento;
- toda alteração de usuário, venda e estorno deve deixar trilha de auditoria;
- o acesso aos dados deve seguir os perfis GESTOR e FUNCIONARIO;
- exportações e relatórios devem limitar os campos pessoais necessários.

## Retenção

A retenção definitiva precisa ser aprovada pelo responsável do estabelecimento. Como regra inicial:

- dados cadastrais devem permanecer enquanto houver relação ativa ou obrigação fiscal, contratual ou de segurança;
- registros fiscais e contábeis devem seguir o prazo exigido pela legislação aplicável;
- logs operacionais sem dados pessoais devem seguir uma retenção curta, sugerida inicialmente em 90 dias;
- dados de marketing podem ser mantidos apenas com consentimento e devem ser removidos ou anonimizados quando não houver mais finalidade.

## Direitos dos titulares

Antes da produção, o sistema deve oferecer processos para:

- confirmar quais dados pessoais existem;
- corrigir dados incorretos;
- retirar consentimento de marketing;
- solicitar exclusão ou anonimização quando não houver base legal para retenção;
- exportar dados relacionados ao titular.

## Responsabilidades

O dono do estabelecimento deve nomear o responsável pelas decisões de uso de dados e aprovar texto de consentimento, retenção e atendimento a solicitações dos titulares. O desenvolvimento deve preservar minimização de dados e não registrar CPF completo em logs.
