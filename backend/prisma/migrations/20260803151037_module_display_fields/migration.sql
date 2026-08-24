/*
  Warnings:

  - Added the required column `label` to the `modules` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."modules" ADD COLUMN     "color" VARCHAR(20) NOT NULL DEFAULT '#6366f1',
ADD COLUMN     "icon" VARCHAR(50) NOT NULL DEFAULT 'folder',
ADD COLUMN     "label" VARCHAR(150) NOT NULL,
ADD COLUMN     "position" INTEGER NOT NULL DEFAULT 0;
