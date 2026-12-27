#!/usr/bin/env python3
"""Gera o site estático de Leandro Santos, LS Licitações, na identidade do LS AGI Brasil.
Uso: python3 _fonte/build.py <pasta-de-saida>   (as pastas assets/ já estão no repositório; o build só escreve as páginas)."""
import os, sys, json

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
BASE = os.environ.get('BASE', 'https://orgaos.lsagi.com.br/')
IG = 'https://www.instagram.com/oficialleandrosantos/'
EMAIL = 'orgaos@lsagi.com.br'
BLOG = 'https://leandro2025-oficial.github.io/blog-lslicitacoes'

CSP = ("default-src 'self'; img-src 'self'; style-src 'self'; script-src 'self'; "
       "connect-src 'none'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; "
       "upgrade-insecure-requests")

SERVICOS = [
    ('etp', 'Estudo Técnico Preliminar (ETP)', 'Fundamentação técnica e econômica da solução, com os elementos do art. 18, § 1º.'),
    ('termo-de-referencia', 'Termo de Referência e Projeto Básico', 'Objeto, requisitos, modelo de execução e de gestão conforme o art. 6º, XXIII.'),
    ('pca', 'Plano de Contratações Anual (PCA)', 'Implantação, consolidação das demandas e execução do plano ao longo do exercício.'),
    ('saneamento-e-controle', 'Saneamento e Tribunais de Contas', 'Correção de processos e subsídios técnicos para responder a apontamentos.'),
    ('capacitacao', 'Capacitação de servidores', 'Treinamento in loco para agentes de contratação, equipes de apoio e fiscais.'),
]


ABERTURA = '''<link rel="stylesheet" href="assets/abertura.css">
<script src="assets/cena3d.js" defer></script>
<script src="assets/cena-tema.js" defer></script>
<script src="assets/abertura.js" defer></script>
<script src="assets/carimbo.js" defer></script>
'''


def head(title, desc, root, path, home=False):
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
<meta name="theme-color" content="#08162b">
<link rel="icon" href="{root}assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="{root}assets/fontes/serifa-600.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{root}assets/fontes/plex-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{root}assets/site.css">
<script src="{root}assets/tema.js"></script>
<script src="{root}assets/endereco.js" defer></script>
<script src="{root}assets/site.js" defer></script>
{ABERTURA if home else ''}'''


def header(root, current='', home=False):
    def a(href, label, key):
        cur = ' aria-current="page"' if key == current else ''
        return f'<a href="{root}{href}"{cur}>{label}</a>'
    return f'''</head>
<body{' class="inicio"' if home else ''}>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo" id="topo">
  <div class="int topo-linha">
    <a class="marca" href="{root}index.html"><b>Leandro Santos</b><small>LS Licitações, Setor público</small></a>
    <div class="controles">
      <button class="tema-botao" type="button" data-rotulo-escuro="Modo escuro" data-rotulo-claro="Modo claro" aria-label="Alternar modo claro e escuro">Modo escuro</button>
    </div>
    <button class="menu-botao" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
    <nav id="menu" class="menu" aria-label="Seções">
      {a('index.html#servicos', 'Serviços', 'servicos')}
      {a('index.html#sistemas', 'Sistemas', 'sistemas')}
      {a('index.html#metodo', 'Método', 'metodo')}
      {a('index.html#trajetoria', 'Trajetória', 'trajetoria')}
      {a('processos.html', 'Processos', 'processos')}
      {a('checklist-processo.html', 'Checklist do processo', 'checklist')}
      {a('index.html#faq', 'Dúvidas', 'faq')}
      <a class="menu-cta" href="{root}index.html#contato">Solicitar diagnóstico</a>
    </nav>
  </div>
</header>
<main id="conteudo">
'''


def footer(root):
    serv = ''.join(f'<li><a href="{root}servicos/{s}.html">{t}</a></li>' for s, t, _ in SERVICOS)
    return f'''</main>
<footer class="rodape">
  <div class="int">
    <div class="rodape-colunas">
      <div>
        <h3>Leandro Santos, LS Licitações</h3>
        <p>Assessoria técnico-administrativa em licitações e contratos para órgãos e entidades da Administração Pública, conforme a Lei nº 14.133/2021.</p>
      </div>
      <div><h3>Serviços</h3><ul>{serv}</ul></div>
      <div><h3>Contato</h3><ul>
        <li>E-mail: <a href="mailto:{EMAIL}">{EMAIL}</a></li>
        <li><a href="{IG}" target="_blank" rel="noopener">Instagram @oficialleandrosantos</a></li>
        <li><a href="{root}checklist-processo.html">Checklist do processo</a></li>
        <li><a href="{root}checklist-etp.html">Checklist do ETP</a></li>
      </ul></div>
    </div>
    <p class="rodape-nota">Os serviços são técnico-administrativos e não incluem consultoria jurídica, privativa da advocacia, nem substituem o parecer jurídico do órgão. A escolha da forma de contratação e a caracterização de dispensa ou inexigibilidade competem exclusivamente à autoridade contratante. © <span id="ano">2026</span> LS Licitações.</p>
  </div>
