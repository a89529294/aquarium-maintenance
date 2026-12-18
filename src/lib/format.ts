import type { waterTests } from '#/db/schema.ts'

type WaterTest = typeof waterTests.$inferSelect

// Pin the locale — ambient-locale toLocaleString would render differently in
// Node SSR vs a non-en-US browser and cause hydration mismatches.
const dateFmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' })
const dateTimeFmt = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export const formatDate = (d: Date | string | null | undefined) =>
  d ? dateFmt.format(new Date(d)) : '—'

export const formatDateTime = (d: Date | string | null | undefined) =>
  d ? dateTimeFmt.format(new Date(d)) : '—'

// Short one-line summary of a water test's non-null measurements
export function summarizeTest(test: WaterTest) {
  return (
    [
      test.ph && `pH ${test.ph}`,
      test.ammoniaPpm && `NH₃ ${test.ammoniaPpm}`,
      test.nitritePpm && `NO₂ ${test.nitritePpm}`,
      test.nitratePpm && `NO₃ ${test.nitratePpm}ppm`,
      test.tdsPpm && `TDS ${test.tdsPpm}`,
      test.temperatureC && `${test.temperatureC}°C`,
    ]
      .filter(Boolean)
      .join(' · ') || 'no values'
  )
}
