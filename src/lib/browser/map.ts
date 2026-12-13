import { counts, type Plan } from '../domain/plan';
import { SIZE, CITY, CAPACITY, coordinates, type Point } from '../domain/grid';
type Labels = { city: string; used: string; failure: string };

const cell = 48,
  margin = 84;
export const width = SIZE * cell + 2 * margin;
const gold = '#edc47d';

function ink(color: string) {
  const [r, g, b] = color
    .slice(1)
    .match(/../g)!
    .map((hex) => parseInt(hex, 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 145 ? '#09151e' : 'white';
}

export function position(
  canvas: HTMLCanvasElement,
  event: PointerEvent,
  clamp = false,
) {
  const box = canvas.getBoundingClientRect();
  function index(distance: number, length: number) {
    const n = Math.floor(((distance * width) / length - margin) / cell);
    return clamp ? Math.max(0, Math.min(SIZE - 1, n)) : n;
  }
  const x = index(event.clientX - box.left, box.width);
  const y = index(event.clientY - box.top, box.height);
  return x >= 0 && y >= 0 && x < SIZE && y < SIZE ? { x, y } : null;
}

export function draw(
  ctx: CanvasRenderingContext2D,
  plan: Plan,
  t: Labels,
  hover?: Point,
) {
  const alliances = new Map(plan.alliances.map((a) => [a.id, a]));
  ctx.fillStyle = '#0d141e';
  ctx.fillRect(0, 0, width, width);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < SIZE; i++) {
    const center = margin + (i + 0.5) * cell;
    const [x, y] = coordinates(plan.settings, i, i);
    ctx.fillStyle = i % 5 === 4 ? gold : '#a9bacc';
    ctx.font = '25px system-ui';
    for (const edge of [margin / 2, width - margin / 2]) {
      ctx.fillText(String(y), edge, center, margin - 6);
      ctx.save();
      ctx.translate(center, edge);
      if (String(x).length > 3) ctx.rotate(-Math.PI / 2);
      ctx.fillText(
        String(x),
        0,
        0,
        String(x).length > 3 ? margin - 6 : cell - 3,
      );
      ctx.restore();
    }
  }
  plan.cells.forEach((id, i) => {
    const x = i % SIZE,
      y = Math.floor(i / SIZE);
    const left = margin + x * cell,
      top = margin + y * cell;
    const a = id ? alliances.get(id) : undefined;
    ctx.fillStyle = a?.color || ((x + y) % 2 ? '#304053' : '#34465a');
    ctx.fillRect(left, top, cell - 2, cell - 2);
    if (a && plan.settings.tags) {
      ctx.fillStyle = ink(a.color);
      ctx.font = 'bold 17px system-ui';
      ctx.fillText(a.tag, left + cell / 2, top + cell / 2, cell - 5);
    }
  });
  const side = CITY * cell,
    start = (width - side) / 2;
  ctx.fillStyle = '#312b26';
  ctx.fillRect(start, start, side, side);
  ctx.lineWidth = 4;
  ctx.strokeStyle = gold;
  ctx.strokeRect(start + 4, start + 4, side - 8, side - 8);
  ctx.fillStyle = gold;
  ctx.font = '110px Georgia';
  ctx.fillText('♛', width / 2, width / 2 - 48);
  ctx.font = 'bold 40px system-ui';
  ctx.fillText(t.city, width / 2, width / 2 + 45, side - 24);
  ctx.font = '30px system-ui';
  ctx.fillText(CITY + ' × ' + CITY, width / 2, width / 2 + 100);
  if (hover) {
    ctx.strokeStyle = 'white';
    ctx.strokeRect(
      margin + hover.x * cell,
      margin + hover.y * cell,
      cell,
      cell,
    );
  }
}

export function download(blob: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

export function exportImage(plan: Plan, t: Labels) {
  const output = document.createElement('canvas');
  output.width = width;
  output.height = width + 220 + Math.ceil(plan.alliances.length / 3) * 64;
  const ctx = output.getContext('2d')!;
  ctx.fillStyle = '#0d141e';
  ctx.fillRect(0, 0, width, output.height);
  ctx.save();
  ctx.translate(0, 120);
  draw(ctx, plan, t);
  ctx.restore();
  ctx.fillStyle = gold;
  ctx.textAlign = 'center';
  ctx.font = 'bold 52px system-ui';
  ctx.fillText(plan.title, width / 2, 80, width - 80);
  ctx.font = '36px system-ui';
  const used = plan.cells.filter(Boolean).length;
  ctx.fillText(used + ' / ' + CAPACITY + ' ' + t.used, width / 2, width + 165);
  const totals = counts(plan);
  ctx.textAlign = 'left';
  plan.alliances.forEach((a, i) => {
    const x = margin + (i % 3) * 560,
      y = width + 238 + 64 * Math.floor(i / 3);
    ctx.fillStyle = a.color;
    ctx.fillRect(x, y - 30, 34, 34);
    ctx.fillText(
      a.tag + ' · ' + totals.get(a.id) + (a.target ? ' / ' + a.target : ''),
      x + 54,
      y,
      480,
    );
  });
  output.toBlob((blob) =>
    blob ? download(blob, 'kvk.png') : alert(t.failure),
  );
}
