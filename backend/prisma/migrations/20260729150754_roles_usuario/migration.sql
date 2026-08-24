/*
  Warnings:

  - You are about to drop the column `action` on the `permissions` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[uuid]` on the table `roles` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `name` to the `permissions` table without a default value. This is not possible if the table is not empty.
  - The required column `uuid` was added to the `roles` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- AlterTable
ALTER TABLE "public"."permissions" DROP COLUMN "action",
ADD COLUMN     "name" VARCHAR(150) NOT NULL;

-- AlterTable
ALTER TABLE "public"."roles" ADD COLUMN     "has_all_permissions" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "uuid" UUID NOT NULL;

-- DropEnum
DROP TYPE "public"."Action";

-- CreateIndex
CREATE UNIQUE INDEX "roles_uuid_key" ON "public"."roles"("uuid");
