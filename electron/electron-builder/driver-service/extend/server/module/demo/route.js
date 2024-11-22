const { Router } = require('express')

const router = Router()

const ref = require('ref-napi')
const ArrayType = require('ref-array-di')(ref)


router.get('/a', (request, response, next) => {
  response.json({
    null: ref.NULL,
    nullPointer: ref.NULL_POINTER,
    nullIsNull: ref.isNull(ref.NULL),
    nullPointerAddress: ref.NULL_POINTER.address(),
    nullPointerHexAddress: ref.NULL_POINTER.hexAddress(),
    get: ref.get(ref.alloc(ref.types.int)),
    getType: ref.getType(ref.alloc(ref.types.int)),
    // readPointer: ref.readPointer(ref.alloc('int *', ref.alloc('int', 100).hexAddress()), 0, 8),
  })
})

router.get('/b', (request, response, next) => {
  const charBuffer = ref.alloc('char')
  const charStarBuffer = ref.alloc('char *')

  ref.set(charStarBuffer, 0, charBuffer)

  const CharArray = ArrayType('char')
  const charArray = new CharArray(100)
  const charArrayRef = charArray.ref()
  const charArrayType = ref.getType(charArray)
  const charArrayRefType = ref.getType(charArrayRef)

  console.log('ArrayType===', ArrayType)
  console.log('CharArray===', CharArray)
  console.log('charArray===', charArray)
  console.log('charArrayRef===', charArrayRef)
  console.log('charArrayType===', charArrayType)
  console.log('charArrayType===', charArray.type)
  console.log('charArrayRefType===', charArrayRefType)

  response.json({
    ArrayType,
    CharArray,
    charArray,
    charArrayRef,
    charArrayType,
    charArrayRefType,
    nullPointer: ref.coerceType(ref.NULL_POINTER.type),
    charPointer: ref.coerceType('char *'),
    cString: ref.coerceType('CString'),
    string: ref.coerceType('string'),
    pointer: ref.coerceType('pointer'),
    int: ref.coerceType('int'),
    pInt: ref.coerceType('int *'),
    ppInt: ref.coerceType('int **'),
    rInt: ref.types.int,
    rpInt: ref.refType(ref.types.int),
    rppInt: ref.refType(ref.refType(ref.types.int)),
    types: ref.types,
    sizeof: ref.sizeof,
    endianness: ref.endianness,
    charBufferAddress: charBuffer.hexAddress(),
    charBuffer,
    charStarBuffer,
    charStar: ref.alloc('char *'),
    charStarType: ref.getType(ref.alloc('char *')),
    charStarAlloc: ref.alloc('char *', charBuffer),
    alloc_CString: ref.alloc('CString'),
    alloc_CStringType: ref.getType(ref.alloc('CString')),
    allocCString: ref.allocCString(''),
    allocCStringType: ref.getType(ref.allocCString('')),
    // charStarValue: ref.writePointer(charStarBuffer, 0, charBuffer),
    refChar: ref.ref(charBuffer),
    blob: new Blob([123]),
  })
})

exports = module.exports = router
