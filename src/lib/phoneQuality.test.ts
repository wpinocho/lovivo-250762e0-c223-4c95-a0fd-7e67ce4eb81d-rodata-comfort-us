import { describe, it, expect } from 'vitest'
import { isFakeOrMissingPhone, normalizePhoneDigits, formatPhoneForDisplay } from './phoneQuality'

describe('isFakeOrMissingPhone', () => {
  it('flags empty / missing', () => {
    expect(isFakeOrMissingPhone(undefined)).toBe(true)
    expect(isFakeOrMissingPhone(null)).toBe(true)
    expect(isFakeOrMissingPhone('')).toBe(true)
    expect(isFakeOrMissingPhone('+1')).toBe(true)
  })

  it('flags fewer than 10 digits', () => {
    expect(isFakeOrMissingPhone('555-1234')).toBe(true)
  })

  it('flags repeated digits and sequences', () => {
    expect(isFakeOrMissingPhone('5555555555')).toBe(true)
    expect(isFakeOrMissingPhone('0000000000')).toBe(true)
    expect(isFakeOrMissingPhone('+1 555 555 5555')).toBe(true)
    expect(isFakeOrMissingPhone('1234567890')).toBe(true)
    expect(isFakeOrMissingPhone('0123456789')).toBe(true)
    expect(isFakeOrMissingPhone('+52 1 55 5555 5555')).toBe(true)
  })

  it('accepts real numbers with or without prefix', () => {
    expect(isFakeOrMissingPhone('(212) 867-5309')).toBe(false)
    expect(isFakeOrMissingPhone('+1 212 867 5309')).toBe(false)
    expect(isFakeOrMissingPhone('+52 55 1234 9876')).toBe(false)
    expect(isFakeOrMissingPhone('+521 55 1234 9876')).toBe(false)
  })

  it('does not strip a 52x US area code from a 10-digit number', () => {
    expect(normalizePhoneDigits('5208675309')).toBe('5208675309')
    expect(isFakeOrMissingPhone('520 867 5309')).toBe(false)
  })
})

describe('formatPhoneForDisplay', () => {
  it('formats 10 digits US-style', () => {
    expect(formatPhoneForDisplay('+12128675309')).toBe('(212) 867-5309')
  })
})