import { asc, desc } from 'drizzle-orm'
import { db } from '#/db/index.ts'
import { maintenanceLogs, rooms, tanks, waterTests } from '#/db/schema.ts'

import { summarizeTest } from './format.ts'
import { tankVolumeLiters } from './units.ts'

export async function getDashboard() {
  const [allRooms, allTanks, allTests, allLogs] = await Promise.all([
    db.select().from(rooms).orderBy(asc(rooms.name)),
    db.select().from(tanks).orderBy(asc(tanks.name)),
    db.select().from(waterTests).orderBy(desc(waterTests.testedAt)),
    db
      .select()
      .from(maintenanceLogs)
      .orderBy(desc(maintenanceLogs.performedAt)),
  ])

  const tankNameById = new Map(allTanks.map((t) => [t.id, t.name]))

  const recentActivity = [
    ...allLogs.map((log) => ({
      kind: log.type,
      at: log.performedAt,
      tankId: log.tankId,
      detail: log.notes,
    })),
    ...allTests.map((test) => ({
      kind: 'water_test' as const,
      at: test.testedAt,
      tankId: test.tankId,
      detail: summarizeTest(test),
    })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 10)
    .map((item) => ({
      ...item,
      tankName: tankNameById.get(item.tankId) ?? 'Deleted tank',
    }))

  return {
    rooms: allRooms,
    tanks: allTanks.map((tank) => ({
      ...tank,
      volumeLiters: tankVolumeLiters(tank),
      latestTest: allTests.find((t) => t.tankId === tank.id) ?? null,
      lastWaterChange:
        allLogs.find(
          (l) => l.tankId === tank.id && l.type === 'water_change',
        ) ?? null,
      lastFilterClean:
        allLogs.find(
          (l) => l.tankId === tank.id && l.type === 'filter_clean',
        ) ?? null,
    })),
    recentActivity,
    counts: {
      rooms: allRooms.length,
      tanks: allTanks.length,
      waterTests: allTests.length,
      maintenanceLogs: allLogs.length,
    },
  }
}
