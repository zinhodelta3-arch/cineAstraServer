-- CineAstra | Pré-venda simulada de Vingadores: Doutor Destino.
-- Use depois do schema atualizado e dos locais, em uma conexão MySQL sem --force.
-- Estreia brasileira divulgada pela Disney: 16/12/2026.
-- Duração e classificação são parâmetros provisórios desta simulação.
SET NAMES utf8mb4;
SET SESSION time_zone = '+00:00';
SET @doomsday_titulo = 'Vingadores: Doutor Destino';
SET @doomsday_estreia = DATE('2026-12-16');
SET @doomsday_poster = 'https://lumiere-a.akamaihd.net/v1/images/image003_5066b40e.png?region=0,0,526,703';
SET @doomsday_trailer = 'https://www.youtube.com/watch?v=OCvR-nay2K0';

START TRANSACTION;
-- Mesmo bloqueio de unidade usado pelo agendamento do painel.
SELECT id_local FROM locais WHERE status='ATIVO' ORDER BY id_local FOR UPDATE;

SET @doomsday_id = (
    SELECT id_filme FROM filmes
    WHERE titulo IN (@doomsday_titulo,'Avengers: Doomsday','Vingadores: Doomsday')
    ORDER BY (titulo=@doomsday_titulo) DESC,id_filme LIMIT 1
);

INSERT INTO filmes (titulo,descricao,duracao,classificacao,data_lancamento,diretor,imagem,trailer,
                    disponivel_cinema,disponivel_streaming,status)
SELECT @doomsday_titulo,
       'Heróis de diferentes universos se unem diante da ameaça do Doutor Destino.',
       165,'18',@doomsday_estreia,'Anthony Russo e Joe Russo',@doomsday_poster,@doomsday_trailer,
       TRUE,FALSE,'ATIVO'
WHERE @doomsday_id IS NULL;
SET @doomsday_id = COALESCE(@doomsday_id,LAST_INSERT_ID());

UPDATE filmes
SET data_lancamento=@doomsday_estreia, disponivel_cinema=TRUE, status='ATIVO',
    duracao=COALESCE(duracao,165), imagem=COALESCE(NULLIF(imagem,''),@doomsday_poster),
    trailer=COALESCE(NULLIF(trailer,''),@doomsday_trailer)
WHERE id_filme=@doomsday_id;

INSERT INTO filme_generos (id_filme,id_genero)
SELECT @doomsday_id,g.id_genero FROM generos g
WHERE g.nome IN ('Ação','Aventura','Ficção Científica') AND g.status='ATIVO'
  AND NOT EXISTS (
    SELECT 1 FROM filme_generos fg WHERE fg.id_filme=@doomsday_id AND fg.id_genero=g.id_genero
  );

INSERT INTO ofertas_filmes_unidade (id_local,id_filme,ativa)
SELECT l.id_local,@doomsday_id,TRUE
FROM locais l
WHERE l.status='ATIVO' AND NOT EXISTS (
    SELECT 1 FROM ofertas_filmes_unidade o WHERE o.id_local=l.id_local AND o.id_filme=@doomsday_id
);

INSERT INTO sessoes (id_filme,id_sala,data,horario_inicio,horario_fim,idioma,preco_inteira,
                     status,custo_local_dia,custo_exibicao)
WITH horarios AS (
    SELECT TIMESTAMP(@doomsday_estreia,'22:30:00') AS inicio
    UNION ALL SELECT TIMESTAMP(@doomsday_estreia+INTERVAL 3 DAY,'22:30:00')
), salas_livres AS (
    SELECT sa.id_sala,h.inicio,h.inicio+INTERVAL (f.duracao+30) MINUTE AS fim,
           ROUND((ROUND(8000*(f.duracao+30)/1440,0)+12000)/LEAST(sa.capacidade,p.ocupacao_referencia),0) AS custo,
           p.markup_bps,
           ROW_NUMBER() OVER (PARTITION BY l.id_local,h.inicio ORDER BY sa.id_sala) AS preferencia
    FROM locais l JOIN salas sa ON sa.id_local=l.id_local AND sa.status='ATIVA'
    JOIN filmes f ON f.id_filme=@doomsday_id
    JOIN ofertas_filmes_unidade o ON o.id_local=l.id_local AND o.id_filme=f.id_filme AND o.ativa=TRUE
    JOIN precificacao_parametros p ON p.categoria='SESSION' AND p.ocupacao_referencia>0
    CROSS JOIN horarios h
    WHERE l.status='ATIVO' AND l.nome IN ('CineAstra Paulista','CineAstra Shopping ABC','CineAstra Campinas')
      AND h.inicio>UTC_TIMESTAMP() AND f.duracao+30<1440
      AND sa.capacidade>0 AND sa.capacidade=(
        SELECT COUNT(*) FROM assentos a WHERE a.id_sala=sa.id_sala AND a.status='ATIVA'
      )
      AND NOT EXISTS (
        SELECT 1 FROM sessoes s JOIN salas r ON r.id_sala=s.id_sala
        WHERE r.id_local=l.id_local AND s.status<>'CANCELADA'
          AND s.data BETWEEN DATE(h.inicio)-INTERVAL 2 DAY AND DATE(h.inicio)+INTERVAL 2 DAY
          AND ((s.id_filme=f.id_filme AND s.data=DATE(h.inicio)) OR (
                TIMESTAMP(s.data,s.horario_inicio)<h.inicio+INTERVAL (f.duracao+90) MINUTE
            AND h.inicio<TIMESTAMP(DATE_ADD(s.data,INTERVAL (s.horario_fim<s.horario_inicio) DAY),s.horario_fim)+INTERVAL 1 HOUR
          ))
      )
)
SELECT @doomsday_id,id_sala,DATE(inicio),TIME(inicio),TIME(fim),'DUBLADO',
       (custo+ROUND(custo*markup_bps/10000,0))/100,'AGENDADA',80.00,120.00
FROM salas_livres WHERE preferencia=1;
SET @doomsday_sessoes_novas=ROW_COUNT();

COMMIT;
SELECT @doomsday_id AS id_filme,@doomsday_sessoes_novas AS sessoes_novas;
SELECT l.nome,DATE_SUB(TIMESTAMP(s.data,s.horario_inicio),INTERVAL 3 HOUR) AS horario_brasilia,s.preco_inteira
FROM sessoes s JOIN salas sa ON sa.id_sala=s.id_sala JOIN locais l ON l.id_local=sa.id_local
WHERE s.id_filme=@doomsday_id AND s.status IN ('AGENDADA','EM_CARTAZ')
  AND TIMESTAMP(s.data,s.horario_inicio)>UTC_TIMESTAMP()
ORDER BY s.data,s.horario_inicio,l.nome;
