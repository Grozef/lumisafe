#ifndef MQTT_CLIENT_H
#define MQTT_CLIENT_H

#include <stdbool.h>

/* Initialise la connexion MQTT (TLS + auth). Retourne 0 si OK, -1 sinon. */
int mqtt_init(void);

/* Publie l'état du mouvement sur le topic dédié.
   payload = "detected" ou "clear" */
void mqtt_publish_motion(bool detected);

/* Fait avancer la boucle réseau MQTT (à appeler régulièrement). */
void mqtt_loop(void);

/* Ferme proprement la connexion. */
void mqtt_cleanup(void);

#endif
