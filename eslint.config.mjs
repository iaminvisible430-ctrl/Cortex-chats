import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'APK/**/*', 'android_framework/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
