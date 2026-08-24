# LumiSafe

Systeme de surveillance domestique sur Raspberry Pi. Trois couches communiquent par MQTT :
un module capteur en C, un service metier en Python, et une application mobile.

## Architecture

| Composant | Langage | Role |
|---|---|---|
| `Lumisafe_pir/` | C | Lit le capteur PIR, pilote la LED locale, publie l'etat de detection sur MQTT |
| `lumisafe_python/` | Python | Logique metier : reception MQTT, camera, detection de vandalisme, stockage des evenements, API |
| `lumisafe/app/` | Ionic + Vue + Capacitor | Application mobile et web |

Chacun de ces trois dossiers porte son propre README, avec le detail du cablage, de
l'installation et de la configuration.

## Detail des couches

**`Lumisafe_pir/`** (`src/`) : `main.c`, `gpio_sensor.c`, `led_actuator.c`, `mqtt_client.c`.
Build par `Makefile`. Son README documente le cablage PIR HC-SR501 / LED et le mapping GPIO.

**`lumisafe_python/`** (`lumisafe/`) : `mqtt_client.py`, `motion_handler.py`,
`camera_controller.py`, `vandalism_handler.py`, `event_store.py`, `config.py`.
Expose une API (`api/`, contrat dans `openapi.json`). Dependances dans `requirements.txt`,
contrat des capteurs dans `CONTRACT_CAPTEURS.md`.

**`lumisafe/app/`** : projet Ionic (`ionic.config.json`) et Capacitor
(`capacitor.config.ts`), build Vite, TypeScript.

## Documentation

`docs/` contient le runbook de mise en service du Pi, les notes de passation et les blocages
rencontres. `revue/` contient les revues de code.

## Demarrage

Chaque couche s'installe separement. Commencer par `Lumisafe_pir/README.md` (materiel et
cablage), puis `lumisafe_python/README.md` (broker MQTT et service), puis l'application.
