import { asc, desc, eq } from 'drizzle-orm'
import { db } from '#/db/index.ts'
import { maintenanceLogs, rooms, tanks, waterTests } from '#/db/schema.ts'

import type { TankInput } from './tanks-schema.ts'
import { tankVolumeLiters } from './units.ts'

export type { TankInput }

// Attach the derived "last X" values used by list pages and the detail header
export function withDerived<
  T extends {
    id: number
    lengthCm: number | null
    widthCm: number | null
    heightCm: number | null
  },
  TTest extends { tankId: number },
  TLog extends { tankId: number; type: string },
>(tank: T, tests: TTest[], logs: TLog[]) {
  return {
    ...tank,
    volumeLiters: tankVolumeLiters(tank),
    latestTest: tests.find((t) => t.tankId === tank.id) ?? null,
    lastWaterChange:
      logs.find((l) => l.tankId === tank.id && l.type === 'water_change') ??
      null,
    lastFilterClean:
      logs.find((l) => l.tankId === tank.id && l.type === 'filter_clean') ??
      null,
  }
}

export async function listTanks() {
  const [allTanks, allTests, allLogs, allRooms] = await Promise.all([
    db.select().from(tanks).orderBy(asc(tanks.name)),
    db.select().from(waterTests).orderBy(desc(waterTests.testedAt)),
    db
      .select()
      .from(maintenanceLogs)
      .orderBy(desc(maintenanceLogs.performedAt)),
    db.select().from(rooms).orderBy(asc(rooms.name)),
  ])

  const roomNameById = new Map(allRooms.map((r) => [r.id, r.name]))

  return {
    rooms: allRooms,
    tanks: allTanks.map((tank) => ({
      ...withDerived(tank, allTests, allLogs),
      roomName:
        tank.roomId === null ? null : (roomNameById.get(tank.roomId) ?? null),
    })),
  }
}

export async function getTank(id: number) {
  const [tankRows, tests, logs] = await Promise.all([
    db.select().from(tanks).where(eq(tanks.id, id)).limit(1),
    db
      .select()
      .from(waterTests)
      .where(eq(waterTests.tankId, id))
      .orderBy(desc(waterTests.testedAt)),
    db
      .select()
      .from(maintenanceLogs)
      .where(eq(maintenanceLogs.tankId, id))
      .orderBy(desc(maintenanceLogs.performedAt)),
  ])

  const tank = tankRows.at(0)
  if (!tank) return null

  const room =
    tank.roomId === null
      ? null
      : ((
          await db
            .select()
            .from(rooms)
            .where(eq(rooms.id, tank.roomId))
            .limit(1)
        ).at(0) ?? null)

  return {
    ...withDerived(tank, tests, logs),
    room,
    waterTests: tests,
    maintenanceLogs: logs,
  }
}

export async function createTank(input: TankInput) {
  const [tank] = await db.insert(tanks).values(input).returning()
  return tank
}

export async function updateTank(id: number, input: TankInput) {
  const tank = await db
    .update(tanks)
    .set(input)
    .where(eq(tanks.id, id))
    .returning()
  return tank.at(0) ?? null
}

// Deleting a tank cascades water tests and maintenance logs;
// photos.tank_id becomes null (schema handles both)
export async function deleteTank(id: number) {
  await db.delete(tanks).where(eq(tanks.id, id))
}
