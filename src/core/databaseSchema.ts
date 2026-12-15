export interface ColumnMeta {
  name: string;
  type: string;
  nullable: boolean;
  extra?: string;
  isPrimaryKey?: boolean;
  isForeignKey?: boolean;
  references?: { table: string; column: string };
  description: string;
}

export interface TableMeta {
  name: string;
  label: string;
  description: string;
  columns: ColumnMeta[];
}

export const DATABASE_NAME = 'caso_02830';

export const DDL_SCRIPT = `-- Esquema Relacional MySQL 8.0: Explorador SQL — O Mistério do Núcleo-X9
-- Compatível com MySQL 8.0+ (Engine InnoDB, utf8mb4)

CREATE DATABASE IF NOT EXISTS caso_02830
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE caso_02830;

CREATE TABLE locais (
  id_local INT NOT NULL AUTO_INCREMENT,
  nome_local VARCHAR(120) NOT NULL,
  piso INT NOT NULL,
  zona_seguranca ENUM('Pública', 'Restrita', 'Crítica') NOT NULL,
  capacidade INT NOT NULL,
  PRIMARY KEY (id_local)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE suspeitos (
  id_suspeito INT NOT NULL AUTO_INCREMENT,
  nome VARCHAR(120) NOT NULL,
  cargo VARCHAR(120) NOT NULL,
  departamento VARCHAR(80) NOT NULL,
  nivel_acesso TINYINT NOT NULL,
  cartao_ativo TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id_suspeito),
  CONSTRAINT chk_nivel_acesso CHECK (nivel_acesso BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE registos_acesso (
  id_registo INT NOT NULL AUTO_INCREMENT,
  id_suspeito INT NOT NULL,
  id_local INT NOT NULL,
  data_hora DATETIME NOT NULL,
  tipo_evento ENUM('ENTRADA', 'SAIDA', 'NEGADO') NOT NULL,
  observacoes VARCHAR(255) NOT NULL,
  PRIMARY KEY (id_registo),
  CONSTRAINT fk_registo_suspeito FOREIGN KEY (id_suspeito) REFERENCES suspeitos(id_suspeito),
  CONSTRAINT fk_registo_local FOREIGN KEY (id_local) REFERENCES locais(id_local)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE evidencias (
  id_evidencia INT NOT NULL AUTO_INCREMENT,
  id_local INT NOT NULL,
  descricao VARCHAR(255) NOT NULL,
  categoria ENUM('Física', 'Digital', 'Técnica', 'Administrativa') NOT NULL,
  relevancia ENUM('Alta', 'Média', 'Baixa') NOT NULL,
  hora_recolha DATETIME NOT NULL,
  PRIMARY KEY (id_evidencia),
  CONSTRAINT fk_evidencia_local FOREIGN KEY (id_local) REFERENCES locais(id_local)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`;

// Internal storage schema used by the in-browser relational execution kernel
export const KERNEL_DDL_SCRIPT = `
CREATE TABLE locais (
  id_local INTEGER PRIMARY KEY,
  nome_local TEXT NOT NULL,
  piso INTEGER NOT NULL,
  zona_seguranca TEXT NOT NULL CHECK (zona_seguranca IN ('Pública', 'Restrita', 'Crítica')),
  capacidade INTEGER NOT NULL
);

CREATE TABLE suspeitos (
  id_suspeito INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  cargo TEXT NOT NULL,
  departamento TEXT NOT NULL,
  nivel_acesso INTEGER NOT NULL CHECK (nivel_acesso BETWEEN 1 AND 5),
  cartao_ativo INTEGER NOT NULL CHECK (cartao_ativo IN (0, 1))
);

CREATE TABLE registos_acesso (
  id_registo INTEGER PRIMARY KEY,
  id_suspeito INTEGER NOT NULL,
  id_local INTEGER NOT NULL,
  data_hora TEXT NOT NULL,
  tipo_evento TEXT NOT NULL CHECK (tipo_evento IN ('ENTRADA', 'SAIDA', 'NEGADO')),
  observacoes TEXT NOT NULL,
  FOREIGN KEY (id_suspeito) REFERENCES suspeitos(id_suspeito),
  FOREIGN KEY (id_local) REFERENCES locais(id_local)
);

CREATE TABLE evidencias (
  id_evidencia INTEGER PRIMARY KEY,
  id_local INTEGER NOT NULL,
  descricao TEXT NOT NULL,
  categoria TEXT NOT NULL CHECK (categoria IN ('Física', 'Digital', 'Técnica', 'Administrativa')),
  relevancia TEXT NOT NULL CHECK (relevancia IN ('Alta', 'Média', 'Baixa')),
  hora_recolha TEXT NOT NULL,
  FOREIGN KEY (id_local) REFERENCES locais(id_local)
);`;

