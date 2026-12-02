#!/usr/bin/env python3
"""Gera o hub LS AGI Brasil (PT e EN) e as páginas de produto. Uso: python3 gen.py <raiz ls-agi>"""
import html
import os
import sys

RAIZ = sys.argv[1]
GH = "https://github.com/LEANDRO2025-OFICIAL"
EMAIL = "lslicitacoes22@gmail.com"
CSP = ("default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'none'; "
       "font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'")
LI = {"pt": 0, "en": 1}


def T(x, lang):
    return x[LI[lang]] if isinstance(x, tuple) else x


def e(s):
    return html.escape(s, quote=True)


# ---------------------------------------------------------------- rotas
def u_hub(lang, root):
    return root + ("index.html" if lang == "pt" else "en/index.html")


def u_prod(lang, root, slug):
    return root + (f"produtos/{slug}.html" if lang == "pt" else f"en/products/{slug}.html")


ANC = {
    "produtos": ("produtos", "products"), "codigo": ("codigo-aberto", "open-source"),
    "seguranca": ("seguranca", "security"), "roadmap": ("roadmap", "roadmap"), "contato": ("contato", "contact"),
    "problema": ("problema", "problem"), "tese": ("tese", "thesis"),
}
NAV = [("produtos", ("Produtos", "Products")), ("codigo", ("Código aberto", "Open source")),
       ("seguranca", ("Segurança", "Security")), ("roadmap", ("Roadmap", "Roadmap")), ("contato", ("Contato", "Contact"))]

# ---------------------------------------------------------------- produtos
ST_MVP, ST_DEV, ST_PROTO = "mvp", "dev", ""
PUB_ORGAO = ("Órgão público", "Public body")
PUB_FORN = ("Fornecedor", "Supplier")
LEG = {
    "fonte": ("Fonte pública", "Public source"), "auto": ("Passo automático", "Automated step"),
    "humano": ("Decisão de uma pessoa", "A person decides"), "saida": ("Prova ou entrega", "Proof or deliverable"),
}

