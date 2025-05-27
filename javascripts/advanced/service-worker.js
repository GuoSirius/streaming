// navigator.serviceWorker.register('service-worker.js', { scope: '/' })

self.addEventListener('install', function(event) {
  console.log('install')

  // 这里可以做一些缓存的操作
  // event.waitUntil()
})

self.addEventListener('activate', function(event) {
  console.log('activate')

  // 这里可以做一些缓存的操作
  // event.waitUntil()
})

self.addEventListener('fetch', function(event) {
  console.log('fetch')
})
