import { format } from '../utils.js'

export function createList(items: number[]): HTMLUListElement {
  const ul = document.createElement('ul')
  for (const i of items) {
    const li = document.createElement('li')
    li.textContent = format(String(i))
    ul.appendChild(li)
  }
  return ul
}