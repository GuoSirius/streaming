/* minified: 1727683863976 */
function slash(s,o=!1){const t=/^\\\\\?\\/.test(s),u=/[^\u0000-\u0080]+/.test(s);return t||o&&u?s:s.replace(/\\/g,"/")}exports=module.exports=slash,exports.slash=slash;