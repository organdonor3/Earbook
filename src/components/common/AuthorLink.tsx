import { Fragment } from 'react'
import { Link } from '@tanstack/react-router'
import type { Author } from '@/types/book'
import { cn } from '@/lib/utils'

interface AuthorLinkProps {
  author: Author
  className?: string
}

export function AuthorLink({ author, className }: AuthorLinkProps) {
  const displayName = `${author.firstName} ${author.lastName}`.trim()

  if (author.openLibraryKey) {
    return (
      <Link
        to="/author/$authorKey"
        params={{ authorKey: author.openLibraryKey }}
        className={cn('hover:underline text-primary', className)}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        {displayName}
      </Link>
    )
  }

  return <span className={className}>{displayName}</span>
}

interface AuthorLinksProps {
  authors: { firstName: string; lastName: string; openLibraryKey?: string }[]
  className?: string
}

export function AuthorLinks({ authors, className }: AuthorLinksProps) {
  if (authors.length === 0) {
    return <span className={className}>Unknown Author</span>
  }

  return (
    <span className={className}>
      {authors.map((author, i) => (
        <Fragment key={author.openLibraryKey ?? i}>
          {i > 0 && ', '}
          <AuthorLink author={author as Author} />
        </Fragment>
      ))}
    </span>
  )
}
