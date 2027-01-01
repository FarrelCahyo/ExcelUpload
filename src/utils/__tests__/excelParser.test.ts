// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import JSZip from 'jszip';
import {
  escapeCsvCell,
  formatSwapWhatsAppText,
  getNurseDayView,
  inspectExcelSheets,
  MAX_EXCEL_FILE_BYTES,
  normalizeNurseName,
  parseFlexibleDateString,
  parseInternisExcelBuffer,
} from '../excelParser';
import {
  formatFullDateID,
  formatMonthYearID,
  formatShortDateID,
  getLocalTodayISO,
} from '../dateFormat';

const FIXTURES_DIR = path.resolve(process.cwd(), 'src/utils/__tests__/fixtures');

function readFixtureBuffer(filename: string): ArrayBuffer {
  const filePath = path.join(FIXTURES_DIR, filename);
  const buf = fs.readFileSync(filePath);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

async function buildMinimalXlsxBuffer(workbookXml: string, sheetXml: string): Promise<ArrayBuffer> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );
  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
</Relationships>`
  );
  zip.file('xl/workbook.xml', workbookXml);
  zip.file('xl/worksheets/sheet1.xml', sheetXml);
  return zip.generateAsync({ type: 'arraybuffer' });
}

describe('Date formatting utilities (src/utils/dateFormat.ts)', () => {
  it('formats Indonesian month/year, full, short, and local ISO dates consistently', () => {
    expect(formatMonthYearID('2026-11-04')).toBe('November 2026');
    expect(formatFullDateID('2026-11-04', 'Rabu')).toBe('Rabu, 4 Nov 2026');
    expect(formatFullDateID('2026-11-04')).toBe('Rabu, 4 Nov 2026');
    expect(formatShortDateID('2026-11-04', 'Rabu')).toBe('Rab, 4 Nov');
    expect(getLocalTodayISO(new Date(2026, 10, 5))).toBe('2026-11-05');
  });
});

describe('Hybrid Excel Parser Engine (SheetJS 0.20.3 + OOXML Borders)', () => {
  it('normalizes nurse name typos accurately', () => {
    expect(normalizeNurseName('Adelin a')).toBe('Adelina');
    expect(normalizeNurseName('Siti ANifah')).toBe('Siti Anifah');
    expect(normalizeNurseName('nadia')).toBe('Nadia');
  });

  it('parses dummy-schedule.xlsx with dynamic header row, float serial, 3-tier priority, lembur, cuti, multi-nurse, error cells, and strict doctor regex', async () => {
    const buf = readFixtureBuffer('dummy-schedule.xlsx');

    const inspected = await inspectExcelSheets(buf, 'dummy-schedule.xlsx');
    expect(inspected.sheets).toEqual(['internis dkk']); // hidden sheet "Arsip Lama" skipped
    expect(inspected.autoSelectedSheet).toBe('internis dkk');

    const book = await parseInternisExcelBuffer(buf, 'dummy-schedule.xlsx');

    // Does NOT force "Afiz" into allNurses when file has no Afiz
    expect(book.allNurses).not.toContain('Afiz');
    // Error cell "#REF!" ignored
    expect(book.allNurses.some((n) => n.includes('REF'))).toBe(false);
    // Multi-nurse "Sari / Rina" split into separate entries
    expect(book.allNurses).toContain('Sari');
    expect(book.allNurses).toContain('Rina');

    // Strict doctor regex rejects Dressing / Drop / Drain
    expect(book.allDoctors.some((d) => /dressing|drop|drain/i.test(d))).toBe(false);
    expect(book.allDoctors).toContain('dr. Andi Pratama');
    expect(book.allDoctors).toContain('dr. Citra Kirana');
    expect(book.allDoctors).toContain('drg. Hana Lestari');
    expect(book.allDoctors).toContain('Prof. Gunawan');

    // Float serial 46328.5 -> 2026-11-02 (Senin), PRIO_2_DAY_COL 08.00
    const nov02 = getNurseDayView(book, '2026-11-02', 'Nadia');
    expect(nov02.status).toBe('REGULER_PAGI');
    expect(nov02.slots[0].effectiveTime).toBe('08.00');
    expect(nov02.slots[0].prioritySource).toBe('PRIO_2_DAY_COL');
    expect(nov02.slots[0].tasks).toContain('Dressing luka');
    expect(nov02.sharedTasks).toContain('EVALUASI BPJS FIKTIF');

    // Multi-nurse split on 2026-11-03
    expect(getNurseDayView(book, '2026-11-03', 'Sari').status).toBe('REGULER_PAGI');
    expect(getNurseDayView(book, '2026-11-03', 'Rina').status).toBe('REGULER_PAGI');

    // Lembur 2 slots on 2026-11-04: Slot 1 PRIO_1 (jam 8 overrides msk j.9), Slot 2 PRIO_2 (masuk jam 13)
    const nov04 = getNurseDayView(book, '2026-11-04', 'Nadia');
    expect(nov04.status).toBe('LEMBUR_2_SLOT');
    expect(nov04.slots).toHaveLength(2);
    expect(nov04.slots[0].effectiveTime).toBe('08.00');
    expect(nov04.slots[0].prioritySource).toBe('PRIO_1_DATE_CELL');
    expect(nov04.slots[1].effectiveTime).toBe('13.00');
    expect(nov04.slots[1].prioritySource).toBe('PRIO_2_DAY_COL');

    // PRIO_3_SHIFT_INDUK 14.00 on 2026-11-07
    const nov07 = getNurseDayView(book, '2026-11-07', 'Nadia');
    expect(nov07.status).toBe('REGULER_SORE');
    expect(nov07.slots[0].effectiveTime).toBe('14.00');
    expect(nov07.slots[0].prioritySource).toBe('PRIO_3_SHIFT_INDUK');

    // Cuti & LP
    expect(getNurseDayView(book, '2026-11-05', 'Nadia').status).toBe('CUTI_LP');
    expect(getNurseDayView(book, '2026-11-06', 'Laras').leaveEntry?.type).toBe('LP');

    // Footer & PIC extraction without collision
    expect(book.monthlyPICs).toHaveLength(2);
    expect(book.monthlyPICs[0].category).toBe('Laporan Bulanan');
    expect(book.monthlyPICs[0].internisPic).toBe('Nadia');
    expect(book.monthlyPICs[0].dahliaPic).toBe('Rina');
    expect(book.casePresentationNote).toContain('Presentasi kasus');
    expect(book.handoverNote).toContain('handover');
    expect(book.headOfUnit).toBe('Ns. Maya Contoh, S.Kep (Kepala Unit Contoh)');
  });

  it('parses real binary BIFF8 .xls fixture seamlessly', async () => {
    const buf = readFixtureBuffer('dummy-schedule.xls');
    const inspected = await inspectExcelSheets(buf, 'dummy-schedule.xls');
    expect(inspected.autoSelectedSheet).toBe('internis dkk');

    const book = await parseInternisExcelBuffer(buf, 'dummy-schedule.xls');
    expect(Object.keys(book.dates)).toEqual(['2026-11-02', '2026-11-03', '2026-11-04']);
    const nov02 = getNurseDayView(book, '2026-11-02', 'Nadia');
    expect(nov02.status).toBe('REGULER_PAGI');
    expect(nov02.slots[0].effectiveTime).toBe('08.00');
    expect(nov02.slots[0].doctors).toContain('dr. Andi Pratama');

    const nov04 = getNurseDayView(book, '2026-11-04', 'Laras');
    expect(nov04.status).toBe('CUTI_LP');
    // Fallback headOfUnit uses generic label, not a real person name
    expect(book.headOfUnit).toBe('Kepala Unit Klinik');
  });

  it('parses .csv schedule fixture cleanly', async () => {
    const buf = readFixtureBuffer('dummy-schedule.csv');
    const inspected = await inspectExcelSheets(buf, 'dummy-schedule.csv');
    expect(inspected.sheets).toHaveLength(1);
    expect(inspected.autoSelectedSheet).toBe(inspected.sheets[0]);

    const book = await parseInternisExcelBuffer(buf, 'dummy-schedule.csv');
    expect(Object.keys(book.dates)).toEqual(['2026-11-02', '2026-11-03', '2026-11-04']);
    expect(getNurseDayView(book, '2026-11-02', 'Nadia').status).toBe('REGULER_PAGI');
    expect(getNurseDayView(book, '2026-11-03', 'Nadia').status).toBe('REGULER_SORE');
    expect(book.dates['2026-11-02'].leaves[0]?.nurseName).toBe('Nadia');
  });

  it('triggers sheet picker (autoSelectedSheet: null) for ambiguous multi-sheet workbook and parses selected sheet', async () => {
    const buf = readFixtureBuffer('dummy-ambiguous.xlsx');
    const inspected = await inspectExcelSheets(buf, 'dummy-ambiguous.xlsx');
    expect(inspected.sheets).toEqual(['Unit A', 'Unit B']); // hidden sheet "Rahasia" skipped
    expect(inspected.autoSelectedSheet).toBeNull();

    const bookB = await parseInternisExcelBuffer(buf, 'dummy-ambiguous.xlsx', {
      sheetName: 'Unit B',
    });
    expect(getNurseDayView(bookB, '2026-11-02', 'Rina').status).toBe('REGULER_PAGI');
    expect(bookB.allDoctors).toContain('dr. Bima Wijaya');
  });

  it('handles date1904 workbooks, text dates, float serials, rollover rejection, and multi-month titles', async () => {
    // Flexible date string unit assertions
    expect(parseFlexibleDateString('46328.5')?.dateISO).toBe('2026-11-02');
    expect(parseFlexibleDateString('8 Nov 2026')?.dateISO).toBe('2026-11-08');
    expect(parseFlexibleDateString('11 November 2026')?.dateISO).toBe('2026-11-11');
    expect(parseFlexibleDateString('08/11/2026')?.dateISO).toBe('2026-11-08');
    expect(parseFlexibleDateString('32/13/2026')).toBeNull();
    expect(parseFlexibleDateString('31/02/2026')).toBeNull();

    // Synthetic date1904 workbook: serial 44866 from 1904-01-01 = 2026-11-02
    const macBuf = await buildMinimalXlsxBuffer(
      '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><workbookPr date1904="1"/><sheets><sheet name="internis dkk" sheetId="1" r:id="rId1"/></sheets></workbook>',
      '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
        '<row r="2"><c r="A2" t="inlineStr"><is><t>JADWAL OKTOBER - NOVEMBER 2026</t></is></c></row>' +
        '<row r="3"><c r="A3" t="inlineStr"><is><t>JAM</t></is></c><c r="B3" t="inlineStr"><is><t>SENIN</t></is></c><c r="H3"><v>44866</v></c><c r="I3" t="inlineStr"><is><t>30 Okt 2026</t></is></c><c r="J3" t="inlineStr"><is><t>20 Nov 2026</t></is></c></row>' +
        '<row r="4"><c r="A4" t="inlineStr"><is><t>Jam 8</t></is></c><c r="B4" t="inlineStr"><is><t>dr. Dummy Satu</t></is></c><c r="H4" t="inlineStr"><is><t>Afiz</t></is></c><c r="I4" t="inlineStr"><is><t>Rina</t></is></c><c r="J4" t="inlineStr"><is><t>Afiz</t></is></c></row>' +
        '</sheetData></worksheet>'
    );
    const macBook = await parseInternisExcelBuffer(macBuf, 'mac_multimonth.xlsx');

    expect(Object.keys(macBook.dates).sort()).toEqual([
      '2026-10-30',
      '2026-11-02',
      '2026-11-20',
    ]);
    // Afiz sorts first when actually present in the file
    expect(macBook.allNurses[0]).toBe('Afiz');
  });

  it('filters stale leftover off-month columns for single-month title', async () => {
    const decBuf = await buildMinimalXlsxBuffer(
      '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="internis dkk" sheetId="1" r:id="rId1"/></sheets></workbook>',
      '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
        '<row r="2"><c r="A2" t="inlineStr"><is><t>BULAN DESEMBER 2026</t></is></c></row>' +
        '<row r="3"><c r="A3" t="inlineStr"><is><t>JAM</t></is></c><c r="C3" t="inlineStr"><is><t>SELASA</t></is></c><c r="H3"><v>46334</v></c><c r="O3" t="inlineStr"><is><t>2026-12-01</t></is></c><c r="P3" t="inlineStr"><is><t>2026-12-02</t></is></c></row>' +
        '<row r="4"><c r="A4" t="inlineStr"><is><t>Jam 8</t></is></c><c r="C4" t="inlineStr"><is><t>dr. Demo Satu</t></is></c><c r="H4" t="inlineStr"><is><t>Sari</t></is></c><c r="O4" t="inlineStr"><is><t>Nadia</t></is></c><c r="P4" t="inlineStr"><is><t>Nadia</t></is></c></row>' +
        '</sheetData></worksheet>'
    );
    const decBook = await parseInternisExcelBuffer(decBuf, 'DESEMBER 2026.xlsx');

    expect(Object.keys(decBook.dates)).toEqual(['2026-12-01', '2026-12-02']);
  });

  it('groups borderless multi-row blocks cleanly without splitting continuation lines', async () => {
    const buf = await buildMinimalXlsxBuffer(
      '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="internis dkk" sheetId="1" r:id="rId1"/></sheets></workbook>',
      '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
        '<row r="3"><c r="A3" t="inlineStr"><is><t>JAM</t></is></c><c r="D3" t="inlineStr"><is><t>RABU</t></is></c><c r="H3" t="inlineStr"><is><t>2026-11-11</t></is></c></row>' +
        '<row r="4"><c r="A4" t="inlineStr"><is><t>Jam 9</t></is></c><c r="D4" t="inlineStr"><is><t>dr. Contoh Utama</t></is></c><c r="H4" t="inlineStr"><is><t>Nadia</t></is></c></row>' +
        '<row r="5"><c r="D5" t="inlineStr"><is><t>piket stock</t></is></c><c r="H5" t="inlineStr"><is><t>jam 8</t></is></c></row>' +
        '</sheetData></worksheet>'
    );
    const book = await parseInternisExcelBuffer(buf, 'tanpa_border.xlsx');
    const view = getNurseDayView(book, '2026-11-11', 'Nadia');
    expect(view.status).toBe('REGULER_PAGI');
    expect(view.slots[0].effectiveTime).toBe('08.00');
    expect(view.slots[0].prioritySource).toBe('PRIO_1_DATE_CELL');
    expect(view.slots[0].doctors).toContain('dr. Contoh Utama');
    expect(view.slots[0].tasks).toContain('piket stock');
  });

  it('rejects corrupt buffers, empty files, unsupported extensions, missing dates, and files >10MB with Indonesian errors', async () => {
    const badBuf = new TextEncoder().encode('not-a-zip').buffer;
    await expect(parseInternisExcelBuffer(badBuf, 'rusak.xlsx')).rejects.toThrow(
      /bukan file spreadsheet/i
    );

    const emptyBuf = new ArrayBuffer(0);
    await expect(parseInternisExcelBuffer(emptyBuf, 'kosong.xlsx')).rejects.toThrow(/kosong/i);

    await expect(parseInternisExcelBuffer(badBuf, 'data.pdf')).rejects.toThrow(/belum didukung/i);

    const oversized = new ArrayBuffer(MAX_EXCEL_FILE_BYTES + 1);
    await expect(parseInternisExcelBuffer(oversized, 'gede.xlsx')).rejects.toThrow(/10 MB/i);

    const noDateBuf = await buildMinimalXlsxBuffer(
      '<?xml version="1.0"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="SheetKosong" sheetId="1" r:id="rId1"/></sheets></workbook>',
      '<?xml version="1.0"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Halo</t></is></c></row></sheetData></worksheet>'
    );
    await expect(parseInternisExcelBuffer(noDateBuf, 'kosong.xlsx')).rejects.toThrow(
      /kolom tanggal jadwal/i
    );
  });

  it('escapes CSV formula injection safely and formats swap WhatsApp text with zero system emoji', async () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
    expect(escapeCsvCell('+628123')).toBe('"\'+628123"');
    expect(escapeCsvCell('-100')).toBe('"\'-100"');
    expect(escapeCsvCell('@cmd')).toBe('"\'@cmd"');
    expect(escapeCsvCell('\tfoo')).toBe('"\'\tfoo"');
    expect(escapeCsvCell('\rbar')).toBe('"\'\rbar"');
    expect(escapeCsvCell('Halo "Nadia"')).toBe('"Halo ""Nadia"""');

    const buf = readFixtureBuffer('dummy-schedule.xlsx');
    const book = await parseInternisExcelBuffer(buf, 'dummy-schedule.xlsx');
    const slot = getNurseDayView(book, '2026-11-02', 'Nadia').slots[0];
    const waText = formatSwapWhatsAppText(book, {
      id: 'sw1',
      dateISO: '2026-11-02',
      slotId: slot.slotId,
      fromNurse: 'Nadia',
      toNurse: 'Rina',
      note: 'Tukar jaga contoh',
      createdAt: '2026-11-01T00:00:00Z',
    });
    expect(waText).toContain('Nadia');
    expect(waText).toContain('Rina');
    expect(waText).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });
});
