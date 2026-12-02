-- Execute na base CineAstra da escola. A consulta somente lê os dados.
-- As datas e os horários das sessões são exibidos em UTC.
WITH programacao AS (
    SELECT s.id_sessao, s.id_sala, s.id_filme,
           TIMESTAMP(s.data, s.horario_inicio) AS inicio,
           TIMESTAMP(DATE_ADD(s.data, INTERVAL (s.horario_fim < s.horario_inicio) DAY),
                     s.horario_fim) AS fim
    FROM sessoes s
    WHERE s.status IN ('AGENDADA', 'EM_CARTAZ')
      AND s.data >= UTC_DATE() - INTERVAL 1 DAY
)
SELECT l.nome AS cinema, sa.nome AS sala,
       CASE
           WHEN a.inicio <> b.inicio THEN 'Horários sobrepostos'
           WHEN a.id_filme = b.id_filme THEN 'Mesmo horário e mesmo filme'
           ELSE 'Mesmo horário e filmes diferentes'
       END AS conflito,
       a.id_sessao AS sessao_a, fa.titulo AS filme_a, a.inicio AS inicio_a, a.fim AS fim_a,
       b.id_sessao AS sessao_b, fb.titulo AS filme_b, b.inicio AS inicio_b, b.fim AS fim_b,
       (SELECT COUNT(*) FROM assento_ocupacoes o WHERE o.id_sessao = a.id_sessao
        AND (o.estado = 'CONFIRMADA' OR (o.estado = 'RESERVADA' AND o.expira_em > UTC_TIMESTAMP(3)))) AS assentos_comprometidos_a,
       (SELECT COUNT(*) FROM assento_ocupacoes o WHERE o.id_sessao = b.id_sessao
        AND (o.estado = 'CONFIRMADA' OR (o.estado = 'RESERVADA' AND o.expira_em > UTC_TIMESTAMP(3)))) AS assentos_comprometidos_b
FROM programacao a
JOIN programacao b ON b.id_sala = a.id_sala AND b.id_sessao > a.id_sessao
                  AND a.inicio < b.fim AND b.inicio < a.fim
JOIN salas sa ON sa.id_sala = a.id_sala
JOIN locais l ON l.id_local = sa.id_local
JOIN filmes fa ON fa.id_filme = a.id_filme
JOIN filmes fb ON fb.id_filme = b.id_filme
WHERE LEAST(a.fim, b.fim) > UTC_TIMESTAMP(3)
ORDER BY l.nome, sa.nome, a.inicio, b.inicio, a.id_sessao, b.id_sessao;
