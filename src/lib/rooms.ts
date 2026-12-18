import { asc, eq } from 'drizzle-orm'
import { db } from '#/db/index.ts'
import { rooms, tanks } from '#/db/schema.ts'
import { tankVolumeLiters } from './units.ts'

export async function listRoomsWithCounts() {
  const [allRooms, allTanks] = await Promise.all([
    db.select().from(rooms).orderBy(asc(rooms.name)),
    db.select({ roomId: tanks.roomId }).from(tanks),
  ])
  return allRooms.map((room) => ({
    ...room,
    tankCount: allTanks.filter((t) => t.roomId === room.id).length,
  }))
}

export async function getRoom(id: number) {
  const roomRows = await db
    .select()
    .from(rooms)
    .where(eq(rooms.id, id))
    .limit(1)
  const room = roomRows.at(0)
  if (!room) return null

  const roomTanks = await db
    .select()
    .from(tanks)
    .where(eq(tanks.roomId, id))
    .orderBy(asc(tanks.name))
  return {
    ...room,
    tanks: roomTanks.map((tank) => ({
      ...tank,
      volumeLiters: tankVolumeLiters(tank),
    })),
  }
}

export async function createRoom(name: string) {
  const [room] = await db.insert(rooms).values({ name }).returning()
  return room
}

export async function renameRoom(id: number, name: string) {
  await db.update(rooms).set({ name }).where(eq(rooms.id, id))
}

// Deleting a room sets tanks.room_id to null (schema: onDelete 'set null')
export async function deleteRoom(id: number) {
  await db.delete(rooms).where(eq(rooms.id, id))
}
