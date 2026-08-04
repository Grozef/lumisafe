#ifndef CONFIG_H
#define CONFIG_H

/* ---------- GPIO ---------- */
/* Vérifie avec "gpioinfo" quel gpiochip correspond à tes pins sur ton Pi 5
   (souvent gpiochip4 sur Raspberry Pi OS Bookworm) */
#define GPIO_CHIP_NAME   "gpiochip4"

#define PIR_PIN          27   /* GPIO27 : sortie OUT du capteur PIR */
#define LED_PIN          17   /* GPIO17 : anode LED (via résistance) */

#define POLL_INTERVAL_US 200000  /* 200 ms entre deux lectures du PIR */

/* ---------- MQTT ---------- */
#define MQTT_HOST        "localhost"
#define MQTT_PORT        8883          /* port TLS, PAS 1883 en clair */
#define MQTT_CLIENT_ID   "lumisafe-sensor-c"
#define MQTT_USERNAME    "sensor_client"
#define MQTT_PASSWORD    "CHANGE_ME_MOT_DE_PASSE_FORT"

#define MQTT_CA_CERT     "/etc/mosquitto/certs/ca.crt"

#define LAMPPOST_ID      "lamppost1"
#define TOPIC_MOTION     "lumisafe/" LAMPPOST_ID "/motion"

#endif
