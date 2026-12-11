import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// Matches UTF-8 decoded as Latin-1 / Windows-1252:
// - U+00C3 / U+00C4 followed by U+0080-U+024F or curly quotes (U+2018-U+2026)
// - U+00E1 U+00BA or U+00E1 U+00BB
const MOJIBAKE_PATTERN =
  /[\u00C3\u00C4][\u0080-\u024F\u2018-\u2026]|\u00E1\u00BA|\u00E1\u00BB/

const MOBILE_ROOT = path.resolve(__dirname, '../../..')
const SCAN_DIRS = ['src', 'app']

function collectSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return []
  const files: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(fullPath))
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      files.push(fullPath)
    }
  }
  return files
}

describe('mobile source UTF-8 integrity', () => {
  it('contains no mojibake sequences in src/ or app/', () => {
    const files = SCAN_DIRS.flatMap(dir =>
      collectSourceFiles(path.join(MOBILE_ROOT, dir))
    )
    const findings: string[] = []

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8')
      const lines = content.split(/\r?\n/)
      lines.forEach((line, index) => {
        if (MOJIBAKE_PATTERN.test(line)) {
          const relPath = path.relative(MOBILE_ROOT, file).replace(/\\/g, '/')
          findings.push(`${relPath}:${index + 1}: ${line.trim()}`)
        }
      })
    }

    expect(findings).toEqual([])
  })
})
