-- AlterTable: add COD payment method and idempotent stock tracking flag
ALTER TABLE `orders`
  MODIFY `paymentMethod` ENUM('STRIPE', 'PAYPAL', 'COD') NOT NULL,
  ADD COLUMN `stockDeducted` BOOLEAN NOT NULL DEFAULT false;