P = [
    dict(
        slug="ls-licitante", nome="LS Licitante", filtro="fornecedor", publico=PUB_FORN,
        est=ST_MVP, status=("MVP, acesso por convite", "MVP, invite-only access"),
        repo=f"{GH}/ls-busca", demo=True,
        resumo=("Encontra licitações abertas no PNCP que combinam com o ramo da empresa e avisa a tempo de participar.",
                "Finds open tenders on Brazil's PNCP portal that match a company's line of business and warns in time to bid."),
        lema=("Licitações do seu ramo, com o motivo do aviso e o prazo para participar.",
              "Tenders in your line of business, with the reason for the alert and the deadline to bid."),
        ficha=[(("Público", "Audience"), ("Fornecedores do poder público", "Suppliers to the public sector")),
               (("Status", "Status"), ("MVP, acesso por convite", "MVP, invite-only access")),
               (("Código", "Code"), ("Vitrine pública (MIT), núcleo privado", "Public showcase (MIT), private core")),
               (("Base técnica", "Stack"), "TypeScript, Node.js 22, PostgreSQL")],
        problema=[("As compras públicas brasileiras estão espalhadas em milhares de órgãos: prefeituras, estados, autarquias, universidades. Uma empresa que quer vender ao governo precisa vasculhar portais diferentes todos os dias.",
                   "Brazilian public purchasing is scattered across thousands of public bodies: city halls, states, agencies, universities. A company that wants to sell to the government has to check different portals every day."),
                  ("Quem não tem equipe dedicada perde a oportunidade. Muitas vezes o motivo é simples: ninguém viu o edital a tempo.",
                   "Companies without a dedicated team miss the opportunity. Often the reason is simple: nobody saw the notice in time.")],
        quem=[("Micro e pequenas empresas que vendem ou querem vender ao poder público.", "Micro and small businesses that sell, or want to sell, to the public sector."),
              ("Setores comerciais que acompanham editais sem equipe dedicada a isso.", "Sales teams that follow tender notices without dedicated staff."),
              ("O produto se chamava LS Busca. O repositório público mantém o nome ls-busca.", "The product used to be called LS Busca. The public repository keeps the name ls-busca.")],
        feitos=[(("Busca", "Search"), ("Termos, frases entre aspas e exclusões, com filtros de UF, município, modalidade e valor.", "Terms, quoted phrases and exclusions, with filters for state, city, procurement modality and value.")),
                (("Alertas por ramo", "Alerts by line of business"), ("Aviso automático quando uma licitação nova combina com o que a empresa vende. O aviso traz o motivo.", "Automatic notice when a new tender matches what the company sells. The notice carries the reason.")),
                (("Nota de aderência", "Fit score"), ("De 0 a 100, em faixas alta, média e baixa, com os motivos explicados. Não é caixa-preta.", "From 0 to 100, in high, medium and low bands, with the reasons explained. Not a black box.")),
                (("Calendário de prazos", "Deadline calendar"), ("Datas de abertura e encerramento de propostas em um só lugar.", "Opening and closing dates for proposals in one place.")),
                (("Contratos", "Contracts"), ("Acompanhamento de contratos firmados.", "Tracking of signed contracts."))],
        passos=[("fonte", ("PNCP", "PNCP"), ("API pública de consulta", "public query API")),
                ("auto", ("Ingestão", "Ingestion"), ("a cada 15 minutos|normaliza e grava", "every 15 minutes|normalises and stores")),
                ("auto", ("Casamento e nota", "Matching and score"), ("alerta contra licitação|aderência de 0 a 100", "alert against tender|fit from 0 to 100")),
                ("saida", ("Aviso com motivo", "Notice with reason"), ("e prazo para participar", "and the deadline to bid")),
                ("humano", ("A empresa decide", "The company decides"), ("participar ou não", "to bid or not"))],
        decisoes=(("Regras de projeto que estão no código aberto", "Design rules found in the open code"),
                  [("Casa no começo da palavra: “cimento” encontra “cimentos” e não encontra “fornecimento”.", "Matches at the start of a word: “cimento” finds “cimentos” but not “fornecimento”."),
                   ("Licitação sem valor estimado não casa com filtro de faixa de valor. Não dá para afirmar que está na faixa.", "A tender with no estimated value never matches a value-range filter. There is no basis to claim it is in range."),
                   ("O PNCP envia datas sem fuso. O sistema trata como horário de Brasília.", "PNCP sends dates without a time zone. The system treats them as Brasília time."),
                   ("O cliente do PNCP espera de forma crescente e tenta de novo quando o portal limita a taxa de requisições.", "The PNCP client backs off and retries when the portal rate-limits requests.")]),
        seg=[("O sistema só lê dado público, pela API de consulta do PNCP.", "The system only reads public data, through the PNCP query API."),
             ("Casamento e nota de aderência são lógica pura, separada do banco. São testados sem rede e sem infraestrutura.", "Matching and fit score are pure logic, separate from the database. They are tested with no network and no infrastructure."),
             ("A vitrine pública não tem dependência de runtime.", "The public showcase has no runtime dependencies."),
             ("Painel, ingestão agendada, banco e contas ficam no núcleo privado.", "Dashboard, scheduled ingestion, database and accounts stay in the private core.")],
        pronto=[("Busca, alertas por ramo, nota de aderência, calendário e contratos no MVP.", "Search, alerts, fit score, calendar and contracts in the MVP."),
                ("Vitrine pública com a lógica de casamento, a nota e o cliente do PNCP, com testes e CI.", "Public showcase with the matching logic, the score and the PNCP client, with tests and CI.")],
        falta=[("O acesso ao produto é por convite.", "Access to the product is by invitation."),
               ("A fonte é uma só: o PNCP.", "There is a single source: PNCP."),
               ("Se o órgão enviar a data em outro fuso, o prazo exibido pode divergir em algumas horas.", "If a public body sends a date in another time zone, the displayed deadline may be off by a few hours.")],
        telas=[],
    ),
    dict(
        slug="fiscalize", nome="Fiscalize", filtro="orgao", publico=PUB_ORGAO,
        est=ST_MVP, status=("MVP de código aberto", "Open-source MVP"),
        repo=f"{GH}/fiscalize", demo=True,
        resumo=("Gestão e fiscalização de contratos, da designação do fiscal ao dossiê em PDF para o Tribunal de Contas.",
                "Contract management and oversight, from appointing the inspector to the PDF dossier for the Court of Accounts."),
        lema=("Fiscalização de contratos públicos com prova para o Tribunal de Contas.",
              "Public contract oversight with proof for the Court of Accounts."),
        ficha=[(("Público", "Audience"), ("Órgãos públicos", "Public bodies")),
               (("Status", "Status"), ("MVP de código aberto", "Open-source MVP")),
               (("Código", "Code"), ("Aberto, licença MIT", "Open, MIT licence")),
               (("Base técnica", "Stack"), ("TypeScript, Next.js, PostgreSQL com RLS", "TypeScript, Next.js, PostgreSQL with RLS"))],
        problema=[("Fiscalizar contrato é uma das atividades mais auditadas da administração pública. Para cada contrato, o fiscal precisa acompanhar medições, glosas, recebimentos, evidências e ocorrências. No fim, precisa entregar um dossiê completo ao Tribunal de Contas.",
                   "Contract oversight is one of the most audited activities in Brazilian public administration. For every contract, the inspector must track measurements, deductions, receipts, evidence and incidents. In the end, a complete dossier goes to the Court of Accounts."),
                  ("A maior parte desse trabalho ainda é feita em planilha e papel. O resultado aparece depois: apontamento, multa e contrato anulado.",
                   "Most of this work is still done on spreadsheets and paper. The result shows up later: audit findings, fines and annulled contracts.")],
        quem=[("Fiscais e gestores de contrato.", "Contract inspectors and managers."),
              ("Controle interno, que aprova o que o fiscal mediu.", "Internal control, which approves what the inspector measured."),
              ("Administradores do órgão.", "Administrators of the public body."),
              ("Fornecedores, por um portal de consulta somente leitura, por CNPJ.", "Suppliers, through a read-only portal, by company tax ID.")],
        feitos=[(("Contratos", "Contracts"), ("Cadastro manual ou importação do PNCP, com itens e designação de fiscal.", "Manual registration or import from PNCP, with items and inspector appointment.")),
                (("Medições", "Measurements"), ("Saldo por item, glosa, aprovação com segregação de funções e recebimento.", "Per-item balance, deductions, approval with segregation of duties, and receipt.")),
                (("Evidências", "Evidence"), ("PDF, TXT, Word, PNG e JPG. Cada arquivo recebe um SHA-256.", "PDF, TXT, Word, PNG and JPG. Every file gets a SHA-256 checksum.")),
                (("Ocorrências", "Incidents"), ("Registro com foto e geolocalização.", "Records with photo and geolocation.")),
                (("Mapa 3D da obra", "3D works map"), ("Onde cada obra fiscalizada está.", "Where each inspected work is located.")),
                (("Trilha de auditoria", "Audit trail"), ("Eventos encadeados por hash. Alteração posterior fica detectável.", "Hash-chained events. Later tampering is detectable.")),
                (("Dossiê em PDF", "PDF dossier"), ("O conjunto do contrato, pronto para o Tribunal de Contas.", "The whole contract record, ready for the Court of Accounts.")),
                (("Portal do fornecedor", "Supplier portal"), ("Consulta somente leitura, por CNPJ.", "Read-only view, by company tax ID."))],
        passos=[("fonte", ("PNCP", "PNCP"), ("importação do contrato|somente leitura", "contract import|read-only")),
                ("humano", ("O fiscal mede", "Inspector measures"), ("saldo por item, glosa|evidência anexada", "balance, deductions|evidence attached")),
                ("humano", ("O controlador aprova", "Controller approves"), ("segregação de funções", "segregation of duties")),
                ("auto", ("Trilha encadeada", "Hash-chained trail"), ("SHA-256 em cada evento", "SHA-256 on every event")),
                ("saida", ("Dossiê em PDF", "PDF dossier"), ("para o Tribunal de Contas", "for the Court of Accounts"))],
        decisoes=None,
        seg=[("Isolamento por organização no próprio banco: Row-Level Security do PostgreSQL. Cada órgão vê só os seus dados.", "Per-organisation isolation in the database itself: PostgreSQL Row-Level Security. Each body sees only its own data."),
             ("Segregação de funções entre fiscal, controlador e administrador.", "Segregation of duties between inspector, controller and administrator."),
             ("Trilha de auditoria com eventos SHA-256 encadeados.", "Audit trail with hash-chained SHA-256 events."),
             ("Integridade de evidência: todo arquivo enviado tem checksum SHA-256.", "Evidence integrity: every uploaded file has a SHA-256 checksum."),
             ("A integração com o PNCP é somente leitura.", "The PNCP integration is read-only.")],
        pronto=[("As funcionalidades desta página estão no repositório.", "The features on this page are in the repository."),
                ("Testes unitários e de ponta a ponta, TypeScript estrito e CI no GitHub Actions.", "Unit and end-to-end tests, strict TypeScript and CI on GitHub Actions."),
                ("Roda localmente ou com Docker, com usuários de demonstração.", "Runs locally or with Docker, with demo users.")],
        falta=[("É um MVP. As capturas desta página usam dados de demonstração.", "It is an MVP. The screenshots on this page use demo data."),
               ("A demonstração deste site é estática: mostra as telas, não grava nada.", "The demo on this site is static: it shows the screens and stores nothing.")],
        telas=[("fiscalize-painel.webp", 1800, 1000, ("Painel do órgão: contratos vigentes, valor medido e pontos de atenção.", "Dashboard: active contracts, measured value and items needing attention.")),
               ("fiscalize-medicoes.webp", 1400, 744, ("Medições, com saldo por item e aprovação.", "Measurements, with per-item balance and approval.")),
               ("fiscalize-trilha.webp", 1400, 744, ("Trilha de auditoria: cada evento carrega o hash do anterior.", "Audit trail: every event carries the hash of the previous one."))],
    ),
    dict(
        slug="contratagov", nome="ContrataGov", filtro="orgao", publico=PUB_ORGAO,
        est=ST_MVP, status=("MVP privado", "Private MVP"),
        repo=None, demo=True,
        resumo=("Planejamento das contratações do órgão: risco de inexecução do PCA, convênios e captação de recursos.",
                "Procurement planning for public bodies: non-execution risk of the annual plan, grant agreements and fundraising."),
        lema=("Saber cedo qual item do plano de contratações corre risco de não sair do papel.",
              "Know early which item of the procurement plan is at risk of never happening."),
        ficha=[(("Público", "Audience"), ("Órgãos públicos", "Public bodies")),
               (("Status", "Status"), ("MVP privado", "Private MVP")),
               (("Código", "Code"), ("Privado", "Private")),
               (("Base técnica", "Stack"), "TypeScript, Next.js, PostgreSQL")],
        problema=[("Todo órgão publica um Plano de Contratações Anual, o PCA. Ao longo do ano, parte dos itens planejados não é contratada. O problema costuma aparecer tarde, quando já não há prazo para licitar.",
                   "Every public body publishes an Annual Procurement Plan, the PCA. Over the year, some planned items are never contracted. The problem usually surfaces late, when there is no time left to run the tender."),
                  ("Com convênios acontece algo parecido. Os editais de captação estão dispersos, e a proposta e o plano de trabalho são montados às pressas.",
                   "Grant agreements have a similar pattern. Calls for funding are scattered, and the proposal and work plan are assembled in a hurry.")],
        quem=[("Setores de planejamento e de compras.", "Planning and purchasing departments."),
              ("Controle interno, que acompanha recomendações e evidências.", "Internal control, which follows recommendations and evidence."),
              ("Setores de convênios e de engenharia do órgão.", "Grant and engineering departments.")],
        feitos=[(("Risco de inexecução do PCA", "PCA non-execution risk"), ("Avaliação por item do plano, automática ou manual, com relatório de risco. É o módulo inicial.", "Assessment per plan item, automatic or manual, with a risk report. This is the first module.")),
                (("Planejado contra executado", "Planned versus executed"), ("Painel de aderência do plano ao que foi de fato contratado.", "Dashboard comparing the plan with what was actually contracted.")),
                (("Recomendações de controle", "Control recommendations"), ("Cada recomendação recebe evidência anexada, com hash SHA-256.", "Each recommendation gets attached evidence, with a SHA-256 hash.")),
                (("Radar de editais de captação", "Funding call radar"), ("Acompanhamento de editais de captação de recursos por convênio.", "Tracking of calls for funding through grant agreements.")),
                (("Proposta e plano de trabalho", "Proposal and work plan"), ("Montagem da proposta e do plano de trabalho. O registro do protocolo passa por revisão humana.", "Drafting of the proposal and work plan. Recording the filing goes through human review.")),
                (("Orçamento de obra", "Works budget"), ("BDI, planilha analítica e sintética, CPU, curva ABC e cronograma. Módulo em estágio inicial.", "Overhead and profit (BDI), detailed and summary sheets, unit cost breakdown, ABC curve and schedule. Early-stage module."))],
        passos=[("humano", ("O órgão cadastra", "The body registers"), ("o PCA: itens, valor, prazo", "plan items, value, deadline")),
                ("auto", ("Avaliação de risco", "Risk assessment"), ("por item do plano", "per plan item")),
                ("saida", ("Relatório e alertas", "Report and alerts"), ("planejado contra executado", "planned versus executed")),
                ("humano", ("Revisão humana", "Human review"), ("obrigatória em ato|de alto impacto", "mandatory for|high-impact acts")),
                ("auto", ("Trilha imutável", "Immutable trail"), ("autor, data UTC,|valor anterior e novo", "author, UTC date,|old and new value"))],
        decisoes=None,
        seg=[("Isolamento por órgão em base única, com segregação lógica reforçada.", "Per-body isolation in a single database, with reinforced logical segregation."),
             ("Trilha de auditoria que só aceita acréscimo. Cada evento guarda autor, data em UTC, valor anterior e valor novo.", "Append-only audit trail. Every event keeps author, UTC date, previous value and new value."),
             ("Revisão humana obrigatória em ato de alto impacto. O sistema não protocola sozinho.", "Mandatory human review for high-impact acts. The system does not file anything by itself."),
             ("Versionamento de documentos e de composições de custo.", "Versioning of documents and cost breakdowns."),
             ("Evidências com hash SHA-256.", "Evidence with SHA-256 hashes.")],
        pronto=[("Módulo de risco de inexecução do PCA, com relatório e trilha de auditoria.", "PCA non-execution risk module, with report and audit trail."),
                ("Primeira versão de editais de captação, propostas, plano de trabalho e orçamento de obra.", "First version of funding calls, proposals, work plan and works budget.")],
        falta=[("O código é privado. Não há repositório público.", "The code is private. There is no public repository."),
               ("Testes de ponta a ponta estão planejados, ainda não escritos.", "End-to-end tests are planned, not yet written."),
               ("A demonstração deste site é estática, com dados fictícios.", "The demo on this site is static, with fictitious data.")],
        telas=[],
    ),
    dict(
        slug="cestagov", nome="CestaGov", filtro="orgao", publico=PUB_ORGAO,
        est=ST_DEV, status=("Em desenvolvimento", "In development"),
        repo=None, demo=True,
        resumo=("Pesquisa de preços de referência com fontes públicas, estatística para descartar distorções e relatório para o processo.",
                "Reference price research from public sources, statistics to discard distortions and a report for the case file."),
        lema=("Pesquisa de preços com fonte pública, método e relatório, como pede o art. 23 da Lei 14.133.",
              "Price research with public sources, a method and a report, as article 23 of Law 14.133 requires."),
        ficha=[(("Público", "Audience"), ("Órgãos públicos", "Public bodies")),
               (("Status", "Status"), ("Em desenvolvimento", "In development")),
               (("Código", "Code"), ("Privado", "Private")),
               (("Demonstração", "Demo"), ("Estática, com dados fictícios", "Static, with fictitious data"))],
        problema=[("Antes de contratar, o órgão precisa estimar o valor com base em preços de mercado. É o que determina o art. 23 da Lei 14.133/2021. Na prática, a pesquisa costuma ser feita à mão, com poucos orçamentos e uma planilha.",
                   "Before contracting, a public body must estimate the value based on market prices. That is what article 23 of Law 14.133/2021 requires. In practice, the research is usually done by hand, with a few quotes and a spreadsheet."),
                  ("Sem método para descartar valores fora da curva, o preço de referência sai distorcido. Sem relatório, o órgão não consegue mostrar depois como chegou ao número.",
                   "With no method to discard outliers, the reference price comes out distorted. With no report, the body cannot show later how it reached the figure.")],
        quem=[("Setores de compras e de cotações.", "Purchasing and quotation departments."),
              ("Agentes de contratação que precisam justificar o valor estimado.", "Procurement agents who must justify the estimated value."),
              ("Controle interno, que confere a pesquisa.", "Internal control, which checks the research.")],
        feitos=[(("Fontes públicas", "Public sources"), ("Busca de preços em contratações públicas, em fontes como o PNCP e o Compras.gov.br.", "Price search across public contracts, in sources such as PNCP and Compras.gov.br.")),
                (("Cesta de preços", "Price basket"), ("Conjunto de preços comparáveis para cada item pesquisado.", "A set of comparable prices for each researched item.")),
                (("Estatística", "Statistics"), ("Tratamento estatístico para descartar valores discrepantes antes de calcular a referência.", "Statistical treatment to discard outliers before computing the reference.")),
                (("Relatório para o processo", "Report for the case file"), ("Documento com as fontes e o método, para juntar ao processo de contratação.", "A document with sources and method, to attach to the procurement case file."))],
        passos=[("fonte", ("Fontes públicas", "Public sources"), ("PNCP e Compras.gov.br", "PNCP and Compras.gov.br")),
                ("auto", ("Coleta por item", "Collection per item"), ("preços comparáveis", "comparable prices")),
                ("auto", ("Estatística", "Statistics"), ("descarta valores|discrepantes", "discards|outliers")),
                ("humano", ("O servidor confere", "The officer checks"), ("a cesta de preços", "the price basket")),
                ("saida", ("Relatório", "Report"), ("para o processo|art. 23 da Lei 14.133", "for the case file|art. 23 of Law 14.133"))],
        decisoes=None,
        seg=[("O produto nasce com os mesmos princípios dos demais: isolamento por órgão e trilha de auditoria.", "The product is being built on the same principles as the others: per-body isolation and an audit trail."),
             ("Cada preço guarda a origem: fonte pública, contratação similar ou cotação de fornecedor.", "Every price keeps its source: public data, a similar contract or a supplier quote."),
             ("A decisão sobre o preço de referência é do servidor. O sistema calcula e documenta.", "The decision on the reference price belongs to the public officer. The system computes and documents.")],
        pronto=[("Escopo definido: fontes públicas, cesta, estatística e relatório.", "Scope defined: public sources, basket, statistics and report.")],
        falta=[("O produto está em desenvolvimento. Não há versão para uso.", "The product is in development. There is no usable version."),
               ("A demonstração é estática e não há repositório aberto.", "The demo is static and there is no open repository."),
               ("Esta página descreve o que está sendo construído, não o que já está entregue.", "This page describes what is being built, not what has been delivered.")],
        telas=[],
    ),
    dict(
        slug="jurisbusca", nome="JurisBusca", filtro="orgao", publico=("Procuradorias e advocacia", "Public attorneys and law firms"),
        est=ST_DEV, status=("Em desenvolvimento, código aberto", "In development, open source"),
        repo=f"{GH}/jurisbusca", demo=False,
        resumo=("Pesquisa de jurisprudência com leitura de acórdão e roteiros de análise que proíbem inventar precedente.",
                "Case-law search with ruling reader and analysis scripts that forbid made-up precedents."),
        lema=("Pesquisa de jurisprudência para advocacia e procuradorias.",
              "Case-law research for law firms and public attorneys' offices."),
        ficha=[(("Público", "Audience"), ("Procuradorias e advocacia", "Public attorneys and law firms")),
               (("Status", "Status"), ("Em desenvolvimento", "In development")),
               (("Código", "Code"), ("Aberto, licença MIT", "Open, MIT licence")),
               (("Base técnica", "Stack"), "Python, FastAPI, SQLite FTS5")],
        problema=[("Quem escreve uma peça ou um parecer precisa achar o julgado certo e ler acórdãos longos. É trabalho lento.",
                   "Whoever drafts a brief or a legal opinion needs to find the right ruling and read long decisions. It is slow work."),
                  ("Assistentes de IA aceleram a leitura, mas trazem um risco conhecido: citar processo, súmula ou tema que não existe. O JurisBusca organiza a pesquisa e monta o pedido para a IA com regras contra isso.",
                   "AI assistants speed up reading but carry a known risk: citing a case, precedent or theme that does not exist. JurisBusca organises the research and builds the AI request with rules against that.")],
        quem=[("Procuradorias de órgãos públicos.", "Public attorneys' offices."),
              ("Escritórios de advocacia e advogados autônomos.", "Law firms and solo practitioners.")],
        feitos=[(("Texto completo", "Full text"), ("Pesquisa nas ementas, com o termo em destaque e filtros por tribunal e área.", "Search across ruling summaries, with the term highlighted and filters by court and area.")),
                (("Acórdão em painel", "Ruling panel"), ("Aberto ao lado, separado em ementa, relatório, voto e dispositivo.", "Opened alongside, split into summary, report, vote and holding.")),
                (("Leitura de PDF", "PDF reader"), ("Extrai tribunal, número, relator, data e seções de um acórdão em PDF.", "Extracts court, number, rapporteur, date and sections from a ruling in PDF.")),
                (("Oito roteiros de análise", "Eight analysis scripts"), ("Montam o pedido para o assistente de IA que o usuário preferir. Os de precedentes mandam não inventar número de processo, súmula ou tema.", "They build the request for whichever AI assistant the user prefers. Those about precedents order the AI not to invent case numbers, precedents or themes.")),
                (("Histórico e exportação", "History and export"), ("Histórico e acórdãos salvos no navegador. Exportação em CSV e JSON.", "History and saved rulings kept in the browser. Export to CSV and JSON.")),
                (("DataJud", "DataJud"), ("Consulta à API pública do CNJ, com a chave do próprio usuário.", "Queries to the public API of the National Council of Justice, with the user's own key."))],
        passos=[("fonte", ("Acórdãos", "Rulings"), ("base local e DataJud (CNJ)", "local base, DataJud (CNJ)")),
                ("auto", ("Índice", "Index"), ("texto completo|SQLite FTS5", "full text|SQLite FTS5")),
                ("auto", ("Busca e leitura", "Search and reading"), ("ementa, relatório,|voto e dispositivo", "summary, report,|vote and holding")),
                ("auto", ("Roteiro de análise", "Analysis script"), ("monta o pedido para a IA", "builds the AI request")),
                ("humano", ("O advogado confere", "The lawyer checks"), ("sem prova, fica|marcado “a conferir”", "what lacks proof is|flagged “to verify”"))],
        decisoes=None,
        seg=[("Nenhum texto colado ou PDF enviado é repassado a serviço externo de IA.", "No pasted text or uploaded PDF is forwarded to an external AI service."),
             ("Limite de requisições por IP e limite de tamanho de texto e de arquivo.", "Per-IP rate limiting and size limits for text and files."),
             ("Política de segurança de conteúdo e escape de todo texto exibido.", "Content security policy and escaping of all displayed text."),
             ("Mensagens de erro genéricas e contêiner sem root.", "Generic error messages and a non-root container.")],
        pronto=[("Pesquisa de texto completo, painel de acórdão, leitura de PDF e roteiros.", "Full-text search, ruling panel, PDF reader and scripts."),
                ("Integração de consulta com o DataJud.", "Query integration with DataJud."),
                ("Testes com pytest. Roda localmente ou com Docker.", "Tests with pytest. Runs locally or with Docker.")],
        falta=[("A base que acompanha o repositório tem 24 acórdãos fictícios, marcados como tais na interface. Número, relator e ementa não correspondem a julgados reais.", "The base shipped with the repository has 24 fictitious rulings, flagged as such in the interface. Number, rapporteur and summary do not match real decisions."),
               ("A carga de julgados oficiais está em andamento.", "Loading official rulings is in progress."),
               ("A pesquisa semântica está em andamento.", "Semantic search is in progress.")],
        telas=[("jurisbusca-busca.webp", 2000, 1264, ("Pesquisa com o termo em destaque. O aviso de base fictícia aparece na própria tela.", "Search with the term highlighted. The fictitious-data warning is shown on the screen itself.")),
               ("jurisbusca-detalhe.webp", 2000, 1264, ("Acórdão aberto em painel, separado por seção.", "Ruling opened in a panel, split by section.")),
               ("jurisbusca-roteiros.webp", 2000, 1264, ("Roteiros de análise.", "Analysis scripts."))],
    ),
    dict(
        slug="gerador-14133", nome="Gerador 14.133", filtro="orgao", publico=PUB_ORGAO,
        est=ST_PROTO, status=("Protótipo funcional (CLI), código aberto", "Working prototype (CLI), open source"),
        repo=f"{GH}/licitacao-14133", demo=False,
        resumo=("Linha de comando que gera as minutas do processo licitatório a partir de um arquivo JSON.",
                "Command-line tool that generates the draft documents of a tender process from a JSON file."),
        lema=("As minutas do processo licitatório, geradas a partir de um arquivo de dados.",
              "The draft documents of a tender process, generated from a single data file."),
        ficha=[(("Público", "Audience"), ("Órgãos públicos", "Public bodies")),
               (("Status", "Status"), ("Protótipo funcional (CLI)", "Working prototype (CLI)")),
               (("Código", "Code"), ("Aberto, licença MIT", "Open, MIT licence")),
               (("Base técnica", "Stack"), ("Python 3.10+, sem dependência de runtime", "Python 3.10+, no runtime dependencies"))],
        problema=[("Cada contratação exige um conjunto grande de documentos padronizados: DFD, ETP, TR, edital, minutas. A exigência vale do município pequeno ao órgão federal.",
                   "Every procurement requires a large set of standardised documents: demand request (DFD), preliminary study (ETP), terms of reference (TR), tender notice, draft contracts. The requirement applies from small towns to federal agencies."),
                  ("A maior parte ainda é escrita à mão, de forma inconsistente. É uma fonte importante das irregularidades apontadas pelos Tribunais de Contas.",
                   "Most of it is still written by hand, inconsistently. It is a major source of the irregularities flagged by the Courts of Accounts.")],
        quem=[("Agentes de contratação e setores de licitação.", "Procurement agents and tender departments."),
              ("Gestores públicos que precisam padronizar os documentos do órgão.", "Public managers who need to standardise their body's documents."),
              ("Empresas licitantes, para respostas e recursos.", "Bidding companies, for replies and appeals.")],
        feitos=[(("Nove tipos de documento", "Nine document types"), ("DFD, ETP, TR, edital, minuta de contrato, minuta de ata de registro, sugestão de parecer, resposta de impugnação e análise de recurso.", "DFD, ETP, TR, tender notice, draft contract, draft price-registration minutes, suggested opinion, reply to challenge and appeal analysis.")),
                (("Tribunal de Contas aplicável", "Applicable Court of Accounts"), ("Indica o Tribunal de Contas provável pela esfera e pela UF informadas, para o usuário confirmar.", "Suggests the likely Court of Accounts from the government level and state entered, for the user to confirm.")),
                (("Análise crítica", "Critical analysis"), ("Lista de pontos que os Tribunais de Contas costumam apontar. Apoia a revisão humana e não substitui parecer jurídico.", "A checklist of issues Courts of Accounts often flag. It supports human review and does not replace a legal opinion.")),
                (("Entrada pequena", "Small input"), ("Um JSON com órgão, objeto, modalidade, valor, prazo e número do processo.", "One JSON with body, object, modality, value, deadline and case number.")),
                (("Python puro", "Pure Python"), ("Python 3.10 ou superior, sem dependência externa de runtime. Testado com pytest.", "Python 3.10 or later, no external runtime dependencies. Tested with pytest."))],
        passos=[("humano", ("Dados do processo", "Case data"), ("um arquivo JSON", "one JSON file")),
                ("auto", ("Gerador", "Generator"), ("nove tipos de documento", "nine document types")),
                ("auto", ("Tribunal aplicável", "Applicable court"), ("TCM, TCE ou TCU", "municipal, state, federal")),
                ("saida", ("Minuta e análise", "Draft and analysis"), ("irregularidades típicas|apontadas", "typical irregularities|flagged")),
                ("humano", ("O agente revisa", "The agent reviews"), ("e assina. A minuta|não decide.", "and signs. The draft|decides nothing."))],
        decisoes=None,
        seg=[("Roda na máquina do usuário, pela linha de comando. O código não faz chamada de rede.", "Runs on the user's machine, from the command line. The code makes no network calls."),
             ("Sem dependência externa de runtime: menos código de terceiros para auditar.", "No external runtime dependencies: less third-party code to audit."),
             ("O que sai é minuta. A revisão e a assinatura são de um agente público.", "The output is a draft. Review and signature belong to a public agent.")],
        pronto=[("Geradores dos nove tipos de documento e análise crítica, com testes.", "Generators for the nine document types and the critical analysis, with tests."),
                ("Instalação com pip a partir do repositório.", "Installation with pip from the repository.")],
        falta=[("Só existe como linha de comando. Não há interface web.", "It only exists as a command-line tool. There is no web interface."),
               ("Não há demonstração neste site: o uso é local, pelo repositório.", "There is no demo on this site: it is used locally, from the repository."),
               ("Os textos gerados partem de modelos. Cada órgão precisa adaptar e revisar.", "The generated texts start from templates. Each body must adapt and review them.")],
        telas=[],
    ),
]


