import {
  type PagesContext,
  VALID_COLORS,
  errorResponse,
  jsonResponse,
  makeId,
} from './_shared';

interface SellerRow {
  id: string;
  name: string;
  role: string;
  color: string;
  created_at: string;
}

function mapSeller(row: SellerRow) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    color: VALID_COLORS.has(row.color) ? row.color : 'emerald',
    createdAt: row.created_at,
  };
}

export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  try {
    const { results } = await env.DB.prepare(
      'SELECT id, name, role, color, created_at FROM sellers ORDER BY created_at ASC',
    ).all<SellerRow>();
    return jsonResponse(results.map(mapSeller));
  } catch {
    return errorResponse('Failed to load sellers', 500);
  }
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  try {
    const body = (await request.json()) as Partial<{
      name: string;
      role: string;
      color: string;
    }>;

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name || name.length > 60) {
      return errorResponse('Seller name must be between 1 and 60 characters');
    }

    const role = typeof body.role === 'string' ? body.role.trim().slice(0, 40) : '';
    const color =
      typeof body.color === 'string' && VALID_COLORS.has(body.color)
        ? body.color
        : 'emerald';
    const id = makeId('seller');
    const createdAt = new Date().toISOString();

    await env.DB.prepare(
      'INSERT INTO sellers (id, name, role, color, created_at) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(id, name, role, color, createdAt)
      .run();

    return jsonResponse({ id, name, role, color, createdAt }, 201);
  } catch {
    return errorResponse('Failed to create seller', 500);
  }
}

export async function onRequestPut({ request, env }: PagesContext): Promise<Response> {
  try {
    const body = (await request.json()) as Partial<{
      id: string;
      name: string;
      role: string;
      color: string;
    }>;

    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!id) return errorResponse('Seller id is required');

    const existing = await env.DB.prepare(
      'SELECT id, name, role, color, created_at FROM sellers WHERE id = ?',
    )
      .bind(id)
      .first<SellerRow>();

    if (!existing) return errorResponse('Seller not found', 404);

    const name =
      typeof body.name === 'string' && body.name.trim()
        ? body.name.trim().slice(0, 60)
        : existing.name;
    const role =
      typeof body.role === 'string' ? body.role.trim().slice(0, 40) : existing.role;
    const color =
      typeof body.color === 'string' && VALID_COLORS.has(body.color)
        ? body.color
        : existing.color;

    await env.DB.prepare(
      'UPDATE sellers SET name = ?, role = ?, color = ? WHERE id = ?',
    )
      .bind(name, role, color, id)
      .run();

    return jsonResponse(
      mapSeller({ id, name, role, color, created_at: existing.created_at }),
    );
  } catch {
    return errorResponse('Failed to update seller', 500);
  }
}

export async function onRequestDelete({ request, env }: PagesContext): Promise<Response> {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id')?.trim();
    if (!id) return errorResponse('Seller id is required');

    await env.DB.prepare('DELETE FROM sellers WHERE id = ?').bind(id).run();
    return jsonResponse({ ok: true });
  } catch {
    return errorResponse('Failed to delete seller', 500);
  }
}
