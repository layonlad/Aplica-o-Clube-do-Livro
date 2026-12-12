import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CalendarDays, PenLine, Plus, Upload, UsersRound } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import { UserAvatar, useOwnAvatar } from '../components/UserAvatar'
import { PostCard } from '../community/ClubWall'
import { useWorkspace } from '../workspace/WorkspaceProvider'
import { useCommunityPosts, useFollowingReaders, useMyClubs, useDiscoverClubs } from './data'
import { Hero, HeroBell, HeroSearch, SectionHead, SheetBody } from './kit'
import { BookActions, ClubTile, ReadingCard } from './pieces'
import { pickReading } from './reading'
import shelf from './shelf.svg'
import './home.css'

function ReadingStart({ hasBooks }: { hasBooks: boolean }) {
  return (
    <div className="reading-start">
      <div>
        <h2 id="home-reading">{hasBooks ? 'Sua próxima leitura' : 'Por onde começar?'}</h2>
        <p>{hasBooks ? 'Escolha outro livro ou traga um EPUB.' : 'Escolha um livro do acervo gratuito ou traga um EPUB.'}</p>
      </div>
      <img src={shelf} alt="" width="130" height="112" />
      <div className="reading-start__links">
        <Link className="pill-button pill-button--solid" to={hasBooks ? '/app/library' : '/app/explore/gratuitos'}>
          {hasBooks ? 'Minha biblioteca' : 'Livros gratuitos'} <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link to="/app/library/gerenciar?importar=1"><Upload size={15} aria-hidden="true" /> Importar EPUB</Link>
      </div>
    </div>
  )
}

function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return <div className="home-retry" role="alert">{message}<button type="button" className="text-link" onClick={retry}>Tentar novamente</button></div>
}

/** A descoberta só é consultada quando a pessoa não participa de nenhum clube. */
function DiscoverRow() {
  const navigate = useNavigate()
  const [attempt, retry] = useState(0)
  const { page, error } = useDiscoverClubs('', attempt)
  if (error) return <LoadError message={error} retry={() => retry(attempt + 1)} />
  if (!page) return <ClubSkeleton />
  if (!page.items.length) return (
    <Link className="home-prompt" to="/app/clubs?criar=1">
      <UsersRound aria-hidden="true" />
      <span><strong>Criar um clube</strong><small>Convide amigos para ler com você.</small></span>
      <Plus size={19} aria-hidden="true" />
    </Link>
  )
  return (
    <div className="h-scroll">
      {page.items.slice(0, 8).map((club) => (
        <ClubTile key={club.id} name={club.name} accent={club.accent} coverMediaId={club.coverMediaId} publicMedia onOpen={() => navigate(`/app/clubs?clube=${club.id}`)} />
      ))}
    </div>
  )
}

function ClubSkeleton() {
  return <div className="h-scroll" role="status" aria-label="Carregando clubes">{[0, 1, 2].map((key) => <span key={key} className="skeleton skeleton-tile" aria-hidden="true" />)}</div>
}

function HomeClubs() {
  const { setScope, clubs: memberships } = useWorkspace()
  const navigate = useNavigate()
  const [attempt, retry] = useState(0)
  const clubs = useMyClubs(attempt)
  const joined = memberships.length > 0
  const now = Date.now()
  const next = clubs.items?.flatMap(({ id, name, nextEvent }) =>
    nextEvent && Date.parse(nextEvent.date) > now ? [{ id, name, ...nextEvent }] : []
  ).sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0]
  function openClub(id: string, path = '/app') {
    setScope(id)
    navigate(path)
  }
  return (
    <section className="home-clubs" aria-labelledby="home-clubs">
      <SectionHead id="home-clubs" title={joined ? 'Meus clubes' : 'Clubes'} to="/app/clubs" linkLabel={joined ? 'Ver todos' : 'Encontrar clubes'} />
      {clubs.error ? <LoadError message={clubs.error} retry={() => retry(attempt + 1)} /> :
        !clubs.items ? <ClubSkeleton /> : clubs.items.length ? (
          <div className="h-scroll">
            {clubs.items.map((club) => (
              <ClubTile key={club.id} name={club.name} members={club.memberCount} accent={club.accent} coverMediaId={club.coverMediaId} book={club.currentBook} onOpen={() => openClub(club.id)} />
            ))}
          </div>
        ) : <DiscoverRow />}
      {next && (
        <button className="home-prompt" type="button" onClick={() => openClub(next.id, '/app/calendar')}>
          <CalendarDays aria-hidden="true" />
          <span>
            <strong>{next.title}</strong>
            <small>{next.name} · <time dateTime={next.date}>{new Date(next.date).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time></small>
          </span>
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      )}
    </section>
  )
}

