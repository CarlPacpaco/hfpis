import { supabase, isSupabaseConfigured } from '../supabase';
import { getDb, logActivity } from '../database';
import { logInfo, logError } from '../logger';

const SYNC_INTERVAL = 30000; // 30 seconds
let syncTimer: NodeJS.Timeout | null = null;

export function startSyncEngine() {
  if (syncTimer) return;
  if (!isSupabaseConfigured()) {
    logInfo('Sync engine not started: Supabase not configured.');
    return;
  }

  logInfo('Starting Sync Engine...');
  runSyncCycle();
  syncTimer = setInterval(runSyncCycle, SYNC_INTERVAL);
}

export function stopSyncEngine() {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
    logInfo('Sync Engine stopped.');
  }
}

export async function runSyncCycle() {
  if (!isSupabaseConfigured()) return;

  try {
    await pushPendingChanges();
    await pullRemoteChanges();
  } catch (err: any) {
    logError(`Sync Cycle Error: ${err.message}`);
  }
}

async function pushPendingChanges() {
  const db = getDb();
  const tables = ['patients', 'medical_cases', 'vitals', 'lab_results', 'appointments', 'attachments'];

  for (const table of tables) {
    const pending = db.prepare(`SELECT * FROM ${table} WHERE sync_status = 'pending'`).all() as any[];
    
    for (const record of pending) {
      try {
        const { id, sync_status, server_id, ...data } = record;
        
        // Map local ID to a metadata field if needed, but primarily use server_id
        const { data: upserted, error } = await supabase
          .from(table)
          .upsert({ 
            id: server_id || undefined, // If we have server_id, use it, otherwise let Supabase generate or we provide UUID
            ...data,
            local_id: id // Optional: keep track of original local ID
          })
          .select()
          .single();

        if (error) throw error;

        if (upserted) {
          db.prepare(`UPDATE ${table} SET server_id = ?, sync_status = 'synced' WHERE id = ?`)
            .run(upserted.id, id);
        }
      } catch (err: any) {
        logError(`Failed to push ${table} record ${record.id}: ${err.message}`);
        db.prepare(`UPDATE ${table} SET sync_status = 'error' WHERE id = ?`).run(record.id);
      }
    }
  }
}

async function pullRemoteChanges() {
  // To be implemented: fetch records updated since last sync and merge locally
  // This requires a 'last_synced_at' setting or similar.
}

export function triggerImmediateSync() {
  runSyncCycle();
}
