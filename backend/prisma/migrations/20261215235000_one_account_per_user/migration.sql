DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM "Account"
    GROUP BY "userId"
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Cannot enforce one account per user: duplicate Account.userId values exist. Reconcile duplicate accounts before retrying this migration.';
  END IF;
END $$;

CREATE UNIQUE INDEX "Account_userId_key" ON "Account"("userId");
