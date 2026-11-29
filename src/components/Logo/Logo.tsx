import React from 'react'

interface Props {
  className?: string
  loading?: 'lazy' | 'eager'
  priority?: 'auto' | 'high' | 'low'
}

export const Logo = (_props: Props) => (
  <span className="corporate-wordmark">BUAJITTI &amp; ASSOCIATES<sup>LTD</sup></span>
)
