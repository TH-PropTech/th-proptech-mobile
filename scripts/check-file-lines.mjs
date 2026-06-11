import { readdir, readFile } from 'node:fs/promises'
import { extname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const allowedExtensions = new Set([
  '.js',
  '.mjs',
  '.json',
  '.md',
  '.ts',
  '.tsx',
])
const ignoredDirectories = new Set(['.expo', 'coverage', 'node_modules'])
const violations = []

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true })

  for (const entry of entries) {
    if (ignoredDirectories.has(entry.name)) continue

    const absolutePath = join(directory, entry.name)
    if (entry.isDirectory()) {
      await walk(absolutePath)
      continue
    }
    if (!allowedExtensions.has(extname(entry.name))) continue

    const contents = await readFile(absolutePath, 'utf8')
    const lineCount = contents.split(/\r?\n/).length
    if (lineCount > 500) {
      violations.push(`${relative(root, absolutePath)}: ${lineCount}`)
    }
  }
}

await walk(root)

if (violations.length > 0) {
  console.error('Files exceeding 500 lines:')
  for (const violation of violations) console.error(`- ${violation}`)
  process.exit(1)
}

console.log('Line limit check passed: every tracked file is at most 500 lines.')
