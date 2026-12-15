import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { SecondaryLessonPlan } from './pedagogicalContent';

/**
 * Normalizes characters outside ISO-8859-1 (Latin-1) so built-in PDF Type1 fonts
 * (Helvetica) render every Portuguese diacritic cleanly without mojibake.
 */
export function sanitizePdfText(text: string): string {
  return text
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D\u00AB\u00BB]/g, '"')
    .replace(/\u2192/g, '->')
    .replace(/\u2026/g, '...');
}

function ensureSpace(doc: jsPDF, currentY: number, neededHeight: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (currentY + neededHeight > pageHeight - 18) {
    doc.addPage();
    return 18;
  }
  return currentY;
}

function drawSectionHeading(doc: jsPDF, title: string, x: number, y: number, width: number): number {
  const nextY = ensureSpace(doc, y, 16);
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.rect(x, nextY, width, 7.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(title), x + 3, nextY + 5.2);
  return nextY + 11.5;
}

function drawLabelParagraph(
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
  doc.setFontSize(9.5);
  const fullLines = doc.splitTextToSize(`${safeLabel}${safeBody}`, width);
  const blockHeight = fullLines.length * 4.5 + 2;
  let cursorY = ensureSpace(doc, y, blockHeight);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  const firstLine = fullLines[0] ?? '';
  if (firstLine.startsWith(safeLabel)) {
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
    cursorY += 4.5;
    doc.text(fullLines[i], x, cursorY);
  }
  return cursorY + 6;
}

function drawBulletList(
  doc: jsPDF,
  items: string[],
  x: number,
  y: number,
  width: number
): number {
  let cursorY = y;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);

  for (const raw of items) {
    const wrapped = doc.splitTextToSize(sanitizePdfText(raw), width - 5);
    const needed = wrapped.length * 4.4 + 2;
    cursorY = ensureSpace(doc, cursorY, needed);

    doc.setFillColor(3, 105, 161);
    doc.circle(x + 1.5, cursorY - 1.1, 0.75, 'F');

    doc.setTextColor(51, 65, 85);
    for (let i = 0; i < wrapped.length; i++) {
      doc.text(wrapped[i], x + 4.5, cursorY);
      cursorY += 4.4;
    }
    cursorY += 1;
  }

  return cursorY + 2;
}

