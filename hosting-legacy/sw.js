// Substitui o service worker antigo e deixa as próximas navegações
// receberem o redirecionamento do Firebase Hosting.
self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})
