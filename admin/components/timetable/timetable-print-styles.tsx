export function TimetablePrintStyles() {
  return (
    <style>{`
      .tt-print {
        color: #000;
        font-family: Calibri, Arial, Helvetica, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .tt-print-page {
        width: 10.6in;
        margin: 0 auto 28px;
        background: #fff;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .tt-print table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
      }
      .tt-print th,
      .tt-print td {
        border: 1px solid #000 !important;
        border-color: #000 !important;
        padding: 1px 3px;
        vertical-align: middle;
        text-align: center;
        color: #000;
        background: #fff;
      }
      .tt-col-sem { width: 11%; }
      .tt-col-sec { width: 7%; }
      .tt-col-slot { width: 13.666%; }
      .tt-title {
        background: #ffff00 !important;
        font-size: 14px;
        font-weight: 700;
        font-style: italic;
        letter-spacing: 0;
        padding: 5px 8px !important;
      }
      .tt-day {
        color: #fff !important;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 4px !important;
      }
      .tt-corner,
      .tt-slot,
      .tt-semester,
      .tt-section {
        font-size: 9px;
        font-weight: 700;
      }
      .tt-slot { font-size: 8.5px; }
      .tt-class {
        font-size: 7.5px;
        line-height: 1.12;
        height: 30px;
      }
      .tt-print tr {
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .tt-course { font-weight: 700; }
      .tt-stack {
        margin-top: 4px;
        padding-top: 4px;
        border-top: 1px solid #000;
      }
      .tt-print-toolbar {
        position: sticky;
        top: 0;
        z-index: 10;
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        padding: 12px 16px;
        background: #f4f4f4;
        border-bottom: 1px solid #ddd;
      }
      .tt-print-toolbar button {
        height: 32px;
        padding: 0 12px;
        border: 1px solid #ccc;
        background: #fff;
        color: #111;
        font: 13px Arial, Helvetica, sans-serif;
        cursor: pointer;
      }
      @media print {
        html, body { background: #fff !important; }
        [data-sonner-toaster] { display: none !important; }
        .tt-print-toolbar { display: none !important; }
        .tt-print-page {
          width: 100%;
          margin: 0;
          break-after: page;
          page-break-after: always;
        }
        .tt-print-page[data-last="true"] {
          break-after: auto;
          page-break-after: auto;
        }
      }
      @page {
        size: letter landscape;
        margin: 0.38in 0.48in;
      }
    `}</style>
  );
}
