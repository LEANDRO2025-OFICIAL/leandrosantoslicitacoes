#!/usr/bin/env python3
"""Gera o site estático de Leandro Santos | LS Licitações em ../site."""
import os, sys, json

OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/site'
BASE = os.environ.get('BASE', 'https://leandro2025-oficial.github.io/leandrosantoslicitacoes/')
WA = 'https://wa.me/5567993264269'
IG = 'https://www.instagram.com/oficialleandrosantos/'

CSP = ("default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; "
       "connect-src 'none'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; "
       "upgrade-insecure-requests")

SERVICOS = [
    ('etp', 'Estudo Técnico Preliminar (ETP)', 'Fundamentação técnica e econômica da solução, com os elementos do art. 18, § 1º.'),
    ('termo-de-referencia', 'Termo de Referência e Projeto Básico', 'Objeto, requisitos, modelo de execução e de gestão conforme o art. 6º, XXIII.'),
    ('pca', 'Plano de Contratações Anual (PCA)', 'Implantação, consolidação das demandas e execução do plano ao longo do exercício.'),
    ('saneamento-e-controle', 'Saneamento e Tribunais de Contas', 'Correção de processos e subsídios técnicos para responder a apontamentos.'),
    ('capacitacao', 'Capacitação de servidores', 'Treinamento in loco para agentes de contratação, equipes de apoio e fiscais.'),
]


def head(title, desc, root, path):
    url = BASE + path
    return f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{BASE}assets/og.jpg">
<meta name="theme-color" content="#0d1924">
<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="{root}assets/site.css">
'''


def header(root, current=''):
    def a(href, label, key):
        cur = ' aria-current="page"' if key == current else ''
        return f'<li><a href="{root}{href}"{cur}>{label}</a></li>'
    return f'''</head>
<body>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header>
  <div class="wrap nav">
    <a class="brand" href="{root}index.html">
      <span class="mark" aria-hidden="true">LS</span>
      <span><b>Leandro Santos</b><small>LS Licitações · {'Empresas licitantes' if current == 'empresas' else 'Setor público'}</small></span>
    </a>
    <button class="burger" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu">&#9776;</button>
    <ul class="menu" id="menu">
      {a('index.html#servicos', 'Serviços', 'servicos')}
      {a('index.html#metodo', 'Método', 'metodo')}
      {a('index.html#trajetoria', 'Trajetória', 'trajetoria')}
      {a('processos.html', 'Processos', 'processos')}
      {a('checklist-etp.html', 'Checklist do ETP', 'checklist')}
      {a('index.html#faq', 'Dúvidas', 'faq')}
    </ul>
    {'<a class="btn" href="#contato">Falar com especialista</a>' if current == 'empresas' else f'<a class="btn" href="{root}index.html#contato">Solicitar diagnóstico</a>'}
  </div>
</header>
<main id="conteudo">
'''


def footer(root):
    serv = ''.join(f'<li><a href="{root}servicos/{s}.html">{t}</a></li>' for s, t, _ in SERVICOS)
    return f'''</main>
<footer>
  <div class="wrap">
    <div class="foot">
      <div>
        <h3>Leandro Santos · LS Licitações</h3>
        <p>Assessoria técnico-administrativa em licitações e contratos para órgãos e entidades da Administração Pública, conforme a Lei nº 14.133/2021.</p>
      </div>
      <div><h3>Serviços</h3><ul>{serv}</ul></div>
      <div><h3>Contato</h3><ul>
        <li><a href="{WA}" target="_blank" rel="noopener">WhatsApp (67) 99326-4269</a></li>
        <li><a href="{IG}" target="_blank" rel="noopener">Instagram @oficialleandrosantos</a></li>
        <li><a href="{root}checklist-etp.html">Checklist gratuito do ETP</a></li>
      </ul></div>
    </div>
    <p class="legal">Os serviços são técnico-administrativos e não incluem consultoria jurídica, privativa da advocacia (Lei nº 8.906/1994, art. 1º, II), nem substituem o parecer jurídico do art. 53 da Lei nº 14.133/2021. A escolha da forma de contratação e a caracterização de dispensa ou inexigibilidade competem exclusivamente à autoridade contratante. © <span id="ano">2026</span> LS Licitações.</p>
  </div>
</footer>
<a class="wa" href="{WA}" target="_blank" rel="noopener">WhatsApp</a>
<script src="{root}assets/site.js" defer></script>
</body>
</html>
'''


def jsonld():
    d = {"@context": "https://schema.org", "@type": "ProfessionalService",
         "name": "LS Licitações | Leandro Santos", "url": BASE, "image": BASE + "assets/leandro-santos.jpg",
         "telephone": "+55-67-99326-4269", "areaServed": "BR",
         "description": "Assessoria técnico-administrativa em licitações e contratos para órgãos públicos, Lei nº 14.133/2021.",
         "founder": {"@type": "Person", "name": "Leandro Santos da Silva"}, "sameAs": [IG]}
    return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + '</script>\n'


# ---------------- HOME ----------------
def home():
    r = ''
    top = ''.join(f'<tr><td>{esc(p["objeto"])}</td><td class="v">{brl(p["valor_num"])}</td></tr>' for p in sorted(PROC, key=lambda x: -(x['valor_num'] or 0))[:3])
    cards = ''.join(f'<a class="card" href="servicos/{s}.html"><span class="fl">Serviço</span><h3>{t}</h3><p>{d}</p><span class="more">Ver detalhes</span></a>' for s, t, d in SERVICOS)
    cards += '<div class="card"><span class="fl">Também contratáveis</span><ul class="list"><li>Editais e minutas de contrato</li><li>Pesquisa de preços (art. 23)</li><li>Mapa de riscos</li><li>Instrução de dispensa e inexigibilidade</li><li>Registro de preços e gestão de atas</li><li>Notas técnicas</li></ul></div>'
    html = head('Leandro Santos | Licitações e Contratos para Órgãos Públicos',
                'Leandro Santos, LS Licitações: ETP, termo de referência, editais, PCA e saneamento de processos para órgãos públicos, conforme a Lei nº 14.133/2021. 9 anos de atuação.',
                r, '') + jsonld() + header(r) + f'''
