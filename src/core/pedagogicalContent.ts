export interface CheatSheetItem {
  clausula: string;
  sintaxe: string;
  exemplo: string;
  nota: string;
}

export interface LessonBlock {
  bloco: string;
  duracao: string;
  atividade: string;
  papelProfessor: string;
  papelAluno: string;
}

export interface SecondaryLessonPlan {
  identificacao: {
    disciplina: string;
    curso: string;
    unidadeDidatica: string;
    tipologia: string;
    duracao: string;
  };
  contextualizacao: {
    perfilTurma: string;
    estrategiaInclusao: string;
  };
  conteudos: string[];
  objetivosAprendizagem: string[];
  sumario: string[];
  alinhamento: LessonBlock[];
  avaliacao: {
    observacaoDireta: string;
    evidenciasPraticas: string;
  };
  participacaoAlunos: string[];
  recursos: string[];
}

export const SQL_CHEAT_SHEET: CheatSheetItem[] = [
  {
    clausula: 'SHOW TABLES / DESCRIBE',
    sintaxe: 'SHOW TABLES;  |  DESCRIBE nome_tabela;',
    exemplo: 'DESCRIBE registos_acesso;',
    nota: 'Comandos essenciais do MySQL para inspecionar as tabelas e os tipos de colunas (INT, VARCHAR, ENUM, DATETIME) antes de consultar.',
  },
  {
    clausula: 'SELECT / FROM',
    sintaxe: 'SELECT col1, col2 FROM tabela;',
    exemplo: 'SELECT nome, cargo FROM suspeitos;',
    nota: 'Evita SELECT * nos desafios quando o enunciado pede colunas específicas.',
  },
  {
    clausula: 'WHERE / ORDER BY',
    sintaxe: 'SELECT ... FROM tabela WHERE condicao ORDER BY col DESC;',
    exemplo: 'SELECT nome, nivel_acesso FROM suspeitos WHERE nivel_acesso >= 3 ORDER BY nivel_acesso DESC;',
    nota: 'ASC ordena de forma crescente (omissão padrão); DESC ordena de forma decrescente.',
  },
  {
    clausula: 'BETWEEN / AND / OR (DATETIME)',
    sintaxe: 'WHERE col BETWEEN val1 AND val2 AND (condA OR condB);',
    exemplo: "WHERE hora_recolha BETWEEN '2026-11-14 08:20:00' AND '2026-11-14 09:10:00'",
    nota: 'Em MySQL, DATETIME segue o formato YYYY-MM-DD HH:MM:SS. Usa sempre parênteses à volta de condições OR combinadas com AND.',
  },
  {
    clausula: 'LIKE / Funções MySQL (CONCAT, HOUR)',
    sintaxe: "WHERE coluna LIKE '%texto%'  |  SELECT CONCAT(nome, ' (', cargo, ')') ...",
    exemplo: "SELECT nome, HOUR(data_hora) AS hora FROM suspeitos s INNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito WHERE r.observacoes LIKE '%alarme%';",
    nota: 'Na collation padrão utf8mb4 do MySQL, LIKE ignora maiúsculas/minúsculas e acentos. Funções como CONCAT, YEAR, DATE e HOUR facilitam formatação e extração temporal.',
  },
  {
    clausula: 'INNER JOIN',
    sintaxe: 'FROM tabelaA a INNER JOIN tabelaB b ON a.pk = b.fk',
    exemplo: 'FROM suspeitos s INNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito',
    nota: 'Devolve apenas os registos com correspondência válida nas duas tabelas ligadas.',
  },
  {
    clausula: 'COUNT / GROUP BY / HAVING',
    sintaxe: 'SELECT col, COUNT(*) AS total FROM ... GROUP BY pk, col HAVING COUNT(*) > 2;',
    exemplo: 'SELECT s.nome, COUNT(*) AS total_registos FROM suspeitos s INNER JOIN registos_acesso r ON s.id_suspeito = r.id_suspeito GROUP BY s.id_suspeito, s.nome HAVING COUNT(*) > 2;',
    nota: 'Em MySQL 8.0 (ONLY_FULL_GROUP_BY), inclui as colunas não agregadas no GROUP BY. WHERE filtra linhas antes de agrupar; HAVING filtra grupos já agregados.',
  },
  {
    clausula: 'DISTINCT / Subconsultas',
    sintaxe: 'SELECT DISTINCT col FROM ... WHERE fk IN (SELECT pk FROM ... WHERE ...);',
    exemplo: "WHERE r.id_local IN (SELECT id_local FROM evidencias WHERE relevancia = 'Alta')",
    nota: 'DISTINCT remove linhas duplicadas; uma subconsulta com IN substitui ou complementa múltiplos JOINs.',
  },
];

