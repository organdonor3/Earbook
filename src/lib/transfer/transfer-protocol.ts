import type { Book, Chapter } from '@/types/book'

/** 64KB chunks — safe for WebRTC DataChannel reliable mode */
export const CHUNK_SIZE = 64 * 1024

// Message type bytes
export const MSG_METADATA = 0x01
export const MSG_CHUNK = 0x02
export const MSG_CHUNK_END = 0x03
export const MSG_COMPLETE = 0x04
export const MSG_ERROR = 0x05

export interface MetadataMessage {
  type: typeof MSG_METADATA
  book: Book
  chapters: Chapter[]
  totalBytes: number
}

export interface ChunkMessage {
  type: typeof MSG_CHUNK
  chapterIndex: number
  offset: number
  data: ArrayBuffer
}

export interface ChunkEndMessage {
  type: typeof MSG_CHUNK_END
  chapterIndex: number
  totalSize: number
}

export interface CompleteMessage {
  type: typeof MSG_COMPLETE
}

export interface ErrorMessage {
  type: typeof MSG_ERROR
  message: string
}

export type TransferMessage =
  | MetadataMessage
  | ChunkMessage
  | ChunkEndMessage
  | CompleteMessage
  | ErrorMessage

/** Serialize book metadata into a binary message */
export function serializeMetadata(book: Book, chapters: Chapter[], totalBytes: number): ArrayBuffer {
  const json = JSON.stringify({ book, chapters, totalBytes })
  const encoded = new TextEncoder().encode(json)
  const buffer = new ArrayBuffer(1 + encoded.byteLength)
  const view = new Uint8Array(buffer)
  view[0] = MSG_METADATA
  view.set(encoded, 1)
  return buffer
}

/** Create a chunk message: 1B type + 4B chapterIndex + 4B offset + data */
export function createChunkMessage(chapterIndex: number, offset: number, data: ArrayBuffer): ArrayBuffer {
  const buffer = new ArrayBuffer(1 + 4 + 4 + data.byteLength)
  const view = new DataView(buffer)
  view.setUint8(0, MSG_CHUNK)
  view.setUint32(1, chapterIndex, true)
  view.setUint32(5, offset, true)
  new Uint8Array(buffer, 9).set(new Uint8Array(data))
  return buffer
}

/** Create a chunk_end message: 1B type + 4B chapterIndex + 4B totalSize */
export function createChunkEndMessage(chapterIndex: number, totalSize: number): ArrayBuffer {
  const buffer = new ArrayBuffer(1 + 4 + 4)
  const view = new DataView(buffer)
  view.setUint8(0, MSG_CHUNK_END)
  view.setUint32(1, chapterIndex, true)
  view.setUint32(5, totalSize, true)
  return buffer
}

/** Create a complete message */
export function createCompleteMessage(): ArrayBuffer {
  const buffer = new ArrayBuffer(1)
  new Uint8Array(buffer)[0] = MSG_COMPLETE
  return buffer
}

/** Create an error message */
export function createErrorMessage(message: string): ArrayBuffer {
  const encoded = new TextEncoder().encode(message)
  const buffer = new ArrayBuffer(1 + encoded.byteLength)
  const view = new Uint8Array(buffer)
  view[0] = MSG_ERROR
  view.set(encoded, 1)
  return buffer
}

/** Parse a binary message from the DataChannel */
export function parseMessage(buffer: ArrayBuffer): TransferMessage {
  const view = new DataView(buffer)
  const type = view.getUint8(0)

  switch (type) {
    case MSG_METADATA: {
      const json = new TextDecoder().decode(new Uint8Array(buffer, 1))
      const parsed = JSON.parse(json) as { book: Book; chapters: Chapter[]; totalBytes: number }
      return { type: MSG_METADATA, ...parsed }
    }
    case MSG_CHUNK: {
      const chapterIndex = view.getUint32(1, true)
      const offset = view.getUint32(5, true)
      const data = buffer.slice(9)
      return { type: MSG_CHUNK, chapterIndex, offset, data }
    }
    case MSG_CHUNK_END: {
      const chapterIndex = view.getUint32(1, true)
      const totalSize = view.getUint32(5, true)
      return { type: MSG_CHUNK_END, chapterIndex, totalSize }
    }
    case MSG_COMPLETE:
      return { type: MSG_COMPLETE }
    case MSG_ERROR: {
      const message = new TextDecoder().decode(new Uint8Array(buffer, 1))
      return { type: MSG_ERROR, message }
    }
    default:
      throw new Error(`Unknown message type: ${type}`)
  }
}

/** Async generator that yields chunks from a Blob */
export async function* chunkBlob(
  blob: Blob,
  chunkSize: number = CHUNK_SIZE,
): AsyncGenerator<{ offset: number; data: ArrayBuffer }> {
  let offset = 0
  while (offset < blob.size) {
    const end = Math.min(offset + chunkSize, blob.size)
    const slice = blob.slice(offset, end)
    const data = await slice.arrayBuffer()
    yield { offset, data }
    offset = end
  }
}
