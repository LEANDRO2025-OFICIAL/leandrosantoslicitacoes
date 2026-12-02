/* LS Licitante: dados 100% fictícios da demonstração. Datas são relativas a hoje. */
(function () {
  "use strict";
  var MOD = { PE: "Pregão Eletrônico", CE: "Concorrência Eletrônica", DE: "Dispensa Eletrônica", CR: "Credenciamento" };
  // [órgão, município, UF, modalidade, objeto, valor estimado (R$), dias até o encerramento das propostas]
  var L = [
    ["Prefeitura de Vale Verde", "Vale Verde", "MS", "PE", "Aquisição de material de limpeza e higiene para as secretarias municipais", 186400, 12],
    ["Prefeitura de Porto das Garças", "Porto das Garças", "SP", "PE", "Registro de preços para material de limpeza, descartáveis e itens de copa e cozinha", 742000, 15],
    ["Secretaria de Educação de Campo Sereno", "Campo Sereno", "PR", "PE", "Fornecimento de material de higiene e descartáveis para as escolas da rede municipal", 318500, 9],
    ["Hospital Municipal de Lagoa do Ipê", "Lagoa do Ipê", "GO", "PE", "Material de limpeza hospitalar e saneantes", 1265000, 18],
    ["Câmara Municipal de Serra dos Colibris", "Serra dos Colibris", "MG", "DE", "Aquisição de material de limpeza e itens de copa e cozinha", 42800, 5],
    ["Consórcio Intermunicipal de Saúde Rio Dourado", "Porto das Garças", "SP", "PE", "Registro de preços de material de limpeza, higiene e descartáveis para 14 municípios consorciados", 4850000, 21],
    ["Prefeitura de Pedra Clara", "Pedra Clara", "BA", "PE", "Material de higiene pessoal para a rede de assistência social", 96300, 11],
    ["Autarquia de Água e Esgoto de Riacho Dourado", "Riacho Dourado", "MS", "DE", "Descartáveis e material de limpeza para a sede administrativa", 28900, 3],
    ["Universidade Estadual do Vale do Jatobá", "Barra do Jatobá", "PR", "PE", "Serviços continuados de limpeza e conservação predial, com fornecimento de material de limpeza", 6920000, 14],
    ["Prefeitura de Nova Aurora do Cerrado", "Nova Aurora do Cerrado", "GO", "PE", "Gêneros alimentícios para a alimentação escolar", 1580000, 10],
    ["Prefeitura de Morro das Araras", "Morro das Araras", "RJ", "CE", "Pavimentação asfáltica e drenagem em vias urbanas", 12400000, 28],
    ["Prefeitura de Três Ipês", "Três Ipês", "MS", "CE", "Obra de reforma da unidade básica de saúde, incluindo material de limpeza pós-obra", 2350000, 16],
    ["Secretaria de Saúde de Barra do Jatobá", "Barra do Jatobá", "SP", "PE", "Registro de preços de medicamentos da atenção básica", 8760000, 12],
    ["Prefeitura de Santa Luzia do Vale", "Santa Luzia do Vale", "MG", "PE", "Locação de veículos com motorista para o transporte escolar", 3120000, 10],
    ["Fundação de Cultura de Porto das Garças", "Porto das Garças", "SP", "PE", "Serviços de sonorização e iluminação para eventos", 264000, 8],
    ["Prefeitura de Campo Sereno", "Campo Sereno", "PR", "PE", "Aquisição de computadores e notebooks", 892000, 13],
    ["Instituto de Previdência de Vale Verde", "Vale Verde", "MS", "DE", "Manutenção preventiva de aparelhos de ar-condicionado", 36500, 2],
    ["Prefeitura de Lagoa do Ipê", "Lagoa do Ipê", "GO", "PE", "Combustíveis para a frota municipal", 5430000, 3],
    ["Prefeitura de Serra dos Colibris", "Serra dos Colibris", "MG", "PE", "Uniformes escolares para a rede municipal", 478000, 9],
    ["Prefeitura de Pedra Clara", "Pedra Clara", "BA", "CE", "Construção de quadra poliesportiva coberta", 1940000, 22],
    ["Departamento de Trânsito de Riacho Dourado", "Riacho Dourado", "MS", "PE", "Sinalização viária horizontal e vertical", 655000, 6],
    ["Hospital Regional de Nova Aurora do Cerrado", "Nova Aurora do Cerrado", "GO", "PE", "Material médico-hospitalar e descartáveis hospitalares", 2780000, 17],
    ["Prefeitura de Morro das Araras", "Morro das Araras", "RJ", "PE", "Mobiliário escolar", 388000, 7],
    ["Prefeitura de Três Ipês", "Três Ipês", "MS", "PE", "Pneus e câmaras de ar para a frota", 214000, 11],
    ["Câmara Municipal de Barra do Jatobá", "Barra do Jatobá", "SP", "DE", "Dedetização e controle de pragas", 18700, 1],
    ["Prefeitura de Santa Luzia do Vale", "Santa Luzia do Vale", "MG", "PE", "Material de expediente e papelaria", 132000, 14],
    ["Secretaria de Assistência Social de Porto das Garças", "Porto das Garças", "SP", "PE", "Cestas básicas e kits de higiene para famílias atendidas", 560000, 10],
    ["Prefeitura de Vale Verde", "Vale Verde", "MS", "PE", "Utensílios de copa e cozinha para as cozinhas escolares", 74500, 8],
    ["Companhia de Saneamento do Vale do Jatobá", "Barra do Jatobá", "PR", "CE", "Ampliação do sistema de abastecimento de água", 18900000, 30],
    ["Prefeitura de Campo Sereno", "Campo Sereno", "PR", "CR", "Credenciamento de clínicas para exames laboratoriais", 920000, 25],
    ["Prefeitura de Lagoa do Ipê", "Lagoa do Ipê", "GO", "DE", "Água mineral e gás de cozinha", 31200, 4],
    ["Prefeitura de Riacho Dourado", "Riacho Dourado", "MS", "PE", "Locação de máquinas pesadas para manutenção de estradas vicinais", 1430000, 12],
    ["Prefeitura de Pedra Clara", "Pedra Clara", "BA", "PE", "Material de limpeza e higiene para as unidades de saúde", 243000, 6],
    ["Fundo Municipal de Saúde de Serra dos Colibris", "Serra dos Colibris", "MG", "PE", "Equipamentos odontológicos", 367000, 19],
    ["Prefeitura de Nova Aurora do Cerrado", "Nova Aurora do Cerrado", "GO", "PE", "Sacos de lixo, descartáveis e material de limpeza para a limpeza urbana", 158000, 0],
    ["Prefeitura de Barra do Jatobá", "Barra do Jatobá", "SP", "PE", "Coleta e destinação de resíduos sólidos urbanos", 9350000, 20],
    ["Prefeitura de Três Ipês", "Três Ipês", "MS", "PE", "Software de gestão pública em nuvem", 684000, 9],
    ["Secretaria de Esportes de Morro das Araras", "Morro das Araras", "RJ", "DE", "Material esportivo para as escolinhas municipais", 54900, 7],
    ["Prefeitura de Santa Luzia do Vale", "Santa Luzia do Vale", "MG", "PE", "Modernização da iluminação pública com luminárias LED", 3640000, 15],
    ["Prefeitura de Porto das Garças", "Porto das Garças", "SP", "PE", "Material de higiene e limpeza para creches, com papel toalha e descartáveis", 97800, 10]
  ];
  var horas = ["09:00", "10:00", "14:00", "08:30", "15:00"];
  window.LS_DADOS = {
    modalidades: MOD,
    ufs: ["AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO"],
    licitacoes: L.map(function (r, i) {
      return {
        id: "L" + String(i + 1).padStart(2, "0"), numero: String(11 + i * 3).padStart(3, "0"),
        orgao: r[0], municipio: r[1], uf: r[2], mod: r[3], modalidade: MOD[r[3]],
        objeto: r[4], valor: r[5], dias: r[6], hora: horas[i % horas.length], publicadoHa: 2 + (i * 7) % 9
      };
    }),
    perfilPadrao: {
      nome: "Distribuidora Aurora Limpeza Ltda. (fictícia)", cnpj: "00.000.000/0001-00",
      termos: "material de limpeza, higiene, descartáveis, copa e cozinha", excluir: "obra",
      ufs: ["MS", "SP", "PR", "GO"]
    },
    funilInicial: { L02: "analise", L06: "descoberta", L01: "proposta", L04: "descoberta" },
    checklist: [
      ["Habilitação jurídica", "Contrato social ou ato constitutivo atualizado"],
      ["Habilitação jurídica", "Documento do representante legal ou procuração"],
      ["Regularidade fiscal", "Cartão CNPJ e inscrição estadual ou municipal"],
      ["Regularidade fiscal", "Certidão conjunta de tributos federais e dívida ativa da União"],
      ["Regularidade fiscal", "Certificado de regularidade do FGTS"],
      ["Regularidade fiscal", "Certidões estadual e municipal de tributos"],
      ["Regularidade trabalhista", "Certidão negativa de débitos trabalhistas (CNDT)"],
      ["Qualificação econômico-financeira", "Balanço patrimonial do último exercício"],
      ["Qualificação econômico-financeira", "Certidão negativa de falência e recuperação judicial"],
      ["Qualificação técnica", "Atestado de capacidade técnica compatível com o objeto"],
      ["Declarações", "Declarações exigidas no edital (menor aprendiz, ME/EPP, fatos impeditivos)"]
    ]
  };
})();
