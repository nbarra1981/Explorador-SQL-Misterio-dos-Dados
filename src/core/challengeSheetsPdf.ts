import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Challenge } from './challenges';
import { SCHEMA_METADATA } from './databaseSchema';
import { sanitizePdfText } from './lessonPlanPdf';

export interface ChallengeSheetPdfOptions {
  includeSchemaSummary: boolean;
  includeAnswerBoxes: boolean;
  includeHints: boolean;
  includeSolutions: boolean;
}

export const DEFAULT_CHALLENGE_SHEET_OPTIONS: ChallengeSheetPdfOptions = {
  includeSchemaSummary: true,
  includeAnswerBoxes: true,
  includeHints: false,
  includeSolutions: false,
};

function ensureSpace(doc: jsPDF, currentY: number, neededHeight: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - 18) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function drawSectionBanner(
  doc: jsPDF,
  title: string,
  subtitle: string,
  x: number,
  y: number,
  width: number
): number {
  const nextY = ensureSpace(doc, y, 22);
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.rect(x, nextY, width, 11, 'FD');

  doc.setFillColor(3, 105, 161);
  doc.rect(x, nextY, 2.5, 11, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(title), x + 5, nextY + 5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(sanitizePdfText(subtitle), x + 5, nextY + 9);

  return nextY + 15;
}

function drawLabelTextBlock(
  doc: jsPDF,
  label: string,
  body: string,
  x: number,
  y: number,
  width: number
): number {
  const safeLabel = sanitizePdfText(`${label}: `);
  const safeBody = sanitizePdfText(body);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);

  const fullLines = doc.splitTextToSize(`${safeLabel}${safeBody}`, width);
  const needed = fullLines.length * 4.4 + 2.5;
  let cursorY = ensureSpace(doc, y, needed);

  const firstLine = fullLines[0] ?? '';
  if (firstLine.startsWith(safeLabel)) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    const labelWidth = doc.getTextWidth(safeLabel);
    doc.text(safeLabel, x, cursorY);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(firstLine.slice(safeLabel.length), x + labelWidth, cursorY);
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(firstLine, x, cursorY);
  }

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  for (let i = 1; i < fullLines.length; i++) {
    cursorY += 4.4;
    doc.text(fullLines[i], x, cursorY);
  }

  return cursorY + 5.5;
}

function drawMonospaceBox(
  doc: jsPDF,
  title: string,
  code: string,
  x: number,
  y: number,
  width: number,
  variant: 'starter' | 'solution'
): number {
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  const lines = doc.splitTextToSize(sanitizePdfText(code), width - 8);
  const boxHeight = Math.max(12, lines.length * 4.1 + 7);
  const nextY = ensureSpace(doc, y, boxHeight + 6);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(variant === 'solution' ? 3 : 71, variant === 'solution' ? 105 : 85, variant === 'solution' ? 161 : 105);
  doc.text(sanitizePdfText(title), x, nextY);

  const boxTop = nextY + 2;
  if (variant === 'solution') {
    doc.setFillColor(240, 249, 255);
    doc.setDrawColor(125, 211, 252);
  } else {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
  }
  doc.rect(x, boxTop, width, boxHeight, 'FD');

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  let lineY = boxTop + 5;
  for (const line of lines) {
    doc.text(line, x + 4, lineY);
    lineY += 4.1;
  }

  return boxTop + boxHeight + 4.5;
}

