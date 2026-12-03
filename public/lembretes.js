self.addEventListener('notificationclick', (event) => {
  if (event.notification.data?.tipo !== 'abeia-alerta') return
  event.notification.close()
  event.waitUntil(self.clients.openWindow('/alertas'))
})
