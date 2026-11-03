import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
export const shops=sqliteTable("shops",{id:text().primaryKey(),config:text().notNull(),version:integer().notNull()});
export const users=sqliteTable("users",{id:text().primaryKey(),name:text().notNull(),email:text().unique().notNull(),hash:text().notNull(),salt:text().notNull(),shop:text()});
export const sessions=sqliteTable("sessions",{token:text().primaryKey(),user:text().notNull(),expires:integer().notNull()});
export const bookings=sqliteTable("bookings",{id:text().primaryKey(),shop:text().notNull(),user:text().notNull(),client:text().notNull(),date:text().notNull(),start:integer().notNull(),duration:integer().notNull(),price:integer().notNull(),cut:text().notNull(),beard:integer().notNull(),brow:integer().notNull(),description:text().notNull(),photo:text(),status:text().notNull(),rating:integer()});
