export function longPressHandlers(onLongPress, ms = 520) {
  let timer = 0
  let startX = 0
  let startY = 0

  function clear() {
    if (timer) window.clearTimeout(timer)
    timer = 0
  }

  return {
    onPointerDown(event) {
      if (event.pointerType === 'mouse') return
      startX = event.clientX
      startY = event.clientY
      clear()
      timer = window.setTimeout(() => {
        timer = 0
        onLongPress(event)
      }, ms)
    },
    onPointerMove(event) {
      if (!timer) return
      const dx = event.clientX - startX
      const dy = event.clientY - startY
      if (dx * dx + dy * dy > 100) clear()
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onPointerLeave: clear,
  }
}