</footer>
</body>
</html>
'''


def jsonld():
    d = {"@context": "https://schema.org", "@type": "ProfessionalService",
         "name": "LS Licitações | Leandro Santos", "url": BASE, "image": BASE + "assets/leandro-santos.jpg",
         "areaServed": "BR",
         "description": "Assessoria técnico-administrativa em licitações e contratos para órgãos públicos, Lei nº 14.133/2021.",
         "founder": {"@type": "Person", "name": "Leandro Santos da Silva"}, "sameAs": [IG]}
    return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + '</script>\n'




PROC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'processos.json'), encoding='utf-8'))


def brl(v):
    s = f'{v:,.2f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
    return 'R$ ' + s


def esc(s):
    return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')




# ---------------- HOME ----------------
def home():
    r = ''
    top = ''.join(f'<tr><td>{esc(p["objeto"])}</td><td class="v">{brl(p["valor_num"])}</td></tr>' for p in sorted(PROC, key=lambda x: -(x['valor_num'] or 0))[:3])
    cards = ''.join(f'<a class="servico" href="servicos/{s}.html"><h3>{t}</h3><p>{d}</p><span class="mais">Ver detalhes</span></a>' for s, t, d in SERVICOS)
    cards += '<div class="servico servico-extra"><span class="rotulo">Também contratáveis</span><ul class="lista"><li>Editais e minutas de contrato</li><li>Pesquisa de preços</li><li>Mapa de riscos</li><li>Instrução de dispensa e inexigibilidade</li><li>Registro de preços e gestão de atas</li><li>Notas técnicas</li></ul></div>'
    html = head('Leandro Santos | Licitações e Contratos para Órgãos Públicos',
                'Leandro Santos, LS Licitações: ETP, termo de referência, editais, PCA e saneamento de processos para órgãos públicos, conforme a Lei nº 14.133/2021. 9 anos de atuação.',
                r, '', home=True).replace('</head>', '', 0) + jsonld() + header(r, home=True) + f'''
<section class="palco3d" id="inicio" aria-label="Apresentação">
  <div class="palco3d-fixo">
    <canvas class="palco3d-tela" aria-hidden="true"></canvas>
    <div class="fala fala-abre">
      <p class="cena-publico">Assessoria em licitações para órgãos públicos</p>
      <h1>Feito por quem já esteve dos dois lados da licitação.</h1>
      <p>No órgão que compra e na empresa que vende. Leandro Santos pega a demanda da secretaria e ajuda a sua equipe a montar o processo inteiro: estudo técnico, termo de referência, pesquisa de preços, edital e plano anual.</p>
      <div class="cena-acoes"><a href="#contato">Solicitar diagnóstico</a><a href="#o-que-faz">Entender o serviço</a></div>
    </div>
    <div class="fala">
      <h2>Cada folha é lida pelos dois lados.</h2>
      <p>Quem compra precisa justificar a escolha. Quem vende procura a exigência que não se explica. O processo é revisto com os dois olhares antes de sair do órgão.</p>
    </div>
    <div class="fala">
      <h2>Na ordem, numerado e conferido.</h2>
      <p>Demanda, estudo, preços, termo e edital dizem a mesma coisa. A minuta é entregue à equipe, que revisa, decide e assina.</p>
    </div>
    <div class="fala">
      <h2>Processo bem instruído sustenta o órgão.</h2>
      <p>Quando o controle perguntar, a resposta já está nos autos.</p>
      <div class="cena-acoes"><a href="#contato">Solicitar diagnóstico</a><a href="#servicos">Ver os serviços</a></div>
    </div>
  </div>
</section>

<section class="abertura sobe" id="quem">
  <div class="int abertura-grade">
    <div class="abertura-texto">
      <h2 class="titulo-grande">Duas cadeiras, o mesmo processo.</h2>
      <p class="lead">Leandro Santos trabalha com contratações públicas há 9 anos. Conhece a mesa de quem precisa comprar e a de quem lê o edital para decidir se participa.</p>
      <div class="lados">
        <div class="lado"><h3>No órgão que compra</h3><p>Coordenou compras, conduziu pregões e foi agente de contratação. Sabe como a demanda chega e onde o processo trava.</p></div>
        <div class="lado lado-vende"><h3>Na empresa que vende</h3><p>Assessorou empresas licitantes. Sabe qual exigência vira impugnação e o que afasta um bom fornecedor.</p></div>
      </div>
    </div>
    <figure class="foto-links">
      <picture>
        <source srcset="assets/leandro-santos.webp" type="image/webp">
        <img src="assets/leandro-santos.jpg" width="720" height="1260" alt="Leandro Santos, especialista em licitações e contratos públicos" loading="lazy">
      </picture>
      <figcaption class="retrato-legenda"><b>Leandro Santos da Silva</b><span>Agente de contratação e pregoeiro, com 9 anos de atuação em contratações públicas.</span></figcaption>
    </figure>
  </div>
  <div class="int numeros">
    <div class="numeros-grade">
      <div class="numero numero-maior"><strong>R$ 69 mi+</strong><span>em processos documentados (2024 a 2026)</span></div>
      <div class="numero"><strong>9 anos</strong><span>de atuação em contratações públicas</span></div>
      <div class="numero"><strong>3 esferas</strong><span>federal, municipal e consorcial</span></div>
      <div class="numero"><strong>14.133</strong><span>atuação integral na nova lei</span></div>
    </div>
  </div>
</section>

