const { Router } = require('express')

const router = Router()

const ref = require('ref-napi')

router.get('/a', (request, response, next) => {
  response.json({
    x: ref.NULL,
    y: ref.NULL_POINTER,
    z: ref.isNull(ref.NULL),
    m: ref.NULL_POINTER.hexAddress(),
    get: ref.get(ref.alloc(ref.types.int)),
    getType: ref.getType(ref.alloc(ref.types.int)),
    // readPointer: ref.readPointer(ref.alloc('int *', ref.alloc('int', 100).hexAddress()), 0, 8),
  })
})

router.get('/b', (request, response, next) => {
  response.json({
    x: ref.coerceType('int'),
    y: ref.types,
    z: ref.coerceType(ref.NULL_POINTER.type),
    int: ref.coerceType('int'),
    pInt: ref.coerceType('int *'),
    ppInt: ref.coerceType('int **'),
    rInt: ref.types.int,
    rpInt: ref.refType(ref.types.int),
    rppInt: ref.refType(ref.refType(ref.types.int)),
    types: ref.types,
    endianness: ref.endianness,
  })
})

exports = module.exports = router
