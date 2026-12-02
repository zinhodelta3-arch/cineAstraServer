-- Execute no banco usado pelo backend. Este arquivo só consulta dados.
SELECT DATABASE() AS banco, VERSION() AS mysql, UTC_TIMESTAMP() AS agora_utc;

-- Estrutura que o DESCRIBE resumido não mostra, incluindo as referências.
SELECT TABLE_NAME AS tabela_dependente, COLUMN_NAME AS coluna,
       REFERENCED_TABLE_NAME AS tabela_referenciada, REFERENCED_COLUMN_NAME AS chave
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_SCHEMA = DATABASE()
  AND REFERENCED_TABLE_NAME IN ('locais', 'salas', 'assentos', 'sessoes')
ORDER BY tabela_referenciada, tabela_dependente, CONSTRAINT_NAME, ORDINAL_POSITION;

-- Cadastro atual. Use os IDs para distinguir unidades com nomes iguais.
SELECT l.id_local, l.nome, l.cidade, l.estado, l.tipo_local, l.status, l.slug,
       COUNT(s.id_sala) AS salas, COUNT(CASE WHEN s.capacidade = 80 THEN 1 END) AS salas_com_capacidade_80
FROM locais l LEFT JOIN salas s ON s.id_local = l.id_local
GROUP BY l.id_local, l.nome, l.cidade, l.estado, l.tipo_local, l.status, l.slug
ORDER BY l.nome, l.cidade, l.id_local;

