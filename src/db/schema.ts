import {
  pgTable,
  uuid,
  varchar,
  integer,
  timestamp,
} from 'drizzle-orm/pg-core';

export const vouchers = pgTable('vouchers', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: varchar('code', { length: 20 }).notNull().unique(),
  package_name: varchar('package_name', { length: 32 }).notNull(),
  initial_seconds: integer('initial_seconds').notNull(),
  remaining_seconds: integer('remaining_seconds').notNull(),
  expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
  status: varchar('status', { length: 16 }).notNull().default('ACTIVE'),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const transactions = pgTable('transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  order_id: varchar('order_id', { length: 64 }).notNull().unique(),
  voucher_id: uuid('voucher_id').references(() => vouchers.id, {
    onDelete: 'set null',
  }),
  package_name: varchar('package_name', { length: 32 }).notNull(),
  amount_idr: integer('amount_idr').notNull(),
  midtrans_transaction_id: varchar('midtrans_transaction_id', { length: 128 }),
  payment_status: varchar('payment_status', { length: 20 }).notNull().default('PENDING'),
  paid_at: timestamp('paid_at', { withTimezone: true }),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const usage_logs = pgTable('usage_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  voucher_id: uuid('voucher_id')
    .references(() => vouchers.id, { onDelete: 'cascade' })
    .notNull(),
  theme_slug: varchar('theme_slug', { length: 64 }).notNull(),
  audio_duration_sec: integer('audio_duration_sec').notNull(),
  action_type: varchar('action_type', { length: 32 }).notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type VoucherRecord = typeof vouchers.$inferSelect;
export type NewVoucherRecord = typeof vouchers.$inferInsert;
export type TransactionRecord = typeof transactions.$inferSelect;
export type UsageLogRecord = typeof usage_logs.$inferSelect;

