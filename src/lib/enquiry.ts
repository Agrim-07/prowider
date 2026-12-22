import { z } from 'zod';
import { pool } from './db';
import { deliver } from './notify';
import { allocate, type Result } from './allocation';

export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  mobile: z.string().trim().regex(/^\d{10}$/, 'Enter a 10-digit mobile number'),
  city: z.string().trim().min(2).max(100),
  serviceId: z.number().int().min(1).max(3),
  description: z.string().trim().min(5).max(2000),
});

export async function createEnquiry(d: z.infer<typeof enquirySchema>, failNotify = false): Promise<Result | { status: 'DUPLICATE' }> {
  // Saved in its own statement so the enquiry survives an allocation failure.
  const r = await pool.query(
    `INSERT INTO enquiries (name, mobile, city, service_id, description) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (mobile, service_id) DO NOTHING RETURNING id`,
    [d.name, d.mobile, d.city, d.serviceId, d.description]);
  if (!r.rowCount) return { status: 'DUPLICATE' };
  try {
    const result = await allocate(r.rows[0].id);
    // A notification failure must not undo or hide a saved allocation
    if (result.status === 'ALLOCATED') await deliver(failNotify, r.rows[0].id).catch(console.error);
    return result;
  } catch (e) {
    console.error('Allocation failed', r.rows[0].id, e);
    return { status: 'PENDING', reason: 'Allocation will be retried' };
  }
}
