import { useCallback, useEffect, useState } from 'react'
import { apiRequest, getMediaUrl } from '../../api'
import { useAuth } from '../../auth/useAuth'
import './clubs.css'

export default function Clubs() {
  const { user } = useAuth()
  const [clubs, setClubs] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [privacy, setPrivacy] = useState('public')
  const [postText, setPostText] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const data = await apiRequest('/clubs')
      setClubs(data.clubs)
      setSelectedId((current) => current || data.clubs[0]?.id || '')
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function submitClub(event) {
    event.preventDefault()
    setError('')
    try {
      const { club } = await apiRequest('/clubs', {
        method: 'POST',
        body: JSON.stringify({ name, description, privacy }),
      })
      setClubs((current) => [club, ...current])
      setSelectedId(club.id)
      setName('')
      setDescription('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function changeMembership(clubId, joining) {
    setError('')
    try {
      await apiRequest(`/clubs/${clubId}/membership`, { method: joining ? 'POST' : 'DELETE' })
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function submitPost(event) {
    event.preventDefault()
    if (!selectedId) return
    setError('')
    try {
      await apiRequest(`/clubs/${selectedId}/posts`, {
        method: 'POST',
        body: JSON.stringify({ text: postText }),
      })
      setPostText('')
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const selected = clubs.find((club) => club.id === selectedId)
  const isMember = selected?.members?.some((member) => member.user?.id === user?.id)

  return (
    <section className='clubs-page'>
      <header className='community-header'>
        <div>
          <span>COMMUNITIES</span>
          <h1>Clubs</h1>
          <p>Join communities built around interests, goals, and conversations.</p>
        </div>
      </header>
      {error && <p className='community-error' role='alert'>{error}</p>}
      {loading && <p role='status'>Loading clubs...</p>}
      <div className='clubs-layout'>
        <aside>
          <form className='community-create' onSubmit={submitClub}>
            <h2>Create club</h2>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder='Club name' minLength={2} maxLength={80} required />
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder='What is this club about?' minLength={3} maxLength={2000} required />
            <select value={privacy} onChange={(event) => setPrivacy(event.target.value)}>
              <option value='public'>Public</option>
              <option value='private'>Private</option>
            </select>
            <button className='btn btn-primary' type='submit'>Create</button>
          </form>
          <div className='club-list'>
            {clubs.map((club) => (
              <button type='button' className={selectedId === club.id ? 'club-card active' : 'club-card'} key={club.id} onClick={() => setSelectedId(club.id)}>
                <span className='club-mark'>{club.name?.[0]?.toUpperCase()}</span>
                <span><strong>{club.name}</strong><small>{club.members?.length ?? 0} members · {club.privacy}</small></span>
              </button>
            ))}
          </div>
        </aside>
        {selected && (
          <section className='club-detail'>
            <header>
              <div>
                <h2>{selected.name}</h2>
                <p>{selected.description}</p>
              </div>
              {isMember
                ? <button type='button' className='btn btn-red' onClick={() => changeMembership(selected.id, false)}>Leave</button>
                : selected.privacy === 'public'
                  ? <button type='button' className='btn btn-primary' onClick={() => changeMembership(selected.id, true)}>Join</button>
                  : <button type='button' className='btn' disabled>Invite only</button>}
            </header>
            {isMember ? (
              <>
                <form className='club-post-form' onSubmit={submitPost}>
                  <textarea value={postText} onChange={(event) => setPostText(event.target.value)} placeholder='Share with the club...' maxLength={5000} required />
                  <button className='btn btn-primary' type='submit'>Post</button>
                </form>
                <div className='club-posts'>
                  {[...(selected.posts ?? [])].reverse().map((post) => (
                    <article key={post.id}>
                      <div className='club-post-author'>
                        {post.author?.avatar
                          ? <img src={getMediaUrl(post.author.avatar)} alt='' />
                          : <span>{post.author?.name?.[0] ?? '?'}</span>}
                        <strong>{post.author?.name}</strong>
                      </div>
                      <p>{post.text}</p>
                    </article>
                  ))}
                  {!selected.posts?.length && <p>No discussions yet.</p>}
                </div>
              </>
            ) : <p className='club-gate'>Join this public club to see and participate in discussions.</p>}
          </section>
        )}
      </div>
    </section>
  )
}