export const DML_SCRIPT = `-- Povoamento Fictício MySQL: Campus Tecnológico do Atlântico

INSERT INTO locais (id_local, nome_local, piso, zona_seguranca, capacidade) VALUES
  (1, 'Receção Principal', 0, 'Pública', 25),
  (2, 'Laboratório de Hardware A', 1, 'Restrita', 12),
  (3, 'Sala de Servidores', 1, 'Crítica', 4),
  (4, 'Sala Segura (Cofre Protótipos)', 2, 'Crítica', 2),
  (5, 'Oficina de Soldadura', 0, 'Restrita', 8),
  (6, 'Arquivo Técnico', 2, 'Restrita', 6);

INSERT INTO suspeitos (id_suspeito, nome, cargo, departamento, nivel_acesso, cartao_ativo) VALUES
  (1, 'Beatriz Tavares', 'Engenheira de Hardware', 'Eletrónica', 4, 1),
  (2, 'Diogo Ferreira', 'Administrador de Sistemas', 'Infraestrutura', 5, 1),
  (3, 'Mariana Sousa', 'Técnica de Laboratório', 'Hardware', 3, 1),
  (4, 'Tiago Mendes', 'Programador Embebido', 'Firmware', 2, 1),
  (5, 'Inês Carvalho', 'Estagiária de Redes', 'Infraestrutura', 1, 0),
  (6, 'Rui Almeida', 'Auditor de Segurança', 'Conformidade', 5, 1),
  (7, 'Helena Nogueira', 'Investigadora Sénior', 'Criptografia', 4, 1),
  (8, 'Vasco Peixoto', 'Técnico de Manutenção', 'Instalações', 3, 1);

INSERT INTO registos_acesso (id_registo, id_suspeito, id_local, data_hora, tipo_evento, observacoes) VALUES
  (1, 4, 1, '2026-11-13 18:10:00', 'SAIDA', 'Saída normal após turno'),
  (2, 1, 2, '2026-11-13 19:45:00', 'SAIDA', 'Bancada desligada'),
  (3, 2, 3, '2026-11-14 00:30:00', 'ENTRADA', 'Manutenção programada de bastidor'),
  (4, 2, 3, '2026-11-14 01:05:00', 'SAIDA', 'Manutenção concluída'),
  (5, 6, 1, '2026-11-14 01:15:00', 'ENTRADA', 'Ronda noturna de verificação'),
  (6, 6, 4, '2026-11-14 01:30:00', 'ENTRADA', 'Inspeção visual ao cofre'),
  (7, 6, 4, '2026-11-14 01:38:00', 'SAIDA', 'Porta trancada normalmente'),
  (8, 3, 2, '2026-11-14 01:50:00', 'ENTRADA', 'Recolha de osciloscópio'),
  (9, 3, 2, '2026-11-14 02:02:00', 'SAIDA', 'Registo regular'),
  (10, 8, 5, '2026-11-14 02:10:00', 'ENTRADA', 'Verificação de quadro elétrico'),
  (11, 8, 4, '2026-11-14 02:22:00', 'ENTRADA', 'Acesso com chave mestra de manutenção'),
  (12, 8, 4, '2026-11-14 02:29:00', 'ENTRADA', 'Tentativa repetida após alarme silencioso'),
  (13, 8, 4, '2026-11-14 02:35:00', 'ENTRADA', 'Reentrada sem saída registada'),
  (14, 8, 4, '2026-11-14 02:44:00', 'SAIDA', 'Saída rápida pela escada lateral'),
  (15, 7, 6, '2026-11-14 02:40:00', 'ENTRADA', 'Consulta de documentação técnica'),
  (16, 7, 6, '2026-11-14 03:05:00', 'SAIDA', 'Documentação devolvida'),
  (17, 5, 1, '2026-11-14 03:15:00', 'NEGADO', 'Cartão desativado na portaria'),
  (18, 1, 4, '2026-11-14 08:05:00', 'ENTRADA', 'Descoberta do desaparecimento do Núcleo-X9'),
  (19, 1, 2, '2026-11-13 09:00:00', 'ENTRADA', 'Início de turno regular');

INSERT INTO evidencias (id_evidencia, id_local, descricao, categoria, relevancia, hora_recolha) VALUES
  (1, 4, 'Pegada de bota isolante n.º 43 junto à bancada do cofre', 'Física', 'Alta', '2026-11-14 08:25:00'),
  (2, 4, 'Sensor magnético da porta forçado com chave de fendas isolada', 'Física', 'Alta', '2026-11-14 08:30:00'),
  (3, 4, 'Registo de alarme silencioso às 02:29 sem código de auditoria', 'Digital', 'Alta', '2026-11-14 08:35:00'),
  (4, 5, 'Caixa de ferramentas de alta tensão aberta fora do lugar', 'Física', 'Média', '2026-11-14 08:50:00'),
  (5, 5, 'Fio de cobre descarnado compatível com bypass de sensor', 'Física', 'Alta', '2026-11-14 09:05:00'),
  (6, 2, 'Osciloscópio calibrado sobre a mesa central', 'Técnica', 'Baixa', '2026-11-14 09:15:00'),
  (7, 3, 'Teste de alarme de bateria da UPS concluído sem erros', 'Digital', 'Baixa', '2026-11-14 09:20:00'),
  (8, 1, 'Cartão de visitante n.º 09 devolvido na receção às 18:15', 'Administrativa', 'Baixa', '2026-11-14 09:30:00');`;

