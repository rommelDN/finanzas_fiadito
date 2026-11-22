-- Las tasas (TEA de interés y TEA moratoria) pasan de ser por cliente a ser por tienda.
ALTER TABLE `tienda`
  ADD COLUMN `tea_interes` DECIMAL(12, 7) NOT NULL DEFAULT 22,
  ADD COLUMN `tea_mora` DECIMAL(12, 7) NOT NULL DEFAULT 44;

ALTER TABLE `cliente`
  DROP COLUMN `tasa_interes`,
  DROP COLUMN `periodo_tasa`,
  DROP COLUMN `tasa_mora`,
  DROP COLUMN `periodo_tasa_mora`;
