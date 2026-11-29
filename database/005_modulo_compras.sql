USE retrogames;

CREATE TABLE IF NOT EXISTS tb_situacao_pedido (
    co_situacao_pedido INT NOT NULL,
    ds_situacao_pedido VARCHAR(30) NOT NULL,
    PRIMARY KEY (co_situacao_pedido),
    UNIQUE (ds_situacao_pedido)
) ENGINE=InnoDB;

INSERT INTO tb_situacao_pedido (co_situacao_pedido, ds_situacao_pedido)
VALUES (1, 'Pendente'), (2, 'Pago'), (3, 'Enviado'), (4, 'Cancelado')
ON DUPLICATE KEY UPDATE ds_situacao_pedido = tb_situacao_pedido.ds_situacao_pedido;

CREATE TABLE IF NOT EXISTS tb_pedido (
    co_seq_pedido INT NOT NULL AUTO_INCREMENT,
    dt_pedido DATETIME NOT NULL,
    vl_total DECIMAL(18,2) NOT NULL,
    co_usuario INT NOT NULL,
    co_situacao_pedido INT NOT NULL,
    PRIMARY KEY (co_seq_pedido),
    FOREIGN KEY (co_usuario) REFERENCES tb_usuario (co_seq_usuario),
    FOREIGN KEY (co_situacao_pedido) REFERENCES tb_situacao_pedido (co_situacao_pedido),
    INDEX ix_pedido_usuario_data (co_usuario, dt_pedido, co_seq_pedido),
    INDEX ix_pedido_situacao_data (co_situacao_pedido, dt_pedido, co_seq_pedido)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS tb_item_pedido (
    co_seq_item_pedido INT NOT NULL AUTO_INCREMENT,
    qt_item INT NOT NULL,
    vl_unitario DECIMAL(10,2) NOT NULL,
    co_pedido INT NOT NULL,
    co_jogo INT NOT NULL,
    PRIMARY KEY (co_seq_item_pedido),
    UNIQUE (co_pedido, co_jogo),
    FOREIGN KEY (co_pedido) REFERENCES tb_pedido (co_seq_pedido),
    FOREIGN KEY (co_jogo) REFERENCES tb_jogo (co_seq_jogo)
) ENGINE=InnoDB;
