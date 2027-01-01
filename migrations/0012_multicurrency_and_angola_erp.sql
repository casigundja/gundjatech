-- ============================================================================
-- Migration 0012: Suporte Multi-Moeda (BRL/AOA/USD) & Configurações Angola/ERP
-- ============================================================================
-- Adiciona coluna currency em quotations e financial_transactions (default BRL)
-- e inicializa chaves padrão da operação Negomil ERP Angola em system_settings.
-- ============================================================================

ALTER TABLE quotations ADD COLUMN currency TEXT NOT NULL DEFAULT 'BRL';
ALTER TABLE financial_transactions ADD COLUMN currency TEXT NOT NULL DEFAULT 'BRL';

INSERT OR IGNORE INTO system_settings (key, value, type, group_name, created_at, updated_at) VALUES
('angola_whatsapp', '244935229296', 'string', 'angola_erp', datetime('now'), datetime('now')),
('angola_email', 'josegundja@hotmail.com', 'string', 'angola_erp', datetime('now'), datetime('now')),
('angola_location', 'Cacuaco / Vidrul — Luanda, Angola', 'string', 'angola_erp', datetime('now'), datetime('now')),
('angola_notify_erp_leads', '1', 'string', 'angola_erp', datetime('now'), datetime('now')),
('payment_aoa_holder', 'GUNDJATECH', 'string', 'payments', datetime('now'), datetime('now')),
('payment_aoa_multicaixa', '+244 935 229 296', 'string', 'payments', datetime('now'), datetime('now'));
