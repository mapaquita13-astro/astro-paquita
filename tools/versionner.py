#!/usr/bin/env python3
"""Met à jour les ?v=<empreinte> des fichiers assets/app/* dans app-v121.html.
À lancer après chaque modification d'un fichier de assets/app/ :
    python3 tools/versionner.py
"""
import hashlib, os, re
racine = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
page = os.path.join(racine, 'app-v121.html')
s = open(page, encoding='utf8').read()
def maj(m):
    chemin = m.group(1)
    h = hashlib.sha1(open(os.path.join(racine, chemin), 'rb').read()).hexdigest()[:10]
    return chemin + '?v=' + h
s2 = re.sub(r'(assets/app/[a-z0-9-]+\.(?:js|css))\?v=[0-9a-f]+', maj, s)
open(page, 'w', encoding='utf8').write(s2)
print('app-v121.html à jour' if s2 != s else 'rien à changer')
