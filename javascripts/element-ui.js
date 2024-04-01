$(function() {
  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP
  var TRIM_DATETIME_REGEXP = DSW_CONSTANT.TRIM_DATETIME_REGEXP
  var ISO8601_DATETIME_FORMAT = DSW_CONSTANT.ISO8601_DATETIME_FORMAT

  var queryString = WindowQueryString.getQueryString()

  var isDebugging = queryString.isDebugging != null && !FALSITY_REGEXP.test(queryString.isDebugging)

  Vue.config.silent = !isDebugging
  Vue.config.devtools = isDebugging
  Vue.config.performance = isDebugging
  Vue.config.productionTip = false

  Vue.prototype.$ELEMENT = { size: 'small', zIndex: 20240329 }
})
