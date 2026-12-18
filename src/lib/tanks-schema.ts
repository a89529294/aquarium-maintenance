import { z } from 'zod'

// Shared by server validation, lib TankInput, and the client form — no db
// imports so it stays client-bundle-safe.
export const tankInput = z
  .object({
    name: z.string().trim().min(1, 'Name is required'),
    roomId: z.number().nullable(),
    lengthCm: z.number().int().positive().nullable(),
    widthCm: z.number().int().positive().nullable(),
    heightCm: z.number().int().positive().nullable(),
    setupDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .nullable(),
    notes: z.string().nullable(),
  })
  .refine(
    (d) =>
      [d.lengthCm, d.widthCm, d.heightCm].every((v) => v === null) ||
      [d.lengthCm, d.widthCm, d.heightCm].every((v) => v !== null),
    { message: 'Provide all three dimensions or none' },
  )

export type TankInput = z.infer<typeof tankInput>
