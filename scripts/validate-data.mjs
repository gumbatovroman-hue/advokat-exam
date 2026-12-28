import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const args = new Set(process.argv.slice(2))
const checkFpa = args.size === 0 || args.has('--fpa')
const checkTickets = args.size === 0 || args.has('--tickets')

const VALID_TOPICS = new Set([
  'basics-status',
  'inquiry-powers',
  'secrecy',
  'forms-org',
  'agreement-fee',
  'chambers-fpa',
  'ethics-kpea',
  'discipline',
  'standards-rules',
  'kes-charter',
])

const VALID_BRANCHES = new Set([
  'advocacy-ethics',
  'civil-law',
  'arbitrazh-process',
  'civil-process',
  'criminal-law',
  'criminal-process',
  'bankruptcy',
  'labor-law',
  'family-law',
  'admin-koap-kas',
  'tax-law',
  'constitutional',
])

const errors = []

function readJson(relPath) {
  const full = path.join(root, relPath)
  if (!fs.existsSync(full)) {
    errors.push(`Missing file: ${relPath}`)
    return null
  }
  try {
    return JSON.parse(fs.readFileSync(full, 'utf-8'))
  } catch (err) {
    errors.push(`Invalid JSON in ${relPath}: ${err.message}`)
    return null
  }
}

if (checkFpa) {
  const fpa = readJson('src/data/fpa-questions.json')
  if (Array.isArray(fpa)) {
    if (fpa.length !== 355) {
      errors.push(`FPA: expected 355 questions, got ${fpa.length}`)
    }
    const seen = new Set()
    for (const q of fpa) {
      if (typeof q.id !== 'number' || q.id < 1 || q.id > 355) {
        errors.push(`FPA: invalid id ${q.id}`)
      }
      if (seen.has(q.id)) errors.push(`FPA: duplicate id ${q.id}`)
      seen.add(q.id)
      if (!VALID_TOPICS.has(q.topicId)) {
        errors.push(`FPA Q${q.id}: invalid topicId "${q.topicId}"`)
      }
      if (!q.prompt || typeof q.prompt !== 'string') {
        errors.push(`FPA Q${q.id}: empty prompt`)
      }
      if (q.selectionType !== 'single' && q.selectionType !== 'multiple') {
        errors.push(`FPA Q${q.id}: invalid selectionType "${q.selectionType}"`)
      }
      if (!Array.isArray(q.options) || q.options.length < 2) {
        errors.push(`FPA Q${q.id}: invalid options`)
      }
      if (!Array.isArray(q.correctIndices) || q.correctIndices.length === 0) {
        errors.push(`FPA Q${q.id}: empty correctIndices`)
      } else {
        if (q.selectionType === 'single' && q.correctIndices.length !== 1) {
          errors.push(`FPA Q${q.id}: single question must have 1 correctIndex, got ${q.correctIndices.length}`)
        }
        const optSet = new Set((q.options || []).map((o) => o.index))
        for (const ci of q.correctIndices) {
          if (!optSet.has(ci)) {
            errors.push(`FPA Q${q.id}: correctIndex ${ci} not in options`)
          }
        }
      }
      if (!q.normRef || typeof q.normRef !== 'string') {
        errors.push(`FPA Q${q.id}: empty normRef`)
      }
      if (!q.explanation || typeof q.explanation !== 'string') {
        errors.push(`FPA Q${q.id}: empty explanation`)
      }
    }
    for (let i = 1; i <= 355; i++) {
      if (!seen.has(i)) errors.push(`FPA: missing question id ${i}`)
    }
  } else if (fpa !== null) {
    errors.push('FPA: root must be an array')
  }
}

if (checkTickets) {
  const index = readJson('src/data/tickets/index.json')
  if (Array.isArray(index)) {
    if (index.length !== 168) {
      errors.push(`Tickets index: expected 168 entries, got ${index.length}`)
    }
  } else if (index !== null) {
    errors.push('Tickets index: root must be an array')
  }

  const chunkFiles = [
    'src/data/tickets/tickets-01-07.json',
    'src/data/tickets/tickets-08-14.json',
    'src/data/tickets/tickets-15-21.json',
    'src/data/tickets/tickets-22-28.json',
    'src/data/tickets/tickets-29-35.json',
    'src/data/tickets/tickets-36-42.json',
  ]

  let totalOral = 0
  let totalMini = 0
  const seenOral = new Set()
  const seenMini = new Set()

  for (const rel of chunkFiles) {
    const chunk = readJson(rel)
    if (!Array.isArray(chunk)) {
      if (chunk !== null) errors.push(`${rel}: root must be an array`)
      continue
    }
    if (chunk.length !== 28) {
      errors.push(`${rel}: expected 28 oral questions, got ${chunk.length}`)
    }
    for (const q of chunk) {
      totalOral++
      if (seenOral.has(q.id)) errors.push(`${rel}: duplicate oral id ${q.id}`)
      seenOral.add(q.id)
      if (!VALID_BRANCHES.has(q.branchId)) {
        errors.push(`${q.id}: invalid branchId "${q.branchId}"`)
      }
      if (!q.title) errors.push(`${q.id}: empty title`)
      const a = q.answer
      if (!a || !a.summary || !Array.isArray(a.plan) || a.plan.length < 2 || !Array.isArray(a.norms) || a.norms.length < 1 || !Array.isArray(a.sections) || a.sections.length < 2 || !a.lawyerRole) {
        errors.push(`${q.id}: incomplete answer structure`)
      }
      if (!Array.isArray(q.miniQuiz) || q.miniQuiz.length !== 3) {
        errors.push(`${q.id}: expected 3 miniQuiz questions, got ${q.miniQuiz?.length}`)
      } else {
        for (const mq of q.miniQuiz) {
          totalMini++
          if (seenMini.has(mq.id)) errors.push(`${q.id}: duplicate miniQuiz id ${mq.id}`)
          seenMini.add(mq.id)
          if (!mq.prompt || !Array.isArray(mq.options) || mq.options.length < 3) {
            errors.push(`${mq.id}: invalid prompt/options`)
          }
          if (!Array.isArray(mq.correctIndices) || mq.correctIndices.length === 0) {
            errors.push(`${mq.id}: empty correctIndices`)
          }
          if (mq.selectionType === 'single' && mq.correctIndices?.length !== 1) {
            errors.push(`${mq.id}: single miniQuiz must have 1 correctIndex`)
          }
          if (!mq.normRef || !mq.explanation) {
            errors.push(`${mq.id}: missing normRef or explanation`)
          }
        }
      }
    }
  }

  if (totalOral !== 168) errors.push(`Total oral questions: expected 168, got ${totalOral}`)
  if (totalMini !== 504) errors.push(`Total miniQuiz questions: expected 504, got ${totalMini}`)
}

if (errors.length > 0) {
  console.error(`Validation FAILED with ${errors.length} error(s):`)
  for (const e of errors.slice(0, 50)) {
    console.error('  -', e)
  }
  if (errors.length > 50) {
    console.error(`  ... and ${errors.length - 50} more`)
  }
  process.exit(1)
}

console.log('Data validation PASSED.')
