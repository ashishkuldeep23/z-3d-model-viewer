export interface ModelViewerProps {
  modelUrl: string
  usdzUrl?: string
  envUrl?: string
  dracoDecoderPath?: string
  ktx2TranscoderPath?: string
  autoRotate?: boolean
  className?: string
}

export type Nullable<T> = T | null
