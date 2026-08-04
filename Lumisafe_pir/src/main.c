#include <stdio.h>
#include <stdbool.h>
#include <signal.h>
#include <unistd.h>

#include "gpio_sensor.h"
#include "led_actuator.h"
#include "mqtt_client.h"
#include "config.h"

static volatile sig_atomic_t running = 1;

static void handle_sigint(int sig) {
    (void)sig;
    running = 0;
}

int main(void) {
    signal(SIGINT, handle_sigint);
    signal(SIGTERM, handle_sigint);

    if (sensor_init() != 0) {
        fprintf(stderr, "Échec init capteur PIR, arrêt.\n");
        return 1;
    }

    if (led_init() != 0) {
        fprintf(stderr, "Échec init LED, arrêt.\n");
        sensor_cleanup();
        return 1;
    }

    if (mqtt_init() != 0) {
        fprintf(stderr, "Échec init MQTT, arrêt.\n");
        led_cleanup();
        sensor_cleanup();
        return 1;
    }

    bool last_state = false;
    printf("LumiSafe - module PIR/LED démarré. Ctrl+C pour arrêter.\n");

    while (running) {
        bool motion = sensor_read();

        /* On ne publie/change que sur un changement d'état, pas à chaque boucle */
        if (motion != last_state) {
            led_set(motion);
            mqtt_publish_motion(motion);
            last_state = motion;
        }

        mqtt_loop();
        usleep(POLL_INTERVAL_US);
    }

    printf("\nArrêt en cours, nettoyage...\n");
    led_set(false);
    mqtt_cleanup();
    led_cleanup();
    sensor_cleanup();

    return 0;
}
