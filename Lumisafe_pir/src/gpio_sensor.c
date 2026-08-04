#include <gpiod.h>
#include <stdio.h>
#include "gpio_sensor.h"
#include "config.h"

static struct gpiod_chip *chip = NULL;
static struct gpiod_line *pir_line = NULL;

int sensor_init(void) {
    chip = gpiod_chip_open_by_name(GPIO_CHIP_NAME);
    if (!chip) {
        perror("[sensor] Erreur ouverture chip GPIO");
        return -1;
    }

    pir_line = gpiod_chip_get_line(chip, PIR_PIN);
    if (!pir_line) {
        fprintf(stderr, "[sensor] Impossible de récupérer la ligne GPIO%d\n", PIR_PIN);
        gpiod_chip_close(chip);
        return -1;
    }

    if (gpiod_line_request_input(pir_line, "lumisafe-pir") < 0) {
        perror("[sensor] Erreur requête ligne en entrée");
        gpiod_chip_close(chip);
        return -1;
    }

    printf("[sensor] PIR initialisé sur GPIO%d (%s)\n", PIR_PIN, GPIO_CHIP_NAME);
    return 0;
}

bool sensor_read(void) {
    int val = gpiod_line_get_value(pir_line);
    if (val < 0) {
        perror("[sensor] Erreur lecture ligne");
        return false;
    }
    return val == 1;
}

void sensor_cleanup(void) {
    if (pir_line) gpiod_line_release(pir_line);
    if (chip) gpiod_chip_close(chip);
}
