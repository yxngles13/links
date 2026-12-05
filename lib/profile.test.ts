// lib/profile.test.ts — run with `npm test`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isMissingColumn, staleMatchIds } from './profile.ts'

test('stale matches exclude saved rows and kept opportunities', () => {
  const rows = [
    { id: '1', opportunity_id: 'a', saved_at: null },
    { id: '2', opportunity_id: 'b', saved_at: '2026-10-01' },
    { id: '3', opportunity_id: 'c', saved_at: null },
  ]
  assert.deepEqual(staleMatchIds(rows, new Set(['a'])), ['3'])
})

test('picked matches are never stale', () => {
  const rows = [
    { id: '1', opportunity_id: 'a', saved_at: null, picked_at: '2026-11-23T10:00:00Z' },
    { id: '2', opportunity_id: 'b', saved_at: null, picked_at: null },
    { id: '3', opportunity_id: 'c', saved_at: null },
  ]
  assert.deepEqual(staleMatchIds(rows, new Set()), ['2', '3'])
})

test('missing column errors are recognised', () => {
  assert.equal(isMissingColumn({ code: '42703' }), true)
  assert.equal(isMissingColumn({ message: 'column match_recommendations.picked_at does not exist' }), true)
  assert.equal(isMissingColumn({ code: 'PGRST205' }), false)
  assert.equal(isMissingColumn(null), false)
})
