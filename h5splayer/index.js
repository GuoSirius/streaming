$(function() {
  // TODO play
  $('#app').h5stream({
    // autoplay: true,
    pbOptions: {
      serverpb: 'true',
      begintime: '2020-06-09T10:11:28+08:00',
      endtime: '2020-06-09T10:12:36+08:00'
    },
    h5streamOptions: {
      consolelog: 'true',
      host: '127.0.0.1:8888',
      token: 'sirius-caiwu'
    }
  }, true)
})
