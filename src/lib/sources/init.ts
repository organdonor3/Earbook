import { sourceRegistry } from './source-registry'
import { LibriVoxSource } from './librivox'
import { InternetArchiveSource } from './internet-archive'
import { GutendexSource } from './gutendex'
import { OpenLibraryEnricher } from './open-library'

// Register all sources on module load
sourceRegistry.register(new LibriVoxSource())
sourceRegistry.register(new InternetArchiveSource())
sourceRegistry.register(new GutendexSource())

// Register metadata enrichers
sourceRegistry.registerEnricher(new OpenLibraryEnricher())

export { sourceRegistry }
