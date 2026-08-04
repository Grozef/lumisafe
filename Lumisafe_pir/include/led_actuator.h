#ifndef LED_ACTUATOR_H
#define LED_ACTUATOR_H

#include <stdbool.h>

/* Initialise la ligne GPIO de la LED en sortie.
   Retourne 0 si OK, -1 en cas d'erreur. */
int led_init(void);

/* Allume (true) ou éteint (false) la LED. */
void led_set(bool on);

/* Libère proprement la ligne GPIO. */
void led_cleanup(void);

#endif
