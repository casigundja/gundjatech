-- ============================================================================
-- Migration 0011: Centralização Negomil ERP & Consultoria/Suporte TI (Angola)
-- ============================================================================
-- Cadastra os 4 serviços oficiais da frente Negomil ERP & Suporte em Informática
-- sob a GundjaTech com base_price = 0 ("Sob consulta" no catálogo público).
-- ============================================================================

INSERT OR IGNORE INTO service_categories (id, name, slug, created_at, updated_at)
VALUES (1, 'Websites & Portais', 'sites', datetime('now'), datetime('now'));

INSERT OR IGNORE INTO services (
    category_id, name, title, slug, category,
    short_description, summary, description,
    base_price, price, price_starting_at,
    estimated_days, delivery_time_days,
    is_active, is_featured, sort_order, order_position,
    created_at, updated_at
) VALUES (
    1,
    'Implementação & Ativação Negomil ERP',
    'Implementação & Ativação Negomil ERP',
    'negomil-erp',
    'erp',
    'Instalação, ativação, configuração de até 9 módulos e faturação eletrónica certificada AGT (V7.1).',
    'Instalação, ativação, configuração de até 9 módulos e faturação eletrónica certificada AGT (V7.1).',
    'Implementação completa do sistema de gestão e faturação eletrónica Negomil ERP (V7.1 • Certificação FE/9/AGT/2025): módulos Comercial, Hoteleiro, Recursos Humanos, Contabilidade, Restaurante e Bar, Hospital, Escolar, Igreja e Armazém.',
    0, 0, 0,
    5, 5,
    1, 1, 5, 5,
    datetime('now'), datetime('now')
);

INSERT OR IGNORE INTO services (
    category_id, name, title, slug, category,
    short_description, summary, description,
    base_price, price, price_starting_at,
    estimated_days, delivery_time_days,
    is_active, is_featured, sort_order, order_position,
    created_at, updated_at
) VALUES (
    1,
    'Formação de Equipas Negomil ERP',
    'Formação de Equipas Negomil ERP',
    'formacao-negomil-erp',
    'erp',
    'Capacitação prática dos utilizadores por área (vendas, stock, RH, contabilidade e faturação).',
    'Capacitação prática dos utilizadores por área (vendas, stock, RH, contabilidade e faturação).',
    'Formação técnica presencial ou remota para gestores, operadores de caixa, gestores de armazém e equipa contabilística utilizarem todo o potencial do Negomil ERP no dia a dia.',
    0, 0, 0,
    3, 3,
    1, 0, 6, 6,
    datetime('now'), datetime('now')
);

INSERT OR IGNORE INTO services (
    category_id, name, title, slug, category,
    short_description, summary, description,
    base_price, price, price_starting_at,
    estimated_days, delivery_time_days,
    is_active, is_featured, sort_order, order_position,
    created_at, updated_at
) VALUES (
    1,
    'Suporte Técnico & Manutenção ERP',
    'Suporte Técnico & Manutenção ERP',
    'suporte-negomil-erp',
    'erp',
    'Apoio contínuo, acompanhamento operacional, atualizações e assistência técnica especializada.',
    'Apoio contínuo, acompanhamento operacional, atualizações e assistência técnica especializada.',
    'Planos de suporte contínuo ou assistência avulsa para garantir operação estável, conformidade fiscal e resolução rápida de ocorrências no Negomil ERP.',
    0, 0, 0,
    1, 1,
    1, 0, 7, 7,
    datetime('now'), datetime('now')
);

INSERT OR IGNORE INTO services (
    category_id, name, title, slug, category,
    short_description, summary, description,
    base_price, price, price_starting_at,
    estimated_days, delivery_time_days,
    is_active, is_featured, sort_order, order_position,
    created_at, updated_at
) VALUES (
    1,
    'Consultoria & Suporte Técnico em Informática',
    'Consultoria & Suporte Técnico em Informática',
    'consultoria-suporte-informatica',
    'suporte',
    'Diagnóstico técnico, consultoria de TI, preparação de postos de trabalho e suporte empresarial.',
    'Diagnóstico técnico, consultoria de TI, preparação de postos de trabalho e suporte empresarial.',
    'Consultoria de qualidade em informática para empresas em Luanda e remoto: estruturação de redes, equipamentos, servidores locais e integração com sistemas de gestão.',
    0, 0, 0,
    2, 2,
    1, 0, 8, 8,
    datetime('now'), datetime('now')
);
