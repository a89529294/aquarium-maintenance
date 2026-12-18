import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import {
  createTank as createTankRecord,
  deleteTank as deleteTankRecord,
  getTank as getTankRecord,
  listTanks,
  updateTank as updateTankRecord,
} from '#/lib/tanks.ts'
import { tankInput } from '#/lib/tanks-schema.ts'
import { authMiddleware } from './auth-middleware.ts'

export const getTanks = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(() => listTanks())

export const getTank = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(z.number())
  .handler(({ data }) => getTankRecord(data))

export const createTankFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(tankInput)
  .handler(({ data }) => createTankRecord(data))

export const updateTankFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(tankInput.and(z.object({ id: z.number() })))
  .handler(async ({ data }) => {
    const { id, ...input } = data
    return updateTankRecord(id, input)
  })

export const deleteTankFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.number())
  .handler(async ({ data }) => {
    await deleteTankRecord(data)
    return { ok: true }
  })
