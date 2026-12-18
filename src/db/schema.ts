import { relations } from 'drizzle-orm'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import {
  date,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

export const maintenanceType = pgEnum('maintenance_type', [
  'water_change',
  'filter_clean',
])

export const rooms = pgTable('rooms', {
  id: serial().primaryKey(),
  name: text().notNull(),
})

export const tanks = pgTable('tanks', {
  id: serial().primaryKey(),
  roomId: integer('room_id').references(() => rooms.id, {
    onDelete: 'set null',
  }),
  name: text().notNull(),
  lengthCm: integer('length_cm'),
  widthCm: integer('width_cm'),
  heightCm: integer('height_cm'),
  setupDate: date('setup_date'),
  notes: text(),
  primaryPhotoId: integer('primary_photo_id').references(
    (): AnyPgColumn => photos.id,
    { onDelete: 'set null' },
  ),
})

export const photos = pgTable('photos', {
  id: serial().primaryKey(),
  tankId: integer('tank_id').references(() => tanks.id, {
    onDelete: 'set null',
  }),
  objectKey: text('object_key').notNull(),
  uploadedAt: timestamp('uploaded_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  caption: text(),
})

export const waterTests = pgTable('water_tests', {
  id: serial().primaryKey(),
  tankId: integer('tank_id')
    .notNull()
    .references(() => tanks.id, { onDelete: 'cascade' }),
  testedAt: timestamp('tested_at', { withTimezone: true }).notNull(),
  ph: numeric('ph'),
  ammoniaPpm: numeric('ammonia_ppm'),
  nitritePpm: numeric('nitrite_ppm'),
  nitratePpm: numeric('nitrate_ppm'),
  tdsPpm: numeric('tds_ppm'),
  temperatureC: numeric('temperature_c'),
})

export const maintenanceLogs = pgTable('maintenance_logs', {
  id: serial().primaryKey(),
  tankId: integer('tank_id')
    .notNull()
    .references(() => tanks.id, { onDelete: 'cascade' }),
  performedAt: timestamp('performed_at', { withTimezone: true }).notNull(),
  type: maintenanceType('type').notNull(),
  notes: text(),
})

export const users = pgTable('users', {
  id: serial().primaryKey(),
  username: text().notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const sessions = pgTable('sessions', {
  id: text().primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
})

export const roomsRelations = relations(rooms, ({ many }) => ({
  tanks: many(tanks),
}))

export const tanksRelations = relations(tanks, ({ one, many }) => ({
  room: one(rooms, { fields: [tanks.roomId], references: [rooms.id] }),
  primaryPhoto: one(photos, {
    fields: [tanks.primaryPhotoId],
    references: [photos.id],
  }),
  photos: many(photos),
  waterTests: many(waterTests),
  maintenanceLogs: many(maintenanceLogs),
}))

export const photosRelations = relations(photos, ({ one }) => ({
  tank: one(tanks, { fields: [photos.tankId], references: [tanks.id] }),
}))

export const waterTestsRelations = relations(waterTests, ({ one }) => ({
  tank: one(tanks, { fields: [waterTests.tankId], references: [tanks.id] }),
}))

export const maintenanceLogsRelations = relations(
  maintenanceLogs,
  ({ one }) => ({
    tank: one(tanks, {
      fields: [maintenanceLogs.tankId],
      references: [tanks.id],
    }),
  }),
)

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}))
