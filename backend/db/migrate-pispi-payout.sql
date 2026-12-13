-- Réception directe des contributions par alias PI-SPI (0 % Mastercota)
ALTER TABLE users ADD COLUMN IF NOT EXISTS pispi_alias text;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_wave_payout_mode_check;
ALTER TABLE users
  ADD CONSTRAINT users_wave_payout_mode_check
  CHECK (wave_payout_mode IS NULL OR wave_payout_mode IN ('business', 'phone', 'pispi'));
