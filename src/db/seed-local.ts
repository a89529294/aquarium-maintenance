import { randomBytes, scryptSync } from 'node:crypto'
import { db } from './index.ts'
import {
  maintenanceLogs,
  photos,
  rooms,
  sessions,
  tanks,
  users,
  waterTests,
} from './schema.ts'

const daysAgo = (days: number, hours = 0) =>
  new Date(Date.now() - days * 86_400_000 - hours * 3_600_000)

// Wipe everything in dependency order so re-seeding is safe
await db.delete(photos)
await db.delete(waterTests)
await db.delete(maintenanceLogs)
await db.delete(tanks)
await db.delete(sessions)
await db.delete(users)
await db.delete(rooms)

// Single account (password: admin123, scrypt salt:hash format)
const salt = randomBytes(16).toString('hex')
const passwordHash = `${salt}:${scryptSync('admin123', salt, 64).toString('hex')}`
await db.insert(users).values({ username: 'admin', passwordHash })

const [livingRoom, bedroom, office] = await db
  .insert(rooms)
  .values([{ name: 'Living Room' }, { name: 'Bedroom' }, { name: 'Office' }])
  .returning()

const [community, betta, shrimp, quarantine] = await db
  .insert(tanks)
  .values([
    {
      roomId: livingRoom.id,
      name: 'Community Tank',
      lengthCm: 100,
      widthCm: 40,
      heightCm: 50,
      setupDate: '2024-03-15',
      notes: 'Cardinal tetras and corydoras',
    },
    {
      roomId: bedroom.id,
      name: 'Betta Tank',
      lengthCm: 40,
      widthCm: 25,
      heightCm: 40,
      setupDate: '2024-09-01',
      notes: 'Planted, low flow',
    },
    {
      roomId: office.id,
      name: 'Shrimp Tank',
      lengthCm: 50,
      widthCm: 25,
      heightCm: 20,
      setupDate: '2025-02-10',
      notes: 'Cherry shrimp colony',
    },
    {
      roomId: null,
      name: 'Quarantine Tank',
      lengthCm: 50,
      widthCm: 40,
      heightCm: 30,
      setupDate: '2025-06-01',
      notes: 'Unassigned - holding new arrivals',
    },
  ])
  .returning()

await db.insert(waterTests).values([
  // Community: ~weekly, nitrate creeping up between water changes
  {
    tankId: community.id,
    testedAt: daysAgo(55),
    ph: '7.2',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '5',
    tdsPpm: '280',
    temperatureC: '25',
  },
  {
    tankId: community.id,
    testedAt: daysAgo(48),
    ph: '7.2',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '10',
    tdsPpm: '285',
    temperatureC: '25.5',
  },
  {
    tankId: community.id,
    testedAt: daysAgo(41),
    ph: '7.1',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '15',
    tdsPpm: '290',
    temperatureC: '25',
  },
  {
    tankId: community.id,
    testedAt: daysAgo(34),
    ph: '7.1',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '20',
    tdsPpm: '300',
    temperatureC: '25.5',
  },
  {
    tankId: community.id,
    testedAt: daysAgo(27),
    ph: '7.0',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '25',
    tdsPpm: '310',
    temperatureC: '26',
  },
  {
    tankId: community.id,
    testedAt: daysAgo(20),
    ph: '7.2',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '10',
    tdsPpm: '285',
    temperatureC: '25.5',
  },
  {
    tankId: community.id,
    testedAt: daysAgo(13),
    ph: '7.2',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '15',
    tdsPpm: '290',
    temperatureC: '25',
  },
  {
    tankId: community.id,
    testedAt: daysAgo(6),
    ph: '7.2',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '20',
    tdsPpm: '295',
    temperatureC: '25.5',
  },
  // Betta
  {
    tankId: betta.id,
    testedAt: daysAgo(40),
    ph: '7.0',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '5',
    tdsPpm: '180',
    temperatureC: '26',
  },
  {
    tankId: betta.id,
    testedAt: daysAgo(26),
    ph: '7.0',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '10',
    tdsPpm: '190',
    temperatureC: '26.5',
  },
  {
    tankId: betta.id,
    testedAt: daysAgo(12),
    ph: '6.9',
    ammoniaPpm: '0.25',
    nitritePpm: '0',
    nitratePpm: '10',
    tdsPpm: '195',
    temperatureC: '26',
  },
  {
    tankId: betta.id,
    testedAt: daysAgo(2),
    ph: '7.0',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '5',
    tdsPpm: '185',
    temperatureC: '26',
  },
  // Shrimp
  {
    tankId: shrimp.id,
    testedAt: daysAgo(30),
    ph: '7.4',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '5',
    tdsPpm: '240',
    temperatureC: '24',
  },
  {
    tankId: shrimp.id,
    testedAt: daysAgo(9),
    ph: '7.4',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '10',
    tdsPpm: '245',
    temperatureC: '24',
  },
  // Quarantine: one full test and one quick nitrate-only check
  {
    tankId: quarantine.id,
    testedAt: daysAgo(5),
    ph: '7.3',
    ammoniaPpm: '0',
    nitritePpm: '0',
    nitratePpm: '10',
    tdsPpm: '260',
    temperatureC: '25',
  },
  { tankId: quarantine.id, testedAt: daysAgo(1), nitratePpm: '5' },
])

await db.insert(maintenanceLogs).values([
  // Community: weekly water changes, filter cleans ~3 weeks apart
  {
    tankId: community.id,
    performedAt: daysAgo(63),
    type: 'filter_clean',
    notes: 'Rinsed sponge in tank water',
  },
  { tankId: community.id, performedAt: daysAgo(56), type: 'water_change' },
  { tankId: community.id, performedAt: daysAgo(49), type: 'water_change' },
  {
    tankId: community.id,
    performedAt: daysAgo(42),
    type: 'filter_clean',
    notes: 'Replaced filter floss',
  },
  { tankId: community.id, performedAt: daysAgo(35), type: 'water_change' },
  { tankId: community.id, performedAt: daysAgo(28), type: 'water_change' },
  { tankId: community.id, performedAt: daysAgo(21), type: 'water_change' },
  { tankId: community.id, performedAt: daysAgo(14), type: 'water_change' },
  {
    tankId: community.id,
    performedAt: daysAgo(7),
    type: 'water_change',
    notes: 'Also trimmed stem plants',
  },
  // Betta
  { tankId: betta.id, performedAt: daysAgo(38), type: 'water_change' },
  { tankId: betta.id, performedAt: daysAgo(24), type: 'water_change' },
  { tankId: betta.id, performedAt: daysAgo(18), type: 'filter_clean' },
  { tankId: betta.id, performedAt: daysAgo(10), type: 'water_change' },
  // Shrimp
  { tankId: shrimp.id, performedAt: daysAgo(28), type: 'water_change' },
  {
    tankId: shrimp.id,
    performedAt: daysAgo(14),
    type: 'filter_clean',
    notes: 'Gentle squeeze of sponge only',
  },
  { tankId: shrimp.id, performedAt: daysAgo(7), type: 'water_change' },
  // Quarantine
  { tankId: quarantine.id, performedAt: daysAgo(3), type: 'water_change' },
])

const counts = await Promise.all([
  db.$count(rooms),
  db.$count(tanks),
  db.$count(waterTests),
  db.$count(maintenanceLogs),
  db.$count(users),
])
console.log(
  `Seeded: ${counts[0]} rooms, ${counts[1]} tanks, ${counts[2]} water tests, ` +
    `${counts[3]} maintenance logs, ${counts[4]} user (admin / admin123)`,
)
