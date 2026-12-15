# Explorador SQL: O Mistério dos Dados

Um protótipo desapareceu da Sala Segura durante a madrugada. As pistas estão todas numa base de dados e só se chega ao responsável a escrever SQL.

O **Explorador SQL** é uma aplicação educativa para praticar consultas `SELECT` em MySQL através de uma investigação em cinco níveis. Funciona no navegador, sem instalar um servidor de bases de dados e sem criar contas de aluno. Foi pensada para a **UFCD 02830 – Desenvolver uma base de dados com linguagem SQL**, do curso profissional de Técnico de Desenvolvimento de Software.

**[Abrir a aplicação](https://explorador-sql.ai.studio/)** · [Para professores](#para-professores) · [Correr no teu computador](#correr-no-teu-computador)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagens/inicio-escuro.webp">
  <img src="docs/imagens/inicio-claro.webp" alt="Página inicial da aplicação, com a apresentação do caso Núcleo-X9 e a planta do laboratório">
</picture>

## Como se joga

1. **Lê o caso** e explora o esquema da base de dados.
2. **Escreve uma consulta** na consola e executa-a com `Ctrl` + `Enter`.
3. **Recebe resposta imediata.** A aplicação compara o resultado com o esperado e diz o que falta: uma coluna, um filtro, a ordenação ou linhas repetidas.
4. **Pede uma dica** se ficares preso. Há três por nível: teórica, estrutural e quase-solução.
5. **Desbloqueia o nível seguinte** e, no fim, exporta ou imprime o relatório da investigação.

O que conta é o resultado e não a forma como a consulta está escrita. Um `JOIN` e uma subconsulta que devolvam os mesmos dados são ambos aceites.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagens/investigacao-escuro.webp">
  <img src="docs/imagens/investigacao-claro.webp" alt="Ecrã de investigação, com o enunciado do nível 1 à esquerda e, à direita, a consola, o comentário da aplicação e a tabela de resultados">
</picture>

## O que se pratica

| Nível | Título | Conceitos |
| :---: | --- | --- |
| 1 | Credenciais Elevadas | `SELECT`, `WHERE`, `ORDER BY` |
| 2 | Pistas da Madrugada | `BETWEEN`, `AND` / `OR`, `LIKE` |
| 3 | Movimentos na Sala Segura | `INNER JOIN`, nomes alternativos para as tabelas |
| 4 | Padrão de Repetição Anómalo | `COUNT(*)`, `GROUP BY`, `HAVING` |
| 5 | O Confronto Final | Vários `JOIN`, subconsultas, `DISTINCT` |

## A base de dados

São quatro tabelas, com pessoas, locais e acontecimentos inventados.

```mermaid
erDiagram
    suspeitos ||--o{ registos_acesso : "gera"
    locais ||--o{ registos_acesso : "regista"
    locais ||--o{ evidencias : "contém"

    suspeitos {
        INT id_suspeito PK
        VARCHAR nome
        VARCHAR cargo
        VARCHAR departamento
        TINYINT nivel_acesso
        TINYINT cartao_ativo
    }
    locais {
        INT id_local PK
        VARCHAR nome_local
        INT piso
        ENUM zona_seguranca
        INT capacidade
    }
    registos_acesso {
        INT id_registo PK
        INT id_suspeito FK
        INT id_local FK
        DATETIME data_hora
        ENUM tipo_evento
        VARCHAR observacoes
    }
    evidencias {
        INT id_evidencia PK
        INT id_local FK
        VARCHAR descricao
        ENUM categoria
        ENUM relevancia
        DATETIME hora_recolha
    }
```

O separador **Esquema E-R** mostra as tabelas, uma amostra dos dados e as instruções `CREATE TABLE` e `INSERT`, prontas a copiar para um servidor MySQL.

### O que a consola aceita

- `SELECT`, `SHOW TABLES`, `SHOW DATABASES`, `SHOW COLUMNS FROM tabela` e `DESCRIBE tabela`.
- Sintaxe do MySQL, como crases, comentários com `#`, `&&` e `||`, `LIMIT 5, 10`, e funções como `CONCAT`, `YEAR`, `HOUR`, `LEFT` ou `IF`.
- Uma instrução de cada vez e só de leitura. `INSERT`, `UPDATE`, `DELETE`, `DROP` e semelhantes são bloqueados.

Os erros aparecem em português, com o número que o MySQL usaria (por exemplo, `ERROR 1146` quando a tabela não existe).

> **Nota:** por baixo não está um servidor MySQL. Cada consulta é analisada com a gramática do MySQL, convertida e executada em SQLite dentro do navegador. Chega para os cinco níveis, mas funções menos comuns podem não existir ou comportar-se de forma diferente.

## Para professores

O **Dossier Pedagógico** reúne o material de apoio à aula e abre com utilizador e palavra-passe:

- **Plano de aula** de 90 minutos, com exportação para PDF.
- **Guia de resolução** dos cinco níveis, com a explicação de cada consulta.
- **Fichas de trabalho em PDF**, com os níveis que escolheres. Podes incluir o resumo do esquema, espaço para respostas, dicas e uma folha de soluções.

Há duas contas. O **Professor** consulta tudo e altera a sua palavra-passe. O **Root** pode também redefinir a do Professor.

> **Importante:** a palavra-passe é verificada no navegador. Evita que um aluno abra o Dossier por acaso, mas não protege conteúdo confidencial. Não a uses para guardar testes ou dados de alunos.

### Alterar as palavras-passe

| Onde | O que muda |
| --- | --- |
| No Dossier, em **Alterar Palavra-passe** | Só o navegador em que fizeste a alteração |
| Com o programa abaixo, seguido de nova publicação | Toda a gente que abre a aplicação |

```bash
node scripts/gerar-palavras-passe.mjs --gravar
```

O programa pede as duas palavras-passe sem as mostrar no ecrã e grava apenas os respetivos resumos criptográficos (*hashes*) em `src/core/teacherAuth.ts`. Exige pelo menos 12 caracteres, porque esses resumos ficam públicos no repositório. Escolhe palavras-passe longas e que não uses em mais lado nenhum.

Quando a nova versão é publicada, as alterações feitas antes em cada navegador deixam de valer.

## Correr no teu computador

Precisas do [Node.js](https://nodejs.org/) 20.19 ou superior (na versão 22, a partir da 22.12) e do [Bun](https://bun.sh/).

```bash
git clone https://github.com/nbarra1981/Explorador-SQL-Misterio-dos-Dados.git
cd Explorador-SQL-Misterio-dos-Dados
bun install
bun run dev
```

Abre <http://localhost:3000>. Com <http://localhost:3000/?autostart=1> entras diretamente na investigação.

<details>
<summary>Prefiro usar o npm</summary>

Com o npm é preciso ignorar um conflito de versões entre o `esbuild` e o `vite`:

```bash
npm install --legacy-peer-deps
npm run dev
```

</details>

| Comando | O que faz |
| --- | --- |
| `bun run dev` | Inicia a aplicação em modo de desenvolvimento |
| `bun run build` | Cria a versão de produção em `dist/` |
| `bun run preview` | Mostra localmente a versão de produção |
| `bun run lint` | Verifica os tipos de TypeScript |
| `bunx tsx src/core/sqlCore.test.ts` | Corre os testes automáticos |

A pasta `dist/` contém só ficheiros estáticos, por isso pode ser alojada em qualquer servidor web, na raiz do domínio. Não é necessária nenhuma chave de API.

## Como está organizado

```text
src/
├── App.tsx                    Estado da investigação e navegação
├── components/                Ecrãs: caso, investigação, esquema, guia, dossier e relatório
└── core/
    ├── challenges.ts          Enunciados, dicas e regras de cada nível
    ├── databaseSchema.ts      Tabelas e dados do caso
    ├── mysqlDialect.ts        Análise e conversão de MySQL, bloqueios e mensagens de erro
    ├── sqlEngine.ts           Execução das consultas no navegador
    ├── validator.ts           Comparação do resultado do aluno com o esperado
    ├── pedagogicalContent.ts  Guia SQL e plano de aula
    ├── lessonPlanPdf.ts       PDF do plano de aula
    ├── challengeSheetsPdf.ts  PDF das fichas de trabalho
    ├── teacherAuth.ts         Acesso ao Dossier
    └── sqlCore.test.ts        Testes automáticos
scripts/
└── gerar-palavras-passe.mjs   Novas palavras-passe do Dossier
```

Para criar ou alterar um nível, começa por `challenges.ts`. Se precisares de dados novos, acrescenta-os em `databaseSchema.ts` e corre os testes, que confirmam se todas as soluções-modelo continuam válidas.

Feito com [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), [Tailwind CSS](https://tailwindcss.com/), [sql.js](https://sql.js.org/), [node-sql-parser](https://github.com/taozhi8833998/node-sql-parser) e [jsPDF](https://github.com/parallax/jsPDF).

## Privacidade e acessibilidade

- A aplicação não pede nomes, endereços de correio eletrónico nem números de aluno. O progresso fica guardado apenas no navegador (`localStorage`).
- As consultas são executadas no próprio computador. O código da aplicação só recorre a um serviço externo, o Google Fonts, para os tipos de letra.
- Tem modo claro e escuro, navegação por teclado e versão para impressão do relatório.

## Autoria e licença

Imaginado por [Nelson Garcia Barra](https://nelsonbarra.pt/) e gerado com o [Google AI Studio](https://aistudio.google.com/apps).

Distribuído com a [licença MIT](LICENSE). Podes usar, adaptar e partilhar este projeto, incluindo nas tuas aulas, desde que mantenhas o aviso de direitos de autor e o texto da licença.