<section class="hero">
  <div class="wrap">
    <div class="hero-grid">
      <div class="rise">
        <span class="tag">Lei nº 14.133/2021 · Municípios, consórcios e órgãos federais</span>
        <h1>Processos de contratação instruídos para <span>resistir ao controle.</span></h1>
        <p class="lead">Planejamento, editais e governança das contratações para órgãos públicos. Da demanda à homologação, com documentos coerentes entre si e prontos para a análise do Tribunal de Contas.</p>
        <div class="cta">
          <a class="btn" href="#contato">Solicitar diagnóstico institucional</a>
          <a class="btn ghost" href="checklist-etp.html">Baixar checklist do ETP</a>
        </div>
      </div>
      <div class="portrait">
        <picture>
          <source srcset="assets/leandro-santos.webp" type="image/webp">
          <img src="assets/leandro-santos.jpg" width="720" height="1260" alt="Leandro Santos, especialista em licitações e contratos públicos" fetchpriority="high">
        </picture>
        <div class="seal"><b>Leandro Santos da Silva</b><span>Agente de contratação e pregoeiro, com 9 anos de atuação em contratações públicas.</span></div>
      </div>
    </div>
  </div>
  <div class="wrap">
    <div class="stats">
      <div><strong>9 anos</strong><span>de atuação em contratações públicas</span></div>
      <div><strong>R$ 69 mi+</strong><span>em processos documentados (2024–2026)</span></div>
      <div><strong>3 esferas</strong><span>federal, municipal e consorcial</span></div>
      <div><strong>14.133</strong><span>atuação integral na nova lei</span></div>
    </div>
  </div>
</section>

<section class="band paper" id="dores">
  <div class="wrap">
    <p class="eyebrow">Onde os processos falham</p>
    <h2>Seis problemas que se repetem nos órgãos.</h2>
    <p class="lead">São eles que geram impugnações, certames desertos, apontamentos do Tribunal de Contas e devolução ao erário.</p>
    <div class="grid g3">
      <div class="card"><h3>Planejamento frágil</h3><p>DFD e ETP sem levantamento de mercado nem justificativa da solução escolhida.</p></div>
      <div class="card"><h3>Termos de referência genéricos</h3><p>Especificação copiada de outro órgão, com exigências restritivas ou insuficientes.</p></div>
      <div class="card"><h3>Editais com vícios</h3><p>Remissões erradas, cláusulas da lei revogada e contradições entre edital, TR e minuta.</p></div>
      <div class="card"><h3>Equipes sobrecarregadas</h3><p>Poucos servidores acumulando planejamento, pregão e fiscalização.</p></div>
      <div class="card"><h3>Exposição ao controle</h3><p>Pesquisa de preços frágil e justificativas que não se sustentam numa auditoria.</p></div>
      <div class="card"><h3>Governança ausente</h3><p>Sem PCA, sem mapa de riscos e sem rotina de conformidade.</p></div>
    </div>
  </div>
</section>

<section class="band paper pt0" id="servicos">
  <div class="wrap">
    <p class="eyebrow">Serviços</p>
    <h2>O que o órgão pode contratar.</h2>
    <p class="lead">Frentes contratáveis isoladamente ou em conjunto, conforme a necessidade da unidade.</p>
    <div class="grid g3">{cards}</div>
  </div>
</section>

<section class="band" id="metodo">
  <div class="wrap">
    <p class="eyebrow">Método</p>
    <h2>Quatro etapas, um processo rastreável.</h2>
    <div class="steps">
      <div class="step"><span class="k">I</span><h3>Diagnóstico</h3><p>Leitura dos processos, da estrutura e dos apontamentos já recebidos.</p><em>Entrega: relatório com matriz de prioridades</em></div>
      <div class="step"><span class="k">II</span><h3>Planejamento</h3><p>DFD, ETP, pesquisa de preços, TR e mapa de riscos encadeados.</p><em>Entrega: conjunto documental rastreável</em></div>
      <div class="step"><span class="k">III</span><h3>Edital e certame</h3><p>Edital coerente com o TR e apoio técnico até a homologação.</p><em>Entrega: edital consistente e certame acompanhado</em></div>
      <div class="step"><span class="k">IV</span><h3>Conformidade</h3><p>Saneamento, respostas ao controle e capacitação da equipe.</p><em>Entrega: órgão regularizado e equipe autônoma</em></div>
    </div>
  </div>
</section>

<section class="band paper" id="trajetoria">
  <div class="wrap">
    <p class="eyebrow">Trajetória</p>
    <h2>Experiência construída dentro da Administração.</h2>
    <p class="lead">A atuação abaixo foi exercida na condição de agente público, não como consultoria. Ela mostra o tipo e o porte dos processos que conheço por dentro.</p>
    <div class="split">
      <div>
        <ul class="tl">
          <li><b>Exército Brasileiro · 9º Batalhão de Suprimento</b><span>2014 a 2022. Contratações e suprimento na esfera federal.</span></li>
          <li><b>Prefeitura Municipal de Campo Grande/MS</b><span>2024. Instrução de processos de grande porte.</span></li>
          <li><b>Consórcio Intermunicipal Central/MS</b><span>2024 a 2025. Agente de contratação: certames consorciados da usina de asfalto e da frota.</span></li>
          <li><b>Atuação atual como agente público</b><span>Coordenação de compras em município e função de agente de contratação e pregoeiro em consórcio intermunicipal de MS.</span></li>
        </ul>
        <div class="grid g2 mt18">
          <div class="card"><span class="fl">Formação</span><ul class="list"><li>Graduação em Gestão Pública e Processos Gerenciais</li><li>Pós-graduação em Direito Público Licitatório</li><li>Pós-graduação em Contabilidade, Auditoria e Gestão Tributária (Faculdade Estratego)</li><li>Mestrado em Gestão Pública e Liderança, com especialização em Ciências Políticas (em andamento)</li><li>Pós-graduação em Compliance (em andamento)</li><li>Estágio em Aquisições, Licitações e Contratos (IEFEx/Exército) e capacitações ENAP</li></ul></div>
          <div class="card"><span class="fl">Funções exercidas</span><ul class="list"><li>Coordenador de compras e cotações</li><li>Agente de contratação e pregoeiro</li><li>Presidente de comissão de licitação</li></ul></div>
        </div>
        <div class="card mt18"><span class="fl">Palestras e eventos</span><ul class="list"><li><b>1º Congresso de Inovação e Transparência: Lei nº 14.133/2021 e Lei nº 13.303/2016</b> (AMV Licitações, Rio de Janeiro/RJ, 29 de julho a 1º de agosto de 2025). Coordenador técnico do evento e palestrante, com o tema “Estudo Técnico Preliminar e Termo de Referência”.</li></ul></div>
      </div>
      <div>
        <table class="tbl">
          <thead><tr><th>Processos de maior porte do acervo</th><th class="v">Valor estimado</th></tr></thead>
          <tbody>{top}</tbody>
          <tfoot><tr><td>Total dos {len(PROC)} processos do acervo</td><td class="v">{brl(sum(p['valor_num'] or 0 for p in PROC))}</td></tr></tfoot>
        </table>
        <p class="note">Valores estimados constantes dos processos publicados.</p>
        <p class="mt14"><a class="btn ghost" href="processos.html">Ver o acervo de processos documentados</a></p>
        <p class="mt14"><a class="btn ghost" href="assets/portfolio-orgaos-publicos.pdf" download>Baixar o portfólio institucional (PDF)</a></p>
      </div>
    </div>
  </div>
