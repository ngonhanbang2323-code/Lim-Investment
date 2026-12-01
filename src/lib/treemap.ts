// Squarified treemap (Bruls, Huizing & van Wijk): lays weighted items into a rectangle with
// tiles kept as close to square as possible. Coordinates are in the units of the input rect.
export type Rect = { x: number; y: number; w: number; h: number };
export type Tile<T> = Rect & { item: T };

function worst(row: number[], side: number) {
  const sum = row.reduce((a, b) => a + b, 0);
  const max = Math.max(...row);
  const min = Math.min(...row);
  return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
}

export function squarify<T>(items: T[], weight: (item: T) => number, rect: Rect): Tile<T>[] {
  const total = items.reduce((s, i) => s + Math.max(weight(i), 0), 0);
  if (!total || rect.w <= 0 || rect.h <= 0) return [];
  const scale = (rect.w * rect.h) / total;
  const queue = items
    .map((item) => ({ item, area: Math.max(weight(item), 0) * scale }))
    .filter((e) => e.area > 0)
    .sort((a, b) => b.area - a.area);

  const tiles: Tile<T>[] = [];
  let free = { ...rect };
  while (queue.length) {
    const side = Math.min(free.w, free.h);
    const row = [queue.shift()!];
    while (queue.length && worst([...row, queue[0]].map((e) => e.area), side) <= worst(row.map((e) => e.area), side)) {
      row.push(queue.shift()!);
    }
    const rowArea = row.reduce((s, e) => s + e.area, 0);
    if (free.w >= free.h) {
      // Lay the row as a column on the left.
      const colW = rowArea / free.h;
      let y = free.y;
      for (const e of row) {
        const h = e.area / colW;
        tiles.push({ x: free.x, y, w: colW, h, item: e.item });
        y += h;
      }
      free = { x: free.x + colW, y: free.y, w: free.w - colW, h: free.h };
    } else {
      // Lay the row along the top.
      const rowH = rowArea / free.w;
      let x = free.x;
      for (const e of row) {
        const w = e.area / rowH;
        tiles.push({ x, y: free.y, w, h: rowH, item: e.item });
        x += w;
      }
      free = { x: free.x, y: free.y + rowH, w: free.w, h: free.h - rowH };
    }
  }
  return tiles;
}
