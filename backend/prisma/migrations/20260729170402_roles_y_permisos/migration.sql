/*
  Warnings:

  - You are about to drop the column `branch_id` on the `users` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "public"."UserType" AS ENUM ('STAFF', 'DRIVER');

-- CreateEnum
CREATE TYPE "public"."Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');

-- DropForeignKey
ALTER TABLE "public"."users" DROP CONSTRAINT "users_branch_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."users" DROP CONSTRAINT "users_role_id_fkey";

-- DropIndex
DROP INDEX "public"."users_branch_id_idx";

-- AlterTable
ALTER TABLE "public"."roles" ADD COLUMN     "color" VARCHAR(20) NOT NULL DEFAULT '#6366f1',
ADD COLUMN     "description" VARCHAR(255),
ADD COLUMN     "icon" VARCHAR(50) NOT NULL DEFAULT 'badge';

-- AlterTable
ALTER TABLE "public"."users" DROP COLUMN "branch_id",
ADD COLUMN     "address" VARCHAR(500),
ADD COLUMN     "birth_date" DATE,
ADD COLUMN     "dni" VARCHAR(30),
ADD COLUMN     "emergency_contact" VARCHAR(150),
ADD COLUMN     "emergency_phone" VARCHAR(30),
ADD COLUMN     "emergency_relation" VARCHAR(50),
ADD COLUMN     "gender" "public"."Gender",
ADD COLUMN     "hire_date" DATE,
ADD COLUMN     "license_expiry" DATE,
ADD COLUMN     "license_number" VARCHAR(50),
ADD COLUMN     "notes" VARCHAR(1000),
ADD COLUMN     "salary" DECIMAL(10,2),
ADD COLUMN     "shift" VARCHAR(100),
ADD COLUMN     "type" "public"."UserType" NOT NULL DEFAULT 'STAFF',
ADD COLUMN     "vehicle_plate" VARCHAR(20),
ADD COLUMN     "vehicle_type" VARCHAR(50),
ALTER COLUMN "role_id" DROP NOT NULL;

-- CreateTable
CREATE TABLE "public"."user_branches" (
    "user_id" BIGINT NOT NULL,
    "branch_id" BIGINT NOT NULL,

    CONSTRAINT "user_branches_pkey" PRIMARY KEY ("user_id","branch_id")
);

-- CreateTable
CREATE TABLE "public"."user_board_stations" (
    "user_id" BIGINT NOT NULL,
    "station_id" BIGINT NOT NULL,

    CONSTRAINT "user_board_stations_pkey" PRIMARY KEY ("user_id","station_id")
);

-- AddForeignKey
ALTER TABLE "public"."users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_branches" ADD CONSTRAINT "user_branches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_branches" ADD CONSTRAINT "user_branches_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_board_stations" ADD CONSTRAINT "user_board_stations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_board_stations" ADD CONSTRAINT "user_board_stations_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "public"."board_stations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
