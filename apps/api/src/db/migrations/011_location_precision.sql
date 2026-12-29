ALTER TABLE applications ADD COLUMN "pointPrecision" text NOT NULL DEFAULT 'point'
 CHECK ("pointPrecision" IN ('point','street','neighborhood','city'));