</section>

<section class="band" id="integridade">
  <div class="wrap">
    <p class="eyebrow">Integridade</p>
    <h2>Regras que sigo antes de aceitar um contrato.</h2>
    <ul class="seal-box">
      <li>Órgãos públicos e empresas licitantes são atendidos em frentes separadas. Não assessoro empresa em certame de órgão que eu atenda ou em que exerça função pública.</li>
      <li>Não presto serviços ao ente em que exerço cargo ou função pública, nem aos entes integrantes do consórcio em que atuo como agente de contratação (Lei nº 14.133/2021, art. 9º, e Lei nº 8.429/1992, art. 9º, VIII).</li>
      <li>Não utilizo nem divulgo informações internas de processos em que atuei como agente público.</li>
      <li>O trabalho é técnico-administrativo: não substitui o parecer jurídico do art. 53 nem a decisão da autoridade competente.</li>
    </ul>
  </div>
</section>

<section class="band paper" id="faq">
  <div class="wrap prose">
    <p class="eyebrow">Dúvidas frequentes</p>
    <h2>Perguntas que os gestores fazem.</h2>
    <details><summary>Como o órgão pode contratar o serviço?</summary><p>A forma é definida pelo próprio órgão, após sua análise. Conforme o valor e o objeto, pode ser dispensa em razão do valor (art. 75, II) ou, quando presentes os requisitos legais, inexigibilidade (art. 74, III, com a notória especialização definida no § 3º). A caracterização é sempre da Administração.</p></details>
    <details><summary>A assessoria substitui a procuradoria ou o parecer jurídico?</summary><p>Não. O trabalho é técnico-administrativo e não envolve consultoria jurídica, privativa da advocacia (Lei nº 8.906/1994, art. 1º, II). O parecer do art. 53 continua com o órgão de assessoramento jurídico.</p></details>
    <details><summary>Atende municípios pequenos?</summary><p>Sim. Boa parte do método foi construída em municípios de pequeno porte, com equipes reduzidas.</p></details>
    <details><summary>O trabalho é remoto ou presencial?</summary><p>Remoto estruturado, com etapas presenciais quando o diagnóstico ou a capacitação exigirem.</p></details>
    <details><summary>Por que começar pelo PCA?</summary><p>O Plano de Contratações Anual (art. 12, VII) reúne as demandas do exercício. Sem ele, o órgão compra por urgência, corre risco de fracionamento e perde escala.</p></details>
  </div>
</section>

<section class="band" id="contato">
  <div class="wrap contact">
    <div>
      <p class="eyebrow">Contato</p>
      <h2>Solicite um diagnóstico institucional.</h2>
      <p class="lead">Preencha os dados. A mensagem abre no WhatsApp já redigida, para envio direto.</p>
      <div class="direct">
        <p>WhatsApp: <a href="{WA}" target="_blank" rel="noopener">(67) 99326-4269</a></p>
        <p>Instagram: <a href="{IG}" target="_blank" rel="noopener">@oficialleandrosantos</a></p>
      </div>
    </div>
    <form id="f" novalidate>
      <div><label for="nome">Nome</label><input id="nome" autocomplete="name" maxlength="120" required></div>
      <div><label for="inst">Órgão ou instituição</label><input id="inst" autocomplete="organization" maxlength="160" required></div>
      <div><label for="cargo">Cargo ou função</label><input id="cargo" autocomplete="organization-title" maxlength="120"></div>
      <div><label for="cid">Cidade/UF</label><input id="cid" maxlength="80" required></div>
      <div class="full"><label for="msg">Qual é a necessidade?</label><textarea id="msg" maxlength="600" required placeholder="Ex.: ETP e TR para aquisição de medicamentos; implantação do PCA 2027"></textarea></div>
      <div class="full"><button class="btn" type="submit">Enviar pelo WhatsApp</button><span id="f-msg-out" role="status" aria-live="polite"></span></div>
    </form>
  </div>
