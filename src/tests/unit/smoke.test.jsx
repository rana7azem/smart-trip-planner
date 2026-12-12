import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

describe('Testing environment smoke tests', () => {
  it('runs JavaScript assertions correctly', () => {
    expect(2 + 3).toBe(5)
  })

  it('provides a browser-like DOM environment', () => {
    expect(document.body).toBeInTheDocument()
  })

  it('supports localStorage operations', () => {
    localStorage.setItem('test-key', 'test-value')

    expect(localStorage.getItem('test-key')).toBe('test-value')
  })

  it('renders React elements correctly', () => {
    render(<h1>Tripwise</h1>)

    expect(screen.getByRole('heading', { name: 'Tripwise' })).toBeInTheDocument()
  })

  it('supports user interactions', async () => {
    const user = userEvent.setup()
    const handleClick = vi.fn()

    render(
      <button type="button" onClick={handleClick}>
        Add Activity
      </button>
    )

    await user.click(screen.getByRole('button', { name: 'Add Activity' }))

    expect(handleClick).toHaveBeenCalledTimes(1)
  })
})
