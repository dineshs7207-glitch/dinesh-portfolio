let boxes: number[][] = [];
let asked = 0;

/** Whether a label of this half width has room at this spot: not over the edge, not under a panel, a bar or Ziva in her corner. */
export function roomy(canvas: HTMLElement, x: number, y: number, half: number) {
  const now = performance.now();
  if (now - asked > 700) {
    asked = now;
    const from = canvas.getBoundingClientRect();
    boxes = [...document.querySelectorAll('.metro > :not(canvas, .signs), body header, .ziva')].map((pane) => pane.getBoundingClientRect())
      .filter(({ width, height }) => width && height && height < from.height * 0.9)
      .map((box) => [box.left - from.left, box.top - from.top, box.right - from.left, box.bottom - from.top]);
  }
  if (x < half || x > canvas.clientWidth - half) return false;
  return !boxes.some(([left, top, right, bottom]) => x + half > left && x - half < right && y > top && y - 34 < bottom);
}
