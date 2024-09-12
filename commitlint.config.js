/* eslint-env node */

module.exports = {
  // path: '@commitlint/prompt',
  // path: 'cz-conventional-changelog',
  // path: './node_modules/cz-customizable', // 配对 commitlint-config-cz
  path: './node_modules/cz-conventional-changelog', // 与 cz 二选一

  extends: [
    // 'cz', // 配对 commitlint-config-cz
    '@commitlint/config-conventional', // 与 cz 二选一
  ],

  // Add your own rules. See http://marionebl.github.io/commitlint
  rules: {}
}
