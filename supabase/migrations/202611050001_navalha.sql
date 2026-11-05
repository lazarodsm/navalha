BEGIN;
CREATE SCHEMA navalha;
SET LOCAL search_path = navalha, pg_catalog;
CREATE TABLE "bookings" (
	"id" text PRIMARY KEY NOT NULL,
	"shop" text NOT NULL,
	"user" text NOT NULL,
	"client" text NOT NULL,
	"date" text NOT NULL,
	"start" integer NOT NULL,
	"duration" integer NOT NULL,
	"price" integer NOT NULL,
	"cut" text NOT NULL,
	"beard" integer NOT NULL,
	"brow" integer NOT NULL,
	"description" text NOT NULL,
	"photo" text,
	"status" text NOT NULL
);

CREATE TABLE "sessions" (
	"token" text PRIMARY KEY NOT NULL,
	"user" text NOT NULL,
	"expires" bigint NOT NULL
);

CREATE TABLE "shops" (
	"id" text PRIMARY KEY NOT NULL,
	"config" text NOT NULL,
	"version" integer NOT NULL
);

CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"hash" text NOT NULL,
	"salt" text NOT NULL,
	"shop" text
);

CREATE UNIQUE INDEX "users_email_unique" ON "users" ("email");
ALTER TABLE "bookings" ADD "rating" integer;
ALTER TABLE "bookings" ADD "barber" text;
ALTER TABLE "bookings" ADD "barberName" text;
ALTER TABLE "users" ADD "role" text DEFAULT 'customer' NOT NULL;
ALTER TABLE "users" ADD "active" integer DEFAULT 1 NOT NULL;
ALTER TABLE "users" ADD "photoKey" text;
ALTER TABLE "users" ADD "photoPreset" text;
CREATE TABLE files (key text PRIMARY KEY, content bytea NOT NULL, mime text NOT NULL);
COMMIT;