export const LESSON_PLAN_90_MIN: LessonBlock[] = [
  {
    bloco: '00–10 min',
    duracao: '10 min',
    atividade: 'Contextualização e apresentação do enigma',
    papelProfessor:
      'Apresentar o cenário do Mistério dos Dados e o Esquema E-R MySQL (4 tabelas), com demonstração rápida de SHOW TABLES e DESCRIBE.',
    papelAluno:
      'Ler o briefing do caso, identificar chaves primárias e estrangeiras no Esquema E-R e formular hipóteses iniciais.',
  },
  {
    bloco: '10–65 min',
    duracao: '55 min',
    atividade: 'Exploração autónoma / aos pares (Níveis 1 a 5)',
    papelProfessor:
      'Acompanhar os grupos na sala, esclarecer dúvidas conceptuais (precedência AND/OR, formato DATETIME, WHERE vs. HAVING) e orientar o uso gradual das Dicas 1 a 3.',
    papelAluno:
      'Resolver sequencialmente os Níveis 1 a 5 na consola MySQL local, testar variantes sintáticas e interpretar as tabelas de resultados.',
  },
  {
    bloco: '65–80 min',
    duracao: '15 min',
    atividade: 'Discussão coletiva e confronto do culpado',
    papelProfessor:
      'Comparar soluções alternativas apresentadas para o Nível 5 (múltiplos INNER JOIN vs. subconsulta IN) e validar a dedução lógica que identifica Vasco Peixoto.',
    papelAluno:
      'Apresentar os resultados obtidos e justificar oralmente como os cruzamentos temporais e relacionais conduziram ao responsável.',
  },
  {
    bloco: '80–90 min',
    duracao: '10 min',
    atividade: 'Síntese formativa e avaliação da UFCD 02830',
    papelProfessor:
      'Sistematizar a ordem lógica de execução SQL (FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY) e recolher evidências formativas.',
    papelAluno:
      'Exportar o Relatório Final da Investigação e consolidar os principais conceitos aplicados na aula.',
  },
];

export const SECONDARY_LESSON_PLAN: SecondaryLessonPlan = {
  identificacao: {
    disciplina: 'Hardware e Sistemas de Informação',
    curso: '1.º Ano · Técnico de Desenvolvimento de Software',
    unidadeDidatica: 'UFCD 02830 – Desenvolver uma base de dados com linguagem SQL',
    tipologia: 'Consolidação prática e resolução de problemas',
    duracao: '90 minutos (1 bloco letivo)',
  },
  contextualizacao: {
    perfilTurma:
      'Aula teórico-prática centrada no aluno para consolidar a transição da sintaxe teórica de SQL (MySQL) para a interpretação de dados reais através de um cenário investigativo.',
    estrategiaInclusao:
      'Exploração autónoma ou aos pares na aplicação web local, apoiada pelo Esquema E-R integrado e por pistas pedagógicas progressivas em três níveis (teórica, estrutural e quase-solução).',
  },
  conteudos: [
    'Inspeção e estrutura relacional em MySQL 8.0: SHOW TABLES, DESCRIBE, chaves primárias (PK) e estrangeiras (FK).',
    'Filtragem e ordenação: SELECT, WHERE, ORDER BY, BETWEEN, LIKE e precedência lógica (AND / OR).',
    'Junção, agregação e cruzamento: INNER JOIN, COUNT(*), GROUP BY, HAVING, DISTINCT e subconsultas.',
  ],
  objetivosAprendizagem: [
    'Interpretar um modelo relacional com quatro tabelas interligadas (PK/FK).',
    'Formular consultas MySQL de complexidade crescente (Níveis 1 a 5).',
    'Validar resultados e corrigir erros sintáticos ou lógicos com autonomia.',
    'Fundamentar conclusões a partir dos registos obtidos no Relatório Final.',
  ],
  sumario: [
    'Contextualização do Mistério dos Dados e análise do esquema relacional MySQL (4 tabelas).',
    'Resolução prática progressiva de consultas SELECT (filtragem, junções e agregação).',
    'Discussão coletiva das evidências, validação do responsável e síntese formativa.',
  ],
  alinhamento: LESSON_PLAN_90_MIN,
  avaliacao: {
    observacaoDireta:
      'Interesse revelado, empenho nas atividades práticas, cooperação aos pares e participação na discussão coletiva.',
    evidenciasPraticas:
      'Conclusão validada dos 5 níveis na aplicação, número de pistas pedagógicas consultadas e clareza da fundamentação no Relatório Final.',
  },
  participacaoAlunos: [
    'Análise inicial do esquema relacional e formulação de hipóteses.',
    'Construção ativa e validação de consultas MySQL aos pares nos Níveis 1 a 5.',
    'Apresentação e confronto oral de soluções alternativas na fase final da aula.',
  ],
  recursos: [
    'Computadores com navegador web',
    'Aplicação local «Explorador SQL» (MySQL 8.0)',
    'Esquema E-R e Guia de Referência MySQL integrados',
    'Equipamento de projeção da sala',
  ],
};

export const ETHICS_AND_GDPR_AUDIT = {
  rgpd: [
    'Zero recolha ou transmissão de dados pessoais: não são solicitados nomes, emails, números de aluno nem credenciais.',
    'Todos os intervenientes, registos de acesso e locais da investigação são 100% fictícios e gerados localmente em memória.',
    'O progresso dos 5 níveis é guardado exclusivamente no navegador do utilizador (localStorage), sem cookies de rastreio nem telemetria externa.',
  ],
  acessibilidade: [
    'Contraste mínimo WCAG AA, navegação por teclado, atalho Ctrl+Enter no editor MySQL e rótulos semânticos associados a texto explícito (nunca apenas por cor).',
    'Suporte de impressão limpa (@media print) para arquivo do Relatório Final ou ficha pedagógica.',
  ],
};
