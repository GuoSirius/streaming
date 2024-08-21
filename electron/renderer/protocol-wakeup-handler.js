if (typeof electronMainBridge !== typeof void 0) electronMainBridge.handleProtocolWakeup(protocolWakeupHandler)

function protocolWakeupHandler(event, ...args) {
  if (typeof __electronLog !== typeof void 0) __electronLog.log('hasWakeuped', ...args)
}

// exports = module.exports = protocolWakeupHandler

// exports.protocolWakeupHandler = protocolWakeupHandler
