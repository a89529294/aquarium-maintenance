import { asc } from 'drizzle-orm'
import { db } from '#/db/index.ts'
import { rooms, tanks } from '#/db/schema.ts'

export async function getNavTree() {
  const [allRooms, allTanks] = await Promise.all([
    db.select().from(rooms).orderBy(asc(rooms.name)),
    db
      .select({ id: tanks.id, name: tanks.name, roomId: tanks.roomId })
      .from(tanks)
      .orderBy(asc(tanks.name)),
  ])
  return { rooms: allRooms, tanks: allTanks }
}
