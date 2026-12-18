import {
  type PagesContext,
  errorResponse,
  jsonResponse,
  makeId,
} from './_shared';

interface SaleRow {
  id: string;
  seller_id: string;
  customer_name: string;
  customer_type: 'gang' | 'civilian';
  gang_name: string;
  packets_sold: number;
  total_received: number;
  cost_per_packet: number;
  notes: string;
  sold_at: string;
}

function mapSale(row: SaleRow) {
  return {
    id: row.id,
    sellerId: row.seller_id,
    customerName: row.customer_name,
    customerType: row.customer_type,
    gangName: row.gang_name,
    packetsSold: Number(row.packets_sold),
    totalReceived: Number(row.total_received),
    costPerPacket: Number(row.cost_per_packet),
    notes: row.notes,
    soldAt: row.sold_at,
  };
}

function validateSalePayload(body: Record<string, unknown>) {
  const sellerId = typeof body.sellerId === 'string' ? body.sellerId.trim() : '';
  const customerName =
    typeof body.customerName === 'string' ? body.customerName.trim().slice(0, 80) : '';
  const customerType =
    body.customerType === 'gang' || body.customerType === 'civilian'
      ? body.customerType
      : null;
  const gangName =
    customerType === 'gang' && typeof body.gangName === 'string'
      ? body.gangName.trim().slice(0, 60)
      : '';
  const packetsSold = Number(body.packetsSold);
  const totalReceived = Number(body.totalReceived);
  const costPerPacket = Number(body.costPerPacket);
  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 300) : '';
  const soldAt =
    typeof body.soldAt === 'string' && !Number.isNaN(new Date(body.soldAt).getTime())
      ? new Date(body.soldAt).toISOString()
      : new Date().toISOString();

  if (!sellerId) return { error: 'Seller is required' };
  if (!customerName) return { error: 'Customer name is required' };
  if (!customerType) return { error: 'Customer type must be gang or civilian' };
  if (!Number.isFinite(packetsSold) || packetsSold <= 0) {
    return { error: 'Packets sold must be greater than zero' };
  }
  if (!Number.isFinite(totalReceived) || totalReceived < 0) {
    return { error: 'Total money received cannot be negative' };
  }
  if (!Number.isFinite(costPerPacket) || costPerPacket < 0) {
    return { error: 'Cost per packet cannot be negative' };
  }

  return {
    value: {
      sellerId,
      customerName,
      customerType,
      gangName,
      packetsSold,
      totalReceived,
      costPerPacket,
      notes,
      soldAt,
    },
  };
}

export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  try {
    const { results } = await env.DB.prepare(
      `SELECT id, seller_id, customer_name, customer_type, gang_name,
              packets_sold, total_received, cost_per_packet, notes, sold_at
       FROM sales ORDER BY sold_at DESC`,
    ).all<SaleRow>();
    return jsonResponse(results.map(mapSale));
  } catch {
    return errorResponse('Failed to load sales', 500);
  }
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const parsed = validateSalePayload(body);
    if ('error' in parsed) return errorResponse(parsed.error ?? 'Invalid sale data');

    const v = parsed.value;
    const id = makeId('sale');

    await env.DB.prepare(
      `INSERT INTO sales (
         id, seller_id, customer_name, customer_type, gang_name,
         packets_sold, total_received, cost_per_packet, notes, sold_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        id,
        v.sellerId,
        v.customerName,
        v.customerType,
        v.gangName,
        v.packetsSold,
        v.totalReceived,
        v.costPerPacket,
        v.notes,
        v.soldAt,
      )
      .run();

    return jsonResponse({ id, ...v }, 201);
  } catch {
    return errorResponse('Failed to create sale', 500);
  }
}

export async function onRequestPut({ request, env }: PagesContext): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const id = typeof body.id === 'string' ? body.id.trim() : '';
    if (!id) return errorResponse('Sale id is required');

    const parsed = validateSalePayload(body);
    if ('error' in parsed) return errorResponse(parsed.error ?? 'Invalid sale data');

    const v = parsed.value;
    await env.DB.prepare(
      `UPDATE sales
       SET seller_id = ?, customer_name = ?, customer_type = ?, gang_name = ?,
           packets_sold = ?, total_received = ?, cost_per_packet = ?, notes = ?, sold_at = ?
       WHERE id = ?`,
    )
      .bind(
        v.sellerId,
        v.customerName,
        v.customerType,
        v.gangName,
        v.packetsSold,
        v.totalReceived,
        v.costPerPacket,
        v.notes,
        v.soldAt,
        id,
      )
      .run();

    return jsonResponse({ id, ...v });
  } catch {
    return errorResponse('Failed to update sale', 500);
  }
}

export async function onRequestDelete({ request, env }: PagesContext): Promise<Response> {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id')?.trim();
    if (!id) return errorResponse('Sale id is required');

    await env.DB.prepare('DELETE FROM sales WHERE id = ?').bind(id).run();
    return jsonResponse({ ok: true });
  } catch {
    return errorResponse('Failed to delete sale', 500);
  }
}
