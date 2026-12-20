function decodeText(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function getTextItems(page) {
  return (page?.Texts || [])
    .map((item, index) => {
      const text = (item.R || [])
        .map((run) => decodeText(run.T || ""))
        .join("")
        .replace(/\s+/g, " ")
        .trim();

      if (!text) return null;

      const x = Number(item.x);
      const y = Number(item.y);
      const width = Number(item.w);
      return {
        index,
        x: Number.isFinite(x) ? x : null,
        y: Number.isFinite(y) ? y : null,
        right: Number.isFinite(x) && Number.isFinite(width) ? x + width : x,
        text,
      };
    })
    .filter(Boolean);
}

function groupRows(items) {
  const sorted = [...items].sort((a, b) =>
    a.y - b.y || a.x - b.x || a.index - b.index
  );
  const rows = [];

  for (const item of sorted) {
    let row = rows.find((candidate) => Math.abs(candidate.y - item.y) <= 0.35);
    if (!row) {
      row = { y: item.y, items: [] };
      rows.push(row);
    }
    row.items.push(item);
  }

  return rows
    .sort((a, b) => a.y - b.y)
    .map((row) => {
      const lineItems = row.items.sort((a, b) => a.x - b.x || a.index - b.index);
      return {
        y: row.y,
        text: lineItems.map((item) => item.text).join(" ").replace(/\s+/g, " ").trim(),
      };
    })
    .filter((row) => row.text);
}

function findColumnBoundary(items, pageWidth) {
  const starts = [...new Set(items.map((item) => item.x))].sort((a, b) => a - b);
  const minimumGap = pageWidth * 0.14;
  let best = null;

  for (let index = 1; index < starts.length; index += 1) {
    const gap = starts[index] - starts[index - 1];
    if (gap < minimumGap) continue;

    const boundary = (starts[index] + starts[index - 1]) / 2;
    const leftRows = new Set(
      items.filter((item) => item.x < boundary).map((item) => item.y)
    );
    const rightRows = new Set(
      items.filter((item) => item.x >= boundary).map((item) => item.y)
    );

    if (leftRows.size < 3 || rightRows.size < 3) continue;
    if (!best || gap > best.gap) best = { boundary, gap };
  }

  return best?.boundary ?? null;
}

function extractPageText(page) {
  const items = getTextItems(page);
  if (!items.length) return "";

  if (items.some((item) => item.x === null || item.y === null)) {
    return items.map((item) => item.text).join(" ");
  }

  const pageWidth = Number(page.Width);
  const measuredWidth = Math.max(...items.map((item) => item.right ?? item.x)) -
    Math.min(...items.map((item) => item.x));
  const width = Number.isFinite(pageWidth) && pageWidth > 0 ? pageWidth : measuredWidth;
  const boundary = width > 0 ? findColumnBoundary(items, width) : null;

  if (boundary === null) {
    return groupRows(items).map((row) => row.text).join("\n");
  }

  const leftColumn = items.filter((item) => item.x < boundary);
  const rightColumn = items.filter((item) => item.x >= boundary);
  return [
    groupRows(leftColumn).map((row) => row.text).join("\n"),
    groupRows(rightColumn).map((row) => row.text).join("\n"),
  ].filter(Boolean).join("\n\n");
}

export function extractPdfText(pdfData) {
  const pages = Array.isArray(pdfData?.Pages) ? pdfData.Pages : [];
  return pages.map(extractPageText).filter(Boolean).join("\n\n").trim();
}
