-- CreateEnum
CREATE TYPE "EmploymentStatus" AS ENUM ('active', 'terminated');

-- CreateEnum
CREATE TYPE "TerminationType" AS ENUM ('resignation', 'dismissal', 'end_of_contract', 'retirement', 'redundancy', 'other');

-- DropIndex
DROP INDEX "policy_chunks_embedding_idx";

-- AlterTable
ALTER TABLE "employees" ADD COLUMN     "status" "EmploymentStatus" NOT NULL DEFAULT 'active',
ADD COLUMN     "terminatedAt" TIMESTAMP(3),
ADD COLUMN     "terminatedById" TEXT,
ADD COLUMN     "terminationReason" TEXT,
ADD COLUMN     "terminationType" "TerminationType";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "employees_status_idx" ON "employees"("status");
