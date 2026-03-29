import type { DetailedHTMLProps, HTMLAttributes } from 'react'

type ElementProps = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'media-player': ElementProps & {
        src?: string
        title?: string
        crossorigin?: string
        playsinline?: boolean
        load?: string
      }
      'media-outlet': ElementProps
      'media-community-skin': ElementProps
    }
  }
}
