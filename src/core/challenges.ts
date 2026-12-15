export interface HintTier {
  nivel: 1 | 2 | 3;
  rotulo: string;
  texto: string;
}

export interface ChallengeValidationRule {
  expectedColumns: string[];
  /** Allow the last column (e.g. COUNT(*)) to carry any user-chosen alias */
  flexibleLastColumnAlias?: boolean;
  /** Order checking strategy */
  orderRule:
    | { type: 'none' }
    | { type: 'column_desc'; column: string }
    | { type: 'column_asc'; column: string };
  /** Specific pedagogical feedback when a common mistake happens */
  commonMistakeHints?: {
    wrongRowCountMessage?: (actualCount: number, expectedCount: number) => string | null;
  };
}

export interface Challenge {
  id: number;
  titulo: string;
  subtitulo: string;
  conceitos: string[];
  narrativa: string;
  objetivo: string;
  colunasPedidas: string[];
  starterSql: string;
  solucaoModelo: string;
  explicacaoSolucao: string;
  dicas: [HintTier, HintTier, HintTier];
  validation: ChallengeValidationRule;
}

export const CHALLENGES: Challenge[] = [
  {
    id: 1,
    titulo: 'Nível 1: Credenciais Elevadas',
    subtitulo: 'Filtragem simples e ordenação',
    conceitos: ['SELECT', 'WHERE', 'ORDER BY'],
    narrativa:
      'O protótipo Núcleo-X9 desapareceu da Sala Segura durante a madrugada. A primeira prioridade da investigação é listar os colaboradores que têm autorização elevada e cartão operacional.',
    objetivo:
      'Consulta a tabela suspeitos para encontrar colaboradores com nivel_acesso >= 3 e cartao_ativo = 1. Apresenta apenas as colunas nome, cargo e nivel_acesso, ordenadas por nivel_acesso de forma decrescente (DESC).',
    colunasPedidas: ['nome', 'cargo', 'nivel_acesso'],
    starterSql: `-- Nível 1 (MySQL): Seleciona nome, cargo e nivel_acesso dos suspeitos ativos com nível >= 3\nSELECT nome, cargo, nivel_acesso\nFROM suspeitos\n`,
    solucaoModelo: `SELECT nome, cargo, nivel_acesso\nFROM suspeitos\nWHERE nivel_acesso >= 3 AND cartao_ativo = 1\nORDER BY nivel_acesso DESC;`,
    explicacaoSolucao:
      'A cláusula WHERE combina duas condições com AND para filtrar apenas registos com nível de acesso igual ou superior a 3 e cartão ativo (1). O ORDER BY nivel_acesso DESC coloca os utilizadores com maior privilégio no topo.',
    dicas: [
      {
        nivel: 1,
        rotulo: 'Dica 1 · Teórica',
        texto:
          'Usa a cláusula WHERE para filtrar linhas segundo condições lógicas ligadas por AND, e a cláusula ORDER BY coluna DESC para ordenar do maior valor para o menor.',
      },
      {
        nivel: 2,
        rotulo: 'Dica 2 · Estrutural',
        texto:
          'A estrutura esperada segue a ordem: SELECT colunas FROM suspeitos WHERE condicao1 AND condicao2 ORDER BY nivel_acesso DESC;',
      },
      {
        nivel: 3,
        rotulo: 'Dica 3 · Quase-solução',
        texto:
          'Completa o filtro após FROM suspeitos: WHERE nivel_acesso >= 3 AND cartao_ativo = 1 ORDER BY nivel_acesso DESC;',
      },
    ],
    validation: {
      expectedColumns: ['nome', 'cargo', 'nivel_acesso'],
      orderRule: { type: 'column_desc', column: 'nivel_acesso' },
      commonMistakeHints: {
        wrongRowCountMessage: (actual, expected) =>
          actual > expected
            ? `Obtiveste ${actual} linhas em vez de ${expected}. Verifica se aplicaste ambos os filtros: nivel_acesso >= 3 AND cartao_ativo = 1.`
            : null,
      },
    },
  },
  {
    id: 2,
    titulo: 'Nível 2: Pistas da Madrugada',
    subtitulo: 'Operadores lógicos e correspondência de padrões',
    conceitos: ['BETWEEN', 'AND / OR', 'LIKE'],
    narrativa:
      'A equipa forense recolheu vários vestígios pela manhã. Precisamos de isolar apenas as evidências críticas que apontam para manipulação física ou digital da porta do cofre.',
    objetivo:
      "Consulta a tabela evidencias para encontrar os registos com hora_recolha BETWEEN '2026-11-14 08:20:00' AND '2026-11-14 09:10:00', relevancia = 'Alta', e cuja descricao contenha 'sensor' ou 'alarme' (LIKE). Seleciona id_evidencia, id_local, descricao e relevancia.",
    colunasPedidas: ['id_evidencia', 'id_local', 'descricao', 'relevancia'],
    starterSql: `-- Nível 2 (MySQL): Filtra evidências de alta relevância no intervalo da manhã que mencionem sensor ou alarme\nSELECT id_evidencia, id_local, descricao, relevancia\nFROM evidencias\n`,
    solucaoModelo: `SELECT id_evidencia, id_local, descricao, relevancia\nFROM evidencias\nWHERE hora_recolha BETWEEN '2026-11-14 08:20:00' AND '2026-11-14 09:10:00'\n  AND relevancia = 'Alta'\n  AND (descricao LIKE '%sensor%' OR descricao LIKE '%alarme%');`,
    explicacaoSolucao:
      "O operador BETWEEN delimita o intervalo temporal DATETIME inclusivo. Como o operador AND tem precedência superior ao OR em MySQL, os parênteses em (descricao LIKE '%sensor%' OR descricao LIKE '%alarme%') são essenciais para não incluir alarmes irrelevantes fora do critério.",
    dicas: [
      {
        nivel: 1,
        rotulo: 'Dica 1 · Teórica',
        texto:
          "Em MySQL, LIKE usa % como wildcard (ex.: '%palavra%') e é insensível a maiúsculas na collation utf8mb4. Quando misturas AND e OR no WHERE, usa parênteses para garantir a precedência correta do OR.",
      },
      {
        nivel: 2,
        rotulo: 'Dica 2 · Estrutural',
        texto:
          "Estrutura do filtro: WHERE hora_recolha BETWEEN '...' AND '...' AND relevancia = 'Alta' AND (descricao LIKE ... OR descricao LIKE ...);",
      },
      {
        nivel: 3,
        rotulo: 'Dica 3 · Quase-solução',
        texto:
          "Usa: WHERE hora_recolha BETWEEN '2026-11-14 08:20:00' AND '2026-11-14 09:10:00' AND relevancia = 'Alta' AND (descricao LIKE '%sensor%' OR descricao LIKE '%alarme%');",
      },
    ],
    validation: {
      expectedColumns: ['id_evidencia', 'id_local', 'descricao', 'relevancia'],
      orderRule: { type: 'none' },
      commonMistakeHints: {
        wrongRowCountMessage: (actual, expected) =>
          actual === 4 && expected === 3
            ? "Obtiveste 4 linhas em vez de 3! Se usaste OR sem parênteses, o filtro AND não se aplicou ao segundo LIKE. Agrupa (descricao LIKE '%sensor%' OR descricao LIKE '%alarme%') entre parênteses."
            : null,
      },
    },
  },
  {
    id: 3,
    titulo: 'Nível 3: Movimentos na Sala Segura',
    subtitulo: 'Junção de duas tabelas (INNER JOIN)',
    conceitos: ['INNER JOIN', 'Aliases', 'ORDER BY'],
    narrativa:
      'Os sensores da Sala Segura (id_local = 4) revelaram sabotagem. Agora tens de cruzar os registos eletrónicos da porta com a tabela de suspeitos para descobrir quem lá entrou de madrugada.',
    objetivo:
      "Junta suspeitos e registos_acesso através de id_suspeito (INNER JOIN) para listar os movimentos em id_local = 4 entre '2026-11-14 01:00:00' e '2026-11-14 03:00:00'. Apresenta nome, cargo, data_hora e tipo_evento, ordenados cronologicamente por data_hora.",
    colunasPedidas: ['nome', 'cargo', 'data_hora', 'tipo_evento'],
    starterSql: `-- Nível 3 (MySQL): Cruza suspeitos com registos_acesso na Sala Segura (id_local = 4)\nSELECT s.nome, s.cargo, r.data_hora, r.tipo_evento\nFROM suspeitos s\n`,
    solucaoModelo: `SELECT s.nome, s.cargo, r.data_hora, r.tipo_evento\nFROM suspeitos s\nINNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito\nWHERE r.id_local = 4\n  AND r.data_hora BETWEEN '2026-11-14 01:00:00' AND '2026-11-14 03:00:00'\nORDER BY r.data_hora ASC;`,
    explicacaoSolucao:
      'O INNER JOIN liga cada registo de acesso ao respetivo colaborador pela chave primária/estrangeira id_suspeito. A ordenação cronológica revela uma sequência normal de auditoria (Rui Almeida às 01:30–01:38) seguida de quatro entradas anómalas de Vasco Peixoto (02:22–02:44).',
    dicas: [
      {
        nivel: 1,
        rotulo: 'Dica 1 · Teórica',
        texto:
          'Um INNER JOIN combina linhas de duas tabelas sempre que a condição após ON (chave primária = chave estrangeira) é verdadeira.',
      },
      {
        nivel: 2,
        rotulo: 'Dica 2 · Estrutural',
        texto:
          'Liga as tabelas com: INNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito, depois filtra r.id_local = 4 e r.data_hora BETWEEN ... e ordena com ORDER BY r.data_hora ASC.',
      },
      {
        nivel: 3,
        rotulo: 'Dica 3 · Quase-solução',
        texto:
          "Completa após FROM suspeitos s: INNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito WHERE r.id_local = 4 AND r.data_hora BETWEEN '2026-11-14 01:00:00' AND '2026-11-14 03:00:00' ORDER BY r.data_hora;",
      },
    ],
    validation: {
      expectedColumns: ['nome', 'cargo', 'data_hora', 'tipo_evento'],
      orderRule: { type: 'column_asc', column: 'data_hora' },
    },
  },
  {
    id: 4,
    titulo: 'Nível 4: Padrão de Repetição Anómalo',
    subtitulo: 'Agregação e contagem (COUNT, GROUP BY, HAVING)',
    conceitos: ['COUNT(*)', 'GROUP BY', 'HAVING'],
    narrativa:
      'Um acesso legítimo gera normalmente um par entrada/saída (2 registos). Quem esteve em múltiplos locais ou forçou entradas repetidas deixará um volume de eventos superior ao normal.',
    objetivo:
      "Junta suspeitos e registos_acesso para contar quantos registos cada pessoa gerou na madrugada (data_hora BETWEEN '2026-11-14 00:00:00' AND '2026-11-14 04:00:00'). Agrupa por suspeito (GROUP BY) e usa HAVING para mostrar apenas quem tem mais de 2 registos (> 2). Apresenta nome e total_registos (via COUNT(*)).",
    colunasPedidas: ['nome', 'total_registos'],
    starterSql: `-- Nível 4 (MySQL): Conta registos por suspeito na madrugada (00:00 às 04:00) com mais de 2 eventos\nSELECT s.nome, COUNT(*) AS total_registos\nFROM suspeitos s\n`,
    solucaoModelo: `SELECT s.nome, COUNT(*) AS total_registos\nFROM suspeitos s\nINNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito\nWHERE r.data_hora BETWEEN '2026-11-14 00:00:00' AND '2026-11-14 04:00:00'\nGROUP BY s.id_suspeito, s.nome\nHAVING COUNT(*) > 2\nORDER BY total_registos DESC;`,
    explicacaoSolucao:
      'O WHERE filtra primeiro as linhas da madrugada antes do agrupamento. O GROUP BY s.id_suspeito, s.nome respeita a regra ONLY_FULL_GROUP_BY do MySQL 8.0, e o HAVING COUNT(*) > 2 isola Rui Almeida (3) e Vasco Peixoto (5).',
    dicas: [
      {
        nivel: 1,
        rotulo: 'Dica 1 · Teórica',
        texto:
          'WHERE filtra linhas individuais antes da agregação; HAVING filtra grupos já agregados por GROUP BY (como COUNT(*) > 2). Em MySQL 8.0, inclui s.id_suspeito, s.nome no GROUP BY.',
      },
      {
        nivel: 2,
        rotulo: 'Dica 2 · Estrutural',
        texto:
          'Ordem das cláusulas: INNER JOIN ... WHERE r.data_hora BETWEEN ... GROUP BY s.id_suspeito, s.nome HAVING COUNT(*) > 2;',
      },
      {
        nivel: 3,
        rotulo: 'Dica 3 · Quase-solução',
        texto:
          "Acrescenta: INNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito WHERE r.data_hora BETWEEN '2026-11-14 00:00:00' AND '2026-11-14 04:00:00' GROUP BY s.id_suspeito, s.nome HAVING COUNT(*) > 2;",
      },
    ],
    validation: {
      expectedColumns: ['nome', 'total_registos'],
      flexibleLastColumnAlias: true,
      orderRule: { type: 'none' },
    },
  },
  {
    id: 5,
    titulo: 'Nível 5: O Confronto Final',
    subtitulo: 'Cruzamento avançado para identificar o culpado',
    conceitos: ['Múltiplos JOINs', 'Subconsulta', 'DISTINCT'],
    narrativa:
      'Restam dois nomes com atividade elevada, mas apenas um coincide com o local onde foi recolhida evidência de alta relevância no exato intervalo do alarme silencioso das 02:29.',
    objetivo:
      "Cruza suspeitos, registos_acesso, locais e evidencias (com múltiplos INNER JOIN ou uma subconsulta IN) para identificar sem repetições (DISTINCT) quem esteve num local com evidências de relevancia = 'Alta' entre '2026-11-14 02:20:00' e '2026-11-14 02:45:00'. Apresenta nome, cargo e nome_local.",
    colunasPedidas: ['nome', 'cargo', 'nome_local'],
    starterSql: `-- Nível 5 (MySQL): Cruza as 4 tabelas (ou usa uma subconsulta) para isolar o culpado na janela do alarme (02:20 às 02:45)\nSELECT DISTINCT s.nome, s.cargo, l.nome_local\nFROM suspeitos s\n`,
    solucaoModelo: `SELECT DISTINCT s.nome, s.cargo, l.nome_local\nFROM suspeitos s\nINNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito\nINNER JOIN locais l ON r.id_local = l.id_local\nINNER JOIN evidencias e ON l.id_local = e.id_local\nWHERE e.relevancia = 'Alta'\n  AND r.data_hora BETWEEN '2026-11-14 02:20:00' AND '2026-11-14 02:45:00';`,
    explicacaoSolucao:
      "Ao encadear os quatro relacionamentos (ou filtrando r.id_local IN (SELECT id_local FROM evidencias WHERE relevancia = 'Alta')), o sistema elimina Helena Nogueira (que estava no Arquivo Técnico sem evidências) e identifica de forma inequívoca Vasco Peixoto na Sala Segura.",
    dicas: [
      {
        nivel: 1,
        rotulo: 'Dica 1 · Teórica',
        texto:
          'Podes ligar sequencialmente várias tabelas com múltiplos INNER JOIN ou usar uma subconsulta no WHERE (ex.: id_local IN (SELECT ...)). Usa DISTINCT para evitar linhas duplicadas.',
      },
      {
        nivel: 2,
        rotulo: 'Dica 2 · Estrutural',
        texto:
          "Encadeia: suspeitos s -> registos_acesso r (por id_suspeito) -> locais l (por id_local) -> evidencias e (por id_local), filtrando e.relevancia = 'Alta' e r.data_hora BETWEEN '2026-11-14 02:20:00' AND '2026-11-14 02:45:00'.",
      },
      {
        nivel: 3,
        rotulo: 'Dica 3 · Quase-solução',
        texto:
          "Completa: INNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito INNER JOIN locais l ON r.id_local = l.id_local INNER JOIN evidencias e ON l.id_local = e.id_local WHERE e.relevancia = 'Alta' AND r.data_hora BETWEEN '2026-11-14 02:20:00' AND '2026-11-14 02:45:00';",
      },
    ],
    validation: {
      expectedColumns: ['nome', 'cargo', 'nome_local'],
      orderRule: { type: 'none' },
      commonMistakeHints: {
        wrongRowCountMessage: (actual, expected) =>
          actual > 1 && expected === 1
            ? 'Identificaste o suspeito certo, mas há linhas repetidas! Usa SELECT DISTINCT (ou GROUP BY) para devolver um único registo.'
            : null,
      },
    },
  },
];
