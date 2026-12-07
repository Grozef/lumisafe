<script setup lang="ts">
import { computed } from 'vue'
import { IonBadge } from '@ionic/vue'
import type { EtatLampe } from '@/domain/entities/Lampadaire'

const props = defineProps<{ etat: EtatLampe }>()

const couleur = computed(() => (props.etat === 'allume' ? 'warning' : 'medium'))
const libelle = computed(() => (props.etat === 'allume' ? 'Allumé' : 'Éteint'))
</script>

<template>
  <IonBadge :color="couleur">
    {{ libelle }}
  </IonBadge>
</template>
