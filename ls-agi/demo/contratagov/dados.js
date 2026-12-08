/* ContrataGov demo: dados 100% fictícios. */
(function (raiz) {
  "use strict";
  var DADOS = {
    orgao: "Prefeitura de Vale Verde/XX",
    itens: [
      { id: "PCA-001", secretaria: "Saúde", objeto: "Medicamentos da atenção básica (registro de preços)", valor: 1250000, trimestre: 1, situacao: "contratado", historico: 2, historicoNota: "Um item fracassado em compra parecida no ano anterior." },
      { id: "PCA-002", secretaria: "Educação", objeto: "Transporte escolar rural", valor: 980000, trimestre: 1, situacao: "contratado", historico: 3, historicoNota: "Licitação anterior teve uma republicação." },
      { id: "PCA-003", secretaria: "Administração", objeto: "Material de expediente", valor: 46000, trimestre: 2, situacao: "contratado", historico: 1, historicoNota: "Sem ocorrência em compras parecidas." },
      { id: "PCA-004", secretaria: "Obras", objeto: "Pavimentação do bairro Jardim das Acácias", valor: 2400000, trimestre: 2, situacao: "licitacao", historico: 4, historicoNota: "Duas licitações de obra desertas nos últimos exercícios." },
      { id: "PCA-005", secretaria: "Saúde", objeto: "Equipamentos para unidades básicas de saúde", valor: 620000, trimestre: 3, situacao: "licitacao", historico: 3, historicoNota: "Itens com especificação contestada em compra anterior." },
      { id: "PCA-006", secretaria: "Educação", objeto: "Gêneros alimentícios da merenda, segundo semestre", valor: 540000, trimestre: 3, situacao: "contratado", historico: 2, historicoNota: "Um lote fracassado no exercício anterior." },
      { id: "PCA-007", secretaria: "Assistência Social", objeto: "Cestas básicas emergenciais", valor: 95000, trimestre: 3, situacao: "tr", historico: 2, historicoNota: "Atraso pontual de entrega em contrato anterior." },
      { id: "PCA-008", secretaria: "Administração", objeto: "Licenças de software de gestão", valor: 180000, trimestre: 4, situacao: "licitacao", historico: 2, historicoNota: "Uma impugnação respondida no prazo em compra parecida." },
      { id: "PCA-009", secretaria: "Obras", objeto: "Reforma da Escola Municipal Ipê Amarelo", valor: 1100000, trimestre: 4, situacao: "etp", historico: 4, historicoNota: "Projeto básico devolvido duas vezes em obra parecida." },
      { id: "PCA-010", secretaria: "Saúde", objeto: "Manutenção de ambulâncias", valor: 130000, trimestre: 4, situacao: "tr", historico: 3, historicoNota: "Contrato anterior rescindido por inexecução parcial." },
      { id: "PCA-011", secretaria: "Assistência Social", objeto: "Mobiliário para o centro de referência", valor: 38000, trimestre: 4, situacao: "nao_iniciado", historico: 1, historicoNota: "Sem ocorrência em compras parecidas." },
      { id: "PCA-012", secretaria: "Educação", objeto: "Uniformes escolares do próximo ano letivo", valor: 310000, trimestre: 4, situacao: "nao_iniciado", historico: 3, historicoNota: "Amostras reprovadas na última compra." },
      { id: "PCA-013", secretaria: "Administração", objeto: "Serviço de limpeza predial", valor: 420000, trimestre: 4, situacao: "tr", historico: 1, historicoNota: "Sem ocorrência em contratos parecidos." }
    ],
    editais: [
      { id: "CAP-01", ministerio: "Ministério da Atenção Comunitária (fictício)", programa: "Programa Unidade Perto de Casa", objeto: "Reforma e ampliação de unidades básicas de saúde", prazoDias: 18, valor: 1800000, contrapartida: 2 },
      { id: "CAP-02", ministerio: "Ministério do Ensino Rural (fictício)", programa: "Programa Escola Conectada do Interior", objeto: "Laboratórios de informática para escolas rurais", prazoDias: 11, valor: 650000, contrapartida: 1 },
      { id: "CAP-03", ministerio: "Ministério das Vias Urbanas (fictício)", programa: "Programa Rua Segura", objeto: "Pavimentação e drenagem de vias urbanas", prazoDias: 59, valor: 3200000, contrapartida: 5 },
      { id: "CAP-04", ministerio: "Ministério do Lazer e Convivência (fictício)", programa: "Programa Quadra Viva", objeto: "Cobertura de quadras poliesportivas", prazoDias: 44, valor: 480000, contrapartida: 2 },
      { id: "CAP-05", ministerio: "Ministério da Produção do Campo (fictício)", programa: "Programa Estrada da Produção", objeto: "Patrulha mecanizada para estradas vicinais", prazoDias: 95, valor: 920000, contrapartida: 3 }
    ],
    etapasModelo: [
      { nome: "Projeto, orçamento e licenças", percentual: 10, meses: 2 },
      { nome: "Licitação e contratação", percentual: 5, meses: 3 },
      { nome: "Execução, primeira medição", percentual: 45, meses: 4 },
      { nome: "Execução, medição final", percentual: 35, meses: 3 },
      { nome: "Prestação de contas", percentual: 5, meses: 2 }
    ],
    eventosIniciais: [
      { autor: "Ana Exemplo (Planejamento)", acao: "Criou o plano", entidade: "Plano anual", anterior: "", novo: "13 itens" },
      { autor: "Carlos Modelo (Compras)", acao: "Mudou a situação", entidade: "PCA-004", anterior: "TR", novo: "Licitação" },
      { autor: "Ana Exemplo (Planejamento)", acao: "Avaliou o risco", entidade: "PCA-009", anterior: "médio", novo: "alto" },
      { autor: "Carlos Modelo (Compras)", acao: "Mudou a situação", entidade: "PCA-006", anterior: "Licitação", novo: "Contratado" }
    ]
  };
  if (typeof module !== "undefined" && module.exports) { module.exports = DADOS; }
  else { raiz.CG_DADOS = DADOS; }
})(typeof window !== "undefined" ? window : this);
