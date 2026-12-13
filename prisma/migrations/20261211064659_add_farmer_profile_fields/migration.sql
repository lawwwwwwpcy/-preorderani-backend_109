-- AlterTable
ALTER TABLE "harvests" ADD COLUMN     "harvest_image_url" TEXT;

-- AlterTable
ALTER TABLE "invoices" ADD COLUMN     "downpayment_due" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "remaining_balance" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "total_amount" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "about_farm" TEXT,
ADD COLUMN     "farming_experience" VARCHAR(100);

-- CreateTable
CREATE TABLE "reviews" (
    "review_id" SERIAL NOT NULL,
    "pre_order_id" INTEGER NOT NULL,
    "consumer_id" INTEGER NOT NULL,
    "farmer_id" INTEGER NOT NULL,
    "harvest_id" INTEGER NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("review_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "reviews_pre_order_id_key" ON "reviews"("pre_order_id");

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_pre_order_id_fkey" FOREIGN KEY ("pre_order_id") REFERENCES "pre_orders"("pre_order_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_consumer_id_fkey" FOREIGN KEY ("consumer_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_farmer_id_fkey" FOREIGN KEY ("farmer_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_harvest_id_fkey" FOREIGN KEY ("harvest_id") REFERENCES "harvests"("harvest_id") ON DELETE RESTRICT ON UPDATE CASCADE;
