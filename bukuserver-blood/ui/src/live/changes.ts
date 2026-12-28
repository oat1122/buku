const RETRY_MS = 2000

/**
 * Calls `onChange` when the page opens or comes back into view, and whenever any program changed the database.
 * While the stream is down it is called on every attempt to reconnect, so the page stays current without it.
 */
export function watchChanges(onChange: () => void): () => void {
  let source: EventSource | undefined
  let retry: ReturnType<typeof setTimeout> | undefined

  function connect() {
    disconnect()
    // Browsers allow six connections per server over HTTP/1.1, so pages out of sight must not hold one.
    if (document.visibilityState === 'hidden') return
    source = new EventSource('../app/changes')
    source.addEventListener('changed', onChange)
    source.addEventListener('error', () => {
      disconnect()
      onChange()
      retry = setTimeout(connect, RETRY_MS)
    })
  }

  function disconnect() {
    clearTimeout(retry)
    source?.close()
  }

  document.addEventListener('visibilitychange', connect)
  connect()
  return () => {
    document.removeEventListener('visibilitychange', connect)
    disconnect()
  }
}
