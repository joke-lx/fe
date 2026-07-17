export function createButton(label: string): HTMLButtonElement {
  const b = document.createElement('button')
  b.textContent = label
  return b
}