<section class="secao secao-papel" id="o-que-faz">
  <div class="int">
    <h2 class="secao-titulo">O que Leandro faz para o órgão.</h2>
    <dl class="resumo">
      <div class="resumo-linha"><dt>O que é</dt><dd>Assessoria técnica feita por uma pessoa, não um software. Ele trabalha junto com a equipe de compras na preparação dos processos de licitação.</dd></div>
      <div class="resumo-linha"><dt>Para quem</dt><dd>Prefeituras, câmaras, consórcios e outros órgãos com equipe pequena, processo parado ou apontamento para responder.</dd></div>
      <div class="resumo-linha"><dt>O que resolve</dt><dd>Documento que contradiz outro, preço sem base, termo de referência copiado e edital que volta com impugnação.</dd></div>
      <div class="resumo-linha"><dt>O que entrega</dt><dd>Minutas de estudo técnico, termo de referência, edital e plano anual, relatório de conformidade e treinamento da equipe.</dd></div>
      <div class="resumo-linha"><dt>O que não faz</dt><dd>Não decide pelo órgão, não assina no lugar do servidor e não substitui o parecer jurídico. Também não promete resultado de julgamento.</dd></div>
    </dl>
  </div>
</section>

<section class="secao noite" id="dores">
  <div class="int">
    <h2 class="secao-titulo">Seis problemas que se repetem nos órgãos.</h2>
    <p class="lead">São eles que geram impugnações, certames desertos, apontamentos do Tribunal de Contas e devolução ao erário.</p>
    <div class="dores-grade">
      <div class="dor"><h3>Planejamento frágil</h3><p>DFD e ETP sem levantamento de mercado nem justificativa da solução escolhida.</p></div>
      <div class="dor"><h3>Termos de referência genéricos</h3><p>Especificação copiada de outro órgão, com exigências restritivas ou insuficientes.</p></div>
      <div class="dor"><h3>Editais com vícios</h3><p>Remissões erradas, cláusulas da lei revogada e contradições entre edital, TR e minuta.</p></div>
      <div class="dor"><h3>Equipes sobrecarregadas</h3><p>Poucos servidores acumulando planejamento, pregão e fiscalização.</p></div>
      <div class="dor"><h3>Exposição ao controle</h3><p>Pesquisa de preços frágil e justificativas que não se sustentam numa auditoria.</p></div>
      <div class="dor"><h3>Governança ausente</h3><p>Sem PCA, sem mapa de riscos e sem rotina de conformidade.</p></div>
    </div>
  </div>
</section>

<section class="secao" id="servicos">
  <div class="int">
    <h2 class="secao-titulo">O que o órgão pode contratar.</h2>
    <p class="lead">Cada serviço pode ser contratado sozinho ou em conjunto, conforme a necessidade do órgão.</p>
    <div class="servicos-grade">{cards}</div>
  </div>
</section>

<section class="secao" id="sistemas">
  <div class="int">
    <h2 class="secao-titulo">Sistemas da LS AGI para o órgão.</h2>
    <p class="lead">A demonstração abre sem senha e usa dados fictícios ou públicos. A entrada é para quem já contratou ou recebeu convite.</p>
    <ul class="sistemas" role="list">
      <li><h3>CicloGov</h3><p>Contratação do órgão, do plano à prestação de contas.</p><p class="sistema-acesso"><a class="botao botao-cheio" href="https://ciclogov.lsagi.com.br/demonstracao" rel="noopener" aria-label="Ver demonstração: CicloGov">Ver demonstração</a> <a class="botao botao-linha" href="https://ciclogov.lsagi.com.br/login" rel="noopener" aria-label="Entrar: CicloGov">Entrar</a></p></li>
      <li><h3>LS Gestão Pública</h3><p>Rotina da prefeitura: protocolo, almoxarifado, patrimônio e frotas.</p><p class="sistema-acesso"><a class="botao botao-cheio" href="https://gestaopublica.lsagi.com.br/demonstracao/gestao" rel="noopener" aria-label="Ver demonstração: LS Gestão Pública">Ver demonstração</a> <a class="botao botao-linha" href="https://gestaopublica.lsagi.com.br/login" rel="noopener" aria-label="Entrar: LS Gestão Pública">Entrar</a></p></li>
      <li><h3>ContrataGov</h3><p>Orçamento de obra e integridade do órgão.</p><p class="sistema-acesso"><a class="botao botao-cheio" href="https://contratagov.lsagi.com.br/demonstracao" rel="noopener" aria-label="Ver demonstração: ContrataGov">Ver demonstração</a> <a class="botao botao-linha" href="https://contratagov.lsagi.com.br/login" rel="noopener" aria-label="Entrar: ContrataGov">Entrar</a></p></li>
      <li><h3>Banco de Preços LS</h3><p>Pesquisa de preços para o setor de compras.</p><p class="sistema-acesso"><a class="botao botao-cheio" href="https://precos.lsagi.com.br/?demonstracao" rel="noopener" aria-label="Ver demonstração: Banco de Preços LS">Ver demonstração</a> <a class="botao botao-linha" href="https://precos.lsagi.com.br/" rel="noopener" aria-label="Entrar: Banco de Preços LS">Entrar</a></p></li>
      <li><h3>Corretor do e-Sfinge</h3><p>Remessas ao Tribunal de Contas de Mato Grosso do Sul.</p><p class="sistema-acesso"><a class="botao botao-cheio" href="https://esfinge.lsagi.com.br/testar?demonstracao" rel="noopener" aria-label="Ver demonstração: Corretor do e-Sfinge">Ver demonstração</a> <a class="botao botao-linha" href="https://esfinge.lsagi.com.br/testar" rel="noopener" aria-label="Entrar: Corretor do e-Sfinge">Entrar</a></p></li>
      <li><h3>JurisBusca</h3><p>Pesquisa de leis e jurisprudência.</p><p class="sistema-acesso"><a class="botao botao-cheio" href="https://jurisbusca.lsagi.com.br/demonstracao" rel="noopener" aria-label="Ver demonstração: JurisBusca">Ver demonstração</a> <a class="botao botao-linha" href="https://jurisbusca.lsagi.com.br/entrar" rel="noopener" aria-label="Entrar: JurisBusca">Entrar</a></p></li>
    </ul>
    <p class="nota">A sua empresa vende ao governo? <a href="https://empresas.lsagi.com.br/#plataformas">Veja as plataformas para empresas</a>.</p>
  </div>
