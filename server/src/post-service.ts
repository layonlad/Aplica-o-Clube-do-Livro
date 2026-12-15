import {
  notBlocked,
  editorialAuthorId,
  visiblePublicPost,
  visibleProfile,
  requireSocialProfile,
  requirePublicProfile,
  publicScope,
  publicMissing,
} from './public-policy.js'
import { createHash } from 'node:crypto'
import type { PostDto } from './community-contracts.js'
import type { Pool, PoolClient } from 'pg'
import type { UserProfile, Role } from './contracts.js'
import { transaction } from './database.js'
import { authorize } from './service.js'
import { can } from './permissions.js'
import { HttpError } from './errors.js'
import { decodeCursor, pageOf } from './pagination.js'
export interface NewPost {
  clientRequestId?: string
  kind:
    | 'reflection'
    | 'review'
    | 'quote'
    | 'question'
    | 'poll'
    | 'meeting'
    | 'recommendation'
    | 'achievement'
    | 'announcement'
  body: string
  bookTitle: string
  bookAuthor: string
  quote: string
  source: string
  mediaIds: string[]
  options: string[]
}
export interface PostQuery {
  limit: number
  cursor?: string
  q?: string
  kind?: NewPost['kind']
  from?: string
  until?: string
}
const missing = () => new HttpError(404, 'POST_NOT_FOUND', 'Esta publicação não está disponível.')
const columns = `p.id,p.kind,p.body,p.book_title AS "bookTitle",p.book_author AS "bookAuthor",p.quote,p.source,p.version,p.created_at AS "createdAt",p.updated_at AS "updatedAt",p.created_at::text AS "sortTime",
  jsonb_build_object('id',u.id,'name',COALESCE((SELECT display_name FROM profiles WHERE user_id=u.id),u.name),'avatarId',(SELECT avatar_id FROM profiles WHERE user_id=u.id)) AS author,
  CASE WHEN EXISTS(SELECT 1 FROM social_posts original WHERE original.id=p.shared_post_id AND ${visiblePublicPost('original')}) THEN p.shared_post_id ELSE NULL END AS "sharedPostId",
  (SELECT count(*)::int FROM post_likes l WHERE l.post_id=p.id) AS likes,
  (SELECT count(*)::int FROM post_comments c WHERE c.post_id=p.id AND c.deleted_at IS NULL AND ${notBlocked('c.author_user_id','$2')} AND (p.club_id IS NOT NULL OR (${visibleProfile('c.author_user_id','$2')}))) AS comments,
  EXISTS(SELECT 1 FROM post_likes l WHERE l.post_id=p.id AND l.user_id=$2) AS liked,
  EXISTS(SELECT 1 FROM saved_posts s WHERE s.post_id=p.id AND s.user_id=$2) AS saved,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('id',m.id,'kind',m.kind,'width',m.width,'height',m.height,'duration',m.duration) ORDER BY pm.position) FROM post_media pm JOIN media_objects m ON m.id=pm.media_id WHERE pm.post_id=p.id AND m.state='active'),'[]') AS media,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('id',o.id,'label',o.label,'votes',(SELECT count(*)::int FROM post_poll_votes v WHERE v.option_id=o.id),'selected',EXISTS(SELECT 1 FROM post_poll_votes v WHERE v.option_id=o.id AND v.user_id=$2)) ORDER BY o.position) FROM post_poll_options o WHERE o.post_id=p.id),'[]') AS options`
