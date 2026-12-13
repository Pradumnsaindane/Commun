import { describe, it, expect } from 'vitest'
import { tokens } from './design-tokens'

describe('Commun Design Tokens', () => {
  it('defines correct brand positioning and messaging', () => {
    expect(tokens.brand.name).toBe('Commun')
    expect(tokens.brand.tagline).toBe('Build. Share. Learn. Together.')
    expect(tokens.brand.mission).toContain('developers')
    expect(tokens.brand.supportText).toContain('developer community')
  })

  it('defines the warm Commun palette with cocoa actions and paper surfaces', () => {
    expect(tokens.colors.light.accent).toContain('0, 30%, 13%')
    expect(tokens.colors.light.primary).toContain('0, 30%, 13%')
    expect(tokens.colors.light.primaryHover).toContain('357, 21%, 18%')
    expect(tokens.colors.light.background).toContain('36, 27%, 90%')
    expect(tokens.colors.light.surface).toContain('40, 37%, 97%')
    expect(tokens.colors.light.foreground).toContain('357, 21%, 18%')
  })

  it('defines typography, radii, and breakpoints', () => {
    expect(tokens.typography.fontSans).toContain('Geist')
    expect(tokens.typography.fontMono).toContain('Geist Mono')
    expect(tokens.radii.sm).toBeDefined()
    expect(tokens.radii.full).toBe('9999px')
    expect(tokens.breakpoints.sm).toBe('640px')
    expect(tokens.breakpoints.xl).toBe('1280px')
  })
})

