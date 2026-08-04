#ifndef GPIO_SENSOR_H
#define GPIO_SENSOR_H

#include <stdbool.h>

/* Initialise la ligne GPIO du capteur PIR en entrée.
   Retourne 0 si OK, -1 en cas d'erreur. */
int sensor_init(void);

/* Retourne true si mouvement détecté, false sinon. */
bool sensor_read(void);

/* Libère proprement la ligne GPIO. */
void sensor_cleanup(void);

#endif
