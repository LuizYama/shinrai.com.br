#!/usr/bin/env python3
"""Liga cada página do site ao app (PWA): manifesto, ícones e app.js.

Uso: python3 app/injetar.py [pasta_do_site]
Idempotente: páginas que já têm o bloco ficam como estão. Roda no fim da action
enviar-site (Shinrai-Postagens), então toda página gerada pelos robôs já sai ligada.
"""
import os
import sys

MARCA = "<!--shinrai-app-->"
BLOCO = (
    MARCA
    + '<link rel="manifest" href="/manifest.webmanifest">'
    + "{cor}"
    + '<link rel="apple-touch-icon" href="/app/icone-180.png">'
    + '<meta name="apple-mobile-web-app-capable" content="yes">'
    + '<meta name="mobile-web-app-capable" content="yes">'
    + '<meta name="apple-mobile-web-app-title" content="Shinrai">'
    + '<meta name="apple-mobile-web-app-status-bar-style" content="default">'
    + '<script src="/app/app.js" defer></script>'
    + "\n"
)
COR = (
    '<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">'
    '<meta name="theme-color" content="#0C2131" media="(prefers-color-scheme: dark)">'
)
PULAR = {".git", "teste", "_staging", "premium-teste", "offline", "app"}


def ligar(caminho):
    with open(caminho, encoding="utf-8") as f:
        html = f.read()
    if MARCA in html or 'rel="manifest"' in html:
        return False
    i = html.lower().find("</head>")
    if i < 0:
        return False
    with open(caminho, "w", encoding="utf-8") as f:
        bloco = BLOCO.replace("{cor}", "" if 'name="theme-color"' in html else COR)
        f.write(html[:i] + bloco + html[i:])
    return True


def main():
    raiz = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    n = 0
    for pasta, subpastas, arquivos in os.walk(raiz):
        subpastas[:] = [s for s in subpastas if s not in PULAR]
        for a in arquivos:
            if a.endswith(".html") and ligar(os.path.join(pasta, a)):
                n += 1
    print(f"App ligado em {n} página(s).")


if __name__ == "__main__":
    main()