</section>
''' + footer(r)
    return html


# ---------------- SERVICE PAGES ----------------
CONTEUDO = {
'etp': '''
<p>O Estudo Técnico Preliminar (art. 6º, XX) é o documento que demonstra o problema a resolver e justifica a solução escolhida. É a peça mais exigida pelos Tribunais de Contas e a mais negligenciada na prática: quando o ETP é fraco, o termo de referência, a pesquisa de preços e o edital herdam o defeito.</p>
<h2>O que a lei exige</h2>
<p>O art. 18, § 1º, lista treze elementos. Pelo § 2º, cinco são obrigatórios em qualquer caso (necessidade, quantidades, estimativa de valor, parcelamento e posicionamento conclusivo); a ausência dos demais precisa ser justificada.</p>
<div class="box">Use o <a href="../checklist-etp.html">checklist gratuito do ETP</a> para conferir os treze elementos antes de enviar o processo.</div>
<h2>O que entrego</h2>
<ul><li>ETP completo, com levantamento de mercado e comparação de alternativas</li><li>Memória de cálculo das quantidades a partir do histórico de consumo</li><li>Justificativa técnica do parcelamento ou da contratação conjunta</li><li>Coerência com o DFD, o PCA e o termo de referência</li></ul>
<h2>Erros que mais encontro</h2>
<ul><li>Necessidade descrita como o objeto ("adquirir X") e não como o problema</li><li>Levantamento de mercado com uma única solução considerada</li><li>Quantidades sem memória de cálculo</li><li>Posicionamento conclusivo ausente ou genérico</li></ul>
''',
'termo-de-referencia': '''
<p>O termo de referência (art. 6º, XXIII) transforma o que o ETP concluiu em regras de execução. É o documento que o fornecedor lê para formular a proposta e que o fiscal usa para medir e pagar. Especificação vaga gera proposta inexequível; especificação restritiva gera impugnação.</p>
<h2>Elementos obrigatórios</h2>
<ol><li>Definição do objeto, quantitativos, prazo e possibilidade de prorrogação</li><li>Fundamentação da contratação, com referência ao ETP</li><li>Descrição da solução como um todo, considerado o ciclo de vida</li><li>Requisitos da contratação</li><li>Modelo de execução do objeto</li><li>Modelo de gestão do contrato</li><li>Critérios de medição e de pagamento</li><li>Forma e critérios de seleção do fornecedor</li><li>Estimativa do valor, com preços unitários de referência</li><li>Adequação orçamentária</li></ol>
<h2>O que entrego</h2>
<ul><li>TR ou projeto básico redigido a partir do ETP, sem cópia de modelo de outro órgão</li><li>Especificação técnica revisada para evitar direcionamento de marca</li><li>Critérios objetivos de aceitação, medição e penalidade</li><li>Conferência cruzada com edital e minuta de contrato</li></ul>
''',
'pca': '''
<p>O Plano de Contratações Anual está previsto no art. 12, VII, da Lei nº 14.133/2021 e deve ser divulgado no sítio oficial do órgão e no PNCP (art. 12, § 1º). Na prática, ele organiza o calendário de compras e evita contratações emergenciais por falta de planejamento.</p>
<h2>Por que ele importa</h2>
<ul><li>Reduz o risco de fracionamento de despesa, porque consolida demandas do mesmo objeto</li><li>Permite ganhar escala com registro de preços e compras compartilhadas</li><li>Alinha as contratações ao orçamento e à LOA</li><li>É o primeiro documento que o controle externo pede para avaliar a governança</li></ul>
<h2>O que entrego</h2>
<ul><li>Levantamento das demandas com cada secretaria</li><li>Consolidação por objeto, com estimativa e cronograma</li><li>Minuta de regulamento municipal do PCA, quando o órgão ainda não tiver</li><li>Rotina de acompanhamento e revisão durante o exercício</li></ul>
''',
'saneamento-e-controle': '''
<p>A Lei nº 14.133/2021 organiza o controle das contratações em linhas de defesa (art. 169) e prevê o retorno dos autos para saneamento de irregularidades antes da homologação (art. 71, I). Corrigir cedo custa menos do que responder a uma representação depois.</p>
<h2>Situações em que atuo</h2>
<ul><li>Processo em andamento com falha de instrução identificada pela autoridade ou pelo controle interno</li><li>Apontamento ou diligência do Tribunal de Contas</li><li>Revisão preventiva de processos antes da publicação</li><li>Padronização de modelos para evitar a repetição dos mesmos vícios</li></ul>
<h2>O que entrego</h2>
<ul><li>Relatório técnico de conformidade, item a item</li><li>Proposta de saneamento com as peças corrigidas</li><li>Subsídios técnicos para a resposta do órgão ao Tribunal de Contas</li></ul>
<div class="box">A defesa jurídica perante o Tribunal de Contas é feita pela procuradoria ou por advogado. Meu trabalho fornece a base técnica dessa resposta.</div>
''',
'capacitacao': '''
<p>A lei exige que as funções essenciais da contratação sejam exercidas por servidores com atribuições relacionadas a licitações e contratos ou com formação compatível (art. 7º). Equipe sem treinamento produz o mesmo erro em todos os processos.</p>
<h2>Formatos</h2>
<ul><li>Oficina presencial com os processos reais do órgão</li><li>Trilha curta para agentes de contratação e pregoeiros</li><li>Treinamento de fiscais e gestores de contrato</li><li>Encontro de planejamento com as secretarias demandantes</li></ul>
<h2>Temas mais pedidos</h2>
<ul><li>DFD, ETP e termo de referência na prática</li><li>Pesquisa de preços conforme o art. 23</li><li>Condução do pregão eletrônico</li><li>Dispensa e inexigibilidade: quando cabem e como instruir</li><li>Fiscalização e gestão contratual</li></ul>
''',
}


def service_page(slug, title, desc):
    r = '../'
    others = ''.join(f'<li><a href="{s}.html">{t}</a></li>' for s, t, _ in SERVICOS if s != slug)
    return head(f'{title} | Leandro Santos, LS Licitações', desc + ' Assessoria para órgãos públicos, Lei nº 14.133/2021.', r, f'servicos/{slug}.html') + header(r, 'servicos') + f'''
<div class="wrap">
  <p class="crumbs"><a href="../index.html">Início</a> / <a href="../index.html#servicos">Serviços</a> / {title}</p>
  <div class="page-hero">
    <h1>{title}</h1>
    <p class="lead">{desc}</p>
  </div>
</div>
<section class="band paper">
  <div class="wrap prose">
    {CONTEUDO[slug]}
    <div class="side-cta">
      <h3>Precisa disso no seu órgão?</h3>
      <p>Descreva a demanda e receba um retorno com escopo e prazo.</p>
      <p class="mt14"><a class="btn" href="../index.html#contato">Solicitar diagnóstico</a></p>
    </div>
    <h2>Outros serviços</h2>
    <ul>{others}</ul>
  </div>
