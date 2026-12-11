#!/usr/bin/env node
/**
 * Fails if any photograph or film is referenced more than once across the site's
 * source, so a picture can never appear in two places. Run automatically before
 * every production build.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const seen = new Map()
const pattern = /['"`](\/(?:images|films)\/[\w.-]+\.(?:webp|jpg|jpeg|png|mp4))['"`]/g

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path)
    else if (['.ts', '.tsx', '.css', '.html'].includes(extname(path))) {
      const text = readFileSync(path, 'utf8')
      for (const match of text.matchAll(pattern)) {
        const list = seen.get(match[1]) ?? []
        list.push(path.replace(root, ''))
        seen.set(match[1], list)
      }
    }
  }
}
walk(join(root, 'src'))

const repeats = [...seen].filter(([, uses]) => uses.length > 1)
if (repeats.length) {
  console.error('A picture is used more than once:')
  for (const [file, uses] of repeats) console.error(`  ${file}\n    ${uses.join('\n    ')}`)
  process.exit(1)
}
console.log(`Media check passed: ${seen.size} pictures, each used once.`)
