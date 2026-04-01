import axios from 'axios'

const DEFAULT_BASE_URL = 'https://investassistant-z1cx.onrender.com'

const apiClient = axios.create({
  timeout: 30000,
})

// Dynamically set baseURL from localStorage each request
apiClient.interceptors.request.use((config) => {
  const baseURL = localStorage.getItem('ia_base_url') || DEFAULT_BASE_URL
  const apiKey = localStorage.getItem('ia_api_key') || ''
  config.baseURL = baseURL
  if (apiKey) {
    config.headers['X-API-Key'] = apiKey
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 403) {
      window.location.href = '/settings'
    }
    return Promise.reject(error)
  }
)

export default apiClient
