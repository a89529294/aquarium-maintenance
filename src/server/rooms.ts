import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import {
  createRoom as createRoomRecord,
  deleteRoom as deleteRoomRecord,
  getRoom as getRoomRecord,
  listRoomsWithCounts,
  renameRoom,
} from '#/lib/rooms.ts'
import { authMiddleware } from './auth-middleware.ts'

const roomName = z.string().trim().min(1, 'Name is required')

export const getRooms = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(() => listRoomsWithCounts())

export const getRoom = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(z.number())
  .handler(({ data }) => getRoomRecord(data))

export const createRoomFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ name: roomName }))
  .handler(({ data }) => createRoomRecord(data.name))

export const updateRoomFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.number(), name: roomName }))
  .handler(async ({ data }) => {
    await renameRoom(data.id, data.name)
    return { ok: true }
  })

export const deleteRoomFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.number())
  .handler(async ({ data }) => {
    await deleteRoomRecord(data)
    return { ok: true }
  })
