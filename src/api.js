import { auth } from './firebase/firebaseConfig'

const currentHostname = window.location.hostname
const lanApiUrl = import.meta.env.DEV && !['localhost', '127.0.0.1'].includes(currentHostname)
  ? `${window.location.protocol}//${currentHostname}:5000/api`
  : 'http://localhost:5000/api'
const configuredApiUrl = import.meta.env.VITE_API_URL || lanApiUrl
const normalizedApiUrl = configuredApiUrl.startsWith('http://') || configuredApiUrl.startsWith('https://')
  ? configuredApiUrl
  : `${import.meta.env.DEV ? 'http' : 'https'}://${configuredApiUrl}`
const apiUrl = new URL(normalizedApiUrl)
if (apiUrl.pathname === '/') apiUrl.pathname = '/api'
const API_URL = apiUrl.toString().replace(/\/$/, '')

export function getRealtimeUrl() {
  return new URL(API_URL).origin
}

export function getMediaUrl(mediaUrl) {
  return new URL(mediaUrl, API_URL).href
}

export async function getAuthToken() {
  if (auth.currentUser) return auth.currentUser.getIdToken()
  return localStorage.getItem('authToken')
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers)
  const token = await getAuthToken()

  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers })
  if (response.status === 204) return null

  const responseText = await response.text()
  let data = {}
  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch {
      throw new Error('The server returned an invalid response')
    }
  }
  if (!response.ok) {
    const error = new Error(data.message || 'The request could not be completed')
    error.status = response.status
    throw error
  }

  return data
}
