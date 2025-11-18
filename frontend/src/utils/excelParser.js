// Lightweight Excel/CSV parser for teacher uploads
// - Prefers xlsx library if available (dynamic import), falls back to CSV parsing

export async function parseExcelOrCsv(file) {
  const arrayBuffer = await file.arrayBuffer()
  const fileName = (file.name || '').toLowerCase()
  const isCsv = fileName.endsWith('.csv')
  const isTsv = fileName.endsWith('.tsv')

  if (isCsv || isTsv) {
    const text = new TextDecoder().decode(new Uint8Array(arrayBuffer))
    return parseDelimited(text, isTsv ? '\t' : ',')
  }

  // Try xlsx for .xlsx/.xls files
  try {
    const XLSX = (await import('xlsx')).default
    const workbook = XLSX.read(arrayBuffer, { type: 'array' })
    const sheetName = workbook.SheetNames[0]
    const sheet = workbook.Sheets[sheetName]
    const json = XLSX.utils.sheet_to_json(sheet, { defval: '' })
    return json
  } catch (err) {
    // Fallback try parse as CSV if xlsx not available or read fails
    const text = new TextDecoder().decode(new Uint8Array(arrayBuffer))
    return parseDelimited(text, guessDelimiter(text))
  }
}

function guessDelimiter(text) {
  const comma = (text.match(/,/g) || []).length
  const tab = (text.match(/\t/g) || []).length
  const semicolon = (text.match(/;/g) || []).length
  if (tab > comma && tab > semicolon) return '\t'
  if (semicolon > comma) return ';'
  return ','
}

function parseDelimited(text, delimiter = ',') {
  const rows = text
    .split(/\r?\n/)
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => r.split(delimiter).map((c) => c.trim()))
  if (rows.length === 0) return []
  const headers = rows[0].map((h) => normalizeHeader(h))
  return rows.slice(1).map((cells) => {
    const obj = {}
    headers.forEach((h, i) => {
      obj[h] = cells[i] ?? ''
    })
    return obj
  })
}

function normalizeHeader(h) {
  return String(h || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

export function downloadTemplateCsv(filename, headers, sampleRows = []) {
  const headerLine = headers.join(',')
  const lines = [headerLine, ...sampleRows.map((r) => headers.map((h) => r[h] ?? '').join(','))]
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}






