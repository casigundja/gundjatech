-- ============================================================================
-- Migration 0009: Blindagem P0 — Travas Contábeis no Banco D1 & Unicidade
-- ============================================================================
-- 1. Triggers SQLite impedindo exclusão ou alteração de status/valor de faturas
--    já quitadas (`status = 'paid'`), protegendo o Recibo Oficial de Quitação
--    mesmo contra bugs ou corridas em nível de aplicação.
-- 2. Índice parcial único em `projects(quotation_id)` impedindo criação de
--    projetos duplicados em aprovações concorrentes de um mesmo orçamento.
-- ============================================================================

CREATE TRIGGER IF NOT EXISTS trg_finance_prevent_delete_paid
BEFORE DELETE ON financial_transactions
WHEN OLD.status = 'paid'
BEGIN
    SELECT RAISE(ABORT, 'Trava Contábil (D1): Não é permitido excluir faturas já pagas.');
END;

CREATE TRIGGER IF NOT EXISTS trg_finance_prevent_mutate_paid
BEFORE UPDATE ON financial_transactions
WHEN OLD.status = 'paid'
 AND (NEW.status != 'paid' OR ABS(COALESCE(NEW.amount, 0) - COALESCE(OLD.amount, 0)) > 0.005)
BEGIN
    SELECT RAISE(ABORT, 'Trava Contábil (D1): Não é permitido alterar status ou valor de faturas já pagas.');
END;

CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_quotation_unique
ON projects(quotation_id)
WHERE quotation_id IS NOT NULL AND status != 'canceled';
