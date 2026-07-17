export function createModal(title: string): HTMLDivElement {
  const d = document.createElement('div')
  d.textContent = title
  return d
}