</section>
''' + footer(r)


# ---------------- CHECKLIST ----------------
ITENS = [
    ('Descrição da necessidade, considerado o problema a ser resolvido sob a perspectiva do interesse público', True),
    ('Previsão da contratação no Plano de Contratações Anual, quando elaborado', False),
    ('Requisitos da contratação', False),
    ('Estimativa das quantidades, com memórias de cálculo e documentos de suporte', True),
    ('Levantamento de mercado e justificativa técnica e econômica da solução escolhida', False),
    ('Estimativa do valor, com preços unitários referenciais e memórias de cálculo', True),
    ('Descrição da solução como um todo, inclusive manutenção e assistência técnica', False),
    ('Justificativas para o parcelamento ou não da contratação', True),
    ('Resultados pretendidos em economicidade e aproveitamento de recursos', False),
    ('Providências prévias ao contrato, inclusive capacitação de fiscais e gestores', False),
    ('Contratações correlatas ou interdependentes', False),
    ('Impactos ambientais e medidas mitigadoras, quando aplicável', False),
    ('Posicionamento conclusivo sobre a adequação da contratação', True),
]
ROMAN = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII']


def checklist():
    r = ''
    lis = ''.join(f'<li><input type="checkbox" id="c{i}"><label for="c{i}"><b>{ROMAN[i]}.</b> {t}{"<span class=\"must\">obrigatório</span>" if m else ""}</label></li>' for i, (t, m) in enumerate(ITENS))
    return head('Checklist do ETP (art. 18, § 1º, Lei 14.133/2021) | Leandro Santos',
                'Checklist gratuito dos 13 elementos do Estudo Técnico Preliminar conforme o art. 18, § 1º, da Lei nº 14.133/2021, com os cinco obrigatórios destacados.',
                r, 'checklist-etp.html') + header(r, 'checklist') + f'''
<div class="wrap">
  <p class="crumbs"><a href="index.html">Início</a> / Checklist do ETP</p>
  <div class="page-hero">
    <h1>Checklist do Estudo Técnico Preliminar</h1>
    <p class="lead">Os treze elementos do art. 18, § 1º, da Lei nº 14.133/2021. Os cinco marcados como obrigatórios precisam estar em todo ETP (§ 2º); a falta dos demais deve ser justificada no próprio estudo.</p>
  </div>
</div>
<section class="band paper">
  <div class="wrap prose">
    <ul class="check">{lis}</ul>
    <p class="note">Marque os itens à medida que conferir o processo. Para guardar, use a impressão do navegador (Ctrl+P) e salve em PDF.</p>
    <div class="side-cta">
      <h3>Quer uma revisão completa do seu ETP?</h3>
      <p>Além dos elementos formais, confiro a coerência com o DFD, a pesquisa de preços e o termo de referência.</p>
      <p class="mt14"><a class="btn" href="index.html#contato">Solicitar revisão</a></p>
    </div>
  </div>
