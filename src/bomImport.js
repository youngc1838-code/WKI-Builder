function detectDelimiter(header) {
  const tabs = (header.match(/\t/g) || []).length
  const commas = (header.match(/,/g) || []).length
  const semis = (header.match(/;/g) || []).length
  if (tabs > commas && tabs > semis) return '\t'
  if (semis > commas && semis > tabs) return ';'
  return ','
}

export function parseCsvRows(text) {
  const source = String(text || '')
  const firstLine = source.split(/\r?\n/, 1)[0] || ''
  const delimiter = detectDelimiter(firstLine)
  const rows = []
  let row = []
  let cell = ''
  let quoted = false

  for (let index = 0; index < source.length; index += 1) {
    const char = source[index]
    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          cell += '"'
          index += 1
        } else {
          quoted = false
        }
      } else {
        cell += char
      }
    } else if (char === '"') {
      quoted = true
    } else if (char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (char === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (char !== '\r') {
      cell += char
    }
  }

  row.push(cell)
  if (row.some((value) => value.trim())) rows.push(row)
  return rows
}

function columnIndex(headers, patterns) {
  return headers.findIndex((header) => patterns.some((pattern) => pattern.test(header)))
}

export function parseBomCsv(text) {
  const rows = parseCsvRows(text)
  if (!rows.length) return []

  const headers = rows[0].map((cell) => cell.trim().toLowerCase())
  const hasHeader = headers.some((header) =>
    /component|citem|part number|description|usage|quantity|\bqty\b/.test(header),
  )
  const body = hasHeader ? rows.slice(1) : rows
  const lineIndex = hasHeader
    ? columnIndex(headers, [/line\s*#/, /line\s*no/, /line\s*number/, /^linno$/, /^lineno$/, /^line$/])
    : -1
  let partIndex = hasHeader
    ? columnIndex(headers, [
        /component\s*id/,
        /componentid/,
        /citemcode/,
        /item code/,
        /part number/,
        /part no/,
        /^component$/,
        /^part$/,
      ])
    : 0
  const descriptionIndex = hasHeader ? columnIndex(headers, [/^description$/, /descript/, /^notes$/]) : 1
  const quantityIndex = hasHeader
    ? columnIndex(headers, [/usage qty/, /^usage$/, /^quantity$/, /^qty$/])
    : 2
  const sequenceIndex = hasHeader ? columnIndex(headers, [/^sequence$/, /^stage$/]) : -1
  if (partIndex < 0) partIndex = 0
  if (partIndex === lineIndex) partIndex = partIndex === 0 ? 1 : 0

  return body
    .map((row) => ({
      partNumber: String(row[partIndex] || '').trim(),
      description: descriptionIndex >= 0 ? String(row[descriptionIndex] || '').trim() : '',
      quantity: quantityIndex >= 0 ? String(row[quantityIndex] || '').trim() : '',
      lineNo: lineIndex >= 0 ? String(row[lineIndex] || '').trim() : '',
      sequence: sequenceIndex >= 0 ? String(row[sequenceIndex] || '').trim() : '',
    }))
    .filter((row) => row.partNumber || row.description)
}
