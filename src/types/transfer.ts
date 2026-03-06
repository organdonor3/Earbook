export type TransferStatus =
  | 'waiting'
  | 'connecting'
  | 'transferring'
  | 'complete'
  | 'error'
  | 'cancelled'

export interface TransferOffer {
  transferId: string
  bookTitle: string
  bookCoverUrl?: string
  totalBytes: number
  chapterCount: number
  senderName: string
}

export interface TransferProgress {
  status: TransferStatus
  bytesTransferred: number
  totalBytes: number
  currentChapter: number
  totalChapters: number
  error?: string
}
