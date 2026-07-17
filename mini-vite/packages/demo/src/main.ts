import { createButton } from './components/button.js'
import { createModal } from './components/modal.js'
import { createList } from './components/list.js'
import { deep } from './nested/deep.js'
import { format } from './utils.js'
import './styles/main.css'

export function app() {
  const btn = createButton('Click me')
  const modal = createModal('Hello')
  const list = createList([1, 2, 3])
  console.log(format('Hello, world!'), deep, btn, modal, list)
}

app()