</section>
''' + footer(r)


# ---------------- ACERVO DE PROCESSOS ----------------
DRIVE_URL = os.environ.get('DRIVE_URL', '')
PROC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'processos.json'), encoding='utf-8'))


def brl(v):
    s = f'{v:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return 'R$ ' + s


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def processos():
    r = ''
    papeis = [('Elaboração do ETP e/ou TR', 'Elaborou ETP'), ('Elaboração do TR', 'Elaborou o TR'), ('Elaboração do edital', 'Elaborou o edital'), ('Elaboração de minuta de edital', 'Elaborou a minuta'),
              ('Justificativa de inversão de fases', 'Assinou a justificativa'), ('Agente de contratação/pregoeiro', 'Agente')]
    resumo = ''
    for nome, chave in papeis:
        ps = [p for p in PROC if p['atuacao'].startswith(chave)]
        resumo += f'<tr><td>{nome}</td><td class="v">{len(ps)}</td><td class="v">{brl(sum(p["valor_num"] or 0 for p in ps))}</td></tr>'
    total = sum(p['valor_num'] or 0 for p in PROC)
    blocos = ''
    for org in ['Campo Grande/MS', 'Consórcio Central MS', 'Antônio João/MS', 'Consórcio Sul Fronteira']:
        ps = [p for p in PROC if p['orgao'] == org]
        titulo = {'Campo Grande/MS': 'Prefeitura Municipal de Campo Grande/MS',
                  'Antônio João/MS': 'Prefeitura Municipal de Antônio João/MS',
                  'Consórcio Sul Fronteira': 'Consórcio Intermunicipal Sul Fronteira (MS)',
                  'Consórcio Central MS': 'Consórcio Intermunicipal Central MS'}[org]
        linhas = ''.join(
            f'<tr><td>{p["ano"]}</td><td>{esc(p["doc"])}</td><td>{esc(p["modalidade"])}</td><td>{esc(p["objeto"])}</td>'
            f'<td class="v">{esc(p["valor"])}</td><td>{esc(p["atuacao"])}</td></tr>' for p in ps)
        sub = sum(p['valor_num'] or 0 for p in ps)
        blocos += f"""
    <h2>{titulo}</h2>
    <div class="tblwrap"><table class="tbl acervo">
      <thead><tr><th>Ano</th><th>Documento</th><th>Modalidade</th><th>Objeto</th><th class="v">Valor estimado</th><th>Atuação comprovada no documento</th></tr></thead>
      <tbody>{linhas}</tbody>
      <tfoot><tr><td colspan="4">{len(ps)} processos</td><td class="v">{brl(sub)}</td><td></td></tr></tfoot>
    </table></div>"""
    drive = (f'<p class="mt14"><a class="btn ghost" href="{DRIVE_URL}" target="_blank" rel="noopener">Abrir os documentos (Google Drive)</a></p>'
             if DRIVE_URL else '')
    return head('Acervo de processos | Leandro Santos, LS Licitações',
                f'{len(PROC)} processos de contratação pública documentados entre 2024 e 2026, com a atuação técnica de Leandro Santos da Silva em cada um, conforme a Lei nº 14.133/2021.',
                r, 'processos.html') + header(r, 'processos') + f"""
<div class="wrap">
  <p class="crumbs"><a href="index.html">Início</a> / Acervo de processos</p>
  <div class="page-hero">
    <h1>Acervo de processos documentados</h1>
    <p class="lead">{len(PROC)} processos de contratação de quatro entes públicos de Mato Grosso do Sul, entre 2024 e 2026, em que a participação técnica de Leandro Santos da Silva consta do próprio documento: autoria de estudo técnico preliminar e termo de referência, elaboração de edital, justificativa de inversão de fases ou designação como agente de contratação.</p>
    {drive}
  </div>
</div>
<section class="band paper">
  <div class="wrap">
    <div class="split">
      <div class="prose">
        <h2>Como ler este acervo</h2>
        <p>A atuação foi exercida na condição de servidor público, dentro das atribuições do cargo, e não como consultoria. Os processos são atos públicos, divulgados no Portal Nacional de Contratações Públicas (PNCP) e nos portais dos entes.</p>
        <p>Cada linha registra apenas o que o documento comprova. Onde a peça foi elaborada por outro servidor, a atuação aparece como elaboração do edital, e não como autoria do termo de referência. Os valores são os estimados pela Administração, não os valores contratados.</p>
        <div class="box">Experiência técnica comprovada não se confunde com a notória especialização do art. 74, § 3º, da Lei nº 14.133/2021, cuja caracterização, em cada contratação, compete à autoridade contratante.</div>
      </div>
      <div>
        <table class="tbl">
          <thead><tr><th>Tipo de atuação</th><th class="v">Processos</th><th class="v">Valor estimado</th></tr></thead>
          <tbody>{resumo}</tbody>
          <tfoot><tr><td>Total</td><td class="v">{len(PROC)}</td><td class="v">{brl(total)}</td></tr></tfoot>
        </table>
        <p class="note">O termo de referência de playground não traz total global; o valor é a soma dos itens. Documentos marcados como minuta são a versão encaminhada à publicação.</p>
      </div>
    </div>
  </div>
</section>
<section class="band paper pt0">
  <div class="wrap">{blocos}
  </div>
</section>
""" + footer(r)


# ---------------- EMPRESAS ----------------
ORG_URL = 'https://leandro2025-oficial.github.io/leandrosantoslicitacoes/'


def empresas():
    r = ''
    total = sum(p['valor_num'] or 0 for p in PROC)
    perdas = [('I', 'Habilitação mal montada', 'Certidão vencida, documento faltando ou índice contábil fora do exigido eliminam antes do lance.'),
              ('II', 'Leitura rasa do edital', 'Cláusulas restritivas e critérios de aceitação passam despercebidos até a desclassificação.'),
              ('III', 'Proposta desclassificável', 'Erro na composição de custos, inexequibilidade aparente e planilhas inconsistentes.'),
              ('IV', 'Edital restritivo ignorado', 'Sem impugnação no prazo, a empresa disputa regras pensadas para outro fornecedor.'),
              ('V', 'Lances sem estratégia', 'Entrar sem teto, piso e leitura da concorrência é disputar no escuro.'),
              ('VI', 'Prazo perdido', 'Impugnação, recurso e assinatura têm prazos fatais. Perder o prazo é perder o certame.')]
    dif = [('Visão de quem já julgou', 'Prática como pregoeiro, agente de contratação e presidente de comissão: como a Administração lê cada documento.'),
           ('Visão de quem já escreveu', 'Autor de estudos técnicos, termos de referência e editais. Sabe onde estão as exigências que pesam.'),
           ('Experiência de fornecedor', 'Analista de licitações em duas empresas: habilitação, propostas, lances e recursos.'),
           ('Fase recursal', 'Recursos e contrarrazões no prazo e com fundamento na Lei nº 14.133/2021.'),
           ('Tecnologia própria', 'Plataforma LS Licitante para buscar editais, controlar prazos e alertar sobre certidões a vencer.'),
           ('Integridade documentada', 'Separação escrita entre a atuação pública e a privada, com lista de órgãos impedidos.')]
    c1 = ''.join(f'<div class="card"><span class="fl">{n}</span><h3>{t}</h3><p>{d}</p></div>' for n, t, d in perdas)
    c2 = ''.join(f'<div class="card"><h3>{t}</h3><p>{d}</p></div>' for t, d in dif)
    return head('Assessoria a empresas licitantes | LS Licitações, Leandro Santos',
                'Assessoria a empresas em licitações públicas: análise de edital, habilitação, proposta, lances, impugnações e recursos, com a experiência de quem já foi pregoeiro. Lei nº 14.133/2021.',
                r, '') + header_emp() + f"""
<section class="hero">
  <div class="wrap">
    <div class="rise">
      <span class="tag">Assessoria a licitantes · Lei nº 14.133/2021</span>
      <h1>Assessoria para empresas que querem <span>vencer, não apenas participar.</span></h1>
      <p class="lead">Atuação na ponta do licitante: prospecção, habilitação, proposta, lances e recursos, com a leitura de quem já esteve do outro lado do balcão.</p>
      <div class="cta">
        <a class="btn" href="#contato">Quero assessoria para minha empresa</a>
        <a class="btn ghost" href="assets/portfolio-empresas.pdf" download>Baixar o portfólio (PDF)</a>
      </div>
    </div>
  </div>
  <div class="wrap">
    <div class="stats">
      <div><strong>9 anos</strong><span>em contratações públicas</span></div>
      <div><strong>{len(PROC)}</strong><span>processos instruídos ou conduzidos no órgão</span></div>
      <div><strong>R$ {total/1e6:.0f} mi+</strong><span>em valor estimado desses processos</span></div>
      <div><strong>2 lados</strong><span>órgão e fornecedor</span></div>
    </div>
    <p class="note">Os números referem-se a processos do lado da Administração (2024–2026), com documentos públicos, e não a contratos ganhos por clientes. <a href="{ORG_URL}processos.html" target="_blank" rel="noopener">Ver o acervo</a>.</p>
  </div>
</section>

<section class="band paper">
  <div class="wrap">
    <p class="eyebrow">Onde as empresas perdem licitações</p>
    <h2>Seis pontos de perda evitáveis.</h2>
    <p class="lead">Na maioria das derrotas o problema não foi o preço, e sim um detalhe de habilitação, de leitura ou de prazo.</p>
    <div class="grid g3">{c1}</div>
  </div>
</section>

<section class="band paper pt0" id="servicos">
  <div class="wrap">
    <p class="eyebrow">Duas linhas de serviço</p>
    <h2>Como a LS atende a sua empresa.</h2>
    <div class="grid g2">
      <div class="card"><span class="fl">Por certame</span><h3>Assessoria ao licitante</h3><ul class="list"><li>Prospecção e triagem de oportunidades aderentes ao ramo</li><li>Análise técnica do edital e do termo de referência</li><li>Montagem da habilitação e da proposta</li><li>Pedidos de esclarecimento e impugnações</li><li>Acompanhamento da sessão e estratégia de lances</li><li>Recursos e contrarrazões</li><li>Diligências, ata e assinatura do contrato</li></ul></div>
      <div class="card"><span class="fl">Contínua</span><h3>Consultoria e estruturação do setor</h3><ul class="list"><li>Diagnóstico do setor de licitações</li><li>Rotinas, modelos e controle de certidões</li><li>Terceirização do setor de licitações</li><li>Capacitação da equipe</li><li>Inteligência de mercado: órgãos, preços praticados e concorrentes</li><li>Acompanhamento por assinatura mensal</li></ul></div>
    </div>
  </div>
</section>

<section class="band" id="diferenciais">
  <div class="wrap">
    <p class="eyebrow">Diferenciais</p>
    <h2>Por que a LS disputa para vencer.</h2>
    <div class="grid g3">{c2}</div>
  </div>
</section>

<section class="band paper" id="metodo">
  <div class="wrap">
    <p class="eyebrow">Como trabalhamos</p>
    <h2>Quatro passos, da conversa à continuidade.</h2>
    <div class="steps">
      <div class="step"><span class="k">I</span><h3>Conversa inicial</h3><p>Sem custo. Entendemos o ramo, a documentação e o objetivo.</p></div>
      <div class="step"><span class="k">II</span><h3>Proposta sob medida</h3><p>Escopo e preço por certame, por projeto ou por assinatura.</p></div>
      <div class="step"><span class="k">III</span><h3>Execução conjunta</h3><p>Trabalho lado a lado em cada etapa do certame.</p></div>
      <div class="step"><span class="k">IV</span><h3>Contrato e continuidade</h3><p>Acompanhamento da ata e do contrato depois da vitória.</p></div>
    </div>
    <div class="grid g2 mt18">
      <div class="card"><span class="fl">Faixas de atuação</span><ul class="list"><li>Pregões eletrônicos de pequeno, médio e grande valor</li><li>Registro de preços e adesões a atas</li><li>Concorrências de obras e serviços de engenharia</li><li>Dispensas eletrônicas e credenciamentos</li><li>Certames municipais, estaduais e federais</li></ul></div>
      <div class="card"><span class="fl">Quem está do seu lado</span><h3>Leandro Santos da Silva</h3><p>Nove anos em contratações públicas: Exército Brasileiro (9º B Sup), Prefeitura de Campo Grande/MS, Consórcio Intermunicipal Central/MS, Prefeitura de Antônio João/MS e Consórcio Intermunicipal Sul Fronteira/MS. Analista de licitações no Grupo Imagetech e na Sertão Comercial. Pós-graduado em Direito Público Licitatório e em Contabilidade, Auditoria e Gestão Tributária. Palestrante e coordenador técnico do 1º Congresso de Inovação e Transparência (AMV Licitações, 2025).</p><p class="mt14"><a href="{ORG_URL}index.html#trajetoria" target="_blank" rel="noopener">Ver a trajetória completa</a></p></div>
    </div>
  </div>
</section>

<section class="band" id="integridade">
  <div class="wrap">
    <p class="eyebrow">Compromisso de integridade</p>
    <h2>Regras que valem para todo cliente.</h2>
    <ul class="seal-box">
      <li>Não assessoro licitantes em certames do Município de Antônio João/MS, do Consórcio Intermunicipal Sul Fronteira e dos municípios consorciados, nem de qualquer órgão em que eu exerça função pública (Lei nº 14.133/2021, art. 9º).</li>
      <li>Nenhuma informação interna de processos em que atuei como agente público é usada a favor de clientes.</li>
      <li>Peças que exijam advogado são assinadas por profissional habilitado. A assessoria é técnico-administrativa.</li>
      <li>Nenhuma assessoria séria garante resultado: o compromisso é reduzir o risco de inabilitação e desclassificação.</li>
    </ul>
  </div>
</section>

<section class="band paper" id="faq">
  <div class="wrap prose">
    <p class="eyebrow">Perguntas frequentes</p>
    <h2>Antes de falar conosco.</h2>
    <details><summary>A LS atende empresa que nunca licitou?</summary><p>Sim. A conversa inicial avalia documentação, porte e as oportunidades adequadas para começar.</p></details>
    <details><summary>A LS atende certames de qualquer órgão?</summary><p>Não. Os órgãos em que o fundador exerce função pública ficam fora, conforme o compromisso de integridade.</p></details>
    <details><summary>Como é cobrado?</summary><p>Por certame, por projeto ou por assinatura mensal. A proposta vem depois da conversa inicial.</p></details>
    <details><summary>O atendimento é remoto?</summary><p>Sim, com etapas presenciais quando necessário.</p></details>
    <details><summary>A LS garante a vitória?</summary><p>Não. O compromisso é aumentar a competitividade da proposta e reduzir o risco de inabilitação e desclassificação.</p></details>
  </div>
</section>

<section class="band" id="contato">
  <div class="wrap contact">
    <div>
      <p class="eyebrow">Contato</p>
      <h2>Fale com a LS.</h2><!--emp-->
      <p class="lead">Atendimento exclusivo para empresas e licitantes. A mensagem abre no WhatsApp já redigida.</p>
      <div class="direct">
        <p>WhatsApp: <a href="{WA}" target="_blank" rel="noopener">(67) 99326-4269</a></p>
        <p>E-mail: lslicitacoes22@gmail.com</p>
      </div>
    </div>
    <form id="f" novalidate data-intro="Olá, Leandro. Tenho uma empresa e quero assessoria em licitações." data-inst="Empresa">
      <div><label for="nome">Nome</label><input id="nome" autocomplete="name" maxlength="120" required></div>
      <div><label for="inst">Empresa</label><input id="inst" autocomplete="organization" maxlength="160" required></div>
      <div><label for="cargo">Ramo de atuação</label><input id="cargo" maxlength="120"></div>
      <div><label for="cid">Cidade/UF</label><input id="cid" maxlength="80" required></div>
      <div class="full"><label for="msg">Qual é a demanda?</label><textarea id="msg" maxlength="600" required placeholder="Ex.: análise do edital do pregão X; recurso contra inabilitação"></textarea></div>
      <div class="full"><button class="btn" type="submit">Enviar pelo WhatsApp</button><span id="f-msg-out" role="status" aria-live="polite"></span></div>
    </form>
  </div>
</section>
""" + footer_emp()


def header_emp():
    return f'''</head>