export function createLessonPlanPdfDocument(plan: SecondaryLessonPlan): jsPDF {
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

  // Top Header Box
  doc.setFillColor(15, 23, 42);
  doc.rect(marginX, 13, contentWidth, 18, 'F');
  doc.setFillColor(3, 105, 161);
  doc.rect(marginX, 13, 3, 18, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(125, 211, 252);
  doc.text(
    sanitizePdfText('PLANIFICAÇÃO DIDÁTICA · ENSINO PROFISSIONAL SECUNDÁRIO'),
    marginX + 6,
    18.8
  );

  doc.setFontSize(13.5);
  doc.setTextColor(255, 255, 255);
  doc.text(
    sanitizePdfText(`Plano de Aula — ${plan.identificacao.disciplina}`),
    marginX + 6,
    25.2
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    sanitizePdfText('Aplicação Educativa: Explorador SQL — O Mistério dos Dados (MySQL 8.0)'),
    marginX + 6,
    29.3
  );

  // Identification Metadata Table
  autoTable(doc, {
    startY: 33,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [15, 23, 42],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: [248, 250, 252],
      textColor: [71, 85, 105],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    head: [['Curso / Ano', 'Unidade Didática', 'Tipologia', 'Duração']],
    body: [
      [
        sanitizePdfText(plan.identificacao.curso),
        sanitizePdfText(plan.identificacao.unidadeDidatica),
        sanitizePdfText(plan.identificacao.tipologia),
        sanitizePdfText(plan.identificacao.duracao),
      ],
    ],
    columnStyles: {
      0: { cellWidth: 48 },
      1: { cellWidth: 58 },
      2: { cellWidth: 46 },
      3: { cellWidth: 30, fontStyle: 'bold', textColor: [3, 105, 161] },
    },
  });

  const afterMetaY =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 52) + 5;

  // 1. Contextualização
  let y = drawSectionHeading(
    doc,
    '1. Contextualização e Estratégia Pedagógica',
    marginX,
    afterMetaY,
    contentWidth
  );
  y = drawLabelParagraph(doc, 'Enquadramento', plan.contextualizacao.perfilTurma, marginX, y, contentWidth);
  y = drawLabelParagraph(
    doc,
    'Estratégia pedagógica',
    plan.contextualizacao.estrategiaInclusao,
    marginX,
    y,
    contentWidth
  );

  // 2. Sumário e Conteúdos
  y = drawSectionHeading(
    doc,
    '2. Sumário e Conteúdos Disciplinares',
    marginX,
    y + 1,
    contentWidth
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Sumário:', marginX, y);
  y = drawBulletList(doc, plan.sumario, marginX, y + 4.5, contentWidth);

  y = ensureSpace(doc, y, 10);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Conteúdos Essenciais (MySQL):', marginX, y);
  y = drawBulletList(doc, plan.conteudos, marginX, y + 4.5, contentWidth);

  // 3. Objetivos e Alinhamento
  y = drawSectionHeading(
    doc,
    '3. Objetivos de Aprendizagem e Alinhamento da Aula (90 min)',
    marginX,
    y + 1,
    contentWidth
  );
  y = drawBulletList(doc, plan.objetivosAprendizagem, marginX, y, contentWidth);

  autoTable(doc, {
    startY: y + 1,
    margin: { left: marginX, right: marginX, bottom: 18 },
    theme: 'grid',
    rowPageBreak: 'avoid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.8,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    head: [['Tempo', 'Etapa', 'Ação do Professor', 'Ação dos Alunos']],
    body: plan.alinhamento.map((b) => [
      sanitizePdfText(b.bloco),
      sanitizePdfText(b.atividade),
      sanitizePdfText(b.papelProfessor),
      sanitizePdfText(b.papelAluno),
    ]),
    columnStyles: {
      0: { cellWidth: 22, fontStyle: 'bold', textColor: [3, 105, 161] },
      1: { cellWidth: 38, fontStyle: 'bold', textColor: [15, 23, 42] },
      2: { cellWidth: 64 },
      3: { cellWidth: 58 },
    },
  });

  y =
    ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 40) + 6;

  // 4. Avaliação
  y = drawSectionHeading(
    doc,
    '4. Acompanhamento da Prestação dos Alunos (Avaliação)',
    marginX,
    y,
    contentWidth
  );
  y = drawLabelParagraph(doc, 'Observação direta', plan.avaliacao.observacaoDireta, marginX, y, contentWidth);
  y = drawLabelParagraph(
    doc,
    'Evidências (atividades práticas)',
    plan.avaliacao.evidenciasPraticas,
    marginX,
    y,
    contentWidth
  );

  // 5. Participação e Recursos
  y = drawSectionHeading(
    doc,
    '5. Participação dos Alunos e Recursos',
    marginX,
    y + 1,
    contentWidth
  );
  y = drawBulletList(doc, plan.participacaoAlunos, marginX, y, contentWidth);
  drawLabelParagraph(
    doc,
    'Recursos necessários',
    `${plan.recursos.join(' · ')}.`,
    marginX,
    y,
    contentWidth
  );

  // Page Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText('Explorador SQL · UFCD 02830 · Hardware e Sistemas de Informação'),
      marginX,
      pageHeight - 8.5
    );
    doc.text(
      `Página ${p} de ${totalPages}`,
      pageWidth - marginX,
      pageHeight - 8.5,
      { align: 'right' }
    );
  }

  return doc;
}

export function generateLessonPlanPdfBytes(plan: SecondaryLessonPlan): Uint8Array {
  const doc = createLessonPlanPdfDocument(plan);
  const buffer = doc.output('arraybuffer');
  return new Uint8Array(buffer);
}

export function downloadLessonPlanPdf(
  plan: SecondaryLessonPlan,
  filename = 'plano-de-aula-ufcd-02830.pdf'
): void {
  const doc = createLessonPlanPdfDocument(plan);
  doc.save(filename);
}
