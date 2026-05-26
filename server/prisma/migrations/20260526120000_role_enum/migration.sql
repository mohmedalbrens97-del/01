-- CreateEnum
CREATE TYPE "Role" AS ENUM ('admin', 'manager', 'employee');

-- AlterTable: convert users.role from TEXT to the Role enum in place,
-- preserving existing values (drop the text default, cast, re-add the
-- default as the enum literal). This avoids the drop-and-recreate that
-- `prisma migrate dev` proposes by default, which would reset every role.
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role" USING ("role"::"Role");
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'employee';
