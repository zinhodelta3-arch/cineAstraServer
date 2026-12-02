-- Reaplicável. Use com o frontend que contém os arquivos em public/astrasnack.
-- Corrige as capas genéricas do insert anterior e preenche capas ausentes.
-- Imagens personalizadas e as imagens alternativas são preservadas.
SET NAMES utf8mb4;

CREATE TEMPORARY TABLE mostra_capas_insumos (
    nome VARCHAR(150) NOT NULL,
    categoria VARCHAR(100) NOT NULL,
    arquivo VARCHAR(100) NOT NULL,
    PRIMARY KEY (nome, categoria)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO mostra_capas_insumos VALUES
    ('Pipoca Salgada Grande','Pipocas','pipoca-salgada-grande.webp'),
    ('Refrigerante 500 ml','Bebidas','refrigerante-500-ml.webp'),
    ('Pipoca Caramelizada','Pipocas','pipoca-caramelizada.webp'),
    ('Água Mineral 500 ml','Bebidas','agua-mineral-500-ml.webp'),
    ('Chocolate ao Leite','Doces','chocolate-ao-leite.webp'),
    ('Nachos com Queijo','Salgados','nachos-com-queijo.webp'),
    ('Suco de Uva 300 ml','Bebidas','suco-de-uva-300-ml.webp'),
    ('Bala de Gelatina','Doces','bala-de-gelatina.webp'),
    ('Brownie da Sessão','Doces','brownie-da-sessao.webp');

START TRANSACTION;

SELECT i.id_insumo AS insumo_conferido
FROM insumos i JOIN mostra_capas_insumos c
  ON TRIM(REGEXP_REPLACE(i.nome,'[[:space:]]+',' ')) COLLATE utf8mb4_0900_ai_ci = c.nome
 AND TRIM(REGEXP_REPLACE(i.categoria,'[[:space:]]+',' ')) COLLATE utf8mb4_0900_ai_ci = c.categoria
WHERE i.id_local IS NOT NULL
ORDER BY i.id_insumo FOR UPDATE OF i;

UPDATE insumos_imagens im
JOIN insumos i ON i.id_insumo=im.id_insumo
JOIN mostra_capas_insumos c
  ON TRIM(REGEXP_REPLACE(i.nome,'[[:space:]]+',' ')) COLLATE utf8mb4_0900_ai_ci = c.nome
 AND TRIM(REGEXP_REPLACE(i.categoria,'[[:space:]]+',' ')) COLLATE utf8mb4_0900_ai_ci = c.categoria
SET im.url=CONCAT('/astrasnack/',c.arquivo), im.texto_alternativo=i.nome
WHERE i.id_local IS NOT NULL AND im.tipo='PRINCIPAL'
  AND im.url IN ('/astrasnack/cineastra-combo-classico.webp','/astrasnack/cineastra-combo.webp');
SET @capas_substituidas=ROW_COUNT();

INSERT INTO insumos_imagens (id_insumo,tipo,url,texto_alternativo,ordem)
SELECT i.id_insumo,'PRINCIPAL',CONCAT('/astrasnack/',c.arquivo),i.nome,0
FROM insumos i JOIN mostra_capas_insumos c
  ON TRIM(REGEXP_REPLACE(i.nome,'[[:space:]]+',' ')) COLLATE utf8mb4_0900_ai_ci = c.nome
 AND TRIM(REGEXP_REPLACE(i.categoria,'[[:space:]]+',' ')) COLLATE utf8mb4_0900_ai_ci = c.categoria
WHERE i.id_local IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM insumos_imagens im WHERE im.id_insumo=i.id_insumo AND im.tipo='PRINCIPAL')
ORDER BY i.id_insumo;
SET @capas_inseridas=ROW_COUNT();

COMMIT;
SELECT @capas_substituidas AS capas_genericas_corrigidas, @capas_inseridas AS novas_capas;
DROP TEMPORARY TABLE mostra_capas_insumos;
