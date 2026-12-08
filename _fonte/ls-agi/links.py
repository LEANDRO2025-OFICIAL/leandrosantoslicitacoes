import re, os, sys
raiz = sys.argv[1]; ruim = 0; n = 0
pags = ["index.html", "en/index.html"] + [os.path.join(d, f) for d in ("produtos", "en/products") for f in sorted(os.listdir(os.path.join(raiz, d)))]
for pg in pags:
    t = open(os.path.join(raiz, pg), encoding="utf-8").read()
    for href in re.findall(r'(?:href|src)="([^"]+)"', t):
        if href.startswith(("http", "mailto:")): continue
        n += 1
        path, _, frag = href.partition("#")
        alvo = os.path.normpath(os.path.join(raiz, os.path.dirname(pg), path)) if path else os.path.join(raiz, pg)
        if not os.path.isfile(alvo): print("FALTA", pg, href); ruim += 1; continue
        if frag and alvo.endswith(".html"):
            tt = open(alvo, encoding="utf-8").read()
            if f'id="{frag}"' not in tt: print("ANCORA", pg, href); ruim += 1
print(len(pags), "paginas,", n, "links relativos,", ruim, "quebrados")
