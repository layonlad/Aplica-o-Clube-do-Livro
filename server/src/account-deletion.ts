import { createHash } from 'node:crypto'
import { getAuth } from 'firebase-admin/auth'
import { getApp } from 'firebase-admin/app'
import type { Pool } from 'pg'
import type { AccountDeletionResult } from './contracts.js'
import type { PrivateStorage } from './private-storage.js'
import { HttpError } from './errors.js'
import { loadFirestore } from './lazy-modules.js'
import { transaction } from './database.js'

export const deletionFingerprint = (uid: string) => createHash('sha256').update(uid).digest('hex')
export interface DeletionServices {
  deleteIdentity(uid: string): Promise<void>
  deleteChat(path: string): Promise<void>
}
const services: DeletionServices = {
  async deleteIdentity(uid) {
    try { await getAuth().deleteUser(uid) }
    catch (error) { if ((error as { code?: string }).code !== 'auth/user-not-found') throw error }
  },
  async deleteChat(path) {
    const db = (await loadFirestore()).getFirestore(getApp(), 'clube-chat')
    await db.doc(path).delete()
  },
}
export class AccountDeletion {
  constructor(private pool: Pool, private storage?: PrivateStorage, private external: DeletionServices = services) {}
  async request(id: string, uid: string, authTime?: number): Promise<AccountDeletionResult> {
    const now = Date.now() / 1000
    if (!authTime || authTime > now + 60 || now - authTime > 300)
      throw new HttpError(401, 'reauth_required', 'Confirme sua identidade novamente para excluir a conta.')
    const result = await transaction(this.pool, async client => {
      // Club mutations take this lock before touching the author's identity.
      await client.query('SELECT id FROM clubs WHERE owner_user_id=$1 AND deleted_at IS NULL ORDER BY id FOR UPDATE', [id])
      return client.query('SELECT erase_account($1,$2,$3,$4) AS id',
        [id, uid, deletionFingerprint(uid), process.env.ACCOUNT_DELETION_CLUB_POLICY !== 'close'])
    })
    // The committed queue is retried by maintenance if an external service fails.
    await this.run(1, result.rows[0].id).catch(() => {})
    return { status: 'accepted' as const }
  }
  async run(limit = 5, only?: string) {
    let completed = 0, failed = 0, operations = 0
    const batchSize = 100
    const rows = await this.pool.query(
      'SELECT id FROM account_deletions WHERE retry_after<=now() AND ($2::uuid IS NULL OR id=$2) ORDER BY retry_after,requested_at LIMIT $1',
      [limit, only ?? null],
    )
    for (const { id } of rows.rows) {
      if (operations >= batchSize) break
      const client = await this.pool.connect()
      try {
        await client.query('BEGIN')
        const job = (await client.query('SELECT * FROM account_deletions WHERE id=$1 FOR UPDATE SKIP LOCKED', [id])).rows[0]
        if (!job) { await client.query('ROLLBACK'); continue }
        if (!job.auth_deleted) {
          await this.external.deleteIdentity(job.uid)
          await client.query('UPDATE account_deletions SET auth_deleted=true WHERE id=$1', [id])
        }
        const paths: string[] = [...job.chat_paths]
        let cursor: number = job.object_cursor
        while (paths.length && operations < batchSize) {
          await this.external.deleteChat(paths[0])
          paths.shift()
          operations++
        }
        if (job.object_keys.length && !this.storage) throw Error('Storage unavailable')
        while (cursor < job.object_keys.length && operations < batchSize) {
          await this.storage!.remove(job.object_keys[cursor++])
          operations++
        }
        if (paths.length || cursor < job.object_keys.length) {
          // Checkpoint bounded work so a large account can progress across executor runs.
          await client.query('UPDATE account_deletions SET chat_paths=$2,object_cursor=$3,retry_after=now() WHERE id=$1', [id, paths, cursor])
        } else if (job.replay_until.getTime() > job.requested_at.getTime() && !job.replay_cleanup) {
          // Keep the original keys and restart their cursor after signed uploads expire.
          await client.query("UPDATE account_deletions SET chat_paths='{}',object_cursor=0,replay_cleanup=true,retry_after=GREATEST(now(),replay_until) WHERE id=$1", [id])
        } else {
          await client.query('DELETE FROM account_deletions WHERE id=$1', [id])
          completed++
        }
        await client.query('COMMIT')
      } catch {
        await client.query('ROLLBACK')
        await client.query("UPDATE account_deletions SET attempts=attempts+1,retry_after=now()+interval '5 minutes' WHERE id=$1", [id])
        failed++
      } finally { client.release() }
    }
    return { completed, failed }
  }
}
