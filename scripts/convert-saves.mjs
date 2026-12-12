import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { originalMessageLanguage } from '../src/server/messageLanguage.mjs'

async function readRecords(source) {
  if ((await stat(source)).isDirectory()) {
    const files = (await readdir(source, { withFileTypes: true }))
      .filter(entry => entry.isFile() && entry.name.endsWith('.json'))
      .map(entry => entry.name).sort()
    const records = []
    for (const file of files) records.push(JSON.parse(await readFile(path.join(source, file), 'utf8')))
    return records
  }
  const text = (await readFile(source, 'utf8')).trim()
  if (!text) return []
  if (text.startsWith('[')) return JSON.parse(text)
  return text.split(/\r?\n/).filter(line => line.trim()).map(line => JSON.parse(line))
}

function timestamp(value) {
  const date = value?.$date ?? value
  const parsed = new Date(date?.$numberLong === undefined ? date : Number(date.$numberLong))
  if (!Number.isFinite(parsed.getTime())) throw new Error('Invalid save timestamp')
  return parsed.toISOString()
}

function quote(text) {
  if (typeof text !== 'string') throw new Error('Expected a text field')
  if (/[\x00\r\n]/.test(text)) return "CAST(X'" + Buffer.from(text).toString('hex') + "' AS TEXT)"
  return "'" + text.replaceAll("'", "''") + "'"
}

function insert(row) {
  if (!row?.id || typeof row.id !== 'string' || typeof row.enable !== 'boolean' ||
    typeof row.name !== 'string' || !Number.isSafeInteger(row.score)) throw new Error('Invalid save identity, state, name or score')
  const content = row.content ?? ''
  const translated = row.translation?.trim()
  const detected = originalMessageLanguage(content)
  const language = row.language?.trim() || (translated && detected === 'zh' ? 'und' : detected) || (translated ? 'und' : null)
  const translation = language && /^(zh(?:-|$)|zxx$)/i.test(language) ? null : translated
  const values = [
    quote(row.id), row.enable ? 1 : 0, quote(row.name), row.score, quote(content), quote(row.region ?? ''),
    language ? quote(language) : 'NULL', translation ? quote(translation) : 'NULL',
    row.stats == null ? 'NULL' : quote(JSON.stringify(row.stats)),
    quote(timestamp(row.createdAt ?? row.updatedAt)), quote(timestamp(row.updatedAt ?? row.createdAt)),
  ]
  const save = 'INSERT INTO player_saves (id, enabled, name, score, content, region, content_language, content_zh, stats_json, created_at, updated_at) VALUES (' +
    values.join(', ') + ') ON CONFLICT(id) DO NOTHING;'
  if (!content.trim() || !translation) return save
  // A second import can supply a missing translation without replacing the player's save.
  return 'INSERT INTO support_message_translations (content, language, translation) VALUES (' +
    [content, language, translation].map(quote).join(', ') + ') ON CONFLICT DO NOTHING;\n' + save
}

async function main() {
  const [source, output] = process.argv.slice(2)
  if (!source || !output || process.argv.length !== 4) throw new Error('Usage: node scripts/convert-saves.mjs <save directory or mongoexport file> <new SQL file>')
  const rows = await readRecords(source)
  const statements = rows.map((row, index) => {
    try { return insert(row) }
    catch (error) { throw new Error('Record ' + (index + 1) + ': ' + error.message) }
  })
  await mkdir(path.dirname(output), { recursive: true })
  await writeFile(output, statements.join('\n') + '\n', { flag: 'wx', mode: 0o600 })
  console.log('Converted ' + rows.length + ' player saves.')
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