export const SCHEMA_METADATA: TableMeta[] = [
  {
    name: 'suspeitos',
    label: 'Suspeitos (Colaboradores)',
    description: 'Colaboradores fictícios com credenciais no edifício e estado do cartão de acesso.',
    columns: [
      {
        name: 'id_suspeito',
        type: 'INT',
        nullable: false,
        extra: 'auto_increment',
        isPrimaryKey: true,
        description: 'Identificador único do suspeito',
      },
      { name: 'nome', type: 'VARCHAR(120)', nullable: false, description: 'Nome completo fictício' },
      { name: 'cargo', type: 'VARCHAR(120)', nullable: false, description: 'Função desempenhada' },
      { name: 'departamento', type: 'VARCHAR(80)', nullable: false, description: 'Unidade orgânica' },
      { name: 'nivel_acesso', type: 'TINYINT', nullable: false, description: 'Nível de autorização (1 a 5)' },
      { name: 'cartao_ativo', type: 'TINYINT(1)', nullable: false, description: '1 = ativo, 0 = desativado' },
    ],
  },
  {
    name: 'locais',
    label: 'Locais do Edifício',
    description: 'Salas e zonas de segurança do Campus Tecnológico do Atlântico.',
    columns: [
      {
        name: 'id_local',
        type: 'INT',
        nullable: false,
        extra: 'auto_increment',
        isPrimaryKey: true,
        description: 'Identificador único do local',
      },
      { name: 'nome_local', type: 'VARCHAR(120)', nullable: false, description: 'Designação da sala ou zona' },
      { name: 'piso', type: 'INT', nullable: false, description: 'Piso do edifício (0, 1 ou 2)' },
      {
        name: 'zona_seguranca',
        type: "ENUM('Pública','Restrita','Crítica')",
        nullable: false,
        description: 'Pública, Restrita ou Crítica',
      },
      { name: 'capacidade', type: 'INT', nullable: false, description: 'Lotação máxima' },
    ],
  },
  {
    name: 'registos_acesso',
    label: 'Registos de Acesso',
    description: 'Logs cronológicos gerados pelos leitores de cartão nas portas.',
    columns: [
      {
        name: 'id_registo',
        type: 'INT',
        nullable: false,
        extra: 'auto_increment',
        isPrimaryKey: true,
        description: 'Identificador único do registo',
      },
      {
        name: 'id_suspeito',
        type: 'INT',
        nullable: false,
        isForeignKey: true,
        references: { table: 'suspeitos', column: 'id_suspeito' },
        description: 'FK para suspeitos',
      },
      {
        name: 'id_local',
        type: 'INT',
        nullable: false,
        isForeignKey: true,
        references: { table: 'locais', column: 'id_local' },
        description: 'FK para locais',
      },
      { name: 'data_hora', type: 'DATETIME', nullable: false, description: 'Data e hora (YYYY-MM-DD HH:MM:SS)' },
      {
        name: 'tipo_evento',
        type: "ENUM('ENTRADA','SAIDA','NEGADO')",
        nullable: false,
        description: 'ENTRADA, SAIDA ou NEGADO',
      },
      { name: 'observacoes', type: 'VARCHAR(255)', nullable: false, description: 'Notas automáticas do sistema' },
    ],
  },
  {
    name: 'evidencias',
    label: 'Evidências Forenses',
    description: 'Vestígios físicos, digitais e técnicos recolhidos após o incidente.',
    columns: [
      {
        name: 'id_evidencia',
        type: 'INT',
        nullable: false,
        extra: 'auto_increment',
        isPrimaryKey: true,
        description: 'Identificador único da evidência',
      },
      {
        name: 'id_local',
        type: 'INT',
        nullable: false,
        isForeignKey: true,
        references: { table: 'locais', column: 'id_local' },
        description: 'FK para locais',
      },
      { name: 'descricao', type: 'VARCHAR(255)', nullable: false, description: 'Descrição técnica do vestígio' },
      {
        name: 'categoria',
        type: "ENUM('Física','Digital','Técnica','Administrativa')",
        nullable: false,
        description: 'Física, Digital, Técnica ou Administrativa',
      },
      {
        name: 'relevancia',
        type: "ENUM('Alta','Média','Baixa')",
        nullable: false,
        description: 'Alta, Média ou Baixa',
      },
      { name: 'hora_recolha', type: 'DATETIME', nullable: false, description: 'Momento da recolha pela equipa' },
    ],
  },
];
