$(function() {
  var stringify = Vendors.Qs.stringify
  var parse = Vendors.Qs.parse
  var stringify = Vendors.Qs.stringify
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var LAST_DIGIT_REGEXP = /[1-9]+$/

  var queryString = WindowQueryString.getQueryString()

  var otherQueryString = lodash.omit(queryString, ['playerUrl', 'channelId', 'token', 'layout'])

  var playerUrl = queryString.playerUrl // || 'zlm-wvp.html'
  var channelId = queryString.channelId || '' // || '34020000001320000001'
  var token = queryString.token || '' // || '39ff--33'
  var layout = queryString.layout || '3×3'

  if (playerUrl) {
    if (~playerUrl.indexOf('zlm-wvp.html')) {
      channelId = channelId || '34020000001320000001'
    } else if (~playerUrl.indexOf('h5stream.html')) {
      token = token || '39ff--33'
    }
  } else if (channelId) playerUrl = 'zlm-wvp.html'
  else if (token) playerUrl = 'h5stream.html'
  else {
    playerUrl = 'zlm-wvp.html'
    channelId = '34020000001320000001'
  }

  layout = layout.replace(/\*+/g, '×').replace(/\s+/g, '')
  layout = /^\d+(?:×|\+)\d+$/.test(layout) ? layout : (/^\d+$/.test(layout) ? layout + '×' + layout : '3×3')

  var startSerialNumber = null

  if (channelId) startSerialNumber = channelId.match(LAST_DIGIT_REGEXP)
  else if (token) startSerialNumber = token.match(LAST_DIGIT_REGEXP)

  if (startSerialNumber) startSerialNumber = +startSerialNumber[0]

  var STREAM_ITEM_SELECTOR = 'stream-item'
  var STREAM_LAYOUT_IMAGE_SELECTOR = 'img.stream-layout-image'

  var $app = $('#app')
  var $streamBox = $('#streamBox')
  var $streamLayout = $('#streamLayout')
  var $streamLayoutImage = $('#streamLayout > ' + STREAM_LAYOUT_IMAGE_SELECTOR)

  var appDom = $app.get(0)

  initialize()

  function initialize() {
    createStreamBox()

    erdUltraFast.listenTo(appDom, function() {
      resizeStreamBox()
    })

    $streamLayout.on('click', STREAM_LAYOUT_IMAGE_SELECTOR, function(e) {
      var $this = $(this)

      layout = $this.data('layout')

      createStreamBox()
    })
  }

  function createStreamBox() {
    $streamBox.children('.' + STREAM_ITEM_SELECTOR).remove()
    $streamBox.empty()

    $streamLayout
      .children(STREAM_LAYOUT_IMAGE_SELECTOR)
      .removeClass('stream-layout-image-active')
      .filter('[data-layout="' + layout + '"]')
      .addClass('stream-layout-image-active')

    var rowColumn = getRowColumn()

    var rowCount = rowColumn.rowCount
    var columnCount = rowColumn.columnCount

    var row = 0
    var column = 0
    var index = 0
    var length = 0
    var serialNumber = 0
    var $streamItem = null
    var $streamIframe = null

    var parameter = {}
    var realPlayerUrl = playerUrl

    if (~layout.indexOf('×')) {
      for (row = 0; row < rowCount; row++) {
        for (column = 0; column < columnCount; column++) {
          index = row * columnCount + column

          if (startSerialNumber != null) {
            serialNumber = String(startSerialNumber + index)
            length = serialNumber.length

            if (~playerUrl.indexOf('zlm-wvp.html')) {
              parameter = lodash.merge({}, otherQueryString, { channelId: channelId.slice(0, 0 - length) + serialNumber })

              realPlayerUrl = WindowQueryString.getLinkUrl(playerUrl, parameter)
            } else if (~playerUrl.indexOf('h5stream.html')) {
              parameter = lodash.merge({}, otherQueryString, { token: token.slice(0, 0 - length) + serialNumber })

              realPlayerUrl = WindowQueryString.getLinkUrl(playerUrl, parameter)
            }
          }

          $streamItem = $('<div></div>')
            .addClass(STREAM_ITEM_SELECTOR)
            .data('row', row)
            .data('column', column)

          $streamIframe = $('<iframe></iframe>')
            .addClass('stream-iframe')
            .attr('width', '100%')
            .attr('height', '100%')
            .attr('scrolling', 'no')
            .attr('frameborder', '0')
            .attr('allowpaymentrequest', 'true')
            .attr('allowfullscreen', 'true')
            .attr('mozallowfullscreen', 'true')
            .attr('webkitallowfullscreen', 'true')
            .attr('src', realPlayerUrl)

          $streamItem.append($streamIframe)
          $streamBox.append($streamItem)

          if (index === 0) initializePostmate($streamIframe, realPlayerUrl)
        }
      }
    }

    resizeStreamBox()
  }

  function resizeStreamBox() {
    var appWidth = $app.width()
    var appHeight = $app.height()

    var rowColumn = getRowColumn()

    var rowCount = rowColumn.rowCount
    var columnCount = rowColumn.columnCount

    var itemWidth = appWidth / columnCount - 2
    var itemHeight = appHeight / rowCount - 2

    $streamBox
      .children('.' + STREAM_ITEM_SELECTOR)
      .width(itemWidth)
      .height(itemHeight)
  }

  function getRowColumn() {
    var layoutLists = layout.split(/(?:×|\+)/)

    var rowCount = +layoutLists[0] || 3
    var columnCount = +layoutLists[1] || rowCount

    return { rowCount: rowCount, columnCount: columnCount }
  }
})