</section>

<section class="secao secao-papel" id="metodo">
  <div class="int">
    <h2 class="secao-titulo">Quatro etapas, um processo rastreável.</h2>
    <div class="etapas" data-rola>
      <div class="etapa"><span class="num">I</span><h3>Diagnóstico</h3><p>Leitura dos processos, da estrutura e dos apontamentos já recebidos.</p><em><small>Entrega</small> relatório com matriz de prioridades</em></div>
      <div class="etapa"><span class="num">II</span><h3>Planejamento</h3><p>DFD, ETP, pesquisa de preços, TR e mapa de riscos encadeados.</p><em><small>Entrega</small> conjunto documental rastreável</em></div>
      <div class="etapa"><span class="num">III</span><h3>Edital e certame</h3><p>Edital coerente com o TR e apoio técnico até a homologação.</p><em><small>Entrega</small> edital consistente e certame acompanhado</em></div>
      <div class="etapa"><span class="num">IV</span><h3>Conformidade</h3><p>Saneamento, respostas ao controle e capacitação da equipe.</p><em><small>Entrega</small> órgão regularizado e equipe autônoma</em></div>
    </div>
    <div class="acoes"><a class="botao botao-cheio" href="checklist-processo.html">Conferir o meu processo</a></div>
  </div>
</section>

<section class="secao" id="trajetoria">
  <div class="int">
    <h2 class="secao-titulo">Experiência construída dentro da Administração.</h2>
    <p class="lead">A atuação abaixo foi exercida na condição de agente público, não como consultoria. Ela mostra o tipo e o porte dos processos que conheço por dentro.</p>
    <div class="dividida">
      <div>
        <ul class="linha-tempo">
          <li><b>Exército Brasileiro, batalhão de suprimento</b><span>2014 a 2022. Contratações e suprimento na esfera federal.</span></li>
          <li><b>Prefeitura de capital estadual</b><span>2024. Instrução de processos de grande porte.</span></li>
          <li><b>Consórcio intermunicipal de MS</b><span>2024 a 2025. Agente de contratação: certames consorciados da usina de asfalto e da frota.</span></li>
          <li><b>Atuação atual como agente público</b><span>Coordenação de compras em município e função de agente de contratação e pregoeiro em consórcio intermunicipal de MS.</span></li>
        </ul>
        <div class="cartoes">
          <div class="cartao"><span class="rotulo">Formação</span><ul class="lista"><li>Graduação em Gestão Pública e Processos Gerenciais</li><li>Pós-graduação em Direito Público Licitatório (Faculdade Focus)</li><li>Pós-graduação em Contabilidade, Auditoria e Gestão Tributária (Faculdade Estratego)</li><li>Mestrado em Gestão Pública e Liderança, com especialização em Ciências Políticas (em andamento)</li><li>Pós-graduação em Compliance (em andamento)</li><li>Estágio em Aquisições, Licitações e Contratos (IEFEx/Exército) e capacitações da ENAP, entre elas Formação de Pregoeiros e Operadores de Pregão</li></ul></div>
          <div class="cartao"><span class="rotulo">Funções exercidas</span><ul class="lista"><li>Coordenador de compras e cotações</li><li>Agente de contratação e pregoeiro</li><li>Presidente de comissão de licitação</li></ul></div>
        </div>
        <div class="cartao mt18"><span class="rotulo">Palestras e eventos</span><ul class="lista"><li><b>1º Congresso de Inovação e Transparência: Lei nº 14.133/2021 e Lei nº 13.303/2016</b> (AMV Licitações, Rio de Janeiro/RJ, 29 de julho a 1º de agosto de 2025). Coordenador técnico do evento e palestrante, com o tema “Estudo Técnico Preliminar e Termo de Referência”.</li></ul></div>
      </div>
      <div>
        <table class="tabela">
          <thead><tr><th>Processos de maior porte do acervo</th><th class="v">Valor estimado</th></tr></thead>
          <tbody>{top}</tbody>
          <tfoot><tr><td>Total dos {len(PROC)} processos do acervo</td><td class="v">{brl(sum(p['valor_num'] or 0 for p in PROC))}</td></tr></tfoot>
        </table>
        <p class="nota">Valores estimados constantes dos processos publicados.</p>
        <p class="mt14"><a class="botao botao-linha" href="processos.html">Ver o acervo de processos documentados</a></p>
      </div>
    </div>
  </div>
</section>

<section class="secao noite" id="integridade">
  <div class="int">
    <h2 class="secao-titulo">Regras que sigo antes de aceitar um contrato.</h2>
    <ul class="selo-caixa">
      <li>Não presto serviços ao ente em que exerço cargo ou função pública, nem aos entes integrantes do consórcio em que atuo como agente de contratação.</li>
      <li>Não utilizo nem divulgo informações internas de processos em que atuei como agente público.</li>
      <li>O trabalho é técnico-administrativo: não substitui o parecer jurídico nem a decisão da autoridade competente.</li>
    </ul>
  </div>