<body>
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header>
  <div class="wrap nav">
    <a class="brand" href="index.html">
      <span class="mark" aria-hidden="true">LS</span>
      <span><b>LS Licitações</b><small>Assessoria a empresas licitantes</small></span>
    </a>
    <button class="burger" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu">&#9776;</button>
    <ul class="menu" id="menu">
      <li><a href="#servicos">Serviços</a></li>
      <li><a href="#diferenciais">Diferenciais</a></li>
      <li><a href="#metodo">Como trabalhamos</a></li>
      <li><a href="#integridade">Integridade</a></li>
      <li><a href="#faq">Dúvidas</a></li>
    </ul>
    <a class="btn" href="#contato">Falar com especialista</a>
  </div>
</header>
<main id="conteudo">
'''


def footer_emp():
    return f'''</main>
<footer>
  <div class="wrap">
    <div class="foot">
      <div><h3>LS Licitações · Leandro Santos da Silva</h3><p>Assessoria técnico-administrativa a empresas licitantes, conforme a Lei nº 14.133/2021.</p></div>
      <div><h3>Serviços</h3><ul><li><a href="#servicos">Assessoria ao licitante</a></li><li><a href="#servicos">Consultoria e estruturação do setor</a></li><li><a href="assets/portfolio-empresas.pdf" download>Portfólio (PDF)</a></li></ul></div>
      <div><h3>Contato</h3><ul><li><a href="{WA}" target="_blank" rel="noopener">WhatsApp (67) 99326-4269</a></li><li>lslicitacoes22@gmail.com</li><li><a href="{IG}" target="_blank" rel="noopener">Instagram @oficialleandrosantos</a></li></ul></div>
    </div>
    <p class="legal">Material informativo, sem promessa de resultado em certame. Os serviços não abrangem consultoria jurídica, atividade privativa da advocacia (Lei nº 8.906/1994, art. 1º, II). © <span id="ano">2026</span> LS Licitações.</p>
  </div>
