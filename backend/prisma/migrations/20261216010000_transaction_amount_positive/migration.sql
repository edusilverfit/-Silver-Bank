DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "Transaction"
    WHERE "amount" <= 0
  ) THEN
    RAISE EXCEPTION
      'Cannot enforce positive transaction amounts: zero or negative transaction amounts exist. Reconcile them before retrying this migration.';
  END IF;
END $$;

ALTER TABLE "Transaction"
ADD CONSTRAINT "Transaction_amount_positive_check"
CHECK ("amount" > 0);
