# LumiSafe — Module PIR + LED + MQTT (couche C)

Ce module lit le capteur PIR, pilote une LED locale, et publie l'état de
détection sur le broker MQTT Mosquitto pour que le service Python (logique
métier) puisse réagir (activation caméra, alerte, etc.).

## 1. Câblage

| Composant | Pin capteur/LED | Pin Raspberry Pi |
|---|---|---|
| PIR (HC-SR501) | VCC | 5V (pin 2 ou 4) |
| PIR (HC-SR501) | GND | GND |
| PIR (HC-SR501) | OUT | GPIO27 (pin 13) |
| LED | Anode (+, patte longue) | GPIO17 (pin 11) via résistance 220Ω |
| LED | Cathode (-, patte courte) | GND |

Vérifie le mapping réel de tes GPIO avec `gpioinfo` (voir étape 3), le
numéro de `gpiochip` peut varier selon la version de l'OS.

## 2. Installation des dépendances

```bash
sudo apt update
sudo apt install -y build-essential libgpiod-dev gpiod libmosquitto-dev mosquitto mosquitto-clients
```

- `libgpiod-dev` : contrôle des GPIO (remplace wiringPi, obsolète sur Pi 5)
- `libmosquitto-dev` : client MQTT en C
- `mosquitto` : le broker local lui-même
- `mosquitto-clients` : outils `mosquitto_pub`/`mosquitto_sub` pour tester

## 3. Identifier le bon gpiochip

```bash
gpioinfo
```

Repère sur quelle ligne se trouvent GPIO17 et GPIO27 (souvent `gpiochip4`
sur Raspberry Pi OS Bookworm/Pi 5). Ajuste `GPIO_CHIP_NAME` dans
`include/config.h` si besoin.

## 4. Sécurisation du broker Mosquitto

**Ne jamais laisser le broker en accès anonyme ou en clair (port 1883)
en production.** Voici la configuration minimale sécurisée.

### 4.1 Créer les comptes utilisateurs

```bash
sudo mosquitto_passwd -c /etc/mosquitto/passwd sensor_client
sudo mosquitto_passwd /etc/mosquitto/passwd python_client
```

(il te demandera un mot de passe pour chacun — utilise des mots de passe
forts et différents, à reporter dans `config.h` côté C et dans le code
Python du collègue)

### 4.2 Générer un certificat TLS auto-signé (pour usage local)

```bash
sudo mkdir -p /etc/mosquitto/certs
cd /etc/mosquitto/certs

# Clé + certificat de l'autorité (CA)
sudo openssl req -x509 -nodes -days 3650 -newkey rsa:2048 \
  -keyout ca.key -out ca.crt -subj "/CN=LumiSafe-CA"

# Clé + certificat du serveur (broker)
sudo openssl req -nodes -newkey rsa:2048 -keyout server.key -out server.csr \
  -subj "/CN=localhost"
sudo openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key \
  -CAcreateserial -out server.crt -days 3650

sudo chmod 640 *.key
sudo chown mosquitto:mosquitto /etc/mosquitto/certs/*
```

### 4.3 Configuration Mosquitto

Crée/édite `/etc/mosquitto/conf.d/lumisafe.conf` :

```
# Pas d'accès anonyme
allow_anonymous false
password_file /etc/mosquitto/passwd

# Listener chiffré TLS uniquement
listener 8883
cafile /etc/mosquitto/certs/ca.crt
certfile /etc/mosquitto/certs/server.crt
keyfile /etc/mosquitto/certs/server.key

# Contrôle d'accès par topic
acl_file /etc/mosquitto/acl
```

### 4.4 ACL — chaque client n'accède qu'à ce dont il a besoin

Crée `/etc/mosquitto/acl` :

```
user sensor_client
topic write lumisafe/lamppost1/motion

user python_client
topic read lumisafe/lamppost1/#
topic write lumisafe/lamppost1/commands/#
```

Le client C (capteur) ne peut qu'écrire sur son propre topic de détection.
Le client Python peut lire tout ce qui concerne le lampadaire et envoyer
des commandes, mais ne peut pas usurper un autre topic.

### 4.5 Redémarrer le broker

```bash
sudo systemctl restart mosquitto
sudo systemctl status mosquitto
```

### 4.6 (Optionnel mais recommandé) Firewall

Si le broker n'a besoin d'être accessible que depuis le Pi lui-même :

```bash
sudo ufw deny 8883
sudo ufw allow from 127.0.0.1 to any port 8883
```

## 5. Configurer le projet C

Édite `include/config.h` :
- `GPIO_CHIP_NAME` selon ton `gpioinfo`
- `MQTT_USERNAME` / `MQTT_PASSWORD` avec les identifiants créés en 4.1
- `MQTT_CA_CERT` si tu as changé le chemin des certificats

## 6. Compiler

```bash
make
```

## 7. Lancer

```bash
sudo ./lumisafe_pir
```

(`sudo` nécessaire pour l'accès direct aux GPIO)

Tu devrais voir :
```
[sensor] PIR initialisé sur GPIO27 (gpiochip4)
[led] LED initialisée sur GPIO17 (gpiochip4)
[mqtt] Connecté au broker (localhost:8883)
LumiSafe - module PIR/LED démarré. Ctrl+C pour arrêter.
```

Et à chaque détection de mouvement, la LED s'allume et un message est
publié sur `lumisafe/lamppost1/motion`.

## 8. Tester la réception côté MQTT (sans Python)

Dans un autre terminal :

```bash
mosquitto_sub -h localhost -p 8883 --cafile /etc/mosquitto/certs/ca.crt \
  -u python_client -P <mot_de_passe> -t "lumisafe/lamppost1/#"
```

Tu dois voir apparaître `detected` / `clear` en fonction du mouvement.

## 9. Ce que le collègue Python doit récupérer

- Le CA cert (`ca.crt`) pour vérifier la connexion TLS
- Les identifiants `python_client` (username/password)
- Le topic à écouter : `lumisafe/lamppost1/motion`

Il n'a besoin d'aucune information sur le GPIO ou le code C.

## 10. (Optionnel) Lancer le service automatiquement au démarrage

Crée `/etc/systemd/system/lumisafe-pir.service` :

```ini
[Unit]
Description=LumiSafe PIR/LED sensor service
After=network.target mosquitto.service

[Service]
ExecStart=/home/pi/lumisafe_pir/lumisafe_pir
Restart=on-failure
User=root

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now lumisafe-pir
```

## Structure du projet

```
lumisafe_pir/
├── include/
│   ├── config.h         # Tous les paramètres centralisés
│   ├── gpio_sensor.h     # Interface capteur PIR
│   ├── led_actuator.h    # Interface LED
│   └── mqtt_client.h     # Interface MQTT
├── src/
│   ├── main.c            # Orchestration
│   ├── gpio_sensor.c      # Implémentation PIR (libgpiod)
│   ├── led_actuator.c     # Implémentation LED (libgpiod)
│   └── mqtt_client.c      # Implémentation MQTT (libmosquitto, TLS+auth)
├── Makefile
└── README.md
```

Cette séparation (interfaces en `.h`, implémentations en `.c`) permet de
remplacer facilement une couche plus tard (ex: passer d'un PIR à une
caméra avec détection de mouvement logicielle) sans toucher au reste,
dans l'esprit Clean Architecture du projet.