</section>

<section class="secao" id="faq">
  <div class="int">
    <h2 class="secao-titulo">Perguntas que os gestores fazem.</h2>
    <div class="perguntas">
    <details><summary>Como o órgão pode contratar o serviço?</summary><p>A forma é definida pelo próprio órgão, após sua análise. Conforme o valor e o objeto, pode ser dispensa em razão do valor ou, quando presentes os requisitos legais, inexigibilidade. A caracterização é sempre da Administração.</p></details>
    <details><summary>A assessoria substitui a procuradoria ou o parecer jurídico?</summary><p>Não. O trabalho é técnico-administrativo e não envolve consultoria jurídica, privativa da advocacia. O parecer jurídico continua com o órgão de assessoramento jurídico.</p></details>
    <details><summary>Atende municípios pequenos?</summary><p>Sim. Boa parte do método foi construída em municípios de pequeno porte, com equipes reduzidas.</p></details>
    <details><summary>O trabalho é remoto ou presencial?</summary><p>Remoto estruturado, com etapas presenciais quando o diagnóstico ou a capacitação exigirem.</p></details>
    <details><summary>Por que começar pelo PCA?</summary><p>O Plano de Contratações Anual (art. 12, VII) reúne as demandas do exercício. Sem ele, o órgão compra por urgência, corre risco de fracionamento e perde escala.</p></details>
    </div>
  </div>
</section>

<section class="secao contato" id="contato">
  <div class="int">
    <div class="contato-caixa">
      <div>
        <h2>Solicite um diagnóstico institucional.</h2>
        <p class="lead">Preencha os dados. A mensagem abre no seu e-mail já redigida, para envio direto.</p>
        <div class="direto">
          <p>E-mail: <a href="mailto:{EMAIL}">{EMAIL}</a></p>
          <p>Instagram: <a href="{IG}" target="_blank" rel="noopener">@oficialleandrosantos</a></p>
        </div>
      </div>
      <form id="f" novalidate>
        <div><label for="nome">Nome</label><input id="nome" autocomplete="name" maxlength="120" required></div>
        <div><label for="inst">Órgão ou instituição</label><input id="inst" autocomplete="organization" maxlength="160" required></div>
        <div><label for="cargo">Cargo ou função</label><input id="cargo" autocomplete="organization-title" maxlength="120"></div>
        <div><label for="cid">Cidade/UF</label><input id="cid" maxlength="80" required></div>
        <div class="cheio"><label for="msg">Qual é a necessidade?</label><textarea id="msg" maxlength="600" required placeholder="Ex.: ETP e TR para aquisição de medicamentos; implantação do PCA 2027"></textarea></div>
        <div class="cheio"><button class="botao botao-claro" type="submit">Enviar por e-mail</button><span id="f-msg-out" role="status" aria-live="polite"></span></div>
      </form>
    </div>
  </div>
</section>
''' + footer(r)
    return html




# ---------------- SERVICE PAGES ----------------
CONTEUDO = {
'etp': '''
<p>O Estudo Técnico Preliminar é o documento que demonstra o problema a resolver e justifica a solução escolhida. É a peça mais exigida pelos Tribunais de Contas e a mais negligenciada na prática: quando o ETP é fraco, o termo de referência, a pesquisa de preços e o edital herdam o defeito.</p>
<h2>O que a lei exige</h2>
<p>O art. 18, § 1º, lista treze elementos. Pelo § 2º, cinco são obrigatórios em qualquer caso (necessidade, quantidades, estimativa de valor, parcelamento e posicionamento conclusivo); a ausência dos demais precisa ser justificada.</p>
<div class="aviso">Use o <a href="../checklist-etp.html">checklist gratuito do ETP</a> para conferir os treze elementos antes de enviar o processo.</div>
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
<p>A Lei nº 14.133/2021 organiza o controle das contratações em linhas de defesa e prevê o retorno dos autos para saneamento de irregularidades antes da homologação. Corrigir cedo custa menos do que responder a uma representação depois.</p>
<h2>Situações em que atuo</h2>
<ul><li>Processo em andamento com falha de instrução identificada pela autoridade ou pelo controle interno</li><li>Apontamento ou diligência do Tribunal de Contas</li><li>Revisão preventiva de processos antes da publicação</li><li>Padronização de modelos para evitar a repetição dos mesmos vícios</li></ul>
<h2>O que entrego</h2>
<ul><li>Relatório técnico de conformidade, item a item</li><li>Proposta de saneamento com as peças corrigidas</li><li>Subsídios técnicos para a resposta do órgão ao Tribunal de Contas</li></ul>
<div class="aviso">A defesa jurídica perante o Tribunal de Contas é feita pela procuradoria ou por advogado. Meu trabalho fornece a base técnica dessa resposta.</div>
''',
'capacitacao': '''
<p>A lei exige que as funções essenciais da contratação sejam exercidas por servidores com atribuições relacionadas a licitações e contratos ou com formação compatível. Equipe sem treinamento produz o mesmo erro em todos os processos.</p>
<h2>Formatos</h2>
<ul><li>Oficina presencial com os processos reais do órgão</li><li>Trilha curta para agentes de contratação e pregoeiros</li><li>Treinamento de fiscais e gestores de contrato</li><li>Encontro de planejamento com as secretarias demandantes</li></ul>
<h2>Temas mais pedidos</h2>
<ul><li>DFD, ETP e termo de referência na prática</li><li>Pesquisa de preços</li><li>Condução do pregão eletrônico</li><li>Dispensa e inexigibilidade: quando cabem e como instruir</li><li>Fiscalização e gestão contratual</li></ul>
''',
}





def service_page(slug, title, desc):
    r = '../'
    others = ''.join(f'<li><a href="{s}.html">{t}</a></li>' for s, t, _ in SERVICOS if s != slug)
    return head(f'{title} | Leandro Santos, LS Licitações', desc + ' Assessoria para órgãos públicos, Lei nº 14.133/2021.', r, f'servicos/{slug}.html') + header(r, 'servicos') + f'''
