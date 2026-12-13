-- MASTERCOTA — schéma PostgreSQL
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone       text UNIQUE NOT NULL,
  name        text,
  avatar_url  text,
  paystack_subaccount_id text,
  wave_phone  text,
  wave_pay_link text,
  pispi_alias text,
  wave_payout_mode text
                CHECK (wave_payout_mode IS NULL OR wave_payout_mode IN ('business', 'phone', 'pispi')),
  role        text NOT NULL DEFAULT 'user'
                CHECK (role IN ('user', 'admin')),
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS users_role_idx ON users(role);

CREATE TABLE IF NOT EXISTS otp_codes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone       text NOT NULL,
  code_hash   text NOT NULL,
  expires_at  timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS otp_codes_phone_idx ON otp_codes(phone);

CREATE TABLE IF NOT EXISTS cotisations (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug           text UNIQUE NOT NULL,
  title          text NOT NULL,
  description    text,
  cover_url      text,
  target_amount  numeric NOT NULL CHECK (target_amount > 0),
  current_amount numeric NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  deadline       date NOT NULL,
  owner_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status         text NOT NULL DEFAULT 'active'
                   CHECK (status IN ('pending_fee', 'active', 'closed', 'completed')),
  settings       jsonb NOT NULL DEFAULT '{}'::jsonb,
  duration_days  int,
  starts_at      date NOT NULL DEFAULT CURRENT_DATE,
  platform_fee_amount numeric NOT NULL DEFAULT 0,
  platform_fee_status text NOT NULL DEFAULT 'none'
                   CHECK (platform_fee_status IN ('none', 'free', 'pending', 'paid', 'waived')),
  platform_fee_reference text,
  is_free_tier   boolean NOT NULL DEFAULT false,
  extension_count int NOT NULL DEFAULT 0,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cotisations_owner_idx ON cotisations(owner_id);
CREATE INDEX IF NOT EXISTS cotisations_slug_idx ON cotisations(slug);
CREATE INDEX IF NOT EXISTS cotisations_status_idx ON cotisations(status);

CREATE TABLE IF NOT EXISTS contributions (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cotisation_id       uuid NOT NULL REFERENCES cotisations(id) ON DELETE CASCADE,
  contributor_name    text NOT NULL,
  contributor_phone   text NOT NULL,
  amount              numeric NOT NULL CHECK (amount > 0),
  status              text NOT NULL DEFAULT 'pending'
                        CHECK (status IN (
                          'pending',
                          'awaiting_confirmation',
                          'paid',
                          'failed',
                          'rejected'
                        )),
  paystack_reference  text UNIQUE,
  payment_method      text,
  note                text,
  created_at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS contributions_cotisation_idx ON contributions(cotisation_id);
CREATE INDEX IF NOT EXISTS contributions_paystack_idx ON contributions(paystack_reference);
CREATE INDEX IF NOT EXISTS contributions_status_idx ON contributions(status);

CREATE OR REPLACE FUNCTION update_cotisation_amount()
RETURNS trigger AS $$
BEGIN
  IF NEW.status = 'paid' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'paid') THEN
    UPDATE cotisations
    SET current_amount = current_amount + NEW.amount
    WHERE id = NEW.cotisation_id;

    UPDATE cotisations
    SET status = 'completed'
    WHERE id = NEW.cotisation_id
      AND current_amount >= target_amount
      AND status = 'active';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_contribution_paid ON contributions;
CREATE TRIGGER on_contribution_paid
  AFTER INSERT OR UPDATE ON contributions
  FOR EACH ROW
  EXECUTE FUNCTION update_cotisation_amount();

CREATE TABLE IF NOT EXISTS site_config (
  id               int PRIMARY KEY DEFAULT 1,
  phone_whatsapp   text NOT NULL DEFAULT '',
  email_contact    text NOT NULL DEFAULT '',
  email_support    text NOT NULL DEFAULT 'support@mastercota.com',
  social_instagram text NOT NULL DEFAULT '',
  social_facebook  text NOT NULL DEFAULT '',
  social_twitter   text NOT NULL DEFAULT '',
  social_tiktok    text NOT NULL DEFAULT '',
  social_youtube   text NOT NULL DEFAULT '',
  doc_cgu_url      text NOT NULL DEFAULT '',
  doc_privacy_url  text NOT NULL DEFAULT '',
  doc_mentions_url text NOT NULL DEFAULT '',
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT site_config_singleton CHECK (id = 1)
);

INSERT INTO site_config (id) VALUES (1) ON CONFLICT DO NOTHING;

-- Contenu landing dynamique (JSON éditable)
ALTER TABLE site_config
  ADD COLUMN IF NOT EXISTS landing jsonb NOT NULL DEFAULT '{
    "hero_title": "Une cotisation WhatsApp. L’argent arrive sur votre Wave.",
    "hero_subtitle": "Créez une page, partagez le lien. Vos proches paient via Wave. Mastercota prend 0 % sur ce qu’ils envoient.",
    "cta_primary": "Créer ma cotisation (gratuit 35 jours)",
    "cta_secondary": "Voir les frais",
    "features": [
      {"title": "Lien WhatsApp", "body": "Partagez votre page. Vos proches contribuent sans créer de compte."},
      {"title": "Argent sur Wave", "body": "Les contributions vont directement sur votre Wave. Mastercota ne garde rien."},
      {"title": "Suivi simple", "body": "Vous confirmez chaque paiement. Le total de la cotisation se met à jour."}
    ]
  }'::jsonb;

