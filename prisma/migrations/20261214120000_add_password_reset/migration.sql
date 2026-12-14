-- AlterTable
ALTER TABLE "users" ADD COLUMN     "reset_token_expires" TIMESTAMP(6),
ADD COLUMN     "reset_token_hash" VARCHAR(64);
