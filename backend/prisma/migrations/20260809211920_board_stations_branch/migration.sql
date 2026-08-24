/*
  Warnings:

  - You are about to drop the column `company_id` on the `board_stations` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[branch_id,key]` on the table `board_stations` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `branch_id` to the `board_stations` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."board_stations" DROP CONSTRAINT "board_stations_company_id_fkey";

-- DropIndex
DROP INDEX "public"."board_stations_company_id_key_key";

-- DropIndex
DROP INDEX "public"."board_stations_company_id_position_idx";

-- AlterTable
ALTER TABLE "public"."board_stations" DROP COLUMN "company_id",
ADD COLUMN     "branch_id" BIGINT NOT NULL;

-- CreateIndex
CREATE INDEX "board_stations_branch_id_position_idx" ON "public"."board_stations"("branch_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "board_stations_branch_id_key_key" ON "public"."board_stations"("branch_id", "key");

-- AddForeignKey
ALTER TABLE "public"."board_stations" ADD CONSTRAINT "board_stations_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "public"."branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
