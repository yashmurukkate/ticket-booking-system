import axios from 'axios'

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    timeout: 15000,
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
})

// Handle auth errors globally
// Only redirect to login if the token is actually invalid/expired,
// NOT on network errors or service-down scenarios
api.interceptors.response.use(
    (res) => res,
    (err) => {
        if (err.response?.status === 401) {
            const path = err.config?.url || ''
            // Don't redirect if this is the login request itself
            const isLoginRequest = path.includes('/auth/login') || path.includes('/auth/register')
            if (!isLoginRequest) {
                localStorage.removeItem('token')
                localStorage.removeItem('user')
                window.location.href = '/login'
            }
        }
        return Promise.reject(err)
    }
)

// --- Auth ---
export const authAPI = {
    register: (data) => api.post('/users/auth/register', data),
    login: (data) => api.post('/users/auth/login', data),
}

// --- Users ---
export const userAPI = {
    getProfile: () => api.get('/users/profile'),
    updateProfile: (data) => api.put('/users/profile', data),
    getAll: (params) => api.get('/users', { params }),
    getAgents: () => api.get('/users/agents'),
    getById: (id) => api.get(`/users/${id}`),
    update: (id, data) => api.put(`/users/${id}`, data),
    remove: (id) => api.delete(`/users/${id}`),
}

// --- Tickets ---
export const ticketAPI = {
    create: (data) => api.post('/tickets', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
    getAll: (params) => api.get('/tickets', { params }),
    getById: (id) => api.get(`/tickets/${id}`),
    update: (id, data) => api.put(`/tickets/${id}`, data),
    remove: (id) => api.delete(`/tickets/${id}`),
    getStats: () => api.get('/tickets/stats'),
    getComments: (id) => api.get(`/tickets/${id}/comments`),
    addComment: (id, data) => api.post(`/tickets/${id}/comments`, data),
}

// --- Notifications ---
export const notificationAPI = {
    getAll: (params) => api.get('/notifications', { params }),
    markRead: (id) => api.put(`/notifications/${id}/read`),
    markAllRead: () => api.put('/notifications/read-all'),
}

export default api