<div class="int">
  <p class="migalhas"><a href="../index.html">Início</a> / <a href="../index.html#servicos">Serviços</a> / {title}</p>
  <div class="pagina-topo">
    <h1>{title}</h1>
    <p class="lead">{desc}</p>
  </div>
</div>
<section class="secao secao-papel">
  <div class="int"><div class="leitura">
    {CONTEUDO[slug]}
    <div class="chamada">
      <h3>Precisa disso no seu órgão?</h3>
      <p>Descreva a demanda e receba um retorno com escopo e prazo.</p>
      <p class="mt14"><a class="botao botao-claro" href="../index.html#contato">Solicitar diagnóstico</a></p>
    </div>
    <h2>Outros serviços</h2>
    <ul>{others}</ul>
  </div></div>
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
    obr = '<span class="obrigatorio">obrigatório</span>'
    lis = ''.join(f'<li><input type="checkbox" id="c{i}"><label for="c{i}"><b>{ROMAN[i]}.</b> {t}{obr if m else ""}</label></li>' for i, (t, m) in enumerate(ITENS))
    return head('Checklist do ETP (art. 18, § 1º, Lei 14.133/2021) | Leandro Santos',
                'Checklist gratuito dos 13 elementos do Estudo Técnico Preliminar conforme o art. 18, § 1º, da Lei nº 14.133/2021, com os cinco obrigatórios destacados.',
                r, 'checklist-etp.html') + header(r) + f'''
<div class="int">
  <p class="migalhas"><a href="index.html">Início</a> / Checklist do ETP</p>
  <div class="pagina-topo">
    <h1>Checklist do Estudo Técnico Preliminar</h1>
    <p class="lead">Os treze elementos do art. 18, § 1º, da Lei nº 14.133/2021. Os cinco marcados como obrigatórios precisam estar em todo ETP (§ 2º); a falta dos demais deve ser justificada no próprio estudo.</p>
  </div>
</div>
<section class="secao secao-papel">
  <div class="int"><div class="leitura">
    <ul class="verificacao">{lis}</ul>
    <p class="nota">Marque os itens à medida que conferir o processo. Para guardar, use a impressão do navegador (Ctrl+P) e salve em PDF.</p>
    <div class="aviso">Para conferir da demanda ao pagamento, use o <a href="checklist-processo.html">checklist do processo inteiro</a>, com PDF para baixar.</div>
    <div class="chamada">
      <h3>Quer uma revisão completa do seu ETP?</h3>
      <p>Além dos elementos formais, confiro a coerência com o DFD, a pesquisa de preços e o termo de referência.</p>
      <p class="mt14"><a class="botao botao-claro" href="index.html#contato">Solicitar revisão</a></p>
    </div>
  </div></div>
</section>
''' + footer(r)


# ---------------- CHECKLIST DO PROCESSO ----------------
FASES = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'conferencia.json'), encoding='utf-8'))
SITUACOES = [('sim', 'Conferido'), ('falta', 'Falta'), ('na', 'Não se aplica')]


def item_processo(cod, it):
    opcoes = ''.join(f'<label class="opcao opcao-{v}"><input type="radio" name="{cod}" value="{v}"><span>{t}</span></label>' for v, t in SITUACOES)
    return (f'<li class="item" data-rotas="{it["rotas"]}" data-so="{it["so"]}"><fieldset><legend>{esc(it["texto"])}</legend>'
            f'<p class="item-base">{esc(it["base"])}</p><div class="opcoes">{opcoes}</div>'
            f'<label class="item-obs"><span>Folha ou observação</span><input type="text" name="{cod}-obs" maxlength="120" autocomplete="off"></label></fieldset></li>')


