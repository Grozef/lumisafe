#include <mosquitto.h>
#include <stdio.h>
#include <string.h>
#include "mqtt_client.h"
#include "config.h"

static struct mosquitto *mosq = NULL;

static void on_connect(struct mosquitto *m, void *userdata, int rc) {
    (void)m; (void)userdata;
    if (rc == 0) {
        printf("[mqtt] Connecté au broker (%s:%d)\n", MQTT_HOST, MQTT_PORT);
    } else {
        fprintf(stderr, "[mqtt] Échec de connexion, code=%d\n", rc);
    }
}

static void on_disconnect(struct mosquitto *m, void *userdata, int rc) {
    (void)m; (void)userdata;
    printf("[mqtt] Déconnecté (code=%d)\n", rc);
}

int mqtt_init(void) {
    mosquitto_lib_init();

    mosq = mosquitto_new(MQTT_CLIENT_ID, true, NULL);
    if (!mosq) {
        fprintf(stderr, "[mqtt] Impossible de créer le client\n");
        return -1;
    }

    mosquitto_connect_callback_set(mosq, on_connect);
    mosquitto_disconnect_callback_set(mosq, on_disconnect);

    /* Authentification (obligatoire : allow_anonymous doit être false côté broker) */
    if (mosquitto_username_pw_set(mosq, MQTT_USERNAME, MQTT_PASSWORD) != MOSQ_ERR_SUCCESS) {
        fprintf(stderr, "[mqtt] Erreur configuration identifiants\n");
        return -1;
    }

    /* TLS : chiffrement du trafic vers le broker */
    if (mosquitto_tls_set(mosq, MQTT_CA_CERT, NULL, NULL, NULL, NULL) != MOSQ_ERR_SUCCESS) {
        fprintf(stderr, "[mqtt] Erreur configuration TLS (vérifie le chemin du CA cert)\n");
        return -1;
    }

    if (mosquitto_connect(mosq, MQTT_HOST, MQTT_PORT, 60) != MOSQ_ERR_SUCCESS) {
        fprintf(stderr, "[mqtt] Échec connexion initiale au broker\n");
        return -1;
    }

    return 0;
}

void mqtt_publish_motion(bool detected) {
    const char *payload = detected ? "detected" : "clear";
    int rc = mosquitto_publish(mosq, NULL, TOPIC_MOTION,
                                (int)strlen(payload), payload, 1, false);
    if (rc != MOSQ_ERR_SUCCESS) {
        fprintf(stderr, "[mqtt] Échec publication sur %s\n", TOPIC_MOTION);
    } else {
        printf("[mqtt] Publié sur %s : %s\n", TOPIC_MOTION, payload);
    }
}

void mqtt_loop(void) {
    mosquitto_loop(mosq, 0, 1);
}

void mqtt_cleanup(void) {
    if (mosq) {
        mosquitto_disconnect(mosq);
        mosquitto_destroy(mosq);
    }
    mosquitto_lib_cleanup();
}
