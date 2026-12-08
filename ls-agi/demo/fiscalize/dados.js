/* Fiscalize demo: dados 100% fictícios. Nenhum órgão, empresa, pessoa ou CNPJ aqui é real. */
(function () {
  'use strict';

  var papeis = {
    fiscal: { rotulo: 'Fiscal', nome: 'Marina Duarte', pode: 'Lança medição, aplica glosa, anexa evidência e envia para aprovação. Não aprova.' },
    controlador: { rotulo: 'Gestor / Controle', nome: 'Paulo Reis', pode: 'Aprova ou rejeita medição enviada. Não lança medição nem glosa.' },
    administrador: { rotulo: 'Administrador', nome: 'Ana Lima', pode: 'Designa o fiscal de cada contrato. Não lança nem aprova medição.' }
  };

  var servidores = ['Marina Duarte', 'Caio Nogueira', 'Lívia Prado'];

  var contratos = [
    { id: 'CT-2026-001', objeto: 'Pavimentação asfáltica da Rua das Acácias', contratada: 'Construtora Exemplo Alfa Ltda', cnpj: '00.000.000/0001-00',
      secretaria: 'Secretaria de Obras', inicio: -160, fim: 142, fiscal: 'Marina Duarte',
      itens: [
        { id: 'i1', desc: 'Regularização do subleito', un: 'm²', qtd: 8000, preco: 6.4 },
        { id: 'i2', desc: 'Base de brita graduada', un: 'm³', qtd: 1200, preco: 148 },
        { id: 'i3', desc: 'Concreto asfáltico usinado a quente', un: 't', qtd: 950, preco: 512 },
        { id: 'i4', desc: 'Meio-fio de concreto', un: 'm', qtd: 1600, preco: 58.5 },
        { id: 'i5', desc: 'Sinalização horizontal', un: 'm²', qtd: 420, preco: 36 }
      ] },
    { id: 'CT-2026-002', objeto: 'Limpeza e conservação das unidades de saúde', contratada: 'Serviços Exemplo Beta Ltda', cnpj: '00.000.000/0002-00',
      secretaria: 'Secretaria de Saúde', inicio: -340, fim: 24, fiscal: 'Marina Duarte',
      itens: [
        { id: 'i1', desc: 'Posto de limpeza 44 horas', un: 'posto/mês', qtd: 96, preco: 4150 },
        { id: 'i2', desc: 'Limpeza de vidros', un: 'm²', qtd: 6000, preco: 3.2 },
        { id: 'i3', desc: 'Material de higiene', un: 'kit/mês', qtd: 144, preco: 380 }
      ] },
    { id: 'CT-2026-003', objeto: 'Fornecimento de gêneros para a merenda escolar', contratada: 'Alimentos Exemplo Gama Ltda', cnpj: '00.000.000/0003-00',
      secretaria: 'Secretaria de Educação', inicio: -200, fim: 58, fiscal: 'Marina Duarte',
      itens: [
        { id: 'i1', desc: 'Arroz tipo 1', un: 'kg', qtd: 18000, preco: 5.9 },
        { id: 'i2', desc: 'Feijão carioca', un: 'kg', qtd: 9000, preco: 8.4 },
        { id: 'i3', desc: 'Leite integral', un: 'L', qtd: 24000, preco: 4.75 },
        { id: 'i4', desc: 'Frango congelado', un: 'kg', qtd: 7500, preco: 13.2 }
      ] },
    { id: 'CT-2025-004', objeto: 'Manutenção da iluminação pública', contratada: 'Energia Exemplo Delta Ltda', cnpj: '00.000.000/0004-00',
      secretaria: 'Secretaria de Serviços Urbanos', inicio: -120, fim: 210, fiscal: 'Caio Nogueira',
      itens: [
        { id: 'i1', desc: 'Substituição de luminária por LED', un: 'un', qtd: 600, preco: 890 },
        { id: 'i2', desc: 'Manutenção corretiva de ponto', un: 'un', qtd: 1800, preco: 96 }
      ] }
  ];

  /* dia: deslocamento em dias a partir de hoje. por: quem lançou. */
  var medicoes = [
    { c: 'CT-2026-001', n: 1, dia: -95, sit: 'aprovada', por: 'Marina Duarte', itens: { i1: 3000, i2: 400 }, glosas: [] },
    { c: 'CT-2026-001', n: 2, dia: -64, sit: 'aprovada', por: 'Marina Duarte', itens: { i1: 2500, i2: 380, i3: 200 },
      glosas: [{ valor: 3180.4, motivo: 'Espessura da base abaixo do projeto no trecho 2, conforme ensaio de campo.' }] },
    { c: 'CT-2026-001', n: 3, dia: -6, sit: 'submetida', por: 'Marina Duarte', itens: { i3: 310, i4: 600 }, glosas: [] },
    { c: 'CT-2026-002', n: 1, dia: -88, sit: 'aprovada', por: 'Marina Duarte', itens: { i1: 8, i2: 500, i3: 12 }, glosas: [] },
    { c: 'CT-2026-002', n: 2, dia: -57, sit: 'aprovada', por: 'Marina Duarte', itens: { i1: 8, i2: 500, i3: 12 },
      glosas: [{ valor: 4150, motivo: 'Posto descoberto durante um mês na unidade do Centro, sem reposição.' }] },
    { c: 'CT-2026-002', n: 3, dia: -3, sit: 'rascunho', por: 'Marina Duarte', itens: { i1: 8, i3: 12 }, glosas: [] },
    { c: 'CT-2026-003', n: 1, dia: -70, sit: 'aprovada', por: 'Marina Duarte', itens: { i1: 4200, i2: 2100, i3: 6000, i4: 1800 }, glosas: [] },
    { c: 'CT-2026-003', n: 2, dia: -38, sit: 'rejeitada', por: 'Marina Duarte', itens: { i4: 900 }, glosas: [],
      decisao: 'Nota de entrega sem atesto da direção da escola.' },
    { c: 'CT-2026-003', n: 3, dia: -9, sit: 'submetida', por: 'Marina Duarte', itens: { i1: 3900, i3: 5600 },
      glosas: [{ valor: 950, motivo: 'Lote de leite entregue com 200 litros a menos que a nota.' }] },
    { c: 'CT-2025-004', n: 1, dia: -45, sit: 'aprovada', por: 'Caio Nogueira', itens: { i1: 120, i2: 300 }, glosas: [] }
  ];

  var evidencias = [
    { c: 'CT-2026-001', m: 2, dia: -65, nome: 'ensaio-espessura-trecho-2.pdf', tipo: 'application/pdf', por: 'Marina Duarte' },
    { c: 'CT-2026-001', m: 3, dia: -6, nome: 'foto-meio-fio-quadra-4.jpg', tipo: 'image/jpeg', por: 'Marina Duarte' },
    { c: 'CT-2026-002', m: 2, dia: -58, nome: 'relatorio-posto-descoberto.pdf', tipo: 'application/pdf', por: 'Marina Duarte' },
    { c: 'CT-2026-003', m: 3, dia: -9, nome: 'nota-entrega-leite.pdf', tipo: 'application/pdf', por: 'Marina Duarte' }
  ];

  var ocorrencias = [
    { c: 'CT-2026-001', dia: -12, aberta: true, titulo: 'Obra parada por dois dias sem aviso', gravidade: 'alta' },
    { c: 'CT-2026-002', dia: -20, aberta: true, titulo: 'Falta de material de higiene na unidade do Jardim', gravidade: 'média' },
    { c: 'CT-2026-003', dia: -9, aberta: true, titulo: 'Entrega de leite com quantidade menor que a nota', gravidade: 'média' },
    { c: 'CT-2026-001', dia: -70, aberta: false, titulo: 'Sinalização provisória ausente no trecho 1', gravidade: 'baixa' },
    { c: 'CT-2025-004', dia: -30, aberta: false, titulo: 'Luminária instalada fora do padrão', gravidade: 'baixa' }
  ];

  window.FiscalizeDados = { papeis: papeis, servidores: servidores, contratos: contratos, medicoes: medicoes, evidencias: evidencias, ocorrencias: ocorrencias };
})();
