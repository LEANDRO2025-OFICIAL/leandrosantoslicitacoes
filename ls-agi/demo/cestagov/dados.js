/* CestaGov demo: dados 100% fictícios. Órgãos, fornecedores, CNPJs e preços são inventados. */
(function () {
  'use strict';

  var FONTES = {
    painel: { rotulo: 'Painel de contratações (exemplo)', base: 'IN 65/2021, art. 5º, I' },
    pncp: { rotulo: 'PNCP (exemplo)', base: 'IN 65/2021, art. 5º, I' },
    similar: { rotulo: 'Contratação similar de outro órgão (exemplo)', base: 'IN 65/2021, art. 5º, II' },
    cotacao: { rotulo: 'Cotação de fornecedor (exemplo)', base: 'IN 65/2021, art. 5º, IV' }
  };

  var ORGAOS = [
    'Prefeitura de Porto das Pedras/XX', 'Câmara Municipal de Serra Azul/XX',
    'Prefeitura de Campo Novo do Leste/XX', 'Consórcio Intermunicipal Vale Sereno/XX',
    'Prefeitura de Monte Sereno/XX', 'Fundo Municipal de Saúde de Serra Azul/XX'
  ];
  var FORNECEDORES = [
    'Comercial Exemplo Ltda. (CNPJ 00.000.000/0001-00)',
    'Distribuidora Modelo ME (CNPJ 00.000.000/0002-00)',
    'Suprimentos Fictícios S.A. (CNPJ 00.000.000/0003-00)'
  ];

  /* preço: [fonte, índice do órgão ou fornecedor, dias atrás, valor unitário, documento fictício] */
  var CATALOGO = [
    { id: 'papel', nome: 'Papel sulfite A4, 75 g/m², resma com 500 folhas', unidade: 'resma', qtd: 400, grupo: 'Expediente', precos: [
      ['painel', 0, 38, 24.90, 'Pregão 12/2026'], ['pncp', 1, 61, 26.50, 'Ata 07/2026'], ['pncp', 2, 95, 25.80, 'Pregão 31/2026'],
      ['similar', 3, 140, 27.30, 'Contrato 18/2026'], ['similar', 4, 210, 23.90, 'Ata 44/2025'],
      ['cotacao', 0, 20, 41.00, 'Proposta 0001'], ['painel', 5, 120, 12.50, 'Dispensa 09/2026'] ] },
    { id: 'cafe', nome: 'Café torrado e moído, pacote de 500 g', unidade: 'pacote', qtd: 600, grupo: 'Gêneros alimentícios', precos: [
      ['painel', 1, 25, 17.80, 'Pregão 05/2026'], ['pncp', 0, 70, 18.90, 'Ata 21/2026'], ['pncp', 4, 110, 19.50, 'Pregão 40/2026'],
      ['similar', 2, 180, 16.90, 'Contrato 03/2026'], ['cotacao', 1, 15, 21.00, 'Proposta 0002'],
      ['similar', 3, 410, 13.20, 'Ata 12/2025'] ] },
    { id: 'cadeira', nome: 'Cadeira giratória com braços, espaldar médio', unidade: 'unidade', qtd: 40, grupo: 'Mobiliário', precos: [
      ['painel', 2, 45, 489.00, 'Pregão 22/2026'], ['pncp', 3, 80, 520.00, 'Ata 15/2026'], ['pncp', 5, 130, 545.00, 'Pregão 09/2026'],
      ['similar', 0, 200, 610.00, 'Contrato 27/2026'], ['similar', 1, 260, 498.00, 'Ata 30/2025'], ['cotacao', 2, 30, 890.00, 'Proposta 0003'] ] },
    { id: 'notebook', nome: 'Notebook, processador i5, 16 GB de memória, SSD de 512 GB', unidade: 'unidade', qtd: 15, grupo: 'Informática', precos: [
      ['painel', 3, 30, 3890.00, 'Pregão 18/2026'], ['pncp', 4, 55, 4150.00, 'Ata 26/2026'], ['pncp', 0, 100, 4290.00, 'Pregão 02/2026'],
      ['similar', 5, 150, 3990.00, 'Contrato 41/2026'], ['similar', 2, 240, 4480.00, 'Ata 19/2025'],
      ['painel', 1, 190, 2490.00, 'Dispensa 14/2026'], ['cotacao', 0, 200, 6200.00, 'Proposta 0004'] ] },
    { id: 'pneu', nome: 'Pneu 175/70 R14, radial, para veículo de passeio', unidade: 'unidade', qtd: 24, grupo: 'Frota', precos: [
      ['pncp', 2, 65, 389.00, 'Pregão 11/2026'], ['similar', 4, 150, 412.00, 'Contrato 08/2026'], ['cotacao', 1, 12, 640.00, 'Proposta 0005'] ] },
    { id: 'agua', nome: 'Água mineral sem gás, galão de 20 litros', unidade: 'galão', qtd: 300, grupo: 'Gêneros alimentícios', precos: [
      ['painel', 5, 22, 11.50, 'Pregão 06/2026'], ['pncp', 1, 75, 12.00, 'Ata 33/2026'], ['pncp', 3, 118, 12.90, 'Pregão 28/2026'],
      ['similar', 0, 175, 13.50, 'Contrato 12/2026'], ['similar', 4, 230, 11.90, 'Ata 05/2026'] ] },
    { id: 'toner', nome: 'Cartucho de toner preto, compatível, 2.600 páginas', unidade: 'unidade', qtd: 30, grupo: 'Informática', precos: [
      ['painel', 0, 40, 89.00, 'Pregão 16/2026'], ['pncp', 2, 90, 96.50, 'Ata 10/2026'], ['pncp', 5, 135, 104.00, 'Pregão 37/2026'],
      ['similar', 1, 205, 92.00, 'Contrato 22/2026'], ['cotacao', 2, 18, 149.00, 'Proposta 0006'], ['similar', 3, 300, 58.00, 'Ata 02/2026'] ] },
    { id: 'detergente', nome: 'Detergente líquido neutro, frasco de 500 ml', unidade: 'frasco', qtd: 500, grupo: 'Limpeza', precos: [
      ['painel', 4, 33, 2.39, 'Pregão 20/2026'], ['pncp', 3, 85, 2.59, 'Ata 29/2026'], ['pncp', 0, 125, 2.75, 'Pregão 13/2026'],
      ['similar', 5, 190, 2.49, 'Contrato 35/2026'], ['cotacao', 1, 25, 2.95, 'Proposta 0007'], ['similar', 2, 500, 2.20, 'Ata 08/2025'] ] }
  ];

  CATALOGO.forEach(function (item) {
    item.precos = item.precos.map(function (p, i) {
      return {
        id: item.id + '-' + (i + 1), fonte: p[0],
        origem: p[0] === 'cotacao' ? FORNECEDORES[p[1]] : ORGAOS[p[1]],
        dias: p[2], valor: p[3], doc: p[4]
      };
    });
  });

  window.CestaGovDados = {
    orgao: 'Prefeitura de Vale Verde/XX', setor: 'Setor de Compras e Cotações',
    processo: 'Processo administrativo 000/0000 (exemplo)',
    fontes: FONTES, catalogo: CATALOGO, inicial: ['papel', 'notebook', 'pneu']
  };
})();