# ---------------------------------------------------------------- partes comuns
def cabeca(lang, root, titulo, desc, alt_href, com_js):
    outro = "en" if lang == "pt" else "pt-BR"
    return f"""<!doctype html>
<html lang="{'pt-BR' if lang == 'pt' else 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<title>{e(titulo)}</title>
<meta name="description" content="{e(desc)}">
<meta name="color-scheme" content="light dark">
<link rel="alternate" hreflang="{outro}" href="{alt_href}">
<link rel="icon" type="image/svg+xml" href="{root}assets/img/marca.svg">
<link rel="stylesheet" href="{root}assets/base.css">
<link rel="stylesheet" href="{root}assets/hub.css">
{f'<script src="{root}assets/hub.js" defer></script>' if com_js else ''}
</head>
<body>
"""


def topo(lang, root, pt_href, en_href, no_hub):
    hub = "" if no_hub else u_hub(lang, root)
    itens = "".join(f'<li><a href="{hub}#{T(ANC[k], lang)}">{T(r, lang)}</a></li>' for k, r in NAV)
    pular = T(("Pular para o conteúdo", "Skip to content"), lang)
    return f"""<a class="pular" href="#conteudo">{pular}</a>
<header class="topo">
<div class="int">
<a class="marca" href="{u_hub(lang, root)}" aria-label="LS AGI Brasil, {T(('página inicial', 'home page'), lang)}">
<svg class="marca-elo" viewBox="0 0 22 22" aria-hidden="true" focusable="false"><rect x="1.5" y="1.5" width="12" height="12" rx="2.5"/><rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/></svg>
<span>LS AGI Brasil</span><small>GovTech</small></a>
<nav class="nav" aria-label="{T(('Seções', 'Sections'), lang)}"><ul>{itens}</ul></nav>
<div class="idioma" role="group" aria-label="{T(('Idioma', 'Language'), lang)}">
<a href="{pt_href}" lang="pt-BR" hreflang="pt-BR" aria-label="Português"{' aria-current="true"' if lang == 'pt' else ''}>PT</a>
<a href="{en_href}" lang="en" hreflang="en" aria-label="English"{' aria-current="true"' if lang == 'en' else ''}>EN</a>
</div>
</div>
</header>
"""