def checklist_processo():
    r = ''
    fases = ''.join(
        f'<section class="fase" aria-labelledby="fase{i}"><div class="fase-topo"><h2 id="fase{i}">{esc(f["titulo"])}</h2><span class="fase-conta"></span></div><ol>'
        + ''.join(item_processo(f'i{i}-{j}', it) for j, it in enumerate(f['itens'])) + '</ol></section>'
        for i, f in enumerate(FASES))
    return head('Checklist do processo de licitação, com PDF (Lei 14.133/2021) | Leandro Santos',
                'Checklist gratuito do processo de contratação pública, da demanda ao pagamento, com o artigo de cada item. Licitação, contratação direta ou adesão a ata, com PDF para baixar.',
                r, 'checklist-processo.html') + '<script src="assets/pdf.js" defer></script>\n<script src="assets/conferencia.js" defer></script>\n' + header(r, 'checklist') + f'''
<div class="int">
  <p class="migalhas"><a href="index.html">Início</a> / Checklist do processo</p>
  <div class="pagina-topo">
    <h1>Checklist do processo, da demanda ao pagamento</h1>
    <p class="lead">Escolha o tipo de contratação, marque o que já está nos autos e baixe a conferência em PDF, com as pendências na primeira página.</p>
  </div>
</div>
<section class="secao secao-papel conferencia-secao">
  <div class="int">
    <form id="conferencia" class="conferencia" autocomplete="off">
      <fieldset class="escolha"><legend>Tipo de contratação</legend>
        <label class="opcao"><input type="radio" name="rota" value="l" checked><span>Licitação</span></label>
        <label class="opcao"><input type="radio" name="rota" value="d"><span>Dispensa ou inexigibilidade</span></label>
        <label class="opcao"><input type="radio" name="rota" value="a"><span>Adesão a ata</span></label>
      </fieldset>
      <fieldset class="escolha"><legend>O objeto inclui</legend>
        <label class="opcao"><input type="checkbox" name="obra"><span>Obra ou serviço de engenharia</span></label>
        <label class="opcao"><input type="checkbox" name="srp"><span>Registro de preços</span></label>
        <label class="opcao"><input type="checkbox" name="mo"><span>Mão de obra com dedicação exclusiva</span></label>
      </fieldset>
      <div class="dados">
        <label><span>Órgão</span><input type="text" name="orgao" maxlength="120"></label>
        <label><span>Número do processo</span><input type="text" name="processo" maxlength="40"></label>
        <label class="dados-largo"><span>Objeto</span><input type="text" name="objeto" maxlength="240"></label>
      </div>
      <p class="nota">O que você preenche fica só neste navegador. Nada é enviado. Em computador compartilhado, limpe ao terminar.</p>
      {fases}
      <div class="barra">
        <p class="barra-texto" role="status"></p>
        <progress class="barra-medida" value="0" max="1" aria-label="Itens respondidos"></progress>
        <button class="botao botao-cheio" type="button" id="baixar">Baixar em PDF</button>
        <button class="botao botao-linha" type="button" id="limpar">Limpar tudo</button>
      </div>
      <p class="nota" id="aviso-pdf" role="status"></p>
    </form>
    <div class="leitura">
      <h2>Como ler este checklist</h2>
      <p>Os artigos sem outra indicação são da Lei nº 14.133/2021. O regulamento do seu órgão e as normas do tribunal de contas podem exigir mais documentos.</p>
      <p>Município com até 20 mil habitantes tem até 1º de abril de 2027 para cumprir as regras de designação dos arts. 7º e 8º, a forma eletrônica e a divulgação em sítio oficial. Enquanto não adotar o PNCP, publica em diário oficial e mantém os documentos impressos na repartição (art. 176).</p>
      <p>O checklist apoia a conferência interna. Ele não substitui o parecer jurídico nem a decisão da autoridade.</p>
      <div class="aviso">Para o estudo técnico, há um <a href="checklist-etp.html">checklist próprio, com os treze elementos do ETP</a>.</div>
      <div class="chamada">
        <h3>Ficou item em falta?</h3>
        <p>Leio o processo com a sua equipe e ajudo a completar o que falta antes da publicação.</p>
        <p class="mt14"><a class="botao botao-claro" href="index.html#contato">Solicitar diagnóstico</a></p>
      </div>
    </div>
  </div>
</section>
''' + footer(r)


# ---------------- ACERVO DE PROCESSOS ----------------



GRUPOS = [('capital', 'Prefeitura de capital estadual'),
          ('municipio', 'Prefeitura de município de MS'),
          ('consorcio', 'Consórcios intermunicipais de MS')]
COLS = ['Ano', 'Documento', 'Modalidade', 'Objeto', 'Valor estimado', 'Atuação comprovada no documento']


