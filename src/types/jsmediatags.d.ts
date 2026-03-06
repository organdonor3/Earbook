declare module 'jsmediatags' {
  interface PictureTag {
    format: string
    type: string
    description: string
    data: number[]
  }

  interface Tags {
    title?: string
    artist?: string
    album?: string
    year?: string
    genre?: string
    track?: string
    picture?: PictureTag
  }

  interface TagResult {
    type: string
    tags: Tags
  }

  interface TagError {
    type: string
    info: string
  }

  interface ReadOptions {
    onSuccess: (tag: TagResult) => void
    onError: (error: TagError) => void
  }

  function read(file: File | Blob | string, options: ReadOptions): void

  export { read, Tags, TagResult, TagError, PictureTag }
  export default { read }
}

declare module 'jsmediatags/build2/jsmediatags.js' {
  const jsmediatags: {
    read(
      file: File | Blob | string,
      options: {
        onSuccess: (result: { tags: Record<string, any> }) => void
        onError: (error: { type: string; info: string }) => void
      }
    ): void
  }
  export default jsmediatags
}
