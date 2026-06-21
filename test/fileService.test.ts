import { describe, it, expect } from 'vitest'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readMarkdownFile, writeMarkdownFile } from '../src/main/fileService'

async function tmp(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'markflow-'))
}

describe('fileService', () => {
  it('reads UTF-8, normalizes CRLF to LF, and records the original eol', async () => {
    const dir = await tmp()
    const file = join(dir, 'a.md')
    await writeFile(file, '# Hi\r\nLine\r\n', 'utf8')
    const loaded = await readMarkdownFile(file)
    expect(loaded.content).toBe('# Hi\nLine\n')
    expect(loaded.eol).toBe('crlf')
    await rm(dir, { recursive: true, force: true })
  })

  it('round-trips content, restoring CRLF line endings on save', async () => {
    const dir = await tmp()
    const file = join(dir, 'b.md')
    await writeMarkdownFile(file, 'a\nb\n', 'crlf')
    expect(await readFile(file, 'utf8')).toBe('a\r\nb\r\n')
    await rm(dir, { recursive: true, force: true })
  })

  it('strips a leading UTF-8 BOM', async () => {
    const dir = await tmp()
    const file = join(dir, 'c.md')
    // UTF-8 BOM (EF BB BF) followed by content, built from bytes to keep source ASCII.
    await writeFile(file, Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from('# Title\n')]))
    const loaded = await readMarkdownFile(file)
    expect(loaded.content.startsWith('# Title')).toBe(true)
    await rm(dir, { recursive: true, force: true })
  })
})
