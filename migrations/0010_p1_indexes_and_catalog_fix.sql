-- ============================================================================
-- Migration 0010: Otimização P1 — Índices Compostos & Correção de Seed 0008
-- ============================================================================
-- 1. Índices compostos para eliminar Full Table Scans no polling de 6s do
--    Painel Admin (/admin/atendimento/resumo), anexos e filtros de status.
-- 2. Garante seed mínimo em `service_categories` (id = 1) e serviço de
--    Sistemas Web & Portais Sob Medida em bancos criados do zero.
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_conv_messages_sender_id
ON conversation_messages(sender_type, id DESC);

CREATE INDEX IF NOT EXISTS idx_finance_status_due
ON financial_transactions(status, due_date);

CREATE INDEX IF NOT EXISTS idx_conversations_status_updated
ON conversations(status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_conversations_client_status
ON conversations(client_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_service_requests_status_id
ON service_requests(status, id DESC);

CREATE INDEX IF NOT EXISTS idx_service_requests_service_id
ON service_requests(service_id);

CREATE INDEX IF NOT EXISTS idx_quotations_client_status
ON quotations(client_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_request_attachments_req_id
ON request_attachments(service_request_id);

CREATE INDEX IF NOT EXISTS idx_domains_client_expires
ON domains(client_id, expires_at);

INSERT OR IGNORE INTO service_categories (id, name, slug, created_at, updated_at)
VALUES (1, 'Websites & Portais', 'sites', datetime('now'), datetime('now'));

INSERT OR IGNORE INTO services (
    category_id, name, title, slug, category,
    short_description, summary, description,
    base_price, price, price_starting_at,
    estimated_days, delivery_time_days,
    is_active, is_featured, sort_order, order_position,
    created_at, updated_at
)
VALUES (
    1,
    'Sistemas Web & Portais Sob Medida',
    'Sistemas Web & Portais Sob Medida',
    'sistemas-web-portais-sob-medida',
    'software',
    'Plataformas digitais, sistemas de gestão, intranets e portais de clientes sob medida.',
    'Plataformas digitais, sistemas de gestão, intranets e portais de clientes sob medida.',
    'Arquitetura e desenvolvimento full-stack de sistemas web, portais corporativos, áreas restritas de clientes, automações de processos e APIs escaláveis com máxima segurança.',
    8500, 8500, 8500,
    30, 30,
    1, 1, 2, 2,
    datetime('now'), datetime('now')
);