def rodape(lang):
    return f"""<footer class="rodape">
<div class="int">
<p>LS AGI Brasil · GovTech · {T(('Fundador: Leandro Santos', 'Founder: Leandro Santos'), lang)}</p>
<p><a href="mailto:{EMAIL}">{EMAIL}</a> · <a href="{GH}" rel="noopener">GitHub</a></p>
<p>{T(('Esta página não usa cookies, rastreadores nem recursos externos.', 'This page uses no cookies, no trackers and no external resources.'), lang)}</p>
</div>
</footer>
</body>
</html>
"""


# ---------------------------------------------------------------- diagrama
def _caixa(kind, x, y, w, h, titulo, sub):
    cx = x + w / 2
    linhas = sub.split("|")
    assert len(titulo) <= 22, titulo
    assert all(len(l) <= 27 for l in linhas) and len(linhas) <= 2, sub
    base = y + (h / 2 - 8 if len(linhas) == 1 else h / 2 - 16)
    out = [f'<g class="dg-{kind}"><rect class="dg-caixa" x="{x}" y="{y}" width="{w}" height="{h}" rx="8"/>',
           f'<text class="dg-t" x="{cx:g}" y="{base:g}" text-anchor="middle">{e(titulo)}</text>']
    for i, l in enumerate(linhas):
        out.append(f'<text class="dg-s" x="{cx:g}" y="{base + 21 + i * 17:g}" text-anchor="middle">{e(l)}</text>')
    out.append("</g>")
    return "".join(out)