export function HomeScreen() {
  const { snapshot } = useWorkspace()
  const { user } = useAuth()
  const ownAvatar = useOwnAvatar()
  const { state, reading } = snapshot!
  const [menu, setMenu] = useState<string | null>(null)
  const current = pickReading(state, reading)
  const name = user?.displayName?.trim().split(/\s+/)[0]
  const today = new Date()
  const date = today.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const friends = useFollowingReaders()
  const [attempt, retry] = useState(0)
  const feed = useCommunityPosts('limit=10', attempt)
  const menuBook = state.books.find((book) => book.id === menu)

  return (
    <div className="home-screen">
      <Hero
        title={name ? `Olá, ${name}` : 'Olá'}
        subtitle={date.charAt(0).toUpperCase() + date.slice(1)}
        small
        leading={
          <Link to="/app/profile" className="hero-avatar" aria-label="Abrir meu perfil">
            <UserAvatar name={user?.displayName || 'Leitor'} avatarId={ownAvatar} size="lg" />
          </Link>
        }
        actions={<><HeroBell /><HeroSearch /></>}
      />
      <SheetBody>
        <section aria-labelledby="home-reading">
          {current ? (
            <>
              <SectionHead id="home-reading" title={reading[current.id]?.percent ? 'Continuar lendo' : 'Próxima leitura'} to="/app/library" linkLabel="Biblioteca" />
              <ReadingCard book={current} entry={reading[current.id]} onMore={() => setMenu(current.id)} />
            </>
          ) : <ReadingStart hasBooks={state.books.length > 0} />}
        </section>
        <HomeClubs />
        {friends && friends.length > 0 && (
          <section className="home-friends" aria-labelledby="home-friends">
            <div className="section-head">
              <h2 id="home-friends"><Link to="/app/community?aba=seguindo">Quem você segue</Link></h2>
              <div className="avatar-stack">
                {friends.slice(0, 3).map((person) => (
                  <Link key={person.id} to={`/app/people/${person.id}`} aria-label={`${person.name}${person.book ? `, lendo ${person.book}` : ''}`}>
                    <UserAvatar name={person.name} avatarId={person.avatarId} size="md" />
                  </Link>
                ))}
                {friends.length > 3 && <Link className="avatar-stack__more" to="/app/community?aba=seguindo" aria-label={`Mais ${friends.length - 3} pessoas`}>+{friends.length - 3}</Link>}
              </div>
            </div>
          </section>
        )}
        <section aria-labelledby="home-feed">
          <SectionHead id="home-feed" title="Na comunidade" to="/app/community" linkLabel="Ver mais" />
          <div className="social-feed coral-feed" aria-busy={feed.busy}>
            {feed.page?.items.slice(0, 5).map((post) => (
              <PostCard
                key={post.id}
                clubId={null}
                post={post}
                onChanged={(value) => feed.setPage((page) => page && { ...page, items: page.items.map((item) => (item.id === value.id ? value : item)) })}
                onRemoved={() => feed.setPage((page) => page && { ...page, items: page.items.filter((item) => item.id !== post.id) })}
              />
            ))}
            {feed.busy && !feed.page && <span className="skeleton" style={{ height: 150, borderRadius: 16 }} aria-hidden="true" />}
            {feed.page && !feed.page.items.length && !feed.error && (
              <Link className="home-prompt" to="/app/community?publicar=1">
                <PenLine aria-hidden="true" />
                <span><strong>O que você está lendo?</strong><small>Escreva para a comunidade.</small></span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            )}
            {feed.error && <LoadError message={feed.error} retry={() => retry(attempt + 1)} />}
          </div>
        </section>
      </SheetBody>
      {menuBook && <BookActions book={menuBook} entry={reading[menuBook.id]} onClose={() => setMenu(null)} />}
    </div>
  )
}
