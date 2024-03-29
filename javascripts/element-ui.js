$(function() {
  var queryString = WindowQueryString.getQueryString()

  var debug = queryString.debug != null && !FALSITY_REGEXP.test(queryString.debug)

  Vue.config.silent = !debug
  Vue.config.devtools = debug
  Vue.config.performance = debug
  Vue.config.productionTip = false

  Vue.prototype.$ELEMENT = { size: 'small', zIndex: 20240329 }
})
