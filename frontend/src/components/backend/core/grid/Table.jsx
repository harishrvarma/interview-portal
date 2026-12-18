/**
 * Table components
 *
 * Usage:
 *   <Table>
 *     <TableHeader>
 *       <TableRow>
 *         <TableCell isHeader>Name</TableCell>
 *       </TableRow>
 *     </TableHeader>
 *     <TableBody>
 *       <TableRow>
 *         <TableCell>John</TableCell>
 *       </TableRow>
 *     </TableBody>
 *   </Table>
 *
 * TableCell props:
 *   isHeader  — renders <th> instead of <td>
 *   colSpan   — numeric colspan; also centres content
 *   isHidden  — hides the cell
 *   className — overrides / extends default classes
 *   style     — inline styles merged with alignment styles
 *
 * Table props:
 *   colgroup  — array of { key, width? } to render <colgroup><col /></colgroup>
 */

export function Table({ children, className = "", colgroup, style = {} }) {
  return (
    <table className={`w-full text-sm ${className}`} style={{ borderCollapse: "collapse", ...style }}>
      {colgroup && colgroup.length > 0 && (
        <colgroup>
          {colgroup.map(({ key, width }) => (
            <col
              key={key}
              style={width ? { width: `${width}px` } : {}}
            />
          ))}
        </colgroup>
      )}
      {children}
    </table>
  );
}

export function TableHeader({ children, className = "" }) {
  return (
    <thead className={`bg-slate-100/80 text-left text-sm font-semibold text-slate-800 border-b-2 border-slate-200 ${className}`}>
      {children}
    </thead>
  );
}

export function TableBody({ children, className = "" }) {
  return (
    <tbody className={`divide-y divide-gray-100 ${className}`}>
      {children}
    </tbody>
  );
}

export function TableRow({ children, className = "", ...props }) {
  return (
    <tr className={`hover:bg-slate-50/80 transition-colors duration-150 ${className}`} {...props}>
      {children}
    </tr>
  );
}

export function TableCell({
  children,
  isHeader = false,
  colSpan,
  rowSpan,
  isHidden = false,
  className = "",
  onClick,
  align,
  style,
  ...props
}) {
  const Tag = isHeader ? "th" : "td";

  const base = isHeader
    ? "px-1.5 py-2.5 text-sm font-semibold text-slate-800 whitespace-normal break-words relative border-b border-r border-gray-200/80 align-top bg-slate-50/70"
    : "px-1.5 py-2 text-sm text-slate-700 break-words align-top border-b border-r border-gray-100/80";

  let alignClass = "";
  if (align) {
    const lowerAlign = align.toLowerCase();
    if (lowerAlign === "left") alignClass = "text-left";
    else if (lowerAlign === "right") alignClass = "text-right";
    else if (lowerAlign === "center") alignClass = "text-center";
    else alignClass = lowerAlign;
  } else {
    alignClass = colSpan ? "text-center" : "text-start";
  }
  const hidden = isHidden ? "hidden" : "";
  const cellStyle = {
    ...(align ? { textAlign: align.toLowerCase() } : {}),
    overflowWrap: "break-word",
    wordBreak: "normal",
    ...style,
  };

  return (
    <Tag
      colSpan={colSpan}
      rowSpan={rowSpan}
      className={`${base} ${alignClass} ${hidden} ${className}`.trim()}
      onClick={onClick}
      style={cellStyle}
      {...props}
    >
      {children}
    </Tag>
  );
}
