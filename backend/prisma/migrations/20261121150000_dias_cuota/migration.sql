-- El período de las cuotas pasa de un enum (mensual, bimestral...) a días entre cuotas (7, 14, 21 o 30).
ALTER TABLE `compra` ADD COLUMN `dias_cuota` SMALLINT NOT NULL DEFAULT 30;

UPDATE `compra` SET `dias_cuota` = CASE `periodo_cuota`
  WHEN 'DIARIA' THEN 1
  WHEN 'QUINCENAL' THEN 15
  WHEN 'MENSUAL' THEN 30
  WHEN 'BIMESTRAL' THEN 60
  WHEN 'TRIMESTRAL' THEN 90
  WHEN 'CUATRIMESTRAL' THEN 120
  WHEN 'SEMESTRAL' THEN 180
  WHEN 'ANUAL' THEN 360
  ELSE 30 END;

ALTER TABLE `compra` DROP COLUMN `periodo_cuota`;
