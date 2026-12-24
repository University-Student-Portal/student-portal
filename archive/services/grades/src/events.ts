export interface PortalEvent {
  type: string
  occurredAt: string
  data: Record<string, unknown>
}

export interface EventPublisher {
  publish(event: PortalEvent): Promise<void>
}

// Sends events to the Notification service over HTTP. Losing a notification
// must never make a grade fail, so errors are logged and swallowed.
export function createHttpPublisher(baseUrl: string): EventPublisher {
  const url = `${baseUrl.replace(/\/$/, '')}/events`
  return {
    async publish(event) {
      try {
        await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(event),
          signal: AbortSignal.timeout(2000),
        })
      } catch (err) {
        console.warn(`Could not deliver ${event.type} to ${url}:`, err)
      }
    },
  }
}