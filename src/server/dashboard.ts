import { createServerFn } from '@tanstack/react-start'
import { desc } from 'drizzle-orm'
import { db } from '#/db/index.ts'
import { maintenanceLogs, rooms, tanks, waterTests } from '#/db/schema.ts'
import { authMiddleware } from './auth-middleware.ts'

export const getDashboardData = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(
  async () => {
    const [allRooms, allTanks, allTests, allLogs] = await Promise.all([
      db.select().from(rooms),
      db.select().from(tanks),
      db.select().from(waterTests).orderBy(desc(waterTests.testedAt)),
      db
        .select()
        .from(maintenanceLogs)
        .orderBy(desc(maintenanceLogs.performedAt)),
    ])

    return {
      rooms: allRooms,
      tanks: allTanks.map((tank) => ({
        ...tank,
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
      counts: {
        rooms: allRooms.length,
        tanks: allTanks.length,
        waterTests: allTests.length,
        maintenanceLogs: allLogs.length,
      },
    }
  },
)