def processos():
    r = ''
    papeis = [('Elaboração do ETP e/ou TR', 'Elaborou ETP'), ('Elaboração do TR', 'Elaborou o TR'), ('Elaboração do edital', 'Elaborou o edital'), ('Elaboração de minuta de edital', 'Elaborou a minuta'),
              ('Justificativa de inversão de fases', 'Assinou a justificativa'), ('Agente de contratação/pregoeiro', 'Agente')]
    resumo = ''
    for nome, chave in papeis:
        ps = [p for p in PROC if p['atuacao'].startswith(chave)]
        resumo += f'<tr><td>{nome}</td><td class="v">{len(ps)}</td><td class="v">{brl(sum(p["valor_num"] or 0 for p in ps))}</td></tr>'
    total = sum(p['valor_num'] or 0 for p in PROC)
    cab = ''.join('<th class="v">' + c + '</th>' if i == 4 else '<th>' + c + '</th>' for i, c in enumerate(COLS))
    blocos = ''
    for org, titulo in GRUPOS:
        ps = [p for p in PROC if p['orgao'] == org]
        linhas = ''.join(
            f'<tr><td data-r="{COLS[0]}">{p["ano"]}</td><td data-r="{COLS[1]}">{esc(p["doc"])}</td><td data-r="{COLS[2]}">{esc(p["modalidade"])}</td><td data-r="{COLS[3]}">{esc(p["objeto"])}</td>'
            f'<td class="v" data-r="{COLS[4]}">{esc(p["valor"])}</td><td data-r="{COLS[5]}">{esc(p["atuacao"])}</td></tr>' for p in ps)
        sub = sum(p['valor_num'] or 0 for p in ps)
        blocos += f"""
    <h2 class="grupo-titulo">{titulo}</h2>
    <div class="tabela-rolagem"><table class="tabela acervo">
      <thead><tr>{cab}</tr></thead>
      <tbody>{linhas}</tbody>
      <tfoot><tr><td colspan="4">{len(ps)} processos</td><td class="v">{brl(sub)}</td><td></td></tr></tfoot>
    </table></div>"""
    return head('Acervo de processos | Leandro Santos, LS Licitações',
                f'{len(PROC)} processos de contratação pública documentados entre 2024 e 2026, com a atuação técnica de Leandro Santos da Silva em cada um, conforme a Lei nº 14.133/2021.',
                r, 'processos.html') + header(r, 'processos') + f"""
<div class="int">
  <p class="migalhas"><a href="index.html">Início</a> / Acervo de processos</p>
  <div class="pagina-topo">
    <h1>Acervo de processos documentados</h1>
    <p class="lead">{len(PROC)} processos de contratação de quatro entes públicos de Mato Grosso do Sul, entre 2024 e 2026, em que a participação técnica de Leandro Santos da Silva consta do próprio documento: autoria de estudo técnico preliminar e termo de referência, elaboração de edital, justificativa de inversão de fases ou designação como agente de contratação.</p>
  </div>
</div>
<section class="secao secao-papel">
  <div class="int">
    <div class="dividida">
      <div class="leitura">
        <h2>Como ler este acervo</h2>
        <p>A atuação foi exercida na condição de servidor público, dentro das atribuições do cargo, e não como consultoria. Os processos são atos públicos, divulgados no Portal Nacional de Contratações Públicas (PNCP) e nos portais dos entes.</p>
        <p>Cada linha registra apenas o que o documento comprova. Onde a peça foi elaborada por outro servidor, a atuação aparece como elaboração do edital, e não como autoria do termo de referência. Os valores são os estimados pela Administração, não os valores contratados.</p>
        <div class="aviso">Experiência técnica comprovada não se confunde com a notória especialização, cuja caracterização, em cada contratação, compete à autoridade contratante.</div>
      </div>
      <div>
        <table class="tabela">
          <thead><tr><th>Tipo de atuação</th><th class="v">Processos</th><th class="v">Valor estimado</th></tr></thead>
          <tbody>{resumo}</tbody>
          <tfoot><tr><td>Total</td><td class="v">{len(PROC)}</td><td class="v">{brl(total)}</td></tr></tfoot>
        </table>
        <p class="nota">O termo de referência de playground não traz total global; o valor é a soma dos itens. Documentos marcados como minuta são a versão encaminhada à publicação.</p>
      </div>
    </div>
  </div>
</section>
<section class="secao">
  <div class="int">{blocos}
  </div>
</section>
""" + footer(r)


def nf():
    r = BASE
    return head('Página não encontrada | Leandro Santos', 'Página não encontrada.', r, '404.html') + header(r) + f'''
<section class="erro"><div class="int"><h1>Página não encontrada.</h1><p class="lead">O endereço pode ter mudado.</p><div class="acoes"><a class="botao botao-cheio" href="{r}index.html">Voltar ao início</a></div></div></section>
''' + footer(r)


def links():
    def folha(href, titulo, texto, tipo):
        return f'''<li><a class="folha" href="{href}"><span class="folha-tipo">{tipo}</span><strong>{titulo}</strong><span class="folha-texto">{texto}</span></a></li>'''

    desc = 'Site e blog de Leandro Santos para quem compra pelo órgão público: estudo técnico, termo de referência, edital e fiscalização.'
    return head('Leandro Santos: links para órgãos públicos', desc, '../', 'links/').replace(
        '<script src="../assets/site.js" defer></script>', '<link rel="stylesheet" href="../assets/links.css">') + f'''</head>
<body class="links links-orgao">
<main>
  <div class="foto-links"><img src="../assets/leandro-santos.webp" width="720" height="1260" alt="Leandro Santos"></div>
  <div class="lista-links">
    <h1>Leandro Santos</h1>
    <p class="fala-links">Licitação e contratos para quem compra pelo órgão público.</p>
    <ul>
      {folha('../', 'Assessoria para órgãos', 'Estudo técnico, termo de referência e edital.', 'Site')}
      {folha(BLOG + '/para-orgaos-publicos/', 'Blog para órgãos', 'Planejamento, preços, edital e fiscalização.', 'Blog')}
      {folha('mailto:' + EMAIL, 'Falar comigo', EMAIL, 'E-mail')}
    </ul>
  </div>
</main>
</body>
</html>
'''


def write(p, s):
    full = os.path.join(OUT, p)
    os.makedirs(os.path.dirname(full) or '.', exist_ok=True)
    with open(full, 'w', encoding='utf-8') as fh:
        fh.write(s)


write('index.html', home())
for s, t, d in SERVICOS:
    write(f'servicos/{s}.html', service_page(s, t, d))
write('checklist-etp.html', checklist())
write('checklist-processo.html', checklist_processo())
write('processos.html', processos())
write('links/index.html', links())
write('404.html', nf())
write('assets/favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#1e3a7b"/><text x="32" y="43" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-weight="700" fill="#f4efe4">LS</text></svg>')
pages = [''] + [f'servicos/{s}.html' for s, _, _ in SERVICOS] + ['checklist-processo.html', 'checklist-etp.html', 'processos.html']
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{BASE}{p}</loc></url>\n' for p in pages) + '</urlset>\n')
write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {BASE}sitemap.xml\n')
write('.nojekyll', '')
print('ok', OUT)