export class PostService {
  constructor(
    private pool: Pool,
    private moderatorUids: string[] = [],
  ) {}
  private async access(
    client: PoolClient,
    user: UserProfile | null,
    clubId: string | null,
    read = false,
  ) {
    if (clubId === null) return { role: 'member' as Role }
    if (!user) throw missing()
    try {
      return await authorize(client, clubId, user.id, false, read ? 'share' : 'update')
    } catch (error) {
      if (error instanceof HttpError && error.statusCode === 403) throw missing()
      throw error
    }
  }
  private async moderator(client: PoolClient, user: UserProfile | null) {
    if (!user || !this.moderatorUids.length) return false
    return !!(
      await client.query('SELECT 1 FROM users WHERE id=$1 AND firebase_uid=ANY($2::text[])', [
        user.id,
        this.moderatorUids,
      ])
    ).rowCount
  }
  private async post(client: PoolClient, clubId: string | null, id: string, actor: string) {
    const {
      rows: [row],
    } = await client.query(
      `SELECT p.id,p.author_user_id,p.kind,p.version FROM social_posts p WHERE p.id=$1 AND p.club_id IS NOT DISTINCT FROM $2::uuid AND p.deleted_at IS NULL AND ${notBlocked('p.author_user_id', '$3')} AND ($2::uuid IS NOT NULL OR (${visiblePublicPost('p', '$3')}) OR (p.audience='public' AND p.author_user_id=$3)) FOR UPDATE`,
      [id, clubId, actor],
    )
    if (!row) throw publicMissing()
    return row as { id: string; author_user_id: string; kind: string; version: number }
  }
  private async tags(client: PoolClient, id: string, text: string) {
    await client.query('DELETE FROM post_tags WHERE post_id=$1', [id])
    const tags = [
      ...new Set(
        [...text.matchAll(/#([\p{L}\p{N}_]{1,50})/gu)].map((match) => match[1].toLocaleLowerCase()),
      ),
    ].slice(0, 20)
    if (tags.length)
      await client.query('INSERT INTO post_tags(post_id,tag) SELECT $1,unnest($2::text[])', [
        id,
        tags,
      ])
    await client.query('DELETE FROM post_mentions WHERE post_id=$1', [id])
    const handles = [
      ...new Set(
        [...text.matchAll(/(?:^|[^a-z0-9_])@([a-z0-9_]{3,30})\b/gi)].map((match) =>
          match[1].toLowerCase(),
        ),
      ),
    ].slice(0, 10)
    if (handles.length)
      await client.query(
        `INSERT INTO post_mentions(post_id,user_id) SELECT p.id,pr.user_id FROM social_posts p CROSS JOIN profiles pr WHERE p.id=$1 AND pr.handle=ANY($2::text[]) AND ${notBlocked('pr.user_id', 'p.author_user_id')} AND ((p.audience='public' AND pr.is_public) OR EXISTS(SELECT 1 FROM club_memberships cm WHERE cm.club_id=p.club_id AND cm.user_id=pr.user_id AND cm.status='active')) ON CONFLICT DO NOTHING`,
        [id, handles],
      )
  }
  private dto(
    row: Omit<PostDto, 'canEdit' | 'canDelete'> & { sortTime: string },
    actor: string | null,
    role: Role,
    moderator = false,
  ) {
    return {
      ...row,
      canEdit: row.author.id === actor,
      canDelete: row.author.id === actor || can(role, 'moderate') || moderator,
    }
  }
  list(
    user: UserProfile | null,
    clubId: string | null,
    input: PostQuery & { author?: string; following?: boolean; saved?: boolean; watching?: boolean },
  ) {
    return transaction(this.pool, async (client) => {
      const club = await this.access(client, user, clubId, true),
        cursor = decodeCursor(input.cursor),
        moderator = clubId === null && (await this.moderator(client, user))
      const { rows } = await client.query(
        `SELECT ${columns} FROM social_posts p JOIN users u ON u.id=p.author_user_id WHERE p.club_id IS NOT DISTINCT FROM $1::uuid AND p.deleted_at IS NULL AND ${notBlocked('p.author_user_id', '$2')} AND ($1::uuid IS NOT NULL OR (${visiblePublicPost()}))
      AND ($3::timestamptz IS NULL OR (p.created_at,p.id)<($3,$4::uuid))
      AND ($5::text IS NULL OR (p.body||' '||p.book_title||' '||p.book_author) ILIKE '%'||$5||'%')
      AND ($6::text IS NULL OR p.kind=$6) AND ($7::timestamptz IS NULL OR p.created_at>=$7) AND ($8::timestamptz IS NULL OR p.created_at<$8)
      AND ($12::boolean OR p.author_user_id<>'${editorialAuthorId}'::uuid)
      AND (NOT $13::boolean OR (p.kind='question' AND EXISTS(SELECT 1 FROM literary_follows lf
        WHERE lf.user_id=$2 AND lf.kind='debate' AND lf.item_key=p.id::text)))
      AND ($10::uuid IS NULL OR p.author_user_id=$10) AND (NOT $11::boolean OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=$2 AND f.followed_id=p.author_user_id)) AND (NOT $12::boolean OR EXISTS(SELECT 1 FROM saved_posts sp WHERE sp.user_id=$2 AND sp.post_id=p.id)) ORDER BY p.created_at DESC,p.id DESC LIMIT $9`,
        [
          clubId,
          user?.id ?? null,
          cursor?.time ?? null,
          cursor?.id ?? null,
          input.q ?? null,
          input.kind ?? null,
          input.from ?? null,
          input.until ?? null,
          input.limit + 1,
          input.author ?? null,
          input.following ?? false,
          input.saved ?? false,
          input.watching ?? false,
        ],
      )
      return pageOf(
        rows.map((row) => this.dto(row, user?.id ?? null, club.role, moderator)),
        input.limit,
      )
    })
  }
  /**
   * Publicações de mural feitas por `authorId` somente nos clubes em que o visitante tem associação ativa agora.
   * A interseção é calculada no SQL: clubes que o visitante não frequenta nunca entram na consulta nem no DTO.
   */
  sharedClubPosts(
    viewer: UserProfile,
    authorId: string,
    input: { limit: number; cursor?: string },
  ) {
    return transaction(this.pool, async (client) => {
      const cursor = decodeCursor(input.cursor)
      const { rows } = await client.query(
        `SELECT ${columns},jsonb_build_object('id',c.id,'name',c.name) AS club,(SELECT role FROM club_memberships vm WHERE vm.club_id=p.club_id AND vm.user_id=$2 AND vm.status='active') AS "viewerRole"
        FROM social_posts p JOIN users u ON u.id=p.author_user_id JOIN clubs c ON c.id=p.club_id
        WHERE p.author_user_id=$1 AND p.audience='club' AND p.club_id IS NOT NULL AND p.deleted_at IS NULL
        AND EXISTS(SELECT 1 FROM club_memberships vm WHERE vm.club_id=p.club_id AND vm.user_id=$2 AND vm.status='active')
        AND EXISTS(SELECT 1 FROM club_memberships am WHERE am.club_id=p.club_id AND am.user_id=p.author_user_id AND am.status='active')
        AND ${notBlocked('p.author_user_id', '$2')}
        AND ($3::timestamptz IS NULL OR (p.created_at,p.id)<($3,$4::uuid))
        ORDER BY p.created_at DESC,p.id DESC LIMIT $5`,
        [authorId, viewer.id, cursor?.time ?? null, cursor?.id ?? null, input.limit + 1],
      )
      return pageOf(
        rows.map(({ viewerRole, ...row }) => this.dto(row, viewer.id, viewerRole as Role)),
        input.limit,
      )
    })
  }
  get(user: UserProfile | null, clubId: string | null, id: string) {
    return transaction(this.pool, async (client) => {
      const club = await this.access(client, user, clubId, true),
        moderator = clubId === null && (await this.moderator(client, user))
      const {
        rows: [row],
      } = await client.query(
        `SELECT ${columns} FROM social_posts p JOIN users u ON u.id=p.author_user_id WHERE p.club_id IS NOT DISTINCT FROM $1::uuid AND p.id=$3 AND p.deleted_at IS NULL AND ${notBlocked('p.author_user_id', '$2')} AND ($1::uuid IS NOT NULL OR (${visiblePublicPost()}))`,
        [clubId, user?.id ?? null, id],
      )
      if (!row) throw missing()
      const { sortTime: _, ...dto } = this.dto(row, user?.id ?? null, club.role, moderator)
      return dto
    })
  }
  create(
    user: UserProfile,
    clubId: string | null,
    input: NewPost,
    beforeCreate?: (client: PoolClient) => Promise<unknown>,
  ) {
    return transaction(this.pool, async (client) => {
      const club = await this.access(client, user, clubId)
      if (clubId === null) await requireSocialProfile(client, user.id)
      await beforeCreate?.(client)
      if (
        input.kind === 'announcement' &&
        !can(club.role, 'manageEvents') &&
        !(clubId === null && (await this.moderator(client, user)))
      )
        throw new HttpError(403, 'ACCESS_DENIED', 'Somente a administração publica comunicados.')
      if (
        input.kind === 'poll' &&
        (input.options.length < 2 || new Set(input.options).size !== input.options.length)
      )
        throw new HttpError(
          400,
          'INVALID_POLL',
          'A enquete precisa de duas a seis opções diferentes.',
        )
      if (input.kind !== 'poll' && input.options.length)
        throw new HttpError(
          400,
          'INVALID_POLL',
          'Opções de votação só podem ser usadas em enquetes.',
        )
      const requestHash = createHash('sha256')
        .update(
          JSON.stringify([
            clubId,
            input.kind,
            input.body,
            input.bookTitle,
            input.bookAuthor,
            input.quote,
            input.source,
            input.mediaIds,
            input.options,
          ]),
        )
        .digest('hex')
      const {
        rows: [post],
      } = await client.query(
        'INSERT INTO social_posts(author_user_id,club_id,audience,kind,body,book_title,book_author,quote,source,client_request_id,request_hash) VALUES($1,$2,$9,$3,$4,$5,$6,$7,$8,$10,$11) ON CONFLICT(author_user_id,client_request_id) DO NOTHING RETURNING id',
        [
          user.id,
          clubId,
          input.kind,
          input.body,
          input.bookTitle,
          input.bookAuthor,
          input.quote,
          input.source,
          clubId === null ? 'public' : 'club',
          input.clientRequestId ?? null,
          requestHash,
        ],
      )
      if (!post) {
        const prior = (
          await client.query(
            'SELECT id,request_hash FROM social_posts WHERE author_user_id=$1 AND client_request_id=$2',
            [user.id, input.clientRequestId],
          )
        ).rows[0]
        if (!prior || prior.request_hash !== requestHash)
          throw new HttpError(
            409,
            'REQUEST_CHANGED',
            'Este envio já foi usado para outra publicação.',
          )
        return { id: prior.id }
      }
      for (const [position, id] of input.mediaIds.entries()) {
        const media = await client.query(
          "SELECT id FROM media_objects WHERE id=$1 AND club_id IS NOT DISTINCT FROM $2::uuid AND owner_user_id=$3 AND state='active' AND kind='image' FOR UPDATE",
          [id, clubId, user.id],
        )
        if (!media.rowCount)
          throw new HttpError(
            400,
            'INVALID_MEDIA',
            'Use somente mídias suas enviadas para este clube.',
          )
        await client.query(
          'INSERT INTO post_media(post_id,media_id,scope_id,position) VALUES($1,$2,$3,$4)',
          [post.id, id, clubId ?? publicScope, position],
        )
      }
      for (const [position, label] of input.options.entries())
        await client.query(
          'INSERT INTO post_poll_options(post_id,label,position) VALUES($1,$2,$3)',
          [post.id, label, position],
        )
      await this.tags(client, post.id, input.body)
      return { id: post.id }
    })
  }
  share(user: UserProfile, id: string, body: string) {
    return transaction(this.pool, async (client) => {
      await requirePublicProfile(client, user.id)
      await this.post(client, null, id, user.id)
      const {
        rows: [source],
      } = await client.query(
        `SELECT book_title,book_author FROM social_posts p WHERE p.id=$1 AND ${visiblePublicPost('p', '$2')} AND EXISTS(SELECT 1 FROM profiles original_author WHERE original_author.user_id=p.author_user_id AND original_author.is_public)`,
        [id, user.id],
      )
      if (!source) throw publicMissing()
      const {
        rows: [post],
      } = await client.query(
        "INSERT INTO social_posts(author_user_id,audience,kind,body,book_title,book_author,shared_post_id) VALUES($1,'public','reflection',$2,$3,$4,$5) RETURNING id",
        [user.id, body || 'Compartilhou uma leitura.', source.book_title, source.book_author, id],
      )
      await this.tags(client, post.id, body)
      return post
    })
  }
  edit(
    user: UserProfile,
    clubId: string | null,
    id: string,
    input: { body: string; quote: string; source: string; version: number },
  ) {
    return transaction(this.pool, async (client) => {
      await this.access(client, user, clubId)
      const post = await this.post(client, clubId, id, user.id)
      if (post.author_user_id !== user.id)
        throw new HttpError(403, 'ACCESS_DENIED', 'Você só pode editar suas próprias publicações.')
      if (post.version !== input.version)
        throw new HttpError(409, 'POST_CHANGED', 'A publicação mudou. Atualize antes de editar.')
      await client.query(
        'UPDATE social_posts SET body=$2,quote=$3,source=$4,version=version+1,updated_at=now() WHERE id=$1',
        [id, input.body, input.quote, input.source],
      )
      await this.tags(client, id, input.body)
      return { updated: true }
    })
  }
  remove(user: UserProfile, clubId: string | null, id: string) {
    return transaction(this.pool, async (client) => {
      const club = await this.access(client, user, clubId)
      const post = await this.post(client, clubId, id, user.id)
      if (
        post.author_user_id !== user.id &&
        !can(club.role, 'moderate') &&
        !(clubId === null && (await this.moderator(client, user)))
      )
        throw new HttpError(403, 'ACCESS_DENIED', 'Você só pode excluir suas publicações.')
      await client.query(
        "UPDATE social_posts SET deleted_at=now(),body='Publicação excluída',quote='',book_title='',book_author='',source='',version=version+1 WHERE id=$1",
        [id],
      )
      await client.query('DELETE FROM post_tags WHERE post_id=$1', [id])
      await client.query(
        "INSERT INTO audit_logs(club_id,actor_user_id,action,entity_id) VALUES($1,$2,'post.deleted',$3)",
        [clubId, user?.id ?? null, id],
      )
    })
  }
  react(
    user: UserProfile,
    clubId: string | null,
    id: string,
    kind: 'like' | 'save',
    value: boolean,
  ) {
    return transaction(this.pool, async (client) => {
      await this.access(client, user, clubId)
      await this.post(client, clubId, id, user.id)
      const table = kind === 'like' ? 'post_likes' : 'saved_posts'
      if (value)
        await client.query(
          `INSERT INTO ${table}(post_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING`,
          [id, user.id],
        )
      else await client.query(`DELETE FROM ${table} WHERE post_id=$1 AND user_id=$2`, [id, user.id])
      return { value }
    })
  }
  vote(user: UserProfile, clubId: string | null, id: string, optionId: string) {
    return transaction(this.pool, async (client) => {
      await this.access(client, user, clubId)
      const post = await this.post(client, clubId, id, user.id)
      if (post.kind !== 'poll')
        throw new HttpError(400, 'INVALID_POLL', 'Esta publicação não é uma enquete.')
      const option = await client.query(
        'SELECT 1 FROM post_poll_options WHERE id=$1 AND post_id=$2',
        [optionId, id],
      )
      if (!option.rowCount) throw missing()
      await client.query(
        'INSERT INTO post_poll_votes(post_id,option_id,user_id) VALUES($1,$2,$3) ON CONFLICT(post_id,user_id) DO UPDATE SET option_id=EXCLUDED.option_id',
        [id, optionId, user.id],
      )
      return { voted: true }
    })
  }
  comments(
    user: UserProfile | null,
    clubId: string | null,
    id: string,
    input: { limit: number; cursor?: string; commentId?: string },
  ) {
    return transaction(this.pool, async (client) => {
      const club = await this.access(client, user, clubId, true)
      const post = await client.query(
        `SELECT 1 FROM social_posts p WHERE p.id=$1 AND p.club_id IS NOT DISTINCT FROM $2::uuid AND p.deleted_at IS NULL AND ${notBlocked('p.author_user_id', '$3')} AND ($2::uuid IS NOT NULL OR (${visiblePublicPost('p', '$3')}))`,
        [id, clubId, user?.id ?? null],
      )
      if (!post.rowCount) throw missing()
      const cursor = decodeCursor(input.cursor)
      const { rows } = await client.query(
        `SELECT c.id,c.parent_id AS "parentId",CASE WHEN c.deleted_at IS NULL THEN c.body ELSE '' END AS body,c.version,c.created_at AS "createdAt",c.created_at::text AS "sortTime",c.deleted_at IS NOT NULL AS deleted,
      CASE WHEN c.deleted_at IS NULL THEN jsonb_build_object('id',u.id,'name',COALESCE((SELECT display_name FROM profiles WHERE user_id=u.id),u.name),'avatarId',(SELECT avatar_id FROM profiles WHERE user_id=u.id)) ELSE NULL END AS author,
      (SELECT count(*)::int FROM comment_likes l WHERE l.comment_id=c.id) AS likes,EXISTS(SELECT 1 FROM comment_likes l WHERE l.comment_id=c.id AND l.user_id=$2) AS liked,
      (c.author_user_id=$2 OR $6::boolean) AND c.deleted_at IS NULL AS "canDelete",
      c.author_user_id=$2 AND c.deleted_at IS NULL AS "canEdit",
      CASE WHEN c.deleted_at IS NULL THEN COALESCE((SELECT jsonb_agg(jsonb_build_object('id',m.id,'kind',m.kind,'width',m.width,'height',m.height,'duration',m.duration) ORDER BY cm.position) FROM comment_media cm JOIN media_objects m ON m.id=cm.media_id WHERE cm.comment_id=c.id AND m.state='active'),'[]') ELSE '[]'::jsonb END AS media
      FROM post_comments c JOIN users u ON u.id=c.author_user_id WHERE c.post_id=$1 AND ${notBlocked('c.author_user_id', '$2')} AND ($8::uuid IS NULL OR c.id=$8) AND ($7::boolean OR ((${visibleProfile('c.author_user_id', '$2')}) AND ${notBlocked('c.author_user_id', '$2')})) AND ($3::timestamptz IS NULL OR (c.created_at,c.id)<($3,$4::uuid)) ORDER BY c.created_at DESC,c.id DESC LIMIT $5`,
        [
          id,
          user?.id ?? null,
          cursor?.time ?? null,
          cursor?.id ?? null,
          input.limit + 1,
          can(club.role, 'moderate') || (clubId === null && (await this.moderator(client, user))),
          clubId !== null,
          input.commentId ?? null,
        ],
      )
      return pageOf(rows, input.limit)
    })
  }
  comment(
    user: UserProfile,
    clubId: string | null,
    id: string,
    input: { body: string; parentId?: string; mediaIds?: string[]; clientRequestId?: string },
  ) {
    return transaction(this.pool, async (client) => {
      await this.access(client, user, clubId)
      await this.post(client, clubId, id, user.id)
      if (clubId === null) await requireSocialProfile(client, user.id)
      const requestHash = createHash('sha256')
        .update(JSON.stringify([id, input.body, input.parentId ?? null, input.mediaIds ?? []]))
        .digest('hex')
      let replyRecipient: string | undefined
      if (input.parentId) {
        const {
          rows: [parent],
        } = await client.query(
          `SELECT parent_id,deleted_at,author_user_id FROM post_comments WHERE id=$1 AND post_id=$2 AND ${notBlocked('author_user_id', '$3')}`,
          [input.parentId, id, user.id],
        )
        if (!parent || parent.deleted_at) throw missing()
        if (
          clubId === null &&
          !(
            await client.query(
              `SELECT 1 WHERE ${visibleProfile('$1', '$2')}`,
              [parent.author_user_id, user.id],
            )
          ).rowCount
        )
          throw missing()
        // Replies stay grouped under their original comment, even when answering a reply.
        if (parent.parent_id) replyRecipient = parent.author_user_id
        input = { ...input, parentId: parent.parent_id ?? input.parentId }
      }
      const {
        rows: [row],
      } = await client.query(
        'INSERT INTO post_comments(post_id,author_user_id,body,parent_id,client_request_id,request_hash) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(author_user_id,client_request_id) DO NOTHING RETURNING id',
        [
          id,
          user.id,
          input.body,
          input.parentId ?? null,
          input.clientRequestId ?? null,
          requestHash,
        ],
      )
      if (!row) {
        const prior = (
          await client.query(
            'SELECT id,request_hash FROM post_comments WHERE author_user_id=$1 AND client_request_id=$2',
            [user.id, input.clientRequestId],
          )
        ).rows[0]
        if (!prior || prior.request_hash !== requestHash)
          throw new HttpError(
            409,
            'REQUEST_CHANGED',
            'Este envio já foi usado para outro comentário.',
          )
        return { id: prior.id }
      }
      for (const [position, mediaId] of (input.mediaIds ?? []).entries()) {
        const file = await client.query(
          "SELECT id FROM media_objects WHERE id=$1 AND owner_user_id=$2 AND club_id IS NOT DISTINCT FROM $3::uuid AND kind='image' AND state='active' FOR UPDATE",
          [mediaId, user.id, clubId],
        )
        if (!file.rowCount)
          throw new HttpError(
            400,
            'INVALID_MEDIA',
            'Use somente fotos suas enviadas para esta conversa.',
          )
        await client.query(
          'INSERT INTO comment_media(comment_id,media_id,position,post_id,scope_id) VALUES($1,$2,$3,$4,$5)',
          [row.id, mediaId, position, id, clubId ?? publicScope],
        )
      }
      await this.commentMentions(client, user, id, row.id, input.body)
      if (replyRecipient)
        await client.query(
          "SELECT emit_notification($1,$2,$3,'reply','post',$4,$5,'interactions','reply:'||$5::uuid)",
          [replyRecipient, user.id, clubId, id, row.id],
        )
      return row
    })
  }
  private async commentMentions(
    client: PoolClient,
    user: UserProfile,
    postId: string,
    commentId: string,
    body: string,
  ) {
    await client.query('DELETE FROM comment_mentions WHERE comment_id=$1', [commentId])
    const handles = [
      ...new Set(
        [...body.matchAll(/(?:^|[^a-z0-9_])@([a-z0-9_]{3,30})\b/gi)].map((m) => m[1].toLowerCase()),
      ),
    ].slice(0, 10)
    if (!handles.length) return
    await client.query(
      `INSERT INTO comment_mentions(comment_id,user_id) SELECT $3,pr.user_id FROM profiles pr CROSS JOIN social_posts p WHERE p.id=$1 AND pr.handle=ANY($4::text[]) AND ${notBlocked('pr.user_id', '$2')} AND ((p.audience='public' AND pr.is_public) OR EXISTS(SELECT 1 FROM club_memberships m WHERE m.club_id=p.club_id AND m.user_id=pr.user_id AND m.status='active')) ON CONFLICT DO NOTHING`,
      [postId, user.id, commentId, handles],
    )
    await client.query(
      `SELECT emit_notification(cm.user_id,$2,p.club_id,'mention','post',p.id,$3::uuid,'mentions','comment-mention:'||$3::uuid::text||':'||cm.user_id) FROM comment_mentions cm JOIN social_posts p ON p.id=$1 WHERE cm.comment_id=$3`,
      [postId, user.id, commentId],
    )
  }
  async oneComment(
    user: UserProfile | null,
    clubId: string | null,
    postId: string,
    commentId: string,
  ) {
    const page = await this.comments(user, clubId, postId, { limit: 1, commentId })
    if (!page.items.length) throw missing()
    return page.items[0]
  }
  editComment(
    user: UserProfile,
    clubId: string | null,
    postId: string,
    commentId: string,
    input: { body: string; version: number },
  ) {
    return transaction(this.pool, async (client) => {
      await this.access(client, user, clubId)
      await this.post(client, clubId, postId, user.id)
      const row = (
        await client.query(
          'SELECT author_user_id,version FROM post_comments WHERE id=$1 AND post_id=$2 AND deleted_at IS NULL FOR UPDATE',
          [commentId, postId],
        )
      ).rows[0]
      if (!row) throw missing()
      if (row.author_user_id !== user.id)
        throw new HttpError(403, 'ACCESS_DENIED', 'Você só pode editar seus comentários.')
      if (row.version !== input.version)
        throw new HttpError(409, 'COMMENT_CHANGED', 'O comentário mudou. Atualize antes de editar.')
      await client.query(
        'UPDATE post_comments SET body=$2,version=version+1,updated_at=now() WHERE id=$1',
        [commentId, input.body],
      )
      await this.commentMentions(client, user, postId, commentId, input.body)
      return { updated: true }
    })
  }
  removeComment(user: UserProfile, clubId: string | null, id: string, commentId: string) {
    return transaction(this.pool, async (client) => {
      const club = await this.access(client, user, clubId)
      await this.post(client, clubId, id, user.id)
      const {
        rows: [comment],
      } = await client.query(
        'SELECT author_user_id FROM post_comments WHERE id=$1 AND post_id=$2 AND deleted_at IS NULL FOR UPDATE',
        [commentId, id],
      )
      if (!comment) throw missing()
      if (
        comment.author_user_id !== user.id &&
        !can(club.role, 'moderate') &&
        !(clubId === null && (await this.moderator(client, user)))
      )
        throw new HttpError(403, 'ACCESS_DENIED', 'Você só pode excluir seus comentários.')
      await client.query(
        "UPDATE post_comments SET body='Comentário excluído',deleted_at=now(),version=version+1 WHERE id=$1",
        [commentId],
      )
      await client.query(
        "INSERT INTO audit_logs(club_id,actor_user_id,action,entity_id) VALUES($1,$2,'comment.deleted',$3)",
        [clubId, user?.id ?? null, commentId],
      )
    })
  }
  likeComment(
    user: UserProfile,
    clubId: string | null,
    id: string,
    commentId: string,
    value: boolean,
  ) {
    return transaction(this.pool, async (client) => {
      await this.access(client, user, clubId)
      await this.post(client, clubId, id, user.id)
      const comment = await client.query(
        `SELECT 1 FROM post_comments c WHERE c.id=$1 AND c.post_id=$2 AND c.deleted_at IS NULL AND ($3::boolean OR ((${visibleProfile('c.author_user_id', '$4')}) AND ${notBlocked('c.author_user_id', '$4')}))`,
        [commentId, id, clubId !== null, user.id],
      )
      if (!comment.rowCount) throw missing()
      if (value)
        await client.query(
          'INSERT INTO comment_likes(comment_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING',
          [commentId, user.id],
        )
      else
        await client.query('DELETE FROM comment_likes WHERE comment_id=$1 AND user_id=$2', [
          commentId,
          user.id,
        ])
      return { value }
    })
  }
}
