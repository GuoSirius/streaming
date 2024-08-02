const merge = require('lodash/merge')
const isString = require('lodash/isString')
const isBoolean = require('lodash/isBoolean')
const isPlainObject = require('lodash/isPlainObject')

const AutoLaunch = require('auto-launch')

function autoLaunch(options) {
  if (isString(options)) options = { name: options }
  else if (isBoolean(options)) options = { isHidden: options }
  else if (!isPlainObject(options)) options = {}

  options = merge({ name: 'Minecraft', isHidden: false }, options)

  const minecraftAutoLauncher = new AutoLaunch(options)

  minecraftAutoLauncher.isEnabled().then(isEnabled => {
    if (isEnabled) return

    minecraftAutoLauncher.enable()
  })
}

exports = module.exports = autoLaunch

exports.autoLaunch = autoLaunch
