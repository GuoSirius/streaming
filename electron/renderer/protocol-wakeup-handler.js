electronMainBridge.handleProtocolWakeup(protocolWakeupHandler)

function protocolWakeupHandler(event, ...args) {
  if (__electronLog) __electronLog.log('hasWakeuped' ,event, ...args)
}

exports = module.exports = protocolWakeupHandler

exports.protocolWakeupHandler = protocolWakeupHandler
