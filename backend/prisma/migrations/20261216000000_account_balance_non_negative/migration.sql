DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "Account"
    WHERE "balance" < 0
  ) THEN
    RAISE EXCEPTION
      'Cannot enforce non-negative account balances: negative balances exist. Reconcile them before retrying this migration.';
  END IF;
END $$;

ALTER TABLE "Account"
ADD CONSTRAINT "Account_balance_non_negative_check"
CHECK ("balance" >= 0);