function drawAnswerLinesBox(
  doc: jsPDF,
  x: number,
  y: number,
  width: number
): number {
  const boxHeight = 30;
  const nextY = ensureSpace(doc, y, boxHeight + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(sanitizePdfText('Resposta SQL (MySQL):'), x, nextY);

  const boxTop = nextY + 2;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(148, 163, 184);
  doc.rect(x, boxTop, width, boxHeight, 'FD');

  doc.setDrawColor(226, 232, 240);
  for (let offset = 7.5; offset < boxHeight - 3; offset += 6.5) {
    doc.line(x + 3, boxTop + offset, x + width - 3, boxTop + offset);
  }

  return boxTop + boxHeight + 5;
}

export function createChallengeSheetsPdfDocument(
  challenges: Challenge[],
  options: ChallengeSheetPdfOptions = DEFAULT_CHALLENGE_SHEET_OPTIONS
): jsPDF {
  if (challenges.length === 0) {
    throw new Error('Seleciona pelo menos um nível de investigação para exportar em PDF.');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const isSingle = challenges.length === 1;
  const headerTitle = 'Ficha de Trabalho SQL - Mistério dos Dados';
  const headerEyebrow = isSingle
    ? `FICHA DE TRABALHO PRÁTICO · ${challenges[0].titulo.toUpperCase()}`
    : 'FICHA DE TRABALHO PRÁTICO · ENSINO PROFISSIONAL SECUNDÁRIO';

  // Top Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(marginX, 13, contentWidth, 18.5, 'F');
  doc.setFillColor(3, 105, 161);
  doc.rect(marginX, 13, 3, 18.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(125, 211, 252);
  doc.text(sanitizePdfText(headerEyebrow), marginX + 6, 18.8);

  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(sanitizePdfText(headerTitle), marginX + 6, 25.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(203, 213, 225);
  doc.text(
    sanitizePdfText(
      'Hardware e Sistemas de Informação · Técnico de Desenvolvimento de Software (1.º ano)'
    ),
    marginX + 6,
    29.6
  );

  // Student identification strip
  autoTable(doc, {
    startY: 33.5,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.6,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    body: [
      [
        sanitizePdfText('Aluno(a): _____________________________________________'),
        sanitizePdfText('N.º: ______'),
        sanitizePdfText('Turma: ________'),
        sanitizePdfText('Data: ___/___/_____'),
      ],
    ],
    columnStyles: {
      0: { cellWidth: 92 },
      1: { cellWidth: 26 },
      2: { cellWidth: 30 },
      3: { cellWidth: 34 },
    },
  });

  let y =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 44) + 5;

  // Case Context
  y = drawLabelTextBlock(
    doc,
    'Contextualização',
    'Na madrugada de 14 de novembro, o protótipo criptográfico Núcleo-X9 desapareceu da Sala Segura do Campus Tecnológico do Atlântico. Redige consultas SELECT em MySQL para cruzar registos de acesso e evidências forenses até identificar o responsável.',
    marginX,
    y,
    contentWidth
  );

  // Optional Schema Summary Table
  if (options.includeSchemaSummary) {
    y = ensureSpace(doc, y, 36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText('Esquema Relacional de Referência'), marginX, y);

    autoTable(doc, {
      startY: y + 2,
      margin: { left: marginX, right: marginX, bottom: 18 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: 8,
        cellPadding: 2.2,
        textColor: [30, 41, 59],
        lineColor: [203, 213, 225],
        lineWidth: 0.25,
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        fontStyle: 'bold',
        fontSize: 8,
      },
      head: [['Tabela', 'Colunas e Tipos MySQL', 'Chaves (PK / FK)']],
      body: SCHEMA_METADATA.map((t) => {
        const cols = t.columns.map((c) => `${c.name} (${c.type})`).join(', ');
        const keys = t.columns
          .filter((c) => c.isPrimaryKey || c.isForeignKey)
          .map((c) =>
            c.isPrimaryKey
              ? `PK: ${c.name}`
              : `FK: ${c.name} -> ${c.references?.table}.${c.references?.column}`
          )
          .join(' | ');
        return [sanitizePdfText(t.name), sanitizePdfText(cols), sanitizePdfText(keys)];
      }),
      columnStyles: {
        0: { cellWidth: 32, font: 'courier', fontStyle: 'bold', textColor: [3, 105, 161] },
        1: { cellWidth: 102 },
        2: { cellWidth: 48 },
      },
    });

    y =
      ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 32) +
      6;
  }

  // Render each selected challenge
  challenges.forEach((c, idx) => {
    if (idx > 0) {
      y = ensureSpace(doc, y, 68);
    }

    y = drawSectionBanner(
      doc,
      c.titulo,
      `${c.subtitulo} · Conceitos: ${c.conceitos.join(', ')}`,
      marginX,
      y,
      contentWidth
    );

    y = drawLabelTextBlock(doc, 'Contexto da pista', c.narrativa, marginX, y, contentWidth);
    y = drawLabelTextBlock(doc, 'Enunciado do desafio', c.objetivo, marginX, y, contentWidth);
    y = drawLabelTextBlock(
      doc,
      'Colunas esperadas no resultado',
      c.colunasPedidas.join(', '),
      marginX,
      y,
      contentWidth
    );

    y = drawMonospaceBox(
      doc,
      'Código inicial sugerido:',
      c.starterSql.trim(),
      marginX,
      y,
      contentWidth,
      'starter'
    );

    if (options.includeAnswerBoxes) {
      y = drawAnswerLinesBox(doc, marginX, y, contentWidth);
    }

    if (options.includeHints) {
      y = ensureSpace(doc, y, 16);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(sanitizePdfText('Dicas pedagógicas progressivas:'), marginX, y);
      y += 4.5;

      for (const dica of c.dicas) {
        y = drawLabelTextBlock(doc, dica.rotulo, dica.texto, marginX + 2, y, contentWidth - 2);
      }
    }

    y += 2;
  });

  // Render solutions on separate sheet(s) at the end when requested
  if (options.includeSolutions) {
    doc.addPage();

    doc.setFillColor(15, 23, 42);
    doc.rect(marginX, 13, contentWidth, 18.5, 'F');
    doc.setFillColor(3, 105, 161);
    doc.rect(marginX, 13, 3, 18.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(125, 211, 252);
    doc.text(
      sanitizePdfText('Folha de Soluções'),
      marginX + 6,
      18.8
    );

    doc.setFontSize(13);
    doc.setTextColor(255, 255, 255);
    doc.text(sanitizePdfText(headerTitle), marginX + 6, 25.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(203, 213, 225);
    doc.text(
      sanitizePdfText('Resoluções modelo em SQL e critérios de avaliação'),
      marginX + 6,
      29.6
    );

    let solY = 36;
    challenges.forEach((c, idx) => {
      if (idx > 0) {
        solY = ensureSpace(doc, solY, 44);
      }

      solY = drawSectionBanner(
        doc,
        c.titulo,
        `${c.subtitulo} · Colunas pedidas: ${c.colunasPedidas.join(', ')}`,
        marginX,
        solY,
        contentWidth
      );

      solY = drawMonospaceBox(
        doc,
        'Solução modelo (MySQL 8.0):',
        c.solucaoModelo.trim(),
        marginX,
        solY,
        contentWidth,
        'solution'
      );

      solY = drawLabelTextBlock(
        doc,
        'Critério e explicação',
        c.explicacaoSolucao,
        marginX,
        solY,
        contentWidth
      );

      solY += 2;
    });
  }

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText('Explorador SQL · UFCD 02830'),
      marginX,
      pageHeight - 8.5
    );
    doc.text(
      sanitizePdfText(`Página ${p} de ${totalPages}`),
      pageWidth - marginX,
      pageHeight - 8.5,
      { align: 'right' }
    );
  }

  return doc;
}

export function generateChallengeSheetsPdfBytes(
  challenges: Challenge[],
  options: ChallengeSheetPdfOptions = DEFAULT_CHALLENGE_SHEET_OPTIONS
): Uint8Array {
  const doc = createChallengeSheetsPdfDocument(challenges, options);
  const buffer = doc.output('arraybuffer');
  return new Uint8Array(buffer);
}

export function downloadChallengeSheetsPdf(
  challenges: Challenge[],
  options: ChallengeSheetPdfOptions = DEFAULT_CHALLENGE_SHEET_OPTIONS,
  filename?: string
): string {
  const resolvedName =
    filename ??
    (challenges.length === 1
      ? `ficha-nivel-${challenges[0].id}-ufcd-02830.pdf`
      : 'fichas-explorador-sql-ufcd-02830.pdf');
  const doc = createChallengeSheetsPdfDocument(challenges, options);
  doc.save(resolvedName);
  return resolvedName;
}
