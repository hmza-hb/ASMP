import { PRINT_SLOTS, type PrintCellClass, type PrintDayPage } from "@/lib/timetable-print";

export function TimetablePrintSheet({
  title,
  pages,
}: {
  title: string;
  pages: PrintDayPage[];
}) {
  return (
    <div className="tt-print">
      {pages.map((page, index) => (
        <section key={page.dayName} className="tt-print-page" data-last={index === pages.length - 1}>
          <table>
            <colgroup>
              <col className="tt-col-sem" />
              <col className="tt-col-sec" />
              {PRINT_SLOTS.map((slot) => (
                <col key={slot.index} className="tt-col-slot" />
              ))}
            </colgroup>
            <thead>
              <tr>
                <th colSpan={8} className="tt-title">
                  {title}
                </th>
              </tr>
              <tr>
                <th rowSpan={2} className="tt-corner">
                  Semester
                </th>
                <th className="tt-corner">Section</th>
                <th colSpan={6} className="tt-day" style={{ background: page.color }}>
                  {page.dayName}
                </th>
              </tr>
              <tr>
                <th className="tt-corner">Slots</th>
                {PRINT_SLOTS.map((slot) => (
                  <th key={slot.index} className="tt-slot">
                    {slot.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {page.semesters.map((semester) =>
                semester.rows.map((row, rowIndex) => (
                  <tr key={row.sectionId}>
                    {rowIndex === 0 ? (
                      <td rowSpan={semester.rows.length} className="tt-semester">
                        {semester.semesterLabel}
                      </td>
                    ) : null}
                    <td className="tt-section">{row.sectionLabel}</td>
                    {row.cells.map((cell, cellIndex) => (
                      <td key={cellIndex} className="tt-class">
                        <PrintCell items={cell} />
                      </td>
                    ))}
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </section>
      ))}
    </div>
  );
}

function PrintCell({ items }: { items: PrintCellClass[] }) {
  if (items.length === 0) return null;
  return (
    <>
      {items.map((item, index) => (
        <div key={`${item.title}-${item.teacher}-${index}`} className={index > 0 ? "tt-stack" : undefined}>
          <div className="tt-course">{item.title}</div>
          <div>{item.room}</div>
          <div>{item.teacher}</div>
        </div>
      ))}
    </>
  );
}
