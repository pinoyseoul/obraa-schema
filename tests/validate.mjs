import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import Ajv2020 from 'ajv/dist/2020.js'
import AjvDraft04 from 'ajv-draft-04'
import addFormats from 'ajv-formats'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const schema2020 = JSON.parse(fs.readFileSync(path.join(rootDir, 'schemas/obraa-asset-v1.0.json'), 'utf8'))
const schema04 = JSON.parse(fs.readFileSync(path.join(rootDir, 'schemas/obraa-asset-v1.0.draft04.json'), 'utf8'))

const exampleFiles = [
  'examples/academic-preprint.json',
  'examples/creative-audiovisual.json',
  'examples/withdrawn-tombstone.json',
]

// 1. Verify draft-04 schema contains zero combinators (EOSC MSCR requirement)
const raw04 = JSON.stringify(schema04)
for (const forbidden of ['"allOf"', '"oneOf"', '"anyOf"', '"not"']) {
  if (raw04.includes(forbidden)) {
    throw new Error(`draft-04 schema must not contain ${forbidden} for EOSC MSCR compatibility`)
  }
}

// 2. Verify 1:1 top-level property parity between 2020-12 and draft-04
const keys2020 = Object.keys(schema2020.properties || {}).sort()
const keys04 = Object.keys(schema04.properties || {}).sort()
if (JSON.stringify(keys2020) !== JSON.stringify(keys04)) {
  throw new Error(`Top-level property mismatch between 2020-12 and draft-04:\n2020-12: ${keys2020}\ndraft-04: ${keys04}`)
}
console.log(`PASS [parity]:        ${keys2020.length} top-level properties match between 2020-12 and draft-04`)

// 3. Compile both validators
const ajv2020 = new Ajv2020({ strict: false, allErrors: true })
addFormats(ajv2020)
const validate2020 = ajv2020.compile(schema2020)

const ajv04 = new AjvDraft04({ strict: false, allErrors: true })
addFormats(ajv04)
const validate04 = ajv04.compile(schema04)

let passed = 1
const academicBase = JSON.parse(fs.readFileSync(path.join(rootDir, 'examples/academic-preprint.json'), 'utf8'))

for (const relPath of exampleFiles) {
  const data = JSON.parse(fs.readFileSync(path.join(rootDir, relPath), 'utf8'))

  if (!validate2020(data)) {
    throw new Error(`2020-12 validation failed for ${relPath}: ${JSON.stringify(validate2020.errors, null, 2)}`)
  }
  console.log(`PASS [draft/2020-12]: ${relPath}`)
  passed++

  if (!validate04(data)) {
    throw new Error(`draft-04 validation failed for ${relPath}: ${JSON.stringify(validate04.errors, null, 2)}`)
  }
  console.log(`PASS [draft-04]:      ${relPath}`)
  passed++

  if (Array.isArray(data.royalty_allocation) && data.royalty_allocation.length > 0) {
    const sum = data.royalty_allocation.reduce((acc, item) => acc + Number(item.share_percentage || 0), 0)
    if (Math.abs(sum - 100) > 0.001) {
      throw new Error(`royalty_allocation in ${relPath} sums to ${sum}, expected 100`)
    }
    console.log(`PASS [royalty=100%]:  ${relPath}`)
    passed++
  }
}

// 4. Negative validation tests: ensure malformed payloads are rejected by both schemas
const negativeCases = [
  ['missing required pid', (() => { const d = structuredClone(academicBase); delete d.pid; return d })()],
  ['unsupported scheme', { ...structuredClone(academicBase), scheme: 'unknown_scheme' }],
  ['malformed sha256', (() => { const d = structuredClone(academicBase); d.integrity.sha256 = 'not-a-valid-sha256'; return d })()],
  ['invalid ai_disclosure', { ...structuredClone(academicBase), ai_disclosure: 'fully_automated' }],
]

for (const [label, badDoc] of negativeCases) {
  if (validate2020(badDoc)) {
    throw new Error(`2020-12 schema unexpectedly accepted invalid fixture: ${label}`)
  }
  if (validate04(badDoc)) {
    throw new Error(`draft-04 schema unexpectedly accepted invalid fixture: ${label}`)
  }
  console.log(`PASS [rejects bad]:   ${label}`)
  passed++
}

// 5. Verify SSSOM crosswalk TSV structure and strict CURIE prefix declarations
const sssomRawLines = fs.readFileSync(path.join(rootDir, 'crosswalks/obraa-to-datacite-4.6.sssom.tsv'), 'utf8')
  .split(/\r?\n/)
const declaredPrefixes = new Set()
let inCurieMap = false
for (const line of sssomRawLines) {
  if (!line.startsWith('#')) break
  if (/^#\s*curie_map\s*:/.test(line)) {
    inCurieMap = true
    continue
  }
  if (inCurieMap) {
    const m = line.match(/^#\s{2,}([a-zA-Z0-9_-]+)\s*:\s*https?:\/\//)
    if (m) declaredPrefixes.add(m[1])
    else if (/^#\s*[a-zA-Z0-9_-]+\s*:/.test(line)) inCurieMap = false
  }
}

const sssomLines = sssomRawLines.filter(l => l.trim() && !l.startsWith('#'))
const header = sssomLines[0]?.split('\t') || []
for (const col of ['subject_id', 'predicate_id', 'object_id', 'mapping_justification']) {
  if (!header.includes(col)) {
    throw new Error(`SSSOM crosswalk missing required column: ${col}`)
  }
}
const curieCols = ['subject_id', 'predicate_id', 'object_id', 'mapping_justification'].map(c => header.indexOf(c))
for (let i = 1; i < sssomLines.length; i++) {
  const cols = sssomLines[i].split('\t')
  for (const idx of curieCols) {
    const val = (cols[idx] || '').trim()
    const colon = val.indexOf(':')
    if (colon <= 0) {
      throw new Error(`SSSOM row ${i} invalid CURIE: ${val}`)
    }
    const prefix = val.slice(0, colon)
    const local = val.slice(colon + 1)
    if (!declaredPrefixes.has(prefix)) {
      throw new Error(`SSSOM row ${i} uses undeclared CURIE prefix "${prefix}" in "${val}"`)
    }
    if (local.includes('/')) {
      throw new Error(`SSSOM row ${i} CURIE local part contains slash: "${val}"`)
    }
  }
}
if (sssomLines.length < 10) {
  throw new Error('SSSOM crosswalk unexpectedly short')
}
console.log(`PASS [sssom tsv]:     ${sssomLines.length - 1} mappings + ${declaredPrefixes.size} CURIE prefixes verified`)
passed++

console.log(`\nAll ${passed} schema, negative, parity, and crosswalk checks passed.`)
