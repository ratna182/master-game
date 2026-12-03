export function enableKioskPointer(): void {
  // Block pinch-zoom, double-tap, long-press, context menu, overscroll
  // @ts-ignore: touchAction user-select
  document.body.style.touchAction = "none"
  // @ts-ignore: userSelect
  ;(document.body as any).style.WebkitTouchCallout = "none"
// @ts-ignore: MozUserSelect msUserSelect
;(document.body as any).style.MozUserSelect = "none"
;(document.body as any).style.msUserSelect = "none"

  // Prevent window resize on orientation change
  window.addEventListener("orientationchange", (e) => e.preventDefault(), { passive: false })
  window.addEventListener("resize", () => window.scrollTo(0, 0), { passive: false })

  // Block right-click context menu on all elements
  document.addEventListener("contextmenu", (e) => e.preventDefault(), { passive: false })

  // Block iOS long-press drag
  document.addEventListener("dragstart", (e) => e.preventDefault(), { passive: false })

  // Single-pointer clamp: prevent multiple simultaneous pointers from causing issues
  let activePointer: number | null = null

  document.addEventListener("pointerdown", (e) => {
    if (activePointer !== null && activePointer !== e.pointerId) {
      // Already have an active pointer, ignore this one
      e.preventDefault()
      return
    }
    activePointer = e.pointerId
  })

  document.addEventListener("pointerup", (e) => {
    if (e.pointerId === activePointer) {
      activePointer = null
    }
  })

  // Track pointer type and block mouse events when touch is active
  let touchActive = false

  document.addEventListener("touchstart", () => {
    touchActive = true
    // Also block mouse events while touch is active
    document.body.style.cursor = "none"
  })

  document.addEventListener("touchend", () => {
    touchActive = false
    document.body.style.cursor = ""
  })
}

export function disableScroll(): void {
  document.body.style.overflow = "hidden"
  document.body.style.touchAction = "pan-y"
}

export function enableScroll(): void {
  document.body.style.overflow = ""
  document.body.style.touchAction = ""
  document.body.style.touchAction = ""
}