import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest, getMediaUrl } from '../../api'
import { useAuth } from '../../auth/useAuth'
import './albums.css'

export default function Albums() {
  const { user } = useAuth()
  const [albums, setAlbums] = useState([])
  const [friends, setFriends] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState('friends')
  const [media, setMedia] = useState(null)
  const [caption, setCaption] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const [albumData, friendData] = await Promise.all([
        apiRequest('/albums'),
        apiRequest('/friends'),
      ])
      setAlbums(albumData.albums)
      setFriends(friendData.friends)
      setSelectedId((current) => current || albumData.albums[0]?.id || '')
      setError('')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  async function createAlbum(event) {
    event.preventDefault()
    setError('')
    try {
      const { album } = await apiRequest('/albums', {
        method: 'POST',
        body: JSON.stringify({ title, description, visibility }),
      })
      setAlbums((current) => [album, ...current])
      setSelectedId(album.id)
      setTitle('')
      setDescription('')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function toggleContributor(albumId, userId) {
    setError('')
    try {
      const data = await apiRequest(`/albums/${albumId}/contributors/${userId}`, { method: 'PATCH' })
      setAlbums((current) => current.map((album) => (
        album.id === albumId ? { ...album, contributors: data.contributors } : album
      )))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  async function uploadMedia(event) {
    event.preventDefault()
    if (!selectedId || !media) return
    setError('')
    const formData = new FormData()
    formData.append('media', media)
    formData.append('caption', caption)
    try {
      await apiRequest(`/albums/${selectedId}/media`, { method: 'POST', body: formData })
      setMedia(null)
      setCaption('')
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const selected = albums.find((album) => album.id === selectedId)
  const canContribute = selected?.owner?.id === user?.id ||
    selected?.contributors?.some((member) => member.id === user?.id)

  return (
    <section className='albums-page'>
      <header className='community-header'>
        <div>
          <span>SHARED MEMORIES</span>
          <h1>Albums</h1>
          <p>Create an album and invite friends to add photos and videos.</p>
        </div>
      </header>

      {error && <p className='community-error' role='alert'>{error}</p>}
      {loading && <p role='status'>Loading albums...</p>}

      <div className='albums-layout'>
        <section className='albums-sidebar'>
          <form className='community-create' onSubmit={createAlbum}>
            <h2>Create album</h2>
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder='Album title' minLength={2} maxLength={100} required />
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder='Description' maxLength={2000} />
            <select value={visibility} onChange={(event) => setVisibility(event.target.value)}>
              <option value='public'>Public</option>
              <option value='friends'>Friends</option>
              <option value='private'>Private</option>
            </select>
            <button className='btn btn-primary' type='submit'>Create</button>
          </form>
          <div className='album-list'>
            {albums.map((album) => (
              <button type='button' className={selectedId === album.id ? 'album-card active' : 'album-card'} key={album.id} onClick={() => setSelectedId(album.id)}>
                {album.coverMediaUrl
                  ? <img src={getMediaUrl(album.coverMediaUrl)} alt='' />
                  : <span className='album-placeholder'>A</span>}
                <span><strong>{album.title}</strong><small>{album.items?.length ?? 0} items</small></span>
              </button>
            ))}
          </div>
        </section>

        {selected && (
          <section className='album-detail'>
            <header>
              <div>
                <h2>{selected.title}</h2>
                <p>{selected.description}</p>
              </div>
              <Link to={`/profile/${selected.owner?.id ?? ''}`}>View owner</Link>
            </header>
            {canContribute && (
              <form className='album-upload' onSubmit={uploadMedia}>
                <input type='file' accept='image/*,video/*' onChange={(event) => setMedia(event.target.files?.[0] ?? null)} />
                <input value={caption} onChange={(event) => setCaption(event.target.value)} placeholder='Caption' maxLength={1000} />
                <button className='btn btn-primary' type='submit' disabled={!media}>Add media</button>
              </form>
            )}
            {selected.owner?.id === user?.id && (
              <div className='contributor-picker'>
                <strong>Contributors</strong>
                {friends.map((friend) => {
                  const contributor = selected.contributors?.some((member) => member.id === friend.id)
                  return (
                    <button type='button' className={contributor ? 'added' : ''} key={friend.id} onClick={() => toggleContributor(selected.id, friend.id)}>
                      {friend.name} · {contributor ? 'Remove' : 'Add'}
                    </button>
                  )
                })}
              </div>
            )}
            <div className='album-grid'>
              {(selected.items ?? []).map((item) => (
                <article key={item.id}>
                  {item.mediaType === 'video'
                    ? <video src={getMediaUrl(item.mediaUrl)} controls preload='metadata' />
                    : <img src={getMediaUrl(item.mediaUrl)} alt={item.caption || 'Album item'} />}
                  {item.caption && <p>{item.caption}</p>}
                </article>
              ))}
              {!selected.items?.length && <p>No photos or videos yet.</p>}
            </div>
          </section>
        )}
      </div>
    </section>
  )
}
