import {
  notBlocked,
  visiblePublicPost,
  requireSocialProfile,
  visibleProfile,
  publicMissing,
} from './public-policy.js'
import { decodeCursor, pageOf } from './pagination.js'
import type { Pool, PoolClient } from 'pg'
import { randomUUID } from 'node:crypto'
import { transaction } from './database.js'
import { authorize } from './service.js'
import { can } from './permissions.js'
import { HttpError } from './errors.js'
import { processMedia } from './media-processing.js'
import type { PrivateStorage } from './private-storage.js'
interface Media {
  id: string
  owner_user_id: string
  club_id: string | null
  object_key: string
  thumbnail_key: string
  feed_key?: string | null
  mime_type: string
  state: string
}
const missing = () => new HttpError(404, 'MEDIA_NOT_FOUND', 'Esta mídia não está disponível.')
const unavailable = () =>
  new HttpError(
    503,
    'STORAGE_UNAVAILABLE',
    'O armazenamento privado ainda não está configurado neste ambiente.',
  )
export class MediaService {
  constructor(
    private pool: Pool,
    private storage?: PrivateStorage,
  ) {}
  private async membership(
    client: PoolClient,
    userId: string,
    clubId: string | null,
    read = false,
    profilePhoto = false,
  ) {
    if (clubId === null) {
      // A foto do perfil pertence a toda conta confirmada; publicar na comunidade continua exigindo perfil público.
      if (!read && !profilePhoto) await requireSocialProfile(client, userId)
      return { role: 'member' as const }
    }
    try {
      return await authorize(client, clubId, userId, false, read ? 'share' : 'update')
    } catch (error) {
      if (error instanceof HttpError && error.statusCode === 403) throw missing()
      throw error
    }
  }
  async upload(
    userId: string,
    clubId: string | null,
    kind: 'image' | 'video',
    bytes: Buffer,
    options: { profilePhoto?: boolean; sourceCopy?: boolean } = {},
  ) {
    if (!this.storage) throw unavailable()
    const profilePhoto = !!options.profilePhoto && clubId === null && kind === 'image'
    await transaction(this.pool, (client) =>
      this.membership(client, userId, clubId, false, profilePhoto),
    )
    const processed = await processMedia(
        bytes,
        kind,
        process.env,
        options.sourceCopy ? 10000000 : 5000000,
      ),
      id = randomUUID(),
      key = `club-media/${clubId}/${id}.${kind === 'image' ? 'webp' : 'mp4'}`,
      thumbnailKey = `club-media/${clubId}/${id}-thumb.webp`
    await transaction(this.pool, async (client) => {
      await this.membership(client, userId, clubId, false, profilePhoto)
      await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE', [userId])
      const quota = await client.query(
        "SELECT COALESCE(sum(byte_size+thumbnail_size+feed_size),0)::bigint AS bytes FROM media_objects WHERE owner_user_id=$1 AND state<>'purged'",
        [userId],
      )
      if (
        Number(quota.rows[0].bytes) + processed.bytes.length + processed.thumbnail.length >
        50000000
      )
        throw new HttpError(
          409,
          'MEDIA_QUOTA',
          'Sua conta atingiu a cota inicial de 50 MB de fotos e vídeos.',
        )
      await client.query(
        'INSERT INTO media_objects(id,owner_user_id,club_id,object_key,thumbnail_key,kind,mime_type,byte_size,thumbnail_size,width,height,duration) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',
        [
          id,
          userId,
          clubId,
          key,
          thumbnailKey,
          kind,
          processed.mimeType,
          processed.bytes.length,
          processed.thumbnail.length,
          processed.width,
          processed.height,
          processed.duration,
        ],
      )
    })
    try {
      await this.storage.put(key, processed.bytes, processed.mimeType)
      await this.storage.put(thumbnailKey, processed.thumbnail, 'image/webp')
      await transaction(this.pool, async (client) => {
        await this.membership(client, userId, clubId, false, profilePhoto)
        const updated = await client.query(
          "UPDATE media_objects SET state='active' WHERE id=$1 AND state='pending'",
          [id],
        )
        if (!updated.rowCount) throw missing()
      })
      return {
        id,
        kind,
        width: processed.width,
        height: processed.height,
        duration: processed.duration,
        byteSize: processed.bytes.length,
      }
    } catch (error) {
      await this.pool.query(
        "UPDATE media_objects SET state='deleted',deleted_at=COALESCE(deleted_at,now()),purge_after=GREATEST(purge_after,now()+interval '30 minutes') WHERE id=$1 AND state IN ('pending','deleted')",
        [id],
      )
      if (error instanceof HttpError) throw error
      throw new HttpError(503, 'UPLOAD_FAILED', 'Não foi possível concluir o envio da mídia.')
    }
  }
  drafts(userId: string, clubId: string | null, input: { limit: number; cursor?: string }) {
    if (!this.storage) throw unavailable()
    return transaction(this.pool, async (client) => {
      await this.membership(client, userId, clubId, true)
      const cursor = decodeCursor(input.cursor)
      const { rows } = await client.query(
        `SELECT m.id,m.kind,m.width,m.height,m.duration,m.created_at AS "createdAt",m.created_at::text AS "sortTime" FROM media_objects m WHERE m.owner_user_id=$1 AND m.club_id IS NOT DISTINCT FROM $2::uuid AND m.state='active'
      AND ($3::timestamptz IS NULL OR (m.created_at,m.id)<($3,$4::uuid))
      AND NOT EXISTS(SELECT 1 FROM club_settings cs WHERE cs.cover_media_id=m.id) AND NOT EXISTS(SELECT 1 FROM profiles pr WHERE pr.avatar_id=m.id OR pr.cover_id=m.id) AND NOT EXISTS(SELECT 1 FROM comment_media cm JOIN post_comments pc ON pc.id=cm.comment_id JOIN social_posts sp ON sp.id=pc.post_id WHERE cm.media_id=m.id AND pc.deleted_at IS NULL AND sp.deleted_at IS NULL) AND NOT EXISTS(SELECT 1 FROM post_media pm JOIN social_posts p ON p.id=pm.post_id WHERE pm.media_id=m.id AND p.deleted_at IS NULL)
      AND NOT EXISTS(SELECT 1 FROM album_media am JOIN club_albums a ON a.id=am.album_id WHERE am.media_id=m.id AND a.deleted_at IS NULL)
      AND NOT EXISTS(SELECT 1 FROM forum_topic_media fm JOIN forum_topics t ON t.id=fm.topic_id WHERE fm.media_id=m.id AND t.deleted_at IS NULL)
      AND NOT EXISTS(SELECT 1 FROM forum_reply_media fm JOIN forum_replies r ON r.id=fm.reply_id JOIN forum_topics t ON t.id=r.topic_id WHERE fm.media_id=m.id AND r.deleted_at IS NULL AND t.deleted_at IS NULL)
      ORDER BY m.created_at DESC,m.id DESC LIMIT $5`,
        [userId, clubId, cursor?.time ?? null, cursor?.id ?? null, input.limit + 1],
      )
      return pageOf(rows, input.limit)
    })
  }
  async accessible(userId: string, id: string, download = false, connection?: PoolClient) {
    const read = async (client: PoolClient) => {
      const {
        rows: [file],
      } = await client.query<Media>("SELECT * FROM media_objects WHERE id=$1 AND state='active'", [
        id,
      ])
      if (!file) throw missing()
      if (!(await client.query('SELECT 1 WHERE ' + notBlocked('$1', '$2'), [file.owner_user_id, userId])).rowCount) throw missing()
      if (!file.club_id) {
        await this.publicAccess(client, userId, file)
        return file
      }
      await this.membership(client, userId, file.club_id, true)
      const {
        rows: [links],
      } = await client.query(
        `SELECT EXISTS(SELECT 1 FROM post_media pm JOIN social_posts p ON p.id=pm.post_id WHERE pm.media_id=$1 AND p.deleted_at IS NULL AND p.audience='club') AS posted,
        EXISTS(SELECT 1 FROM comment_media cm JOIN post_comments pc ON pc.id=cm.comment_id JOIN social_posts sp ON sp.id=pc.post_id WHERE cm.media_id=$1 AND pc.deleted_at IS NULL AND sp.deleted_at IS NULL AND sp.audience='club' AND ${notBlocked('pc.author_user_id', '$2')}) AS comment,
        EXISTS(SELECT 1 FROM album_media am JOIN club_albums a ON a.id=am.album_id WHERE am.media_id=$1 AND a.deleted_at IS NULL) AS album,
        EXISTS(SELECT 1 FROM album_media am JOIN club_albums a ON a.id=am.album_id WHERE am.media_id=$1 AND a.deleted_at IS NULL AND a.allow_download) AS downloadable,
        (EXISTS(SELECT 1 FROM forum_topic_media fm JOIN forum_topics t ON t.id=fm.topic_id WHERE fm.media_id=$1 AND t.deleted_at IS NULL) OR EXISTS(SELECT 1 FROM forum_reply_media fm JOIN forum_replies r ON r.id=fm.reply_id JOIN forum_topics t ON t.id=r.topic_id WHERE fm.media_id=$1 AND r.deleted_at IS NULL AND t.deleted_at IS NULL)) AS forum`,
        [id, userId],
      )
      if (
        file.owner_user_id !== userId &&
        !links.posted &&
        !links.album &&
        !links.forum &&
        !links.comment &&
        !(await client.query('SELECT 1 FROM club_settings WHERE cover_media_id=$1', [id])).rowCount
      )
        throw missing()
      if (download && file.owner_user_id !== userId && !links.downloadable)
        throw new HttpError(
          403,
          'DOWNLOAD_DISABLED',
          'O download não foi liberado para este arquivo.',
        )
      return file
    }
    return connection ? read(connection) : transaction(this.pool, read)
  }
  async content(
    userId: string,
    id: string,
    thumbnail: boolean | 'thumbnail' | 'feed' | 'full',
    download = false,
  ) {
    if (!this.storage) throw unavailable()
    const media = await this.accessible(userId, id, download)

    try {
      return {
        bytes: await this.storage.get(
          thumbnail === true || thumbnail === 'thumbnail'
            ? media.thumbnail_key
            : thumbnail === 'feed'
              ? (media.feed_key ?? media.object_key)
              : media.object_key,
        ),
        mimeType: thumbnail === true || thumbnail === 'thumbnail' ? 'image/webp' : media.mime_type,
      }
    } catch {
      throw new HttpError(503, 'DOWNLOAD_FAILED', 'Não foi possível carregar a mídia agora.')
    }
  }
  private async publicAccess(client: PoolClient, userId: string | null, file: Media) {
    if (file.club_id) {
      if (
        !(
          await client.query(
            `SELECT 1 FROM club_settings s WHERE s.club_id=$1 AND s.cover_media_id=$2 AND s.cover_is_public AND s.visibility<>'private' AND ${notBlocked('$3', '$4')}`,
            [file.club_id, file.id, file.owner_user_id, userId],
          )
        ).rowCount
      )
        throw publicMissing()
      return
    }
    if (file.owner_user_id === userId) return
    const visible = await client.query(
      `SELECT 1 WHERE EXISTS(SELECT 1 FROM comment_media cm JOIN post_comments pc ON pc.id=cm.comment_id JOIN social_posts p ON p.id=pc.post_id JOIN profiles cp ON cp.user_id=pc.author_user_id WHERE cm.media_id=$1 AND pc.deleted_at IS NULL AND (${visibleProfile('cp.user_id', '$2')}) AND ${notBlocked('pc.author_user_id', '$2')} AND ${visiblePublicPost('p', '$2')}) OR EXISTS(SELECT 1 FROM post_media pm JOIN social_posts p ON p.id=pm.post_id WHERE pm.media_id=$1 AND ${visiblePublicPost('p', '$2')}) OR EXISTS(SELECT 1 FROM profiles pr WHERE (pr.avatar_id=$1 OR pr.cover_id=$1) AND (${visibleProfile('pr.user_id', '$2')}))
      OR EXISTS(SELECT 1 FROM profiles pr WHERE pr.avatar_id=$1 AND $2::uuid IS NOT NULL AND ${notBlocked('pr.user_id', '$2')} AND EXISTS(SELECT 1 FROM club_memberships mine JOIN club_memberships theirs ON theirs.club_id=mine.club_id WHERE mine.user_id=$2 AND mine.status='active' AND theirs.user_id=pr.user_id AND theirs.status='active'))`,
      [file.id, userId],
    )
    if (!visible.rowCount) throw publicMissing()
  }
  async publicContent(
    userId: string | null,
    id: string,
    thumbnail: boolean | 'thumbnail' | 'feed' | 'full',
  ) {
    if (!this.storage) throw unavailable()
    const media = await transaction(this.pool, async (client) => {
      const {
        rows: [file],
      } = await client.query<Media>("SELECT * FROM media_objects WHERE id=$1 AND state='active'", [
        id,
      ])
      if (!file) throw missing()
      await this.publicAccess(client, userId, file)
      return file
    })
    try {
      return {
        bytes: await this.storage.get(
          thumbnail === true || thumbnail === 'thumbnail'
            ? media.thumbnail_key
            : thumbnail === 'feed'
              ? (media.feed_key ?? media.object_key)
              : media.object_key,
        ),
        mimeType: thumbnail === true || thumbnail === 'thumbnail' ? 'image/webp' : media.mime_type,
      }
    } catch {
      throw new HttpError(503, 'DOWNLOAD_FAILED', 'Não foi possível carregar a mídia agora.')
    }
  }
  private async purge(file: Pick<Media, 'id' | 'object_key' | 'thumbnail_key' | 'feed_key'>) {
    await this.storage!.remove(file.object_key)
    await this.storage!.remove(file.thumbnail_key)
    if (file.feed_key) await this.storage!.remove(file.feed_key)
    await this.pool.query(
      "UPDATE media_objects SET state='purged',last_purge_at=now() WHERE id=$1 AND state IN ('deleted','purged')",
      [file.id],
    )
  }
  async remove(userId: string, id: string) {
    if (!this.storage) throw unavailable()
    const file = await transaction(this.pool, async (client) => {
      const {
        rows: [file],
      } = await client.query<Media>(
        "SELECT * FROM media_objects WHERE id=$1 AND state IN ('active','deleted')",
        [id],
      )
      if (!file) throw missing()
      if (file.owner_user_id !== userId) {
        if (
          !file.club_id ||
          !can((await this.membership(client, userId, file.club_id)).role, 'moderate')
        )
          throw missing()
      }
      await client.query(
        "UPDATE media_objects SET state='deleted',deleted_at=COALESCE(deleted_at,now()) WHERE id=$1",
        [id],
      )
      await client.query(
        'UPDATE profiles SET avatar_id=CASE WHEN avatar_id=$1 THEN NULL ELSE avatar_id END,cover_id=CASE WHEN cover_id=$1 THEN NULL ELSE cover_id END,version=version+1 WHERE avatar_id=$1 OR cover_id=$1',
        [id],
      )
      await client.query(
        'UPDATE club_settings SET cover_media_id=NULL,cover_is_public=false,version=version+1 WHERE cover_media_id=$1',
        [id],
      )
      return file
    })
    try {
      await this.purge(file)
      return { purged: true }
    } catch {
      return { purged: false }
    }
  }
  async cleanup(limit = 20) {
    if (!this.storage) throw unavailable()
    limit = Math.max(1, Math.min(50, limit))
    await this.pool.query(
      `UPDATE media_objects SET state='deleted',deleted_at=now() WHERE id IN(SELECT m.id FROM media_objects m WHERE (m.state='pending' AND m.created_at<now()-interval '15 minutes') OR (m.state='active' AND m.created_at<now()-interval '1 day' AND NOT EXISTS(SELECT 1 FROM club_settings cs WHERE cs.cover_media_id=m.id) AND NOT EXISTS(SELECT 1 FROM profiles pr WHERE pr.avatar_id=m.id OR pr.cover_id=m.id) AND NOT EXISTS(SELECT 1 FROM comment_media cm JOIN post_comments pc ON pc.id=cm.comment_id JOIN social_posts sp ON sp.id=pc.post_id WHERE cm.media_id=m.id AND pc.deleted_at IS NULL AND sp.deleted_at IS NULL) AND NOT EXISTS(SELECT 1 FROM post_media pm JOIN social_posts p ON p.id=pm.post_id WHERE pm.media_id=m.id AND p.deleted_at IS NULL) AND NOT EXISTS(SELECT 1 FROM album_media am JOIN club_albums a ON a.id=am.album_id WHERE am.media_id=m.id AND a.deleted_at IS NULL) AND NOT EXISTS(SELECT 1 FROM forum_topic_media fm JOIN forum_topics t ON t.id=fm.topic_id WHERE fm.media_id=m.id AND t.deleted_at IS NULL) AND NOT EXISTS(SELECT 1 FROM forum_reply_media fm JOIN forum_replies r ON r.id=fm.reply_id JOIN forum_topics t ON t.id=r.topic_id WHERE fm.media_id=m.id AND r.deleted_at IS NULL AND t.deleted_at IS NULL)) ORDER BY m.created_at LIMIT $1 FOR UPDATE SKIP LOCKED)`,
      [limit],
    )
    const { rows } = await this.pool.query<Media>(
      "SELECT * FROM media_objects WHERE (state='deleted' AND purge_after<=now()) OR (state='purged' AND deleted_at>now()-interval '7 days' AND last_purge_at<now()-interval '1 day') ORDER BY created_at LIMIT $1",
      [limit],
    )
    let purged = 0,
      failed = 0
    for (const file of rows) {
      try {
        await this.purge(file)
        purged++
      } catch {
        failed++
      }
    }
    return { purged, failed }
  }
}
