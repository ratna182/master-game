export interface ScaleResult {
  canvasWidth: number
  canvasHeight: number
  scale: number
  offsetX: number
  offsetY: number
  logicalWidth: number
  logicalHeight: number
  cssWidth: number
  cssHeight: number
  dpRatio: number
}

export function computeScale(
  logicalWidth: number,
  logicalHeight: number,
  windowWidth: number,
  windowHeight: number,
  maxDevicePixelRatio: number = 2,
): ScaleResult {
  const dpRatio = Math.min(window.devicePixelRatio || 1, maxDevicePixelRatio)

  const logicalAspect = logicalWidth / logicalHeight
  const windowAspect = windowWidth / windowHeight

  let scale: number
  let offsetX: number = 0
  let offsetY: number = 0
  let cssWidth: number = logicalWidth
  let cssHeight: number = logicalHeight

  if (logicalAspect > windowAspect) {
  // Letterbox vertically (letterbox top/bottom)
    scale = windowWidth / logicalWidth
    cssHeight = logicalHeight * scale
    offsetY = (windowHeight - cssHeight) / 2
  } else {
  // Letterbox horizontally (letterbox left/right)
    scale = windowHeight / logicalHeight
    cssWidth = logicalWidth * scale
    offsetX = (windowWidth - cssWidth) / 2
  }

  return {
    canvasWidth: Math.round(cssWidth),
    canvasHeight: Math.round(cssHeight),
    scale,
    offsetX: Math.round(offsetX),
    offsetY: Math.round(offsetY),
    logicalWidth,
    logicalHeight,
    cssWidth,
    cssHeight,
    dpRatio,
  }
}