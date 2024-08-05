function slash(path, needCheckAscii = false) {
  const isExtendedLengthPath = /^\\\\\?\\/.test(path)

  // eslint-disable-next-line  no-control-regex
  const hasNonAscii = /[^\u0000-\u0080]+/.test(path)

  if (isExtendedLengthPath || (needCheckAscii && hasNonAscii)) return path

  return path.replace(/\\/g, '/')
}

exports = module.exports = slash

exports.slash = slash