-- Pages CMS dynamiques (header / footer / contenu)
CREATE TABLE IF NOT EXISTS pages (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text UNIQUE NOT NULL,
  title         text NOT NULL,
  excerpt       text NOT NULL DEFAULT '',
  body_md       text NOT NULL DEFAULT '',
  published     boolean NOT NULL DEFAULT true,
  nav_label     text,
  nav_placement text NOT NULL DEFAULT 'none'
                  CHECK (nav_placement IN ('header', 'footer', 'both', 'none')),
  sort_order    int NOT NULL DEFAULT 100,
  updated_at    timestamptz NOT NULL DEFAULT now(),
  created_at    timestamptz NOT NULL DEFAULT now()
);

INSERT INTO pages (slug, title, excerpt, body_md, nav_label, nav_placement, sort_order)
VALUES
  (
    'comment-ca-marche',
    'Comment ça marche',
    'Créez, partagez, collectez via Wave.',
    E'## 1. Créez votre cotisation\n\nIndiquez un objectif, une durée et un titre clair.\n\n## 2. Partagez le lien\n\nEnvoyez votre page sur WhatsApp.\n\n## 3. Recevez sur Wave\n\nVos proches paient via Wave. Vous confirmez chaque paiement. Mastercota : 0 % sur les contributions.',
    'Comment ça marche',
    'none',
    10
  ),
  (
    'cgu',
    'Conditions générales',
    'Les règles d''utilisation de Mastercota.',
    E'## Conditions générales d''utilisation\n\nEn utilisant Mastercota, vous acceptez les présentes conditions.\n\n### Compte\n\nVous vous connectez avec votre numéro WhatsApp (code OTP).\n\n### Cotisations\n\nVous êtes responsable du contenu et de l''usage des fonds collectés.\n\n### Contributions\n\nLes contributions vont directement sur votre Wave. Mastercota ne prend 0 % sur les montants envoyés.\n\n### Frais de durée\n\nL''organisateur paie des frais pour garder la page active (1re cotisation gratuite 35 jours). Ce n''est pas un prélèvement sur les contributions.',
    'CGU',
    'footer',
    20
  ),
  (
    'confidentialite',
    'Confidentialité',
    'Comment nous traitons vos données.',
    E'## Politique de confidentialité\n\nNous collectons le numéro de téléphone pour l''authentification WhatsApp (OTP).\n\nLes contributions passent par Wave vers l''organisateur. Les frais de durée peuvent être payés via un prestataire sécurisé.\n\nContact : support@mastercota.com',
    'Confidentialité',
    'footer',
    30
  ),
  (
    'mentions-legales',
    'Mentions légales',
    'Informations légales Mastercota.',
    E'## Mentions légales\n\n**Mastercota**, plateforme de cotisations communautaires.\n\nCotisations via WhatsApp. Réception sur Wave. 0 % Mastercota sur les contributions.\n\nContact : support@mastercota.com',
    'Mentions légales',
    'footer',
    40
  )
ON CONFLICT (slug) DO NOTHING;

-- Admin + OpenWA (also applied via migrate-admin.sql on existing DBs)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user';

CREATE INDEX IF NOT EXISTS users_role_idx ON users(role);

CREATE TABLE IF NOT EXISTS openwa_settings (
  id          text PRIMARY KEY DEFAULT 'default',
  enabled     boolean NOT NULL DEFAULT false,
  base_url    text,
  api_key     text,
  session_id  text,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT openwa_settings_singleton CHECK (id = 'default')
);

INSERT INTO openwa_settings (id) VALUES ('default') ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS phone_entitlements (
  phone                  text PRIMARY KEY,
  free_cotisations_used  int NOT NULL DEFAULT 0,
  updated_at             timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS platform_payments (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cotisation_id       uuid REFERENCES cotisations(id) ON DELETE SET NULL,
  purpose             text NOT NULL CHECK (purpose IN ('create', 'extend')),
  amount              numeric NOT NULL CHECK (amount > 0),
  duration_days       int,
  status              text NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'paid', 'failed')),
  paystack_reference  text UNIQUE,
  metadata            jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at          timestamptz NOT NULL DEFAULT now(),
  paid_at             timestamptz
);
CREATE INDEX IF NOT EXISTS platform_payments_user_idx ON platform_payments(user_id);
CREATE INDEX IF NOT EXISTS platform_payments_cotisation_idx ON platform_payments(cotisation_id);

