"""
Exporte le contrat OpenAPI de l'API REST vers openapi.json, à la racine du dépôt.

Pourquoi ce fichier est commité : c'est le seul document qui fasse autorité sur les
routes réellement exposées. L'application mobile s'était branchée sur des routes
inventées (/api/lampadaires, /api/auth/login) parce que rien de vérifiable ne
décrivait l'API — l'écart n'a été vu que des semaines plus tard. Avec openapi.json
au dépôt, toute route ajoutée ou retirée apparaît dans le diff.

À relancer après CHAQUE changement de route ou de schéma :
    python scripts/export_openapi.py

La CI rejoue la commande et échoue si le fichier commité ne correspond plus au code.

N'a besoin d'aucun serveur : le schéma est produit par l'application FastAPI en
mémoire.
"""

import json
import os
import sys
import tempfile
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / "openapi.json"

# Importer api.main instancie un EventStore, qui crée le fichier SQLite. On le
# détourne vers un fichier temporaire pour ne pas semer une base dans le dépôt
# ni écraser une base de développement existante.
os.environ.setdefault("LUMISAFE_DB_PATH", str(Path(tempfile.gettempdir()) / "lumisafe-openapi-export.db"))

sys.path.insert(0, str(RACINE))

from api.main import app  # noqa: E402  (l'import doit suivre la mise en place ci-dessus)


def main() -> int:
    schema = app.openapi()
    rendu = json.dumps(schema, indent=2, ensure_ascii=False, sort_keys=True) + "\n"

    if SORTIE.exists() and SORTIE.read_text(encoding="utf-8") == rendu:
        print(f"[openapi] {SORTIE.name} déjà à jour ({len(schema['paths'])} routes)")
        return 0

    SORTIE.write_text(rendu, encoding="utf-8")
    print(f"[openapi] {SORTIE.name} écrit ({len(schema['paths'])} routes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
