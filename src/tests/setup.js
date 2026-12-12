import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'

import { server } from './mswServer'

beforeAll(() => {
  server.listen({
    onUnhandledRequest: 'bypass',
  })
})

afterEach(() => {
  cleanup()

  server.resetHandlers()

  localStorage.clear()
  sessionStorage.clear()
})

afterAll(() => {
  server.close()
})

// Provide native dialog methods when unavailable in JSDOM
if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    writable: true,
    value: function () {
      this.setAttribute('open', '')
    },
  })
}

if (typeof HTMLDialogElement.prototype.close !== 'function') {
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    writable: true,
    value: function () {
      this.removeAttribute('open')
    },
  })
}