def diagrama(passos, lang, nome):
    n = len(passos)
    rot = T(("Como funciona o", "How it works:"), lang) + " " + nome + ": " + ", ".join(T(t, lang) for _, t, _ in passos) + "."
    # horizontal
    w, h, g = 204, 92, 38
    W = n * w + (n - 1) * g + 4
    hs = [f'<svg class="dg-h" viewBox="0 0 {W} {h + 4}" role="img" aria-label="{e(rot)}">']
    for i, (k, t, s) in enumerate(passos):
        x = 2 + i * (w + g)
        hs.append(_caixa(k, x, 2, w, h, T(t, lang), T(s, lang)))
        if i < n - 1:
            x1, x2, ym = x + w + 5, x + w + g - 5, 2 + h / 2
            hs.append(f'<path class="dg-seta" d="M{x1} {ym:g}H{x2 - 7}"/><path class="dg-ponta" d="M{x2} {ym:g}l-9 -5v10z"/>')
    hs.append("</svg>")
    # vertical
    w, h, g = 320, 84, 34
    H = n * h + (n - 1) * g + 4
    vs = [f'<svg class="dg-v" viewBox="0 0 {w + 4} {H}" role="img" aria-label="{e(rot)}">']
    for i, (k, t, s) in enumerate(passos):
        y = 2 + i * (h + g)
        vs.append(_caixa(k, 2, y, w, h, T(t, lang), T(s, lang)))
        if i < n - 1:
            y1, y2, xm = y + h + 5, y + h + g - 5, 2 + w / 2
            vs.append(f'<path class="dg-seta" d="M{xm:g} {y1}V{y2 - 7}"/><path class="dg-ponta" d="M{xm:g} {y2}l-5 -9h10z"/>')
    vs.append("</svg>")
    usados = []
    for k, _, _ in passos:
        if k not in usados:
            usados.append(k)
    leg = "".join(f'<li><i class="l-{k}"></i>{T(LEG[k], lang)}</li>' for k in usados)
    return f'<div class="diagrama">{"".join(hs)}{"".join(vs)}<ul class="legenda">{leg}</ul></div>'


# ---------------------------------------------------------------- hub
def hub(lang):
    root = "" if lang == "pt" else "../"
    L = lambda pt, en: pt if lang == "pt" else en
    A = lambda k: T(ANC[k], lang)
    o = [cabeca(lang, root,
                L("LS AGI Brasil: software para a contratação pública", "LS AGI Brasil: software for public procurement"),
                L("GovTech brasileira. Seis produtos para órgãos públicos e fornecedores, sobre dados públicos abertos e com trilha auditável. Três repositórios de código aberto.",
                  "Brazilian GovTech. Six products for public bodies and suppliers, built on open public data with an auditable trail. Three open-source repositories."),
                root + ("en/index.html" if lang == "pt" else "index.html"), True),
         topo(lang, root, root + "index.html", root + "en/index.html", True)]
    o.append('<main id="conteudo">')

    # abertura
    o.append(f"""<section class="abre">
<div class="int abre-grade">
<div>
<p class="rotulo">GovTech · {L('Brasil', 'Brazil')} · {L('Lei 14.133/2021', 'Law 14.133/2021')}</p>
<h1>{L('Cada passo da contratação pública, <em>com prova.</em>', 'Every step of public procurement, <em>with proof.</em>')}</h1>
<p class="entrada">{L('A LS AGI Brasil constrói software para os dois lados do balcão: o órgão que planeja, contrata e fiscaliza, e a empresa que quer vender ao poder público. Tudo parte de dados públicos abertos e deixa trilha auditável.',
 'LS AGI Brasil builds software for both sides of the counter: the public body that plans, contracts and oversees, and the company that wants to sell to government. Everything starts from open public data and leaves an auditable trail.')}</p>
<div class="botoes">
<a class="botao cheio seta" href="#{A('produtos')}">{L('Ver os produtos', 'See the products')}</a>
<a class="botao fora" href="{GH}" rel="noopener">{L('Código no GitHub', 'Code on GitHub')}</a>
</div>
</div>
<div>
<dl class="ficha">
<div><dt>{L('5.570', '5,570')}</dt><dd>{L('municípios contratam sob a mesma lei', 'municipalities contract under the same law')}</dd></div>
<div><dt class="menor">14.133/2021</dt><dd>{L('a Lei de Licitações e Contratos, base de todos os produtos', 'the Public Procurement and Contracts Law, the basis of every product')}</dd></div>
<div><dt>6</dt><dd>{L('produtos: 3 em MVP, 1 protótipo, 2 em desenvolvimento', 'products: 3 MVPs, 1 prototype, 2 in development')}</dd></div>
<div><dt>3</dt><dd>{L('repositórios de código aberto, licença MIT', 'open-source repositories, MIT licence')}</dd></div>
</dl>
<p class="estagio">{L('Empresa em estágio inicial. O status de cada produto está descrito como é, sem enfeite.', 'Early-stage company. The status of each product is described as it is, with no gloss.')}</p>
</div>
</div>
</section>""")

    # problema
    sint = [
        (L("Papel", "Paper"), L("Processo físico, assinatura em pasta, evidência de fiscalização guardada em gaveta.", "Physical case files, signatures in folders, oversight evidence kept in a drawer.")),
        (L("Planilhas", "Spreadsheets"), L("Saldo de contrato, medição e pesquisa de preços em arquivos soltos, sem registro de quem alterou o quê.", "Contract balances, measurements and price research in loose files, with no record of who changed what.")),
        (L("Portais dispersos", "Scattered portals"), L("Do lado de quem vende, os editais estão espalhados em milhares de órgãos. Quem não tem equipe dedicada perde o prazo.", "On the selling side, tender notices are spread across thousands of bodies. Companies without a dedicated team miss the deadline.")),
        (L("Apontamentos", "Audit findings"), L("Quando o Tribunal de Contas pede prova, o órgão não consegue reconstituir o que foi feito. Vêm o apontamento, a multa e o retrabalho.", "When the Court of Accounts asks for proof, the body cannot reconstruct what was done. Then come the audit finding, the fine and the rework.")),
    ]
    o.append(f"""<section class="secao" id="{A('problema')}">
<div class="int duas">
<div>
<p class="rotulo">{L('O problema', 'The problem')}</p>
<h2>{L('A lei mudou. A rotina do setor de compras, não.', 'The law changed. The purchasing office routine did not.')}</h2>
<p class="entrada">{L('O Brasil tem 5.570 municípios (IBGE). Com a Lei 14.133/2021, todos os entes passam a planejar, pesquisar preços, licitar e fiscalizar contratos pelo mesmo rito, com mais documentos e mais controles do que antes. Muitos têm equipe pequena e nenhum sistema próprio para isso.',
 'Brazil has 5,570 municipalities (IBGE). Under Law 14.133/2021, every level of government now has to plan, research prices, run tenders and oversee contracts by the same procedure, with more documents and more controls than before. Many have a small team and no system of their own for it.')}</p>
</div>
<ul class="sintomas">
{''.join(f'<li><h3>{a}</h3><p>{b}</p></li>' for a, b in sint)}
</ul>
</div>
</section>""")

    # tese
    o.append(f"""<section class="secao" id="{A('tese')}">
<div class="int">
<p class="rotulo">{L('A tese', 'The thesis')}</p>
<h2>{L('Dados públicos abertos, automação auditável.', 'Open public data, auditable automation.')}</h2>
<div class="pilares">
<div class="pilar">
<h3>{L('O dado já é público', 'The data is already public')}</h3>
<p>{L('O PNCP, o Compras.gov.br e o DataJud já publicam o que o setor precisa. Falta transformar esse dado em rotina de trabalho.', 'PNCP, Compras.gov.br and DataJud already publish what the sector needs. What is missing is turning that data into a working routine.')}</p>
<p>{L('Nossos produtos leem fontes oficiais pelas interfaces públicas de consulta.', 'Our products read official sources through their public query interfaces.')}</p>
</div>
<div class="pilar">
<h3>{L('A automação presta contas', 'The automation is accountable')}</h3>
<p>{L('O sistema faz o trabalho repetitivo: importar, conferir saldo, calcular, montar o documento.', 'The system does the repetitive work: importing, checking balances, computing, assembling the document.')}</p>
<p>{L('Cada ação fica registrada com autor, data e hash. O que foi automatizado pode ser conferido depois por quem fiscaliza.', 'Every action is recorded with author, date and hash. Whatever was automated can be checked later by whoever audits it.')}</p>
</div>
</div>
<div class="limite">
<h3>{L('O que a automação não faz', 'What the automation does not do')}</h3>
<p>{L('Não decide pelo servidor público. Ato de alto impacto exige revisão de uma pessoa. Onde entra modelo de linguagem, ele ajuda a redigir e a organizar. Não assina, e o que não puder ser provado sai marcado como “a conferir”.',
 'It does not decide on behalf of the public officer. High-impact acts require review by a person. Where a language model is involved, it helps to draft and organise. It does not sign, and whatever cannot be proven is flagged “to verify”.')}</p>
</div>
</div>
</section>""")

    # produtos
    linhas = []
    for p in P:
        links = [f'<a class="seta" href="{u_prod(lang, root, p["slug"])}" aria-label="{L("Página do", "Page for")} {p["nome"]}">{L("Página do produto", "Product page")}</a>']
        if p["demo"]:
            links.append(f'<a class="seta" href="{root}demo/{p["slug"]}/index.html" aria-label="{L("Demonstração do", "Demo of")} {p["nome"]}">{L("Demonstração", "Demo")}</a>')
        if p["repo"]:
            links.append(f'<a class="fora" href="{p["repo"]}" rel="noopener" aria-label="{L("Repositório do", "Repository of")} {p["nome"]}">{L("Repositório", "Repository")}</a>')
        else:
            links.append(f'<span>{L("Código privado", "Private code")}</span>')
        linhas.append(f"""<li class="cat-linha" data-publico="{p['filtro']}">
<div><h3><a href="{u_prod(lang, root, p['slug'])}">{p['nome']}</a></h3><p class="cat-desc">{T(p['resumo'], lang)}</p></div>
<div class="cat-meta"><span class="publico">{T(p['publico'], lang)}</span><span class="estado {p['est']}">{T(p['status'], lang)}</span></div>
<div class="cat-links">{''.join(links)}</div>
</li>""")
    o.append(f"""<section class="secao" id="{A('produtos')}">
<div class="int">
<p class="rotulo">{L('Produtos', 'Products')}</p>
<h2>{L('Seis produtos, do planejamento à fiscalização.', 'Six products, from planning to oversight.')}</h2>
<p class="entrada">{L('Cinco atendem o órgão público e a área jurídica. Um atende quem vende ao governo. Filtre pelo público.', 'Five serve public bodies and legal teams. One serves those who sell to government. Filter by audience.')}</p>
<div class="filtro" role="group" aria-label="{L('Filtrar produtos por público', 'Filter products by audience')}">
<button type="button" data-filtro="todos" aria-pressed="true">{L('Todos', 'All')}</button>
<button type="button" data-filtro="orgao" aria-pressed="false">{L('Órgão público', 'Public body')}</button>
<button type="button" data-filtro="fornecedor" aria-pressed="false">{L('Fornecedor', 'Supplier')}</button>
</div>
<ul class="catalogo">
{''.join(linhas)}
</ul>
</div>
</section>""")

    # código aberto
    repos = [
        ("fiscalize", ["TypeScript", "Next.js", L("PostgreSQL com RLS", "PostgreSQL with RLS")],
         L("Gestão e fiscalização de contratos. Monorepo com domínio, auditoria e banco em pacotes separados. Testes unitários e de ponta a ponta, CI no GitHub Actions.",
           "Contract management and oversight. Monorepo with domain, audit and database in separate packages. Unit and end-to-end tests, CI on GitHub Actions.")),
        ("jurisbusca", ["Python", "FastAPI", "SQLite FTS5"],
         L("Pesquisa de jurisprudência. Busca de texto completo, leitura de acórdão em PDF e camada de segurança própria. Testes com pytest.",
           "Case-law research. Full-text search, PDF ruling reader and its own security layer. Tests with pytest.")),
        ("licitacao-14133", ["Python 3.10+", L("sem dependência de runtime", "no runtime dependencies")],
         L("Gerador 14.133. Nove tipos de documento do processo licitatório e lista de pontos que os Tribunais de Contas costumam apontar. Testes com pytest.",
           "Gerador 14.133. Nine document types of the tender process and a checklist of issues Courts of Accounts often flag. Tests with pytest.")),
    ]
    cards = "".join(f"""<li class="repo">
<h3><span>LEANDRO2025-OFICIAL/</span> {n}</h3>
<ul class="pilha">{''.join(f'<li>{s}</li>' for s in st)}<li>MIT</li></ul>
<p>{d}</p>
<a class="fora" href="{GH}/{n}" rel="noopener">{L('Abrir no GitHub', 'Open on GitHub')}<span class="sr"> ({n})</span></a>
</li>""" for n, st, d in repos)
    o.append(f"""<section class="secao" id="{A('codigo')}">
<div class="int">
<p class="rotulo">{L('Código aberto', 'Open source')}</p>
<h2>{L('Três repositórios que qualquer pessoa pode auditar.', 'Three repositories anyone can audit.')}</h2>
<p class="entrada">{L('Software que entra no processo público deve poder ser lido por quem responde por ele. Três projetos são abertos por inteiro, sob licença MIT.', 'Software that enters a public process should be readable by those who answer for it. Three projects are fully open, under the MIT licence.')}</p>
<ul class="repos">{cards}</ul>
<p class="nota">{L(f'O LS Licitante mantém também uma <a href="{GH}/ls-busca" rel="noopener">vitrine pública</a> com a lógica de casamento, a nota de aderência e o cliente do PNCP, todos com testes. O núcleo comercial fica em repositório privado.',
 f'LS Licitante also keeps a <a href="{GH}/ls-busca" rel="noopener">public showcase</a> with the matching logic, the fit score and the PNCP client, all tested. The commercial core stays in a private repository.')}</p>
<figure class="tela">
<img src="{root}assets/img/fiscalize-painel.webp" width="1800" height="1000" loading="lazy" alt="{L('Painel do Fiscalize: quatro indicadores de contratos, lista de pontos de atenção e gráfico do valor medido por mês.', 'Fiscalize dashboard: four contract indicators, a list of items needing attention and a chart of measured value per month.')}">
<figcaption>{L('Fiscalize, painel do órgão. Captura do sistema em execução, com dados de demonstração.', 'Fiscalize, dashboard. Screenshot of the running system, with demo data.')}</figcaption>
</figure>
</div>
</section>""")

    # segurança
    princ = [
        (L("Isolamento por organização", "Per-organisation isolation"), L("Cada órgão ou empresa enxerga só os próprios dados. No Fiscalize, quem aplica a separação é o próprio banco, com Row-Level Security do PostgreSQL.", "Each public body or company sees only its own data. In Fiscalize the database itself enforces the separation, with PostgreSQL Row-Level Security.")),
        (L("Trilha de auditoria encadeada por hash", "Hash-chained audit trail"), L("Cada evento guarda o hash do anterior. Alterar um registro antigo quebra a cadeia, e a quebra fica visível.", "Every event stores the hash of the previous one. Changing an old record breaks the chain, and the break is visible.")),
        (L("Sem segredo no código", "No secrets in code"), L("Chaves e senhas ficam fora do repositório. O que é público pode ser lido por inteiro sem expor nada de produção.", "Keys and passwords stay out of the repository. What is public can be read in full without exposing anything from production.")),
        (L("Política de conteúdo estrita (CSP)", "Strict content policy (CSP)"), L("O navegador só aceita recursos do próprio site. Esta página segue a regra: sem script inline, sem CDN, sem rastreador.", "The browser only accepts resources from the site itself. This page follows the rule: no inline script, no CDN, no tracker.")),
    ]
    elos_d = [
        ("1", "2026-03-02 09:14 UTC", "admin.demo", L("Contrato CT-0000/2026 cadastrado", "Contract CT-0000/2026 registered"), False),
        ("2", "2026-04-01 14:30 UTC", "fiscal.demo", L("Medição 01 lançada, valor", "Measurement 01 entered, value"), True),
        ("3", "2026-04-03 10:02 UTC", "controlador.demo", L("Medição 01 aprovada", "Measurement 01 approved"), False),
        ("4", "2026-04-03 10:05 UTC", "admin.demo", L("Dossiê em PDF gerado", "PDF dossier generated"), False),
    ]
    elos = []
    for n, quando, ator, acao, edita in elos_d:
        if edita:
            corpo = f'<label for="campo-cadeia">{acao}</label><input id="campo-cadeia" type="text" value="R$ 79.000,00" maxlength="20" autocomplete="off" spellcheck="false">'
        else:
            corpo = f"<span>{acao}</span>"
        elos.append(f"""<li class="elo" data-elo="{n}" data-quando="{quando}" data-ator="{ator}" data-acao="{e(acao)}">
<div><p class="elo-quem">#{n} · {quando} · {ator}</p><div class="elo-acao">{corpo}</div></div>
<p class="elo-hash"><span>{L('anterior', 'previous')} <b data-anterior>…</b></span><span>hash <b data-hash>…</b></span><span class="elo-aviso" data-aviso></span></p>
</li>""")
    o.append(f"""<section class="secao escura" id="{A('seguranca')}">
<div class="int">
<p class="rotulo">{L('Segurança', 'Security')}</p>
<h2>{L('Segurança como regra de projeto, não como etapa final.', 'Security as a design rule, not a final step.')}</h2>
<p class="entrada">{L('Quatro princípios valem para tudo o que a empresa escreve.', 'Four principles apply to everything the company writes.')}</p>
<ul class="principios">
{''.join(f'<li><h3>{a}</h3><p>{b}</p></li>' for a, b in princ)}
</ul>
<div class="cadeia" data-cadeia
 data-msg-integra="{L('Cadeia íntegra: 4 de 4 registros conferem.', 'Chain intact: 4 of 4 records verify.')}"
 data-msg-quebrada="{L('Cadeia quebrada a partir do registro {n}. A alteração não passa despercebida.', 'Chain broken from record {n} onward. The change does not go unnoticed.')}"
 data-msg-alterado="{L('Conteúdo alterado. Hash recalculado:', 'Content changed. Recomputed hash:')}"
 data-msg-anterior="{L('O hash anterior não confere mais. Recalculado:', 'Previous hash no longer matches. Recomputed:')}"
 data-sem-suporte="{L('Este navegador não oferece SHA-256 nesta página. A demonstração precisa dele.', 'This browser does not offer SHA-256 on this page. The demo needs it.')}">
<h3>{L('Veja a cadeia funcionar', 'See the chain at work')}</h3>
<p>{L('O hash de cada registro abaixo é calculado no seu navegador, com SHA-256, a partir do conteúdo e do hash anterior. Edite o valor da medição e veja o que acontece com os registros seguintes.',
 'The hash of each record below is computed in your browser, with SHA-256, from its content and the previous hash. Edit the measurement value and watch what happens to the records that follow.')}</p>
<p class="ficticio">Demonstração com dados fictícios · Demo with fictitious data</p>
<ol class="elos">
{''.join(elos)}
</ol>
<div class="cadeia-pe">
<p class="veredito" data-veredito role="status" aria-live="polite">{L('Calculando…', 'Computing…')}</p>
<button type="button" data-restaurar hidden>{L('Restaurar o valor original', 'Restore the original value')}</button>
</div>
</div>
</div>
</section>""")

    # roadmap
    rota = [
        ("CestaGov", "dev", L("Em desenvolvimento", "In development"), L("Pesquisa de preços de referência conforme o art. 23 da Lei 14.133: fontes públicas, cesta de preços, estatística e relatório.", "Reference price research under article 23 of Law 14.133: public sources, price basket, statistics and report.")),
        ("JurisBusca", "dev", L("Em desenvolvimento", "In development"), L("Carga de julgados oficiais e pesquisa semântica.", "Loading of official rulings and semantic search.")),
        ("EngiPlan", "", L("Planejado", "Planned"), L("Orçamento de obras: BDI, planilha analítica e sintética, composição de preço unitário (CPU), curva ABC e cronograma. Hoje existe como módulo inicial dentro do ContrataGov.", "Public works budgeting: overhead and profit (BDI), detailed and summary sheets, unit cost breakdown (CPU), ABC curve and schedule. Today it exists as an early module inside ContrataGov.")),
        ("ConvênioGestão", "", L("Planejado", "Planned"), L("Gestão de convênios, a partir do que o ContrataGov já tem: radar de editais de captação, proposta e plano de trabalho.", "Grant agreement management, starting from what ContrataGov already has: funding call radar, proposal and work plan.")),
    ]
    o.append(f"""<section class="secao" id="{A('roadmap')}">
<div class="int">
<p class="rotulo">Roadmap</p>
<h2>{L('O que vem depois.', 'What comes next.')}</h2>
<p class="entrada">{L('Sem datas prometidas. A ordem abaixo é a ordem de trabalho.', 'No promised dates. The order below is the order of work.')}</p>
<ul class="rota">
{''.join(f'<li><h3>{n}</h3><span class="fase {c}">{f}</span><p>{d}</p></li>' for n, c, f, d in rota)}
</ul>
</div>
</section>""")

    # contato
    o.append(f"""<section class="secao contato" id="{A('contato')}">
<div class="int">
<p class="rotulo">{L('Contato', 'Contact')}</p>
<h2>{L('Fale com o fundador.', 'Talk to the founder.')}</h2>
<p class="entrada">{L('Leandro Santos responde por este endereço. Para conversar sobre investimento, piloto em órgão público ou contribuição de código.', 'Leandro Santos answers at this address. To talk about investment, a pilot in a public body or code contributions.')}</p>
<a class="email" href="mailto:{EMAIL}">{EMAIL}</a>
<p class="outros">{L('Código e histórico de trabalho:', 'Code and work history:')} <a class="fora" href="{GH}" rel="noopener">github.com/LEANDRO2025-OFICIAL</a></p>
</div>
</section>""")
    o.append("</main>")
    o.append(rodape(lang))
    return "\n".join(o)


# ---------------------------------------------------------------- produto
def produto(p, lang):
    root = "../" if lang == "pt" else "../../"
    L = lambda pt, en: pt if lang == "pt" else en
    nome = p["nome"]
    alt = u_prod("en" if lang == "pt" else "pt", root, p["slug"])
    o = [cabeca(lang, root, f"{nome} · LS AGI Brasil", T(p["resumo"], lang), alt, False),
         topo(lang, root, u_prod("pt", root, p["slug"]), u_prod("en", root, p["slug"]), False)]
    lis = lambda xs: "".join(f"<li>{T(x, lang)}</li>" for x in xs)

    o.append(f"""<main id="conteudo">
<div class="int">
<p class="trilho"><a href="{u_hub(lang, root)}#{T(ANC['produtos'], lang)}">{L('Produtos', 'Products')}</a> / {nome}</p>
<header class="prod-abre">
<p class="rotulo">{T(p['publico'], lang)} · <span class="estado {p['est']}">{T(p['status'], lang)}</span></p>
<h1>{nome}</h1>
<p class="entrada">{T(p['lema'], lang)}</p>
<dl class="prod-ficha">
{''.join(f'<div><dt>{T(a, lang)}</dt><dd>{T(b, lang)}</dd></div>' for a, b in p['ficha'])}
</dl>
</header>

<section class="bloco">
<h2>{L('O problema', 'The problem')}</h2>
<div class="corpo">{''.join(f'<p>{T(x, lang)}</p>' for x in p['problema'])}</div>
</section>

<section class="bloco">
<h2>{L('Para quem', 'Who it is for')}</h2>
<ul class="lista-tinta">{lis(p['quem'])}</ul>
</section>

<section class="bloco">
<h2>{L('O que faz', 'What it does') if p['est'] != ST_DEV or p['repo'] else L('O que vai fazer', 'What it will do')}</h2>
<div>
<ul class="feitos">{''.join(f'<li><h3>{T(a, lang)}</h3><p>{T(b, lang)}</p></li>' for a, b in p['feitos'])}</ul>
{f'<div class="decisoes"><h3>{T(p["decisoes"][0], lang)}</h3><ul class="lista-tinta">{lis(p["decisoes"][1])}</ul></div>' if p['decisoes'] else ''}
</div>
</section>

<section class="bloco largo">
<h2>{L('Como funciona', 'How it works')}</h2>
{diagrama(p['passos'], lang, nome)}
</section>
""")
    if p["telas"]:
        figs = "".join(f"""<figure class="tela"><img src="{root}assets/img/{f}" width="{w}" height="{h}" loading="lazy" alt="{e(T(c, lang))}"><figcaption>{T(c, lang)}</figcaption></figure>""" for f, w, h, c in p["telas"])
        o.append(f"""<section class="bloco largo">
<h2>{L('Telas', 'Screens')}</h2>
<p>{L('Capturas do sistema em execução, com dados de demonstração.', 'Screenshots of the running system, with demo data.')}</p>
<div class="telas">{figs}</div>
</section>
""")
    acessos = []
    if p["demo"]:
        acessos.append(f'<a class="botao cheio seta" href="{root}demo/{p["slug"]}/index.html">{L("Abrir a demonstração", "Open the demo")}</a>')
    if p["repo"]:
        acessos.append(f'<a class="botao fora" href="{p["repo"]}" rel="noopener">{L("Repositório no GitHub", "Repository on GitHub")}</a>')
    acessos.append(f'<a class="botao" href="mailto:{EMAIL}?subject={nome.replace(" ", "%20")}">{L("Falar sobre o", "Talk about")} {nome}</a>')
    obs = []
    if p["demo"]:
        obs.append(L("A demonstração usa dados fictícios.", "The demo uses fictitious data."))
    if not p["repo"]:
        obs.append(L("O código deste produto é privado.", "The code of this product is private."))
    o.append(f"""<section class="bloco">
<h2>{L('Segurança', 'Security')}</h2>
<ul class="lista-tinta">{lis(p['seg'])}</ul>
</section>

<section class="bloco">
<h2>{L('Status, sem enfeite', 'Status, no gloss')}</h2>
<div class="balanco">
<div class="pronto"><h3>{L('Pronto hoje', 'Ready today')}</h3><ul class="lista-tinta">{lis(p['pronto'])}</ul></div>
<div class="falta"><h3>{L('Limites e o que falta', 'Limits and what is missing')}</h3><ul class="lista-tinta">{lis(p['falta'])}</ul></div>
</div>
</section>

<section class="bloco">
<h2>{L('Acesso', 'Access')}</h2>
<div>
<div class="acessos">{''.join(acessos)}</div>
{f'<p>{" ".join(obs)}</p>' if obs else ''}
</div>
</section>

<nav class="outros-prod" aria-label="{L('Outros produtos', 'Other products')}">
<h2>{L('Outros produtos', 'Other products')}</h2>
<ul>{''.join(f'<li><a href="{u_prod(lang, root, q["slug"])}">{q["nome"]}</a></li>' for q in P if q is not p)}</ul>
</nav>
</div>
</main>""")
    o.append(rodape(lang))
    return "\n".join(o)


def grava(rel, txt):
    assert "—" not in txt, rel
    caminho = os.path.join(RAIZ, rel)
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, "w", encoding="utf-8") as f:
        f.write(txt)
    print("ok", rel, len(txt))


grava("index.html", hub("pt"))
grava("en/index.html", hub("en"))
for p in P:
    grava(f"produtos/{p['slug']}.html", produto(p, "pt"))
    grava(f"en/products/{p['slug']}.html", produto(p, "en"))
grava("assets/img/marca.svg", '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22"><rect width="22" height="22" rx="4" fill="#0f1c2e"/><rect x="4" y="4" width="9" height="9" rx="2" fill="none" stroke="#e9d59a" stroke-width="2"/><rect x="9" y="9" width="9" height="9" rx="2" fill="none" stroke="#fff" stroke-width="2"/></svg>\n')
