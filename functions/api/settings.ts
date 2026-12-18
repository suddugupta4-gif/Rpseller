import { type PagesContext, errorResponse, jsonResponse } from './_shared';

interface SettingsRow {
  cost_per_packet: number;
  civilian_price_per_packet: number;
  gang_price_per_packet: number;
  team_pin: string;
}

function mapSettings(row: SettingsRow) {
  return {
    costPerPacket: Number(row.cost_per_packet),
    civilianPricePerPacket: Number(row.civilian_price_per_packet),
    gangPricePerPacket: Number(row.gang_price_per_packet),
    teamPin: row.team_pin ?? '',
  };
}

export async function onRequestGet({ env }: PagesContext): Promise<Response> {
  try {
    const row = await env.DB.prepare(
      `SELECT cost_per_packet, civilian_price_per_packet, gang_price_per_packet, team_pin
       FROM settings WHERE id = 1`,
    ).first<SettingsRow>();

    if (!row) {
      return jsonResponse({
        costPerPacket: 150,
        civilianPricePerPacket: 350,
        gangPricePerPacket: 280,
        teamPin: '',
      });
    }

    return jsonResponse(mapSettings(row));
  } catch {
    return errorResponse('Failed to load settings', 500);
  }
}

export async function onRequestPut({ request, env }: PagesContext): Promise<Response> {
  try {
    const body = (await request.json()) as Partial<{
      costPerPacket: number;
      civilianPricePerPacket: number;
      gangPricePerPacket: number;
      teamPin: string;
    }>;

    const costPerPacket = Number(body.costPerPacket);
    const civilianPricePerPacket = Number(body.civilianPricePerPacket);
    const gangPricePerPacket = Number(body.gangPricePerPacket);
    const teamPin =
      typeof body.teamPin === 'string' ? body.teamPin.trim().slice(0, 12) : '';

    if (!Number.isFinite(costPerPacket) || costPerPacket < 0) {
      return errorResponse('Cost per packet must be a non-negative number');
    }
    if (!Number.isFinite(civilianPricePerPacket) || civilianPricePerPacket < 0) {
      return errorResponse('Civilian price must be a non-negative number');
    }
    if (!Number.isFinite(gangPricePerPacket) || gangPricePerPacket < 0) {
      return errorResponse('Gang price must be a non-negative number');
    }

    await env.DB.prepare(
      `INSERT INTO settings (id, cost_per_packet, civilian_price_per_packet, gang_price_per_packet, team_pin)
       VALUES (1, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         cost_per_packet = excluded.cost_per_packet,
         civilian_price_per_packet = excluded.civilian_price_per_packet,
         gang_price_per_packet = excluded.gang_price_per_packet,
         team_pin = excluded.team_pin`,
    )
      .bind(costPerPacket, civilianPricePerPacket, gangPricePerPacket, teamPin)
      .run();

    return jsonResponse({
      costPerPacket,
      civilianPricePerPacket,
      gangPricePerPacket,
      teamPin,
    });
  } catch {
    return errorResponse('Failed to save settings', 500);
  }
}
