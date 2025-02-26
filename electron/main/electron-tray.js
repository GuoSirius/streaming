const path = require('node:path')

const { app, Menu, Tray, nativeImage, BrowserWindow } = require('electron')

const fsExtra = require('fs-extra')

const merge = require('lodash/merge')
const castArray = require('lodash/castArray')
const isEmpty = require('lodash/isEmpty')
const isArray = require('lodash/isArray')
const isString = require('lodash/isString')
const isPlainObject = require('lodash/isPlainObject')

require('./electron-main-process')

const electronLog = require('../preload/electron-log')
const { IS_LINUX, IS_WINDOWS } = require('../preload/platform-architecture')

let tray = null

function createTray(options) {
  if (tray) return tray

  if (isString(options)) options = { dirname: options }
  else if (isArray(options)) options = { menuTemplate: options }
  else if (!isPlainObject(options)) options = {}

  options = merge({
    title: app.name,
    toolTip: app.name,
    dirname: __dirname,
  }, options)

  const { title, toolTip, dirname, menuTemplate } = options

  const _title = title && isString(title) ? title : app.name || '主应用'
  const _toolTip = toolTip && isString(toolTip) ? toolTip : app.name || '主应用'

  const _dirname = dirname && isString(dirname) ? dirname : __dirname

  let filename = 'resources/tray/'

  if (IS_WINDOWS) filename += 'icon.ico'
  else if (IS_LINUX) filename += '64x64.png'
  else filename += '16x16Template.png'

  filename = path.resolve(path.join(_dirname, filename))

  let isValidFilename = fsExtra.existsSync(filename)

  if (isValidFilename) {
    const stats = fsExtra.statSync(filename)

    isValidFilename = stats.isFile()
  }

  if (!isValidFilename) {
    electronLog.error(`指定图标 ${filename} 不存在！！！`)

    // app.exit()
    app.quit()

    return null
  }

  const trayIcon = nativeImage.createFromPath(filename)

  let _menuTemplate = castArray(menuTemplate)

  _menuTemplate = _menuTemplate.filter(item => {
    return isPlainObject(item) && !isEmpty(item) && ((item.type && isString(item.type)) || isString(item.label) || isString(item.role))
  })

  _menuTemplate = _menuTemplate.concat([
    { label: '关于', role: 'about' },,
    {
      type: 'normal',
      label: '重启服务',
      toolTip: '重启应用',
      // sublabel: '重启应用',
      visible: true,
      enabled: true,
      checked: true,
      // role: 'quit', // https://www.electronjs.org/docs/latest/api/menu-item#new-menuitemoptions
      // icon: '',
      // https://www.electronjs.org/docs/latest/api/menu-item#roles
      click(menuItem, window, event) {
        app.relaunch({ args: process.argv.slice(1).concat(['--relaunch']) })
        app.exit(0)
      }
    },
    {
      type: 'normal',
      label: '退出服务',
      toolTip: '退出应用',
      // sublabel: '关闭应用',
      role: 'quit' // https://www.electronjs.org/docs/latest/api/menu-item#new-menuitemoptions
    }
  ])

  const contextMenu = Menu.buildFromTemplate(_menuTemplate)

  tray = new Tray(trayIcon)

  // Make a change to the context menu
  // Call this again for Linux because we modified the context menu
  tray.setContextMenu(contextMenu)

  tray.setTitle(_title)
  tray.setToolTip(_toolTip)

  return tray
}

function initializeTray(options) {
  return app.whenReady().then(() => {
    const tray = createTray(options)

    if (!tray) return Promise.reject(new Error('创建 Tray 失败!!!'))

    return tray
  })
}

exports = module.exports = initializeTray

exports.initializeTray = initializeTray

exports.createTray = createTray
