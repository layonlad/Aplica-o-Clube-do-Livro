# Graph Report - Aplica-o-Clube-do-Livro  (2026-12-15)

## Corpus Check
- Large corpus: 551 files · ~297,011 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 3311 nodes · 9698 edges · 172 communities (144 shown, 28 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 327 edges (avg confidence: 0.85)
- Token cost: 1,149,652 input · 0 output

## Community Hubs (Navigation)
- Biblioteca gratuita e notícias (API)
- Telas Coral da biblioteca
- Comunidade e fórum (UI)
- Chat e galeria do clube
- Storage local e contratos
- Avatar e compositor de posts
- App Fastify e eventos
- Shell mobile e componentes UI
- Central de notificações (UI)
- Posts, perfis e moderação (API)
- Backend core e dependências Node
- Livros gratuitos (UI)
- Clubes, conta e app conectado
- Explorar e cache de leitura
- Preferências e moderação (UI)
- Dependências do app
- Leitor EPUB imersivo
- Migração 006 comunidade privada
- Arquivos de livros privados
- Arquitetura e permissões (docs)
- Autenticação e sessão
- Migrações e testes de push
- CI de checagens
- Álbuns e processamento de mídia
- Mídia privada e config de clube
- Rotas do workspace
- Processamento de mídia (FFmpeg)
- Serviço do fórum
- Aparência e fontes
- Contrato literário frontend
- Testes de integração do servidor
- Bootstrap e manutenção do servidor
- App iOS nativo
- Workspaces e chat (SQL)
- Scripts npm
- Gerador do mapa do projeto
- Modelo do workspace
- Leitor EPUB imersivo (2)
- DevDependencies
- Filtro de conteúdo e follows
- Auditoria da plataforma social
- Contratos /v1 e moderação
- Mídia, estantes e limpeza
- Evidências: comunidade e leitor
- Requisitos da plataforma social
- Abertura de livros e erros
- Servidor local de desenvolvimento
- Identidade, clubes e auditoria (SQL)
- Layout de páginas de leitura
- Empacotamento e capas EPUB
- Bootstrap do servidor e Firebase Admin
- Rotas do workspace (2)
- Testes XCTest iOS
- Leitor EPUB imersivo (3)
- Tema e App raiz
- CSS do design system
- Dev deps do servidor
- Bootstrap do servidor e Firebase Admin (2)
- QA de performance mobile
- Prévias Clube Aurora
- Build de produção e release
- Docker Compose Postgres
- Dependências do servidor
- EPUB de demonstração
- Empacotamento e capas EPUB (2)
- tsconfig do servidor
- Compartilhar livro e contraste
- tsconfig do app
- Provedores de exportação Kindle
- Ícones Android
- Ponte mobile e deep links
- Rotas do chat
- Fórum estruturado (SQL)
- Anotações Kindle (UI)
- Animações de página
- google-storage.ts
- Liberação e publicação
- Exclusão de conta e moderação
- Abertura animada do livro
- Rotas do workspace (3)
- Papéis e mural privado
- EPUB privado e entrelinha
- Evidência iOS: backup e conta
- Scripts do servidor
- Testes Android
- Splash Android
- Auditoria Coral
- Evidência iOS: moderação
- Revisão mídia e push
- Integrações de leitura (docs)
- Mapa do projeto (docs)
- Workflow GitHub Pages
- Comunidade pública (SQL)
- Notificações e push (SQL)
- Notificações e push (SQL) (2)
- Serviço de anotações importadas
- Serviço de exportação Kindle
- Compartilhar livro e contraste (2)
- Exportação Kindle (UI)
- Auditoria sessão e EPUB
- Auditoria LGPD e acessibilidade
- Integração front/back
- Serviço de aparência
- Localização e rolagem EPUB
- AGENTS.md
- cloudbuild.yaml
- DESIGN_SYSTEM.md
- ENTREGA_PERFIS_APARENCIA.md
- LIBERACAO_SOCIAL_MOBILE_2026-11-14.md
- FIREBASE_GOOGLE.md
- deploy-pages.yml
- Páginas legais e versões
- Importação Kindle Clippings
- Testes da comunidade
- tsconfig.node.json
- AUDITORIA_VISUAL.md
- Evidência: aparência
- STAGING_E_LOJAS.md
- PENDENCIAS_BACKEND.md
- deploy-pages.yml (2)
- Marca iOS e ícone web
- native-flows.mjs
- workspace-model.unit.test.ts
- DESIGN_REFERENCES.md
- ENTREGA_REDESIGN_CORAL.md
- Evidência iOS: EPUB nativo
- Evidência iOS: login e exclusão
- PERFORMANCE.md
- Importação Kindle Clippings (2)
- index.html
- ENTREGA_SOCIAL_MOBILE.md
- Evidência: comentários
- 2026-11-16-pr27.md
- package.json
- configure-photo-cors.ts
- 020_literary_news.sql
- CONTRATO_LIVROS_GRATUITOS_NOTICIAS.md
- 2026-11-16-pr25.md
- build.mjs
- Ilustrações SVG
- Evidência: mural do clube
- Dependências do servidor (2)
- warm-compile-cache.mjs
- 028_deleted_account_guards.sql
- Preferências e moderação (UI) (2)
- MainActivity.java
- Evidência iOS: rolagem do leitor
- SEGURANCA_DEPENDENCIAS.md
- Fontes e Capacitor (package)
- build.mjs (2)
- tsconfig.json
- PREVIA.md
- Package.swift
- README.md
- sw.js
- package.json (2)

## God Nodes (most connected - your core abstractions)
1. `readableError()` - 196 edges
2. `apiRequest()` - 162 edges
3. `UserProfile` - 154 edges
4. `HttpError` - 154 edges
5. `useAuth()` - 153 edges
6. `transaction()` - 147 edges
7. `Button()` - 122 edges
8. `react` - 99 edges
9. `useWorkspace()` - 96 edges
10. `buildApp()` - 86 edges

## Surprising Connections (you probably didn't know these)
- `iOS App Icon 1024px (open book with coral reader figure on purple)` --semantically_similar_to--> `Web App Icon SVG (open book + coral reader mark)`  [INFERRED] [semantically similar]
  ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png → public/icon.svg
- `seed()` --indirect_call--> `body()`  [INFERRED]
  scripts/qa/mobile-performance.mjs → server/src/chat/routes.ts
- `Ticket` --references--> `PostMedia`  [EXTRACTED]
  src/community/photo-upload.ts → server/src/community-contracts.ts
- `AuthProvider()` --indirect_call--> `client()`  [INFERRED]
  src/auth/AuthProvider.tsx → server/test/google-storage.unit.test.ts
- `ContextValue` --references--> `Club`  [EXTRACTED]
  src/workspace/WorkspaceProvider.tsx → server/src/contracts.ts

## Import Cycles
- 2-file cycle: `src/workspace/ImmersiveReader.tsx -> src/workspace/ReaderSettings.tsx -> src/workspace/ImmersiveReader.tsx`

## Hyperedges (group relationships)
- **Migracoes aditivas da plataforma social (003-022)** — server_migrations_003_reading_preferences, server_migrations_004_private_book_files, server_migrations_005_club_permissions, server_migrations_006_private_community, docs_entrega_plataforma_03_migration_007_structured_forum, server_migrations_008_media_draft_index, docs_entrega_plataforma_04_migration_009_profiles, docs_entrega_plataforma_04_migration_010_notifications, docs_entrega_plataforma_05_migration_011_encontros, server_migrations_016_album_covers, server_migrations_019_follow_requests, docs_chat_dos_clubes_migration_022 [INFERRED 0.85]
- **Kit da identidade Coral** — docs_design_system_tokens_css, docs_design_system_coral_kit_tsx, docs_design_system_coral_pieces_tsx, docs_design_system_coral_data_ts, docs_design_system_sheet_css, docs_design_system_ensurecontrast [EXTRACTED 1.00]
- **Leitor EPUB imersivo** — src_workspace_immersivereader, src_workspace_reader_gestures, docs_entrega_leitor_perfil_social_page_turn_ts, docs_entrega_leitor_perfil_social_useepubpagination_ts, docs_entrega_plataforma_06_leitor_epub_restrito [INFERRED 0.85]
- **Matriz de permissões restritas do banco** — docs_liberacao_plataforma_social_runtime_grants_sql, docs_liberacao_social_mobile_2026_11_14_default_privileges_fix, docs_publicacao_sql_roles, docs_revisao_backend_pr6_restricted_role_test [INFERRED 0.85]
- **Três ambientes conectados** — docs_plataforma_social_requisitos_public_social_environment, docs_plataforma_social_requisitos_private_club_environment, docs_plataforma_social_requisitos_personal_reading_environment [EXTRACTED 1.00]
- **Pipeline de notificações push** — docs_revisao_mobile_midia_push_web_push_vapid, docs_revisao_mobile_midia_push_delivery_queue, docs_revisao_mobile_midia_push_github_actions_executor, docs_revisao_mobile_midia_push_clube_notifications_identity, docs_leitura_epub_e_notificacoes_vapid_push_config [INFERRED 0.85]
- **Biblioteca Gratuita e Notícias Literárias** — docs_literario_contrato_frontend_src_literary_api, docs_literario_implementacao_server_src_literary, docs_literario_implementacao_open_library, docs_literario_implementacao_rss_ebc, docs_literario_implementacao_a_cartomante, docs_literario_implementacao_migration_020_literary_news [EXTRACTED 1.00]
- **Ciclo de publicação API antes do site no Firebase/Cloud Run** — docs_migracao_firebase_google_sequencia_liberacao, docs_publicacoes_2026_11_16_pr25, docs_publicacoes_2026_11_16_pr27, docs_publicacoes_2026_11_18_coral, docs_publicacoes_2026_11_18_sessao_epub [INFERRED 0.85]
- **Candidata iOS 1.8 (exclusão, moderação, staging e relatório)** — docs_mobile_exclusao_e_moderacao, docs_mobile_relatorio_conclusao_ios, docs_mobile_staging_e_lojas, docs_mobile_exclusao_e_moderacao_pr74 [EXTRACTED 1.00]
- **Android splash screen density/orientation variants** — android_app_src_main_res_drawable_land_hdpi_splash_image, android_app_src_main_res_drawable_land_mdpi_splash_image, android_app_src_main_res_drawable_land_xhdpi_splash_image, android_app_src_main_res_drawable_land_xxhdpi_splash_image, android_app_src_main_res_drawable_land_xxxhdpi_splash_image, android_app_src_main_res_drawable_port_hdpi_splash_image, android_app_src_main_res_drawable_port_mdpi_splash_image, android_app_src_main_res_drawable_port_xhdpi_splash_image, android_app_src_main_res_drawable_port_xxhdpi_splash_image, android_app_src_main_res_drawable_port_xxxhdpi_splash_image, android_app_src_main_res_drawable_splash_image [INFERRED 0.95]
- **Square legacy launcher icon across densities** — android_app_src_main_res_mipmap_hdpi_ic_launcher, android_app_src_main_res_mipmap_mdpi_ic_launcher, android_app_src_main_res_mipmap_xhdpi_ic_launcher, android_app_src_main_res_mipmap_xxhdpi_ic_launcher, android_app_src_main_res_mipmap_xxxhdpi_ic_launcher [INFERRED 0.95]
- **Adaptive icon foreground layers across densities** — android_app_src_main_res_mipmap_hdpi_ic_launcher_foreground, android_app_src_main_res_mipmap_mdpi_ic_launcher_foreground, android_app_src_main_res_mipmap_xhdpi_ic_launcher_foreground, android_app_src_main_res_mipmap_xxhdpi_ic_launcher_foreground, android_app_src_main_res_mipmap_xxxhdpi_ic_launcher_foreground [INFERRED 0.95]
- **Round launcher icon across densities** — android_app_src_main_res_mipmap_hdpi_ic_launcher_round, android_app_src_main_res_mipmap_mdpi_ic_launcher_round, android_app_src_main_res_mipmap_xhdpi_ic_launcher_round, android_app_src_main_res_mipmap_xxhdpi_ic_launcher_round, android_app_src_main_res_mipmap_xxxhdpi_ic_launcher_round [INFERRED 0.95]
- **Brand mark rendered across platform icon/launch assets** — public_icon_app_icon_svg, ios_app_app_assets_xcassets_appicon_appiconset_appicon_512_2x_app_icon, ios_app_app_assets_xcassets_launchlogo_imageset_logo_launch_logo, ios_app_app_assets_xcassets_splash_imageset_splash_2732x2732_splash [INFERRED 0.95]
- **EPUB reading experience (chapters, positions, private highlights)** — docs_evidence_epub_mobile_epub_chapter_view, docs_evidence_epub_mobile_epub_highlight, docs_evidence_epub_reader_chapter_navigation, docs_evidence_epub_reader_epub_position_bookmark, docs_evidence_epub_reader_private_epub_highlights [INFERRED 0.85]
- **Comment system UI across themes and browsers** — docs_evidence_mobile_v2_comments_webkit_threaded_comment_replies, docs_evidence_mobile_v2_comments_webkit_comment_composer_with_image, docs_evidence_mobile_v2_comments_webkit_cross_browser_test_replies, docs_evidence_social_mobile_comments_comment_list_sheet [INFERRED 0.85]
- **Personal vs club space context switching** — docs_evidence_community_public_space_switcher, docs_evidence_social_mobile_selector_space_selector_dropdown, docs_evidence_mobile_v2_appearance_webkit_club_tabs, docs_evidence_social_mobile_profile_cover_clubs_in_common [INFERRED 0.75]
- **iOS EPUB import, pagination and resume evidence** — docs_mobile_evidencias_ios_epub_importado_nativo_importacao_epub_nativa, docs_mobile_evidencias_ios_epub_quinze_paginas_leitor_epub_paginado, docs_mobile_evidencias_ios_epub_retomada_retomada_posicao_leitura, docs_mobile_evidencias_ios_epub_importado_nativo_epub_sintetico_auditoria [INFERRED 0.85]
- **Account data lifecycle: backup, deletion, re-login** — docs_mobile_evidencias_ios_backup_arquivos_backup_json, docs_mobile_evidencias_ios_backup_arquivos_excluir_conta, docs_mobile_evidencias_ios_conta_excluida_fluxo_exclusao_conta, docs_mobile_evidencias_ios_conta_excluida_tela_login [INFERRED 0.75]
- **iOS audit evidence screenshots (accounts 'de Auditoria', staging)** — docs_mobile_evidencias_ios_login_apos_exclusao, docs_mobile_evidencias_ios_login_instalacao_limpa, docs_mobile_evidencias_ios_menu_moderacao, docs_mobile_evidencias_ios_perfil_fonte_normal, docs_mobile_evidencias_ios_perfil_fonte_xxxl_escuro, docs_mobile_evidencias_ios_texto_rolagem [INFERRED 0.85]
- **Profile accessibility comparison: default vs XXXL dark** — docs_mobile_evidencias_ios_perfil_fonte_normal, docs_mobile_evidencias_ios_perfil_fonte_xxxl_escuro, docs_mobile_evidencias_ios_perfil_fonte_xxxl_escuro_dynamic_type_xxxl, docs_mobile_evidencias_ios_perfil_fonte_xxxl_escuro_modo_escuro [INFERRED 0.85]
- **Clube Aurora prototype preview screens** — docs_previews_01_login_screen, docs_previews_02_inicio_screen, docs_previews_03_biblioteca_screen, docs_previews_04_personalizacao_screen, docs_previews_05_desktop_screen [INFERRED 0.85]
- **App navigation sections (Inicio, Livros, Agenda, Forum, Perfil)** — docs_previews_02_inicio_bottom_tab_nav, docs_previews_05_desktop_sidebar_nav, docs_previews_02_inicio_screen, docs_previews_03_biblioteca_screen [INFERRED 0.85]

## Communities (172 total, 28 thin omitted)

### Community 0 - "Biblioteca gratuita e notícias (API)"
Cohesion: 0.06
Nodes (79): CatalogEntry, testClients, assets, authorizedEditionAsset(), bookRecommendations(), clubBooks(), editionClubs(), editionCover() (+71 more)

### Community 1 - "Telas Coral da biblioteca"
Cohesion: 0.07
Nodes (67): ReadingState, Sheet(), useOwnAvatar(), ClubHome(), ClubsScreen(), CreateClub(), JoinClub(), MyClubCard() (+59 more)

### Community 2 - "Comunidade e fórum (UI)"
Cohesion: 0.06
Nodes (57): lucide-react, react-router-dom, @testing-library/react, @testing-library/user-event, AlbumDto, AlbumPhoto, CommentDto, Page (+49 more)

### Community 3 - "Chat e galeria do clube"
Cohesion: 0.05
Nodes (81): submit(), apply(), apiRequest(), readableError(), google(), submit(), verify(), ClubChat() (+73 more)

### Community 4 - "Storage local e contratos"
Cohesion: 0.05
Nodes (41): fastify, zod, AccountDeletion, DeletionServices, clubParams, createClubInput, fastify, FastifyRequest (+33 more)

### Community 5 - "Avatar e compositor de posts"
Cohesion: 0.06
Nodes (49): react, ClubSettings, messageFor(), AuthState, Context, Session, SharedFile, ClubIdentity() (+41 more)

### Community 6 - "App Fastify e eventos"
Cohesion: 0.09
Nodes (18): buildApp(), authenticate(), optionalAuth(), Identity, ClubManagement, missing(), UserProfile, invalidInvite() (+10 more)

### Community 7 - "Shell mobile e componentes UI"
Cohesion: 0.08
Nodes (48): Product(), MobileShell(), BowSticker(), FlowerSticker(), SparkleSticker(), StarSticker(), StickerProps, wrap() (+40 more)

### Community 8 - "Central de notificações (UI)"
Cohesion: 0.05
Nodes (33): request(), describe(), destinationFor(), NotificationTone, periodOf(), phrases, timeLabel(), center() (+25 more)

### Community 9 - "Posts, perfis e moderação (API)"
Cohesion: 0.09
Nodes (15): AppearanceService, FollowService, lockPeople(), missing(), PostService, ProfileActivity, initialHandle(), ProfileService (+7 more)

### Community 10 - "Backend core e dependências Node"
Cohesion: 0.10
Nodes (41): pg, deletionFingerprint(), services, AlbumInput, FileRow, ClubSummary, AccountDeletionResult, ApiErrorBody (+33 more)

### Community 11 - "Livros gratuitos (UI)"
Cohesion: 0.07
Nodes (49): failed(), FreeBookDetails(), FreeBooksScreen(), loadMore(), FreeBooksTeaser(), FreeBookTile(), languages, Load (+41 more)

### Community 12 - "Clubes, conta e app conectado"
Cohesion: 0.11
Nodes (37): ForumPage, AccountDeletionSection(), mocks, open(), useAuth(), AuthScreen(), ReturnFromDeletion(), VerifyEmailScreen() (+29 more)

### Community 13 - "Explorar e cache de leitura"
Cohesion: 0.09
Nodes (35): forgetCached(), peekCached(), publicRequest(), readCached(), updateCached(), Discovery, Explore(), more() (+27 more)

### Community 14 - "Preferências e moderação (UI)"
Cohesion: 0.08
Nodes (39): NotificationBell(), PushSettings(), device, Notices, register, registration, requestPermission, subscribe (+31 more)

### Community 15 - "Dependências do app"
Cohesion: 0.06
Nodes (43): dependencies, @capacitor/browser@8.0.5, @capacitor/filesystem@8.1.6, @capacitor/share@8.0.3, @capacitor/splash-screen@8.0.2, fflate@^0.8.3, firebase@^13.3.0, @fontsource/poppins@^5.3.0 (+35 more)

### Community 16 - "Leitor EPUB imersivo"
Cohesion: 0.10
Nodes (37): sessionEnded(), announceBookFiles(), BOOK_FILES_EVENT, bookCoverBlob(), BookFilesUsage, coverAvailability(), coverUsage, fetchUsage() (+29 more)

### Community 17 - "Migração 006 comunidade privada"
Cohesion: 0.11
Nodes (36): users, album_media, album_media_page, album_participant_tags, club_album_page, club_albums, club_posts_page, comment_likes (+28 more)

### Community 18 - "Arquivos de livros privados"
Cohesion: 0.10
Nodes (22): bookParams, clubBookParams, clubEpubInput, epubInput, fileParams, registerBookFileRoutes(), sendEpub(), uploadLimit (+14 more)

### Community 19 - "Arquitetura e permissões (docs)"
Cohesion: 0.06
Nodes (31): audit_logs append-only, Validacao do Firebase ID token no servidor, HashRouter, Matriz de permissoes Membro/Admin delegado/Owner, MobileShell (cabecalho e navegacao inferior), Row Level Security por club_id (defesa adicional), Seguranca e sanitizacao de EPUB, ThemeProvider e design tokens (+23 more)

### Community 20 - "Autenticação e sessão"
Cohesion: 0.08
Nodes (24): firebase, AuthProvider(), firebase, open(), Probe(), createClientAuth(), mocks, createReadCache() (+16 more)

### Community 21 - "Migrações e testes de push"
Cohesion: 0.11
Nodes (13): migrate(), objects, testDatabase(), objects, accept(), addresses, createInvite(), headers() (+5 more)

### Community 22 - "CI de checagens"
Cohesion: 0.05
Nodes (38): env, runs-on, services, steps, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, RUN_VIDEO_TESTS (+30 more)

### Community 23 - "Álbuns e processamento de mídia"
Cohesion: 0.16
Nodes (11): AlbumService, check(), checkClient(), denied(), missing(), registerCommunityRoutes(), MediaService, read() (+3 more)

### Community 24 - "Mídia privada e config de clube"
Cohesion: 0.09
Nodes (23): measureApp(), ApiError, authenticatedResponse(), jsonReads, clearDevicePush(), dayLabel(), Draft, Message (+15 more)

### Community 25 - "Rotas do workspace"
Cohesion: 0.11
Nodes (34): UnreadProvider(), CommunityTab, ExploreTab, HomeTab, LibraryTab, loaders, ProfileTab, AuthorizedDownloads (+26 more)

### Community 26 - "Processamento de mídia (FFmpeg)"
Cohesion: 0.10
Nodes (18): env, local, productionHosts, { projects }, { version }, config, packages, script (+10 more)

### Community 27 - "Serviço do fórum"
Cohesion: 0.17
Nodes (10): transaction(), registerForumRoutes(), denied(), ForumService, missing(), pruneIntegrations(), WorkspaceAction, WorkspaceSnapshot (+2 more)

### Community 28 - "Aparência e fontes"
Cohesion: 0.11
Nodes (25): appearanceTokens(), backgroundOptions, blend(), buttonShapeOptions, channel(), densityOptions, FontId, fontOptions (+17 more)

### Community 29 - "Contrato literário frontend"
Cohesion: 0.09
Nodes (23): Contrato Biblioteca Gratuita e Notícias (frontend), /v1/me/literary/follows, GET /v1/literary/free (edições curadas), GET /v1/literary/news, POST /v1/me/literary/news/:id/share, GET /v1/literary/search, GET /v1/me/literary/books/:id/epub, src/literary/api.ts (adaptador) (+15 more)

### Community 30 - "Testes de integração do servidor"
Cohesion: 0.08
Nodes (28): Club, Session, chat, deleted, erase(), headers(), loadUser(), objects (+20 more)

### Community 31 - "Bootstrap e manutenção do servidor"
Cohesion: 0.09
Nodes (15): config, pool, stopMaintenance, storage, FirestoreModule, Sharp, warmLazyModules(), startMaintenance() (+7 more)

### Community 32 - "App iOS nativo"
Cohesion: 0.09
Nodes (4): Capacitor, AppDelegate, SceneDelegate, UIKit

### Community 33 - "Workspaces e chat (SQL)"
Cohesion: 0.12
Nodes (20): club_reading_states, club_workspaces, personal_workspaces, notification_club_has_book(), external_reading_progress, imported_reading_annotations, reading_export_attempts, reading_export_attempts_by_book (+12 more)

### Community 34 - "Scripts npm"
Cohesion: 0.07
Nodes (29): scripts, api:build, api:dev, auth:emulator, build, build:production, check, db:migrate (+21 more)

### Community 35 - "Gerador do mapa do projeto"
Cohesion: 0.08
Nodes (23): args, automatico, bruto, camadas, checkOnly, commits, configuracoes, configuracoesFront (+15 more)

### Community 36 - "Modelo do workspace"
Cohesion: 0.10
Nodes (23): actionSchema, annotationSchema, applyWorkspaceAction(), missing(), requireOwner(), date, epubAnnotation, epubLocator (+15 more)

### Community 37 - "Leitor EPUB imersivo (2)"
Cohesion: 0.13
Nodes (19): epubPath, drop, EpubReader(), navigatePage(), position(), render(), savePosition(), saveVisible() (+11 more)

### Community 38 - "DevDependencies"
Cohesion: 0.08
Nodes (25): devDependencies, @capacitor/android@8.6.2, @capacitor/cli@8.6.2, @capacitor/ios@8.6.2, firebase-tools@^15.36.0, jsdom@^25.0.1, playwright@1.65.1, @testing-library/jest-dom@^6.6.3 (+17 more)

### Community 39 - "Filtro de conteúdo e follows"
Cohesion: 0.13
Nodes (9): assertAllowedContent(), defaultTerms, normalize(), HttpError, LegalAcceptance, ModerationService, lockPersonalBook(), ReadingProgressService (+1 more)

### Community 40 - "Auditoria da plataforma social"
Cohesion: 0.09
Nodes (16): Dez tabelas confirmadas no Neon, Plano de execucao em 6 fases, PLATAFORMA_SOCIAL_REQUISITOS.md, Matriz de privacidade do perfil, page-turn.ts (virada 3D 280ms), Pedidos para seguir perfil privado, PR 27 (merge aaef7fa), useEpubPagination.ts / epub-scroll.ts (+8 more)

### Community 41 - "Contratos /v1 e moderação"
Cohesion: 0.09
Nodes (18): Contratos /v1 implementados (entregas 01-06), Cursor opaco (created_at,id), limit 20/max 50, Moderacao publica por allowlist de Firebase UIDs, Rotas /public (feed, perfis, descoberta, midia), Rotas /v2 propostas (historicas, nao publicadas), Adaptador transacional topic.* legado, Forum privado estruturado, 007_structured_forum.sql (+10 more)

### Community 42 - "Mídia, estantes e limpeza"
Cohesion: 0.11
Nodes (20): Bucket privado clube-livro-media (Neon), Estantes Quero ler/Lendo/Concluidos/Pausados/Abandonados, npm run media:cleanup, Consulta Open Library pelo backend, MEDIA_CLEANUP_ENABLED (manutencao com advisory lock), one_active_private_file, private_book_files, private_files_by_owner (+12 more)

### Community 43 - "Evidências: comunidade e leitor"
Cohesion: 0.09
Nodes (25): Read-only login prompt banner ('Entre na sua conta'), Mobile bottom tab navigation bar, Public literary community feed 'As leituras nos encontram', Community page (mobile) screenshot, Community search (book, author, subject, #hashtag) and publication type filter, Public community post with image ('Encontro' type), Desktop sidebar navigation (Inicio, Comunidade, Biblioteca, Meus clubes, Perfil, Explorar section), Firebase emulator mode warning banner (+17 more)

### Community 44 - "Requisitos da plataforma social"
Cohesion: 0.13
Nodes (25): Controles de leitura (fonte, tema, entrelinha, paginação), Catálogo de livros, Papéis de clube (proprietário, administrador, moderador, membro), Modelo de entidades conceitual (users, posts, clubs, ...), Prompt master — evolução da plataforma Clube do Livro, Importação de EPUB, Leitor EPUB integrado, Compartilhamento de trechos (ação explícita) (+17 more)

### Community 45 - "Abertura de livros e erros"
Cohesion: 0.12
Nodes (14): AppErrorBoundary, NotificationBanner(), BookOpenerLayer(), OPEN_DURATION, Request, preloadTab(), warmTabs(), savedRoutes (+6 more)

### Community 46 - "Servidor local de desenvolvimento"
Cohesion: 0.12
Nodes (16): config, database, directory, pool, profile, root, directory, postgres (+8 more)

### Community 47 - "Identidade, clubes e auditoria (SQL)"
Cohesion: 0.17
Nodes (20): audit_append_only, audit_logs, audit_logs_by_club, check_club_owner(), club_memberships, club_owner_consistency, clubs, invite_acceptances (+12 more)

### Community 48 - "Layout de páginas de leitura"
Cohesion: 0.12
Nodes (16): rememberOpenedBook(), pageAt(), ReadingPage, readingPages(), EpubReader, ReadingRoom(), chapters, first (+8 more)

### Community 49 - "Empacotamento e capas EPUB"
Cohesion: 0.15
Nodes (15): epubImage(), bookMetadataSchema, chapterSchema, EpubArchive, EpubChapter, parseXml(), readEpub(), safeImage (+7 more)

### Community 50 - "Bootstrap do servidor e Firebase Admin"
Cohesion: 0.15
Nodes (12): address, configuration, pool, readConfig(), schema, createPool(), pool, notificationBatch() (+4 more)

### Community 51 - "Rotas do workspace (2)"
Cohesion: 0.12
Nodes (19): BookStack(), Spines(), useExternalReading(), importPhoto(), ClubIdentity, DateTile(), Empty(), HistoryView() (+11 more)

### Community 53 - "Leitor EPUB imersivo (3)"
Cohesion: 0.17
Nodes (14): preferencesSchema, ReadingPreferences, lockPageScroll(), Chrome, Context, ImmersiveReader(), Panel, panelTabs (+6 more)

### Community 54 - "Tema e App raiz"
Cohesion: 0.17
Nodes (17): Appearance, App(), renderApp(), APPEARANCE_KEY, applyAppearance(), defaultTheme, legacyDefaults, readStoredAppearance() (+9 more)

### Community 55 - "CSS do design system"
Cohesion: 0.12
Nodes (6): react-dom@^18.3.1, react-dom, environment, isStaging, version, ShelfBackdrop()

### Community 56 - "Dev deps do servidor"
Cohesion: 0.14
Nodes (19): embedded-postgres, tsx, @types/node, @types/pg, @types/web-push, devDependencies, embedded-postgres@^18.6.0-beta.19, tsx@^4.23.15 (+11 more)

### Community 57 - "Bootstrap do servidor e Firebase Admin (2)"
Cohesion: 0.14
Nodes (12): firebase-admin, admin, auth, pool, q, accountSchema, invalidSession(), verifyCurrentAccount() (+4 more)

### Community 58 - "QA de performance mobile"
Cohesion: 0.10
Nodes (14): account, admin, auth, errors, report, requests, responses, root (+6 more)

### Community 59 - "Prévias Clube Aurora"
Cohesion: 0.13
Nodes (19): Clube Aurora brand (CA monogram, 'Leituras que aproximam'), Demo mode / simulated data notice, Invite code access (Convite / Entrar tabs), Login screen preview (mobile), Book of the month card (Torto Arado, progress 62%, 14 dias), Bottom tab navigation (Inicio, Livros, Agenda, Forum, Perfil), Next meeting card (24 OUT, 19:30, Cafe Ipe), Home (Inicio) screen preview (mobile) (+11 more)

### Community 60 - "Build de produção e release"
Cohesion: 0.15
Nodes (10): api, candidate, map, result, auth, browsers, db, releaseManifest() (+2 more)

### Community 61 - "Docker Compose Postgres"
Cohesion: 0.11
Nodes (17): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, test, timeout, name (+9 more)

### Community 62 - "Dependências do servidor"
Cohesion: 0.11
Nodes (18): fast-xml-parser, @fastify/helmet, @fastify/rate-limit, @google-cloud/storage, web-push, dependencies, fast-xml-parser@^5.12.1, fastify@^5.12.8 (+10 more)

### Community 63 - "EPUB de demonstração"
Cohesion: 0.14
Nodes (13): sharp, chapters, files, call(), headers(), ids, objects, post() (+5 more)

### Community 64 - "Empacotamento e capas EPUB (2)"
Cohesion: 0.25
Nodes (13): cache, privateEpubCover(), attribute(), epubCover(), image(), referenced(), EpubPackage, epubResource() (+5 more)

### Community 65 - "tsconfig do servidor"
Cohesion: 0.11
Nodes (16): compilerOptions, esModuleInterop, module, moduleResolution, outDir, rootDir, skipLibCheck, strict (+8 more)

### Community 66 - "Compartilhar livro e contraste"
Cohesion: 0.20
Nodes (13): submit(), uploadMediaFile(), SharedBookComposer(), publish(), postBase(), drawnCover(), clearPendingShare(), coverFile() (+5 more)

### Community 67 - "tsconfig do app"
Cohesion: 0.11
Nodes (17): compilerOptions, allowJs, allowSyntheticDefaultImports, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, jsx, lib (+9 more)

### Community 68 - "Provedores de exportação Kindle"
Cohesion: 0.18
Nodes (13): ExportableFile, ExportEvent, Permission, exportEvents, exportPermissions, ExternalProgress, readingProviders, kindleBookPath() (+5 more)

### Community 69 - "Ícones Android"
Cohesion: 0.12
Nodes (16): ic_launcher.png (hdpi) - square launcher icon: cream open book with coral 'i'-shaped bookmark on deep purple background, Clube do Livro brand mark (open book + coral 'i' bookmark, purple/cream/coral palette), ic_launcher_foreground.png (hdpi) - adaptive-icon foreground layer: cream open book with coral bookmark/'i' on transparent background, ic_launcher_round.png (hdpi) - round launcher icon: cream open book with coral bookmark on purple circle, ic_launcher.png (mdpi) - square launcher icon: cream open book with coral 'i'-shaped bookmark on deep purple background, ic_launcher_foreground.png (mdpi) - adaptive-icon foreground layer: cream open book with coral bookmark/'i' on transparent background, ic_launcher_round.png (mdpi) - round launcher icon: cream open book with coral bookmark on purple circle, ic_launcher.png (xhdpi) - square launcher icon: cream open book with coral 'i'-shaped bookmark on deep purple background (+8 more)

### Community 70 - "Ponte mobile e deep links"
Cohesion: 0.17
Nodes (10): @capacitor/app@8.1.2, @capacitor/core@8.6.2, @capacitor/app, @capacitor/core, accountReturnPath(), MobileBridge, nativeLinkPath(), MobileBridge() (+2 more)

### Community 71 - "Rotas do chat"
Cohesion: 0.20
Nodes (14): access(), action, body(), chatDb(), emoji, envelope, history, notices() (+6 more)

### Community 72 - "Fórum estruturado (SQL)"
Cohesion: 0.21
Nodes (15): forum_legacy_checkpoints, forum_pinned_topics, forum_replies, forum_replies_page, forum_reply_media, forum_topic_likes, forum_topic_media, forum_topics (+7 more)

### Community 73 - "Anotações Kindle (UI)"
Cohesion: 0.17
Nodes (15): ImportedClipping, maxClippingsBytes, integrationsPath, Annotation, BookOption, ClippingDetails(), FilePayload, KindleAnnotations() (+7 more)

### Community 74 - "Animações de página"
Cohesion: 0.21
Nodes (12): framer-motion@^11.18.2, framer-motion, PageLeaf(), pageTitles, primaryNav, secondaryNav, cascade, ease (+4 more)

### Community 75 - "google-storage.ts"
Cohesion: 0.16
Nodes (4): createGoogleStorage(), metadata(), createPrivateStorage(), client()

### Community 76 - "Liberação e publicação"
Cohesion: 0.15
Nodes (14): Checklist de operações com aprovação, Bucket privado clube-livro-media, Liberação da plataforma social — plano e registro, PR #2 (plataforma social, b64835d), PR 27 (merge aaef7fa, Cloud Run/Cloud SQL), Rotas /v1/me/avatar, /v1/me/appearance, /v1/people/:id, Infraestrutura Render Free + Neon Free + Firebase (14/11), Ordem e recuperação (correção para frente, sem down migration) (+6 more)

### Community 77 - "Exclusão de conta e moderação"
Cohesion: 0.19
Nodes (13): Exclusão de conta e moderação — candidata 1.8, ACCOUNT_DELETION_CLUB_POLICY e transferência de clubes, Exclusão de conta iniciada no app, Fila privada de exclusão (lotes de 100), Migrations 027–032, Moderação: denúncia de mídia, bloqueio, suspensão, Filtro textual MODERATION_BLOCKED_TERMS, PR 74 candidata 1.8 (+5 more)

### Community 78 - "Abertura animada do livro"
Cohesion: 0.23
Nodes (11): BookOpening(), initialVariant(), INTRO_KEY, introDuration, introVariant(), introZoom(), Variant, avatarFileError() (+3 more)

### Community 79 - "Rotas do workspace (3)"
Cohesion: 0.18
Nodes (7): download(), saveOrShareFile(), calls, accountGoal(), ProfileViewContent(), download(), PushSettings

### Community 80 - "Papéis e mural privado"
Cohesion: 0.21
Nodes (11): Papeis owner e member, Galeria com albuns privados, Mural privado normalizado, Papeis proprietario/administrador/moderador/membro, Processamento de midia (WebP, MP4 H.264 via FFmpeg), club_join_requests, club_pending_requests, club_settings (+3 more)

### Community 81 - "EPUB privado e entrelinha"
Cohesion: 0.18
Nodes (13): EPUB privado, entrelinha e notificações — 15/11/2026, Inspeção EPUB aceitando ofuscação de fontes, IndexedDB com bytes portáveis (Safari/WebKit), Correção da entrelinha das publicações, PR 19 (merge 644b10e), Capa privada derivada do original pela API, Ordem de liberação: API antes do site, Configuração VAPID e executor de notificações (+5 more)

### Community 82 - "Evidência iOS: backup e conta"
Cohesion: 0.17
Nodes (13): Backup JSON pessoal (catalogo, texto, progresso, anotacoes, preferencias), Bottom tab bar (Inicio, Explorar, Biblioteca, Comunidade, Perfil), Excluir conta section, iOS evidence: Conta e dados - backup export/import, Tela Conta e dados (Perfil), Account deletion flow (file cleanup in progress), Legal links: Termos de Servico, Politica de Privacidade, Formulario LGPD, iOS evidence: login after account deletion (+5 more)

### Community 83 - "Scripts do servidor"
Cohesion: 0.15
Nodes (13): scripts, build, dev, local, local:app, media:cleanup, migrate, news:sync (+5 more)

### Community 85 - "Splash Android"
Cohesion: 0.17
Nodes (12): Android splash screen (landscape, hdpi), Android splash screen (landscape, mdpi), Android splash screen (landscape, xhdpi), Android splash screen (landscape, xxhdpi), Android splash screen (landscape, xxxhdpi), Android splash screen (portrait, hdpi), Android splash screen (portrait, mdpi), Android splash screen (portrait, xhdpi) (+4 more)

### Community 86 - "Auditoria Coral"
Cohesion: 0.20
Nodes (10): Auditoria visual e funcional Coral 18/11/2026, Inter como fonte padrão, Matriz de responsividade (9 larguras Chrome + WebKit), Paginação por cursor em Descobrir clubes, PR 35 (redesign Coral), WCAG 2.2 tamanho mínimo de alvo 24px, WCAG 2.2 AA, Publicação Coral 18/11/2026 (+2 more)

### Community 87 - "Evidência iOS: moderação"
Cohesion: 0.18
Nodes (12): iOS evidence: post moderation menu in Comunidade feed, Bloquear pessoa (block user), Comunidade screen (Feed/Clubes/Notícias/Debates tabs, Seus clubes, Publicações), Denunciar (report content), Post actions menu: Enviar link, Denunciar, Bloquear pessoa, Compartilhar na comunidade, Bottom tab bar: Início, Explorar, Biblioteca, Comunidade, Perfil, iOS evidence: Meu perfil at default font size (light mode), Meu perfil screen (avatar, Editar perfil, counters, tabs Publicações/Clubes/Atividades/Salvos/Sobre) (+4 more)

### Community 88 - "Revisão mídia e push"
Cohesion: 0.21
Nodes (12): Central de notificações, Papéis SQL clube_migrator, clube_runtime, clube_notifications, Controle de fundo na aparência, Identidade SQL clube_notifications, Fila de entregas por aparelho com lease e retentativas, Feed móvel, fotografias, comentários, aparência e notificações, Executor GitHub Actions agendado (15 min), Cotas de mídia (50 MB por conta) (+4 more)

### Community 89 - "Integrações de leitura (docs)"
Cohesion: 0.20
Nodes (11): Integrações de Leitura, Progresso externo versionado (progress.ts), Exportação EPUB ao Kindle (kindle-export.ts), Migration 021_reading_integrations.sql, Importação de My Clippings (clippings.ts, annotations.ts), privacy.ts (limpeza na remoção do livro), providers.ts (registro de capacidades), Módulo server/src/reading-integrations (+3 more)

### Community 90 - "Mapa do projeto (docs)"
Cohesion: 0.22
Nodes (10): Mapa do Projeto README, Workflow Publicar prévia no GitHub Pages, npm run mapa:check, docs/mapa/mapa.json, Template HTML do Mapa do Projeto, Alternância claro/escuro (localStorage mapa-tema), Aviso de commits após última atualização, Placeholder __DADOS__ (mapa + automatico) (+2 more)

### Community 91 - "Workflow GitHub Pages"
Cohesion: 0.18
Nodes (10): concurrency, cancel-in-progress, group, name, on, push, workflow_dispatch, permissions (+2 more)

### Community 92 - "Comunidade pública (SQL)"
Cohesion: 0.27
Nodes (10): blocks_by_target, followers_by_target, follows, moderation_actions, pending_reports, profiles, public_profiles_page, reports (+2 more)

### Community 93 - "Notificações e push (SQL)"
Cohesion: 0.25
Nodes (10): post_mentions, emit_notification(), notification_inbox, notification_retention, notification_settings, notification_unread, notifications, notify_invite (+2 more)

### Community 94 - "Notificações e push (SQL) (2)"
Cohesion: 0.35
Nodes (10): club_post_notices, club_post_notices_due, enqueue_club_post, enqueue_club_post_notice(), enqueue_push, enqueue_push_notice(), push_deliveries, push_devices (+2 more)

### Community 97 - "Compartilhar livro e contraste (2)"
Cohesion: 0.35
Nodes (8): contrast(), ensureContrast(), CoverBackdrop(), coverColor(), dominantColor(), LAST_BOOK_KEY, lastOpenedBook(), STYLE_KEYS

### Community 98 - "Exportação Kindle (UI)"
Cohesion: 0.33
Nodes (10): KindleExport(), download(), prepare(), record(), reload(), run(), share(), supportsFileShare() (+2 more)

### Community 99 - "Auditoria sessão e EPUB"
Cohesion: 0.27
Nodes (9): Auditoria Sessão, isolamento de contas e leitor EPUB, Leitor EPUB: posição, virada e âncora visível, Persistência Firebase Auth (IndexedDB/localStorage), storage.rules (nega acesso direto via SDK), Suíte de 236 testes automatizados, WorkspaceProvider, Cloud Storage privado com POST V4 assinado, Publicação da correção de sessão e EPUB (PR 39) (+1 more)

### Community 100 - "Auditoria LGPD e acessibilidade"
Cohesion: 0.24
Nodes (9): Auditoria Privacidade, acessibilidade e direitos de imagem 24/11/2026, Aceite legal (migration 025, REQUIRE_LEGAL_ACCEPTANCE), axe-core 4.14.1 verificações automáticas, Cloud SQL: TLS, backup, PITR desligado, ECA Digital e dados de crianças/adolescentes, Formulário LGPD, Comunicação de incidentes à ANPD (Resolução 15), Lei de Direitos Autorais 9.610/1998 (+1 more)

### Community 101 - "Integração front/back"
Cohesion: 0.22
Nodes (10): Dependências de backend para UI (clubes, comunidade, perfil), Branch claude/redesign-visual (frontend/design), Branch codex/plataforma-social (backend/social), Apelidos --color-* para tokens semânticos, Componente CoverArt, Integração frontend ↔ backend (Claude Code ↔ Codex), Uso de .env.development.local em vez de .env.local, Resolução de conflito no package-lock.json (+2 more)

### Community 102 - "Serviço de aparência"
Cohesion: 0.22
Nodes (8): appearanceButtonShapes, appearanceDensities, appearanceFonts, appearanceLineHeights, appearancePresets, appearanceSchema, appearanceTextSizes, defaultAppearance

### Community 103 - "Localização e rolagem EPUB"
Cohesion: 0.44
Nodes (5): epubTextPoint(), EpubPoint, revealScrollPoint(), visibleScrollPoint(), useEpubPagination()

### Community 104 - "AGENTS.md"
Cohesion: 0.36
Nodes (5): Mapa do projeto (docs/mapa/mapa.json), npm run mapa:check / npm run mapa, release.json versionamento, Staging local (npm run staging, localhost:5174), Claude Code segue AGENTS.md

### Community 105 - "cloudbuild.yaml"
Cohesion: 0.22
Nodes (8): images, options, logging, serviceAccount, steps, args, name, timeout

### Community 106 - "DESIGN_SYSTEM.md"
Cohesion: 0.25
Nodes (7): Sistema de botoes (primario, contorno, fab, hero-icon), src/coral/data.ts (useMyClubs, useCommunityPosts), src/coral/kit.tsx (Hero, SheetBody, AppBar, BookCover), src/coral/pieces.tsx (ReadingCard, ClubTile), DM Sans + Merriweather, src/components/sheet.css (folha inferior), src/design/tokens.css (fonte unica de verdade)

### Community 107 - "ENTREGA_PERFIS_APARENCIA.md"
Cohesion: 0.25
Nodes (8): ensureContrast (AA 4,5:1), appearance-schema.ts / appearance.ts, AvatarUploader, ensureContrast, Perfis visitaveis /app/people/:id, useOwnAvatar, UserAvatar / UserIdentity, workspace-model.ts preferencesSchema

### Community 108 - "LIBERACAO_SOCIAL_MOBILE_2026-11-14.md"
Cohesion: 0.22
Nodes (9): server/ops/runtime-grants.sql, Remoção de ALTER DEFAULT PRIVILEGES legado, Liberação dos ajustes sociais móveis (14/11/2026), Migration 016 (FK composta da capa), PR #11 (merge a66cbc2), Aba de clubes exige associação ativa do autor, Revisão do backend após os PRs #5 e #6, Teste com papel restrito local (+1 more)

### Community 109 - "FIREBASE_GOOGLE.md"
Cohesion: 0.28
Nodes (7): Migração integral para Firebase/Google Cloud, Cloud Run API (clube-livro-api), Cloud SQL PostgreSQL 17 db-f1-micro, Cloud Build (cloudbuild.yaml) + Artifact Registry, Executor privado clube-notifications + Cloud Scheduler, Projeto Google Cloud gen-lang-client-0194308411, Render e Neon (origem antiga)

### Community 110 - "deploy-pages.yml"
Cohesion: 0.22
Nodes (9): runs-on, steps, VITE_APP_MODE, jobs, deploy, env, name, run (+1 more)

### Community 111 - "Páginas legais e versões"
Cohesion: 0.33
Nodes (5): acceptanceInput, legalAcceptanceRoute, privacyVersion, termsVersion, ids

### Community 112 - "Importação Kindle Clippings"
Cohesion: 0.42
Nodes (6): fingerprint(), matchBook(), normalize(), invalid(), parseClippings(), maxImportEntries

### Community 113 - "Testes da comunidade"
Cohesion: 0.33
Nodes (8): base(), createAlbum(), createPost(), headers(), ids, objects, storage, upload()

### Community 114 - "tsconfig.node.json"
Cohesion: 0.22
Nodes (8): compilerOptions, allowImportingTsExtensions, composite, module, moduleResolution, noEmit, skipLibCheck, include

### Community 115 - "AUDITORIA_VISUAL.md"
Cohesion: 0.32
Nodes (7): Capa tipografica unica derivada do titulo, file-button para input type=file, --focus-ring e Pular para o conteudo, Tipografia Fraunces + Plus Jakarta Sans, Respeito a prefers-reduced-motion, Problemas P0 de quebra visual, quick-tile (substitui quick-card)

### Community 116 - "Evidência: aparência"
Cohesion: 0.25
Nodes (8): App background setting (Fundo do aplicativo), Club section tabs (Visao geral, Mural, Forum, Leituras, Encontros), Color theme picker (Padrao, Roxo, Coral, Azul, Verde, Dourado, Personalizado), Notification bell with unread badge, Appearance and personalization settings (WebKit iPhone, dark green theme) screenshot, Private club memory albums (Historias que vivemos juntos), Create album action (Criar album), Club albums (mobile) screenshot

### Community 117 - "STAGING_E_LOJAS.md"
Cohesion: 0.25
Nodes (7): Roteiro XCTest com credenciais sintéticas, Staging móvel e distribuição, br.com.clubedolivro.preview, Capacitor (Android/iOS a partir do build web), Checklist de revisão de lojas (TestFlight, Play Console), npm run qa:ios / qa:ios:seed / qa:ios:cleanup, Requisitos: Play target API 36, Xcode 26+

### Community 118 - "PENDENCIAS_BACKEND.md"
Cohesion: 0.36
Nodes (7): Notificações: pendências do backend, Modos do chat por clube (all/mentions/announcements/silent), Long polling sugerido (?wait=25&since=), GET /v1/me/notifications/unread, /v1/me/notification-preferences, src/notifications/store.ts, Web Push com VAPID (push-sw.js)

### Community 119 - "deploy-pages.yml (2)"
Cohesion: 0.25
Nodes (8): with, cache, fetch-depth, force_orphan, github_token, node-version, publish_branch, publish_dir

### Community 120 - "Marca iOS e ícone web"
Cohesion: 0.32
Nodes (8): iOS App Icon 1024px (open book with coral reader figure on purple), iOS Launch Logo (open book mark on purple), iOS Splash Screen 2732x2732 (variant -1), iOS Splash Screen 2732x2732 (variant -2), iOS Splash Screen 2732x2732, Web App Icon SVG (open book + coral reader mark), Clube do Livro Brand Mark (open book reader), Brand Palette: purple #462b70, cream #fbf4e8, coral #fc7667

### Community 121 - "native-flows.mjs"
Cohesion: 0.25
Nodes (6): assets, config, configuredScheme, html, q, scheme

### Community 122 - "workspace-model.unit.test.ts"
Cohesion: 0.36
Nodes (6): emptyWorkspace(), act(), actor, create(), withBook(), { account }

### Community 123 - "DESIGN_REFERENCES.md"
Cohesion: 0.38
Nodes (6): CoverArt (capa tipografica gerada), Direcao inicial: Fraunces/Plus Jakarta, Roxo/Coral/Creme/Menta, estante-ilustrada.svg, Direcao Estante Rosa & Palha (15/11/2026), Motivo Lombadas (--spines), Pinterest livros de romance aesthetic

### Community 124 - "ENTREGA_REDESIGN_CORAL.md"
Cohesion: 0.29
Nodes (6): Identidade Coral (desde 17/11/2026), GET /v1/people/:id/followers e /following, Matriz de cobertura visual, POST /v1/me/invitations/:id/decline, Telas principais Coral (Inicio, Explorar, Biblioteca, Comunidade, Clubes, Perfil), Campo de aparencia textColor

### Community 125 - "Evidência iOS: EPUB nativo"
Cohesion: 0.33
Nodes (7): Synthetic audit EPUB (Texto sintetico de auditoria), Native EPUB import on iOS, iOS evidence: EPUB imported natively (Capitulo 1 rendered), Paginated EPUB reader (header with back, settings, close; prev/next page footer), iOS evidence: EPUB reader paginated (Pagina 16 de 41), Reading position resume (preserve position across sessions), iOS evidence: EPUB reading resumed at Pagina 16 de 41

### Community 126 - "Evidência iOS: login e exclusão"
Cohesion: 0.38
Nodes (7): iOS evidence: login rejected after account deletion (Staging v1.8), Login error banner 'E-mail ou senha incorretos', Account deletion verification (deleted user cannot log in), iOS evidence: login screen on clean install (Staging v1.7), Legal links: Termos de Serviço, Política de Privacidade, Formulário LGPD, Environment/version badge ('Staging · Versão'), Login screen 'Bom ter você aqui' (e-mail, senha, Entrar, Criar conta, Esqueci senha)

### Community 127 - "PERFORMANCE.md"
Cohesion: 0.29
Nodes (7): Auditoria de desempenho mobile, Cache limitado em memória de feeds e previews, Derivados WebP 480/1120/2560 px sem EXIF, GET /v1/me/clubs/summary, Métricas LCP/INP/CLS, npm run qa:mobile (Playwright), Rotas autenticadas sob demanda (lazy) e prefetch

### Community 128 - "Importação Kindle Clippings (2)"
Cohesion: 0.29
Nodes (6): progressInput, bookParams, bytes(), fileInput, kindleParams, resourceParams

### Community 129 - "index.html"
Cohesion: 0.33
Nodes (5): BookOpening.tsx (abertura animada), Script inline de tema antes do primeiro desenho, localStorage clube-livro-appearance, manifest.webmanifest (PWA), /src/main.tsx entrypoint

### Community 130 - "ENTREGA_SOCIAL_MOBILE.md"
Cohesion: 0.40
Nodes (4): Capas de album em pilha de miniaturas, Comentarios em painel modal, PR #10 capa do perfil (GIF para WebP animado), Seletor de espaco suspenso

### Community 131 - "Evidência: comentários"
Cohesion: 0.40
Nodes (6): Comment composer with image attachment, Cross-browser test replies (webkit-iphone, chromium-android, chromium-desktop), Comments bottom sheet (WebKit iPhone, dark) screenshot, Threaded comment replies with likes and Responder action, Comments modal sheet with like count, reply and overflow menu, Comments sheet (mobile, light theme) screenshot

### Community 132 - "2026-11-16-pr27.md"
Cohesion: 0.33
Nodes (6): Papéis clube_migrator / clube_runtime / clube_notifications, Publicação PR 27 leitor imersivo e perfis sociais, ENTREGA_LEITOR_PERFIL_SOCIAL.md, Migration 019_follow_requests.sql, PR 28 correção noturna do Claude, Solicitações de seguir e privacidade de arquivos

### Community 133 - "package.json"
Cohesion: 0.33
Nodes (4): vite@^8.3.8, @vitejs/plugin-react@^6.3.0, vite, @vitejs/plugin-react

### Community 134 - "configure-photo-cors.ts"
Cohesion: 0.33
Nodes (5): @aws-sdk/client-s3, @aws-sdk/client-s3@^3.1168.0, config, endpoint, origin

### Community 135 - "020_literary_news.sql"
Cohesion: 0.47
Nodes (5): literary_follows, literary_news, literary_news_category_page, literary_news_page, literary_news_sync

### Community 136 - "CONTRATO_LIVROS_GRATUITOS_NOTICIAS.md"
Cohesion: 0.50
Nodes (4): Abas da Comunidade: Feed, Clubes, Noticias, Debates, literario/CONTRATO_FRONTEND.md, PR 43 telas Coral, src/literary/api.ts (adaptador)

### Community 137 - "2026-11-16-pr25.md"
Cohesion: 0.40
Nodes (5): Firebase Hosting (principal + compatibilidade), Publicação PR 25 Biblioteca EPUB, coverBackdrop (capa como fundo), Cota de 30 EPUBs (409 FILE_QUOTA), API clube-livro-api-00003-cbz

### Community 138 - "build.mjs"
Cohesion: 0.40
Nodes (5): contaTestes(), migrations, nomesEnv, read(), workflows

### Community 139 - "Ilustrações SVG"
Cohesion: 0.40
Nodes (5): Book spine drawing pattern (rect + bands + label + shade gradient), Illustrated Bookshelf (estante ilustrada), Crumpled Paper Texture (papel amassado), SVG filter #papel (turbulence + diffuse lighting + grain), Coral Shelf Illustration (books, mug, potted plant)

### Community 141 - "Evidência: mural do clube"
Cohesion: 0.50
Nodes (4): Long unbroken word wrapping in post body, Post photo carousel preserving aspect ratio (1/3), Mural post of type 'Reflexao', Club mural post detail (WebKit iPhone, dark) screenshot

### Community 142 - "Dependências do servidor (2)"
Cohesion: 0.33
Nodes (4): @aws-sdk/s3-presigned-post, @fastify/cors, @aws-sdk/s3-presigned-post@^3.1169.0, @fastify/cors@^11.4.2

### Community 144 - "028_deleted_account_guards.sql"
Cohesion: 0.67
Nodes (3): deleted_identity_guard, reject_deleted_account_write(), reject_deleted_auth_identity()

### Community 145 - "Preferências e moderação (UI) (2)"
Cohesion: 0.67
Nodes (3): ReleaseFooter(), Row, SettingsHub()

### Community 147 - "Evidência iOS: rolagem do leitor"
Cohesion: 0.67
Nodes (3): iOS evidence: reader scrolling a synthetic text ('Texto de Auditoria'), Reader view (back, title, typography settings, close; serif body text), Continuous scroll validation of pages, selection and scrolling

### Community 148 - "SEGURANCA_DEPENDENCIAS.md"
Cohesion: 1.00
Nodes (3): Auditoria de dependências, Gate de CI npm audit --omit=dev --audit-level=high, GHSA-fc5q-39xc-vjpf ReDoS em picomatch

### Community 149 - "Fontes e Capacitor (package)"
Cohesion: 0.67
Nodes (3): @grpc/grpc-js, overrides, @firebase/firestore

### Community 150 - "build.mjs (2)"
Cohesion: 0.67
Nodes (3): exists(), list(), walk()

## Ambiguous Edges - Review These
- `Firestore dedicado clube-chat` → `Firebase apenas Auth e Storage; dados em PostgreSQL`  [AMBIGUOUS]
  docs/CHAT_DOS_CLUBES.md · relation: conceptually_related_to

## Knowledge Gaps
- **222 isolated node(s):** `XCTest`, `PackageDescription`, `npm run dev:local (PostgreSQL embarcado + emulador Firebase)`, `Entrada livre de visitante sem cadastro`, `ThemeProvider e design tokens` (+217 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1050 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Avatar e compositor de posts` to `Telas Coral da biblioteca`, `Comunidade e fórum (UI)`, `Chat e galeria do clube`, `Shell mobile e componentes UI`, `Central de notificações (UI)`, `Livros gratuitos (UI)`, `Clubes, conta e app conectado`, `Explorar e cache de leitura`, `Preferências e moderação (UI)`, `Dependências do app`, `Leitor EPUB imersivo`, `Preferências e moderação (UI) (2)`, `Mídia privada e config de clube`, `Rotas do workspace`, `Aparência e fontes`, `Leitor EPUB imersivo (2)`, `Abertura de livros e erros`, `Layout de páginas de leitura`, `Leitor EPUB imersivo (3)`, `Tema e App raiz`, `CSS do design system`, `Compartilhar livro e contraste`, `Provedores de exportação Kindle`, `Ponte mobile e deep links`, `Anotações Kindle (UI)`, `Animações de página`, `Abertura animada do livro`, `Compartilhar livro e contraste (2)`, `Localização e rolagem EPUB`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Are the 13 inferred relationships involving `apiRequest()` (e.g. with `AuthProvider.test.tsx` and `Community.test.tsx`) actually correct?**
  _`apiRequest()` has 13 INFERRED edges - model-reasoned connections that need verification._
- **What connects `XCTest`, `PackageDescription`, `npm run dev:local (PostgreSQL embarcado + emulador Firebase)` to the rest of the system?**
  _222 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Biblioteca gratuita e notícias (API)` be split into smaller, more focused modules?**
  _Cohesion score 0.05713058419243986 - nodes in this community are weakly interconnected._
- **Why does `react-router-dom` connect `Comunidade e fórum (UI)` to `Telas Coral da biblioteca`, `Avatar e compositor de posts`, `Shell mobile e componentes UI`, `Central de notificações (UI)`, `Livros gratuitos (UI)`, `Clubes, conta e app conectado`, `Explorar e cache de leitura`, `Preferências e moderação (UI)`, `Dependências do app`, `Leitor EPUB imersivo`, `Preferências e moderação (UI) (2)`, `Mídia privada e config de clube`, `Rotas do workspace`, `Abertura de livros e erros`, `Layout de páginas de leitura`, `Empacotamento e capas EPUB`, `Leitor EPUB imersivo (3)`, `Tema e App raiz`, `CSS do design system`, `Compartilhar livro e contraste`, `Ponte mobile e deep links`, `Animações de página`, `Abertura animada do livro`, `Compartilhar livro e contraste (2)`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `Telas Coral da biblioteca` be split into smaller, more focused modules?**
  _Cohesion score 0.0696629213483146 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Firestore dedicado clube-chat` and `Firebase apenas Auth e Storage; dados em PostgreSQL`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._