-- Referências da carga oficial 01_locais_sessoes_2d_3d.sql.
-- O nome e a cidade também localizam cadastros legados cujo slug está ausente ou diferente.
WITH esperados AS (
    SELECT 'mostra-cineastra-vila-madalena' AS slug, 'CineAstra Vila Madalena' AS nome,
           'São Paulo' AS cidade, 'CINEMA' AS tipo, 'Sala Lumière' AS sala, 40 AS lugares
    UNION ALL SELECT 'mostra-cineastra-teatro-bela-vista','Teatro CineAstra Bela Vista','São Paulo','TEATRO','Plateia Aurora',48
    UNION ALL SELECT 'mostra-cineastra-estadio-tamanduatei','Estádio CineAstra Tamanduateí','Santo André','ESTADIO','Arquibancada Norte',108
    UNION ALL SELECT 'mostra-cineastra-bunker-ceramica','Bunker CineAstra Cerâmica','São Caetano do Sul','BUNKER','Sala Subsolo',8
    UNION ALL SELECT 'mostra-cineastra-drive-in-interlagos','Drive-in CineAstra Interlagos','São Paulo','DRIVE_IN','Pista Horizonte',24
    UNION ALL SELECT 'mostra-cineastra-parque-celso-daniel','CineAstra Parque Celso Daniel Santo André','Santo André','PRACA','Gramado das Palmeiras',32
    UNION ALL SELECT 'mostra-cineastra-container-porto','CineAstra Contêiner do Porto','Santos','CONTAINER','Sala Cais',16
    UNION ALL SELECT 'mostra-cineastra-salao-cambui','Salão CineAstra Cambuí','Campinas','SALAO_EVENTOS','Plateia Ipê',48
    UNION ALL SELECT 'mostra-cineastra-patio-prado','Pátio CineAstra Jardim do Prado','São Bernardo do Campo','ESTACIONAMENTO','Pátio das Estrelas',24
    UNION ALL SELECT 'mostra-cineastra-esplanada-sao-vicente','CineAstra Esplanada de São Vicente','São Vicente','ESPACO_PUBLICO','Terraço das Gaivotas',32
    UNION ALL SELECT 'mostra-cineastra-galpao-lapa','Galpão CineAstra da Lapa','São Paulo','OUTRO','Nave das Lanternas',48
), locais_encontrados AS (
    SELECT e.*, l.id_local, l.nome AS nome_cadastrado, l.tipo_local, l.status AS status_local,
           l.slug AS slug_cadastrado, COUNT(l.id_local) OVER (PARTITION BY e.slug) AS cadastros_encontrados
    FROM esperados e LEFT JOIN locais l
      ON l.slug = e.slug OR (l.nome = e.nome AND l.cidade = e.cidade AND l.estado = 'SP')
), salas_encontradas AS (
    SELECT l.*, s.id_sala, s.nome AS sala_cadastrada, s.status AS status_sala, s.capacidade,
           JSON_UNQUOTE(JSON_EXTRACT(s.cena_3d, '$.environment')) AS ambiente_3d
    FROM locais_encontrados l LEFT JOIN salas s ON s.id_local = l.id_local
), sessoes_futuras AS (
    SELECT s.id_sala, s.id_sessao, s.id_filme,
           (s.status IN ('AGENDADA','EM_CARTAZ') AND f.status = 'ATIVO' AND f.disponivel_cinema = TRUE) AS exibir
    FROM sessoes s JOIN filmes f ON f.id_filme = s.id_filme
    WHERE s.id_sala IN (SELECT id_sala FROM salas_encontradas)
      AND TIMESTAMP(s.data, s.horario_inicio) > UTC_TIMESTAMP(3)
), programacao AS (
    SELECT s.id_sala, COUNT(*) AS futuras,
           COUNT(CASE WHEN s.exibir THEN 1 END) AS publicaveis,
           COUNT(DISTINCT CASE WHEN s.exibir THEN s.id_filme END) AS filmes_publicaveis,
           COUNT(CASE WHEN s.exibir AND EXISTS (
               SELECT 1 FROM assentos a
               WHERE a.id_sala = s.id_sala AND a.status = 'ATIVA' AND NOT EXISTS (
                   SELECT 1 FROM assento_ocupacoes o
                   WHERE o.id_sessao = s.id_sessao AND o.id_assento = a.id_assento
                     AND (o.estado = 'CONFIRMADA' OR (o.estado = 'RESERVADA' AND o.expira_em > UTC_TIMESTAMP(3)))
               )
           ) THEN 1 END) AS com_vaga
    FROM sessoes_futuras s GROUP BY s.id_sala
)
SELECT e.nome AS local_esperado, e.id_local, e.nome_cadastrado, e.slug_cadastrado,
       e.cadastros_encontrados, e.tipo AS tipo_esperado, e.tipo_local, e.status_local,
       e.sala AS sala_esperada, e.id_sala, e.sala_cadastrada, e.status_sala,
       e.lugares AS capacidade_esperada, e.capacidade AS capacidade_cadastrada, e.ambiente_3d,
       (SELECT COUNT(*) FROM assentos a WHERE a.id_sala = e.id_sala AND a.status = 'ATIVA') AS assentos_ativos,
       COALESCE(p.futuras, 0) AS sessoes_futuras,
       CASE WHEN e.status_local = 'ATIVO' AND e.status_sala = 'ATIVA' THEN COALESCE(p.publicaveis, 0) ELSE 0 END AS sessoes_publicas,
       CASE WHEN e.status_local = 'ATIVO' AND e.status_sala = 'ATIVA' THEN COALESCE(p.filmes_publicaveis, 0) ELSE 0 END AS filmes_publicos,
       CASE WHEN e.status_local = 'ATIVO' AND e.status_sala = 'ATIVA' THEN COALESCE(p.com_vaga, 0) ELSE 0 END AS sessoes_com_vaga
FROM salas_encontradas e LEFT JOIN programacao p ON p.id_sala = e.id_sala
ORDER BY e.nome, e.id_local, e.id_sala;

-- Imagens antigas sem principal. Alterar DEFAULT afeta somente novas linhas sem tipo explícito.
SELECT l.nome AS unidade, i.id_insumo, i.nome, i.categoria,
       COUNT(im.id_imagem) AS imagens, GROUP_CONCAT(im.id_imagem ORDER BY im.ordem, im.id_imagem) AS ids_para_revisao
FROM insumos i JOIN locais l ON l.id_local = i.id_local
JOIN insumos_imagens im ON im.id_insumo = i.id_insumo
GROUP BY l.nome, i.id_insumo, i.nome, i.categoria
HAVING COUNT(CASE WHEN im.tipo = 'PRINCIPAL' THEN 1 END) = 0
ORDER BY l.nome, i.nome, i.id_insumo;
