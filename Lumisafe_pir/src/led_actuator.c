#include <gpiod.h>
#include <stdio.h>
#include "led_actuator.h"
#include "config.h"

static struct gpiod_chip *chip = NULL;
static struct gpiod_line *led_line = NULL;

int led_init(void) {
    chip = gpiod_chip_open_by_name(GPIO_CHIP_NAME);
    if (!chip) {
        perror("[led] Erreur ouverture chip GPIO");
        return -1;
    }

    led_line = gpiod_chip_get_line(chip, LED_PIN);
    if (!led_line) {
        fprintf(stderr, "[led] Impossible de récupérer la ligne GPIO%d\n", LED_PIN);
        gpiod_chip_close(chip);
        return -1;
    }

    if (gpiod_line_request_output(led_line, "lumisafe-led", 0) < 0) {
        perror("[led] Erreur requête ligne en sortie");
        gpiod_chip_close(chip);
        return -1;
    }

    printf("[led] LED initialisée sur GPIO%d (%s)\n", LED_PIN, GPIO_CHIP_NAME);
    return 0;
}

void led_set(bool on) {
    gpiod_line_set_value(led_line, on ? 1 : 0);
}

void led_cleanup(void) {
    if (led_line) {
        gpiod_line_set_value(led_line, 0); /* on s'assure d'éteindre en sortant */
        gpiod_line_release(led_line);
    }
    if (chip) gpiod_chip_close(chip);
}
