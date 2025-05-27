$(function() {
  var parse = Vendors.Qs.parse
  var nanoid = Vendors.nanoid
  var lodash = Vendors.lodash
  var dayjs = Vendors.dayjs

  var erdUltraFast = ElementResizeObserver.erdUltraFast

  var IE_NAME = DSW_CONSTANT.IE_NAME
  var NONE_REGEXP = DSW_CONSTANT.NONE_REGEXP
  var TRUTH_REGEXP = DSW_CONSTANT.TRUTH_REGEXP
  var FALSITY_REGEXP = DSW_CONSTANT.FALSITY_REGEXP

  var getFilePath = DSW_CONSTANT.getFilePath
  var forceSecureLink = DSW_CONSTANT.forceSecureLink

  // 私有常量定义 start
  // 私有常量定义 end

  var queryString = WindowQueryString.getQueryString()

  let scene = null
  let camera = null
  let renderer = null

  let gui = null
  let controls = null
  let axesHelper = null
  let gridHelper = null
  let cameraHelper = null

  let globalOptions = null

  let globalModelUrl = ''
  let globalModelName = ''
  let globalModelSuffix = ''

  let vueInstance = null
  let targetElement = null

  function initializeSceneRenderer(options) {
    if (scene || camera || renderer) return

    if (lodash.isString(options)) options = { modelUrl: options }
    else if (!lodash.isPlainObject(options)) options = {}

    const { modelUrl, modelName, modelSuffix, appInstance } = options

    globalOptions = options

    globalModelUrl = modelUrl
    globalModelName = modelName
    globalModelSuffix = modelSuffix

    vueInstance = appInstance
    targetElement = lodash.get(appInstance, '$refs.app')

    if (!lodash.isElement(targetElement)) targetElement = document.querySelector('#app') || document.body

    const width = targetElement.clientWidth
    const height = targetElement.clientHeight
    const aspectRatio = width / height

    scene = new THREE.Scene()
    camera = new THREE.PerspectiveCamera(75, aspectRatio, 0.1, 1000)  // fov 推荐：30-60度之间

    camera.position.set(0, 0, 10)
    camera.lookAt(0, 0, 0)

    renderer = new THREE.WebGLRenderer({
      precision: 'highp',
      alpha: true,
      antialias: true,
      premultipliedAlpha: true
    })

    renderer.shadowMap.enabled = true

    renderer.setSize(width, height)
    renderer.setAnimationLoop(animate)

    targetElement.appendChild(renderer.domElement)

    listenElementResize()

    laodModel()
  }

  function animate(deltaTime) {
    if (controls) controls.update(deltaTime)

    // TODO
    // console.log(deltaTime)

    renderer.render(scene, camera)
  }

  function listenElementResize() {
    erdUltraFast.listenTo(targetElement, function() {
      if (!camera || !renderer) return

      const width = targetElement.clientWidth
      const height = targetElement.clientHeight
      const aspectRatio = width / height

      camera.aspect = aspectRatio
      camera.updateProjectionMatrix()

      renderer.setSize(width, height)

      // 通知控制器调整
      if (controls && lodash.isFunction(controls.handleResize)) controls.handleResize()
    })
  }

  function laodModel() {
    initializeGUI()
    initializeAxesHelper()
    initializeGridHelper()
    initializeCameraHelper()

    initializeLight()
    initializeOrbitControls()

    dumpSceneObject(scene)
  }

  function initializeLight() {
    if (!scene) return

    // 基础环境光
    const ambient = new THREE.AmbientLight(0x404040, 0.5)

    // 主平行光（模拟太阳）
    const mainLight = new THREE.DirectionalLight(0xffffff, 0.8)
    mainLight.position.set(10, 10, 10)
    mainLight.castShadow = true

    // 补充半球光
    const skyLight = new THREE.HemisphereLight(0x00ffdd, 0x0055aa, 0.3)

    // 局部点光源（台灯）
    const lampLight = new THREE.PointLight(0xffdd77, 1, 10)
    // lampLight.position.set(-3, 2, 0)

    const lightLists = [ambient, mainLight, skyLight, lampLight]

    lightLists.forEach(light => scene.add(light))
  }

  function initializeOrbitControls() {
    if (controls || !camera || !renderer) return

    const { OrbitControls } = THREE_ADDON_PLUGIN

    controls = new OrbitControls(camera, renderer.domElement)

    controls.target.set(0, 0, 0)

    controls.enableDamping = true  // 启用阻尼效果（平滑运动）
    controls.dampingFactor = 0.05  // 阻尼系数

    controls.enablePan = true     // 使能平移
    controls.enableZoom = true    // 使能缩放
    controls.enableRotate = true  // 使能旋转

    // controls.rotateAxis = 'Y'         // 只允许绕Y轴旋转
    // controls.autoRotate = true        // 使能自动旋转autoRotate
    // controls.autoRotateSpeed = 2.0    // 使能自动旋转autoRotate

    controls.panSpeed = 0.8        // 平移速度
    controls.zoomSpeed = 1.2       // 缩放速度
    controls.rotateSpeed = 0.5     // 旋转速度

    // 限制缩放范围
    controls.minDistance = 5          // 最小缩放距离
    controls.maxDistance = 50         // 最大缩放距离

    // 限制垂直旋转角度（弧度）
    // controls.minPolarAngle = 0        // 0 弧度 = 顶部
    // controls.maxPolarAngle = Math.PI  // π 弧度 = 底部

    controls.addEventListener('change', () => {
        // console.log('相机参数变化，可在此更新场景')
    })
  }

  function initializeGUI() {
    if (gui) return

    const { LilGUI } = THREE_ADDON_PLUGIN
    const { GUI } = LilGUI

    const settings = {
      minArea: 20,
      maxVisibleDot: -0.2
    }

    gui = new GUI({width: 300})

    gui.add(settings, 'minArea', 0, 50).onChange(console.log)
    gui.add(settings, 'maxVisibleDot', -1, 1, 0.01).onChange(console.log)

    const folder = gui.addFolder('场景控制')

    folder.add(settings, 'minArea', 0, 50).onChange(console.log)
  }

  function initializeAxesHelper() {
    if (axesHelper || !scene) return

    axesHelper = new THREE.AxesHelper(1000)

    axesHelper.material.depthTest = false
    axesHelper.renderOrder = 1000

    scene.add(axesHelper)
  }

  function initializeGridHelper() {
    if (gridHelper || !scene) return

    gridHelper = new THREE.GridHelper(10000, 10000)

    gridHelper.rotation.x = -Math.PI / 2
    gridHelper.material.depthTest = false
    gridHelper.renderOrder = 999

    scene.add(gridHelper)
  }

  function initializeCameraHelper() {
    if (cameraHelper || !scene || !camera) return

    cameraHelper = new THREE.CameraHelper(camera)

    scene.add(cameraHelper)
  }

  // 对外方法 start
  window.initializeSceneRenderer = initializeSceneRenderer
  // 对外方法 end
})
