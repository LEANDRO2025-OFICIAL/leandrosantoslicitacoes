# Site Leandro Santos | LS Licitações

Site estático institucional (HTML + CSS, sem dependências externas), publicado pelo GitHub Pages.

- Páginas geradas por `_fonte/build.py` (`python3 _fonte/build.py .`)
- Segurança: Content-Security-Policy restrita (só recursos do próprio site), sem formulário com servidor, sem scripts de terceiros.
- Domínio próprio: depois de registrar o domínio, criar o arquivo `CNAME` com o endereço e rodar o build com `BASE=https://SEU-DOMINIO/`.

## Site da LS AGI Brasil (`ls-agi/`)

Página institucional da startup, estática e sem dependências externas (mesma política de segurança do restante do site). Editar direto em `ls-agi/index.html` e `ls-agi/assets/site.css`. Publica junto com este repositório em `/ls-agi/`.
Regras de conteúdo: sem nomes de clientes, exemplos sempre marcados como fictícios, status de cada módulo como ele é, contato só pelo e-mail comercial.
