/*
  Warnings:

  - You are about to drop the column `base_price` on the `services` table. All the data in the column will be lost.
  - You are about to drop the column `company_id` on the `services` table. All the data in the column will be lost.
  - You are about to drop the column `unit` on the `services` table. All the data in the column will be lost.
  - You are about to drop the `branch_service_prices` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `branch_id` to the `services` table without a default value. This is not possible if the table is not empty.
  - Added the required column `price` to the `services` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."branch_service_prices" DROP CONSTRAINT "branch_service_prices_branch_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."branch_service_prices" DROP CONSTRAINT "branch_service_prices_service_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."services" DROP CONSTRAINT "services_company_id_fkey";

-- DropIndex
DROP INDEX "public"."services_company_id_idx";

-- DropIndex
DROP INDEX "public"."services_company_id_is_active_idx";

-- AlterTable
ALTER TABLE "public"."branches" ADD COLUMN     "city" VARCHAR(150),
ADD COLUMN     "email" VARCHAR(255),
ADD COLUMN     "manager_id" BIGINT,
ADD COLUMN     "zip_code" VARCHAR(20);

-- AlterTable
ALTER TABLE "public"."services" DROP COLUMN "base_price",
DROP COLUMN "company_id",
DROP COLUMN "unit",
ADD COLUMN     "branch_id" BIGINT NOT NULL,
ADD COLUMN     "price" DECIMAL(10,2) NOT NULL;

-- DropTable
DROP TABLE "public"."branch_service_prices";

-- CreateTable
CREATE TABLE "public"."branch_schedules" (
    "id" BIGSERIAL NOT NULL,
    "branch_id" BIGINT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "is_closed" BOOLEAN NOT NULL DEFAULT false,
    "open_time" VARCHAR(5),
    "close_time" VARCHAR(5),

    CONSTRAINT "branch_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "branch_schedules_branch_id_weekday_key" ON "public"."branch_schedules"("branch_id", "weekday");

-- CreateIndex
CREATE INDEX "services_branch_id_idx" ON "public"."services"("branch_id");

-- CreateIndex
CREATE INDEX "services_branch_id_is_active_idx" ON "public"."services"("branch_id", "is_active");

-- AddForeignKey
ALTER TABLE "public"."branches" ADD CONSTRAINT "branches_manager_id_fkey" FOREIGN KEY ("manager_id") REFERENCES "public"."users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."branch_schedules" ADD CONSTRAINT "branch_schedules_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."services" ADD CONSTRAINT "services_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
