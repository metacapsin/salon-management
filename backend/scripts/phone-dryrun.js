// DRY RUN ONLY. Reads every stored mobile number and reports which ones are not in the standard 10-digit form
// and what they WOULD become. It NEVER writes, updates or deletes anything (only find / countDocuments are used).
//
// Usage (from the backend folder):
//   node scripts/phone-dryrun.js                 -> uses MONGO_URI from .env (your local dev database)
//   MONGO_URI="mongodb://..." node scripts/phone-dryrun.js   -> any other database (e.g. a copy of production)
//   node scripts/phone-dryrun.js --json report.json          -> also saves the full list as a file
//
// Meaning of the result:
//   OK            already 10 digits, first digit 6-9  (nothing to do)
//   AUTO_FIX      can be converted safely, e.g. "+91 98100 10000" -> "9810010000"
//   CONFLICT      would become a number that another record already has (unique phone) -> a person must decide
//   NEEDS_REVIEW  cannot be converted, e.g. "876754324" (9 digits) -> a person must find the right number
const fs = require('fs')
const path = require('path')
const mongoose = require('mongoose')
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true })

const OK = /^[6-9]\d{9}$/
const CONVERTIBLE = /^(?:\+?91)?([6-9]\d{9})$/

// collection -> phone field(s). "unique" = the collection must never hold the same number twice.
const TARGETS = [
  { collection: 'customers', fields: ['phone'], unique: true },
  { collection: 'salons', fields: ['ownerContact.phone'], label: 'salon owner phone' },
  { collection: 'staffs', fields: ['phone'] },
  { collection: 'users', fields: ['phone'] },
  { collection: 'bookings', fields: ['customerPhone'] },
  { collection: 'invoices', fields: ['customerPhone'] },
  { collection: 'customerpackages', fields: ['customerPhone'] },
  { collection: 'customermemberships', fields: ['customerPhone'] },
  { collection: 'contactinquiries', fields: ['phone'] },
]

const get = (doc, dotted) => dotted.split('.').reduce((o, k) => (o == null ? o : o[k]), doc)

function propose(value) {
  const compact = String(value).replace(/[\s()-]/g, '')
  const m = CONVERTIBLE.exec(compact)
  return m ? m[1] : null
}

function describeConnection(uri) {
  try {
    const u = new URL(uri)
    return `${u.protocol}//${u.hostname}${u.port ? `:${u.port}` : ''}${u.pathname}  (credentials hidden)`
  } catch {
    return '(could not parse MONGO_URI)'
  }
}

async function main() {
  const uri = process.env.MONGO_URI
  if (!uri) throw new Error('MONGO_URI is not set.')
  const jsonIndex = process.argv.indexOf('--json')
  const jsonFile = jsonIndex > -1 ? process.argv[jsonIndex + 1] : null

  console.log('DRY RUN - nothing will be changed.')
  console.log('Database:', describeConnection(uri))
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
  const db = mongoose.connection.db
  console.log('Connected to database name:', db.databaseName, '\n')
  const existing = new Set((await db.listCollections().toArray()).map((c) => c.name))

  const report = []
  const totals = { OK: 0, AUTO_FIX: 0, CONFLICT: 0, NEEDS_REVIEW: 0 }

  for (const target of TARGETS) {
    if (!existing.has(target.collection)) continue
    const col = db.collection(target.collection)
    // Every current value, so a proposed number can be checked against numbers that already exist.
    const taken = new Set()
    if (target.unique) for await (const d of col.find({}, { projection: { phone: 1 } })) if (typeof d.phone === 'string') taken.add(d.phone)
    const seenProposals = new Map() // proposed number -> first record id, to catch two records becoming the same number

    for (const field of target.fields) {
      let checked = 0
      for await (const doc of col.find({ [field]: { $type: 'string' } }, { projection: { [field]: 1 } })) {
        const value = get(doc, field)
        if (value === '') continue // an empty optional phone is fine
        checked++
        if (OK.test(value)) { totals.OK++; continue }
        const fixed = propose(value)
        let status = 'NEEDS_REVIEW'
        let note = 'cannot be turned into a valid 10-digit number'
        if (fixed) {
          status = 'AUTO_FIX'
          note = ''
          if (target.unique && (taken.has(fixed) || seenProposals.has(fixed))) {
            status = 'CONFLICT'
            note = 'another record already has (or will get) this number'
          }
          seenProposals.set(fixed, String(doc._id))
        }
        totals[status]++
        report.push({ collection: target.collection, field, id: String(doc._id), current: value, proposed: fixed, status, note })
      }
      if (!checked) console.log(`  ${target.collection}.${field}: no values`)
    }
  }

  console.log('Records that are NOT in the standard form:')
  if (!report.length) console.log('  none')
  for (const r of report) {
    const arrow = r.proposed ? `-> ${r.proposed}` : '-> (no safe conversion)'
    console.log(`  [${r.status.padEnd(12)}] ${r.collection}.${r.field}  id=${r.id}  ${JSON.stringify(r.current)} ${arrow}${r.note ? `   (${r.note})` : ''}`)
  }
  console.log('\nSummary:', JSON.stringify(totals))
  console.log('Nothing was written. To apply changes a separate, reviewed step would be needed.')
  if (jsonFile) {
    fs.writeFileSync(jsonFile, JSON.stringify({ database: db.databaseName, generatedAt: new Date().toISOString(), totals, records: report }, null, 2))
    console.log('Full list saved to', jsonFile)
  }
  await mongoose.disconnect()
}

main().catch((error) => {
  console.error('Failed:', error.message)
  process.exit(1)
})