</footer>
<a class="wa" href="{WA}" target="_blank" rel="noopener">WhatsApp</a>
<script src="assets/site.js" defer></script>
</body>
</html>
'''


def nf():
    r = BASE
    return head('Página não encontrada | Leandro Santos', 'Página não encontrada.', r, '404.html') + header(r) + '''
<section class="band"><div class="wrap"><h1>Página não encontrada.</h1><p class="lead mb">O endereço pode ter mudado.</p><a class="btn" href="''' + r + '''index.html">Voltar ao início</a></div></section>
''' + footer(r)


def write(p, s):
    full = os.path.join(OUT, p)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, 'w', encoding='utf-8') as fh:
        fh.write(s)


write('index.html', home())
for s, t, d in SERVICOS:
    write(f'servicos/{s}.html', service_page(s, t, d))
write('checklist-etp.html', checklist())
write('processos.html', processos())
write('404.html', nf())
write('assets/favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0d1924"/><rect x="6" y="6" width="52" height="52" fill="none" stroke="#c9a45c" stroke-width="2"/><text x="32" y="41" font-family="Georgia,serif" font-size="24" fill="#c9a45c" text-anchor="middle">LS</text></svg>')
pages = [''] + [f'servicos/{s}.html' for s, _, _ in SERVICOS] + ['checklist-etp.html', 'processos.html']
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{BASE}{p}</loc></url>\n' for p in pages) + '</urlset>\n')
write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {BASE}sitemap.xml\n')
write('.nojekyll', '')
EMP_OUT = os.environ.get('EMPRESAS_OUT')
if EMP_OUT:
    import shutil
    BASE_EMP = os.environ.get('BASE_EMP', 'https://leandro2025-oficial.github.io/ls-licitacoes-empresas/')
    _b = BASE
    BASE = BASE_EMP
    html = empresas()
    BASE = _b
    os.makedirs(os.path.join(EMP_OUT, 'assets'), exist_ok=True)
    open(os.path.join(EMP_OUT, 'index.html'), 'w', encoding='utf-8').write(html)
    for f in ['site.css', 'site.js', 'favicon.svg', 'og.jpg']:
        shutil.copy(os.path.join(OUT, 'assets', f), os.path.join(EMP_OUT, 'assets', f))
    shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'portfolio-empresas.pdf'), os.path.join(EMP_OUT, 'assets', 'portfolio-empresas.pdf'))
    open(os.path.join(EMP_OUT, '.nojekyll'), 'w').close()
    open(os.path.join(EMP_OUT, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nSitemap: {BASE_EMP}sitemap.xml\n')
    open(os.path.join(EMP_OUT, 'sitemap.xml'), 'w').write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>{BASE_EMP}</loc></url>\n</urlset>\n')
print('ok', OUT)
