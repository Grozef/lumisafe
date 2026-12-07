import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'

// Règles Vue « strongly-recommended » (V-T4 de la grille) + TypeScript, comme la-veritable-tatasasa.
export default defineConfigWithVueTs(
  { name: 'app/fichiers', files: ['**/*.{ts,mts,vue}'] },
  globalIgnores(['dist/**', 'dist-*/**', 'coverage/**']),
  pluginVue.configs['flat/strongly-recommended'],
  vueTsConfigs.recommended,
  {
    name: 'app/regles',
    rules: {
      // slot="start|end|fixed" des enfants Ionic = slots de web components, pas des slots Vue
      'vue/no-deprecated-slot-attribute': ['error', { ignoreParents: ['/^Ion/', '/^ion-/'] }],
      // paramètres préfixés _ : imposés par l'interface implémentée, volontairement inutilisés
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
)
