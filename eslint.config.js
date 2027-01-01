import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'release', 'test-results', 'playwright-report'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      // as duas regras clássicas de hooks (as novas do React Compiler, da versão 7, ficam de fora: o app não usa o compilador)
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': [
        'warn',
        {
          allowConstantExport: true,
          // hooks e utilitários que moram junto do componente/provedor que usam (só afeta o recarregamento rápido no `npm run dev`)
          allowExportNames: ['arrumarAnexos', 'confirmar', 'perguntar', 'avisar', 'useStore', 'useAcoes', 'useSyncState', 'useToasts', 'uid', 'useEditors', 'useIsMobile', 'dayLines', 'fromJson', 'kaiDo', 'kaiLevel',
            'plural', 'newDb', 'logoSvg', 'spring', 'KAI_LEVELS', 'THEMES'],
        },
      ],
    },
  },
)
