import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import CustomerDashboard from './pages/customer/Dashboard'
import CreateTicket from './pages/customer/CreateTicket'
import MyTickets from './pages/customer/MyTickets'
import TicketDetail from './pages/TicketDetail'
import AgentDashboard from './pages/agent/Dashboard'
import AgentTickets from './pages/agent/AllTickets'
import AdminDashboard from './pages/admin/Dashboard'
import AdminUsers from './pages/admin/Users'
import Layout from './components/Layout'

function ProtectedRoute({ children, roles }) {
    const { user, isAuthenticated } = useAuth()
    if (!isAuthenticated) return <Navigate to="/login" replace />
    if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
    return children
}

function RoleRedirect() {
    const { user } = useAuth()
    if (!user) return <Navigate to="/login" replace />
    if (user.role === 'admin') return <Navigate to="/admin" replace />
    if (user.role === 'agent') return <Navigate to="/agent" replace />
    return <Navigate to="/customer" replace />
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    {/* Public */}
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />

                    {/* Role redirect */}
                    <Route path="/" element={<RoleRedirect />} />

                    {/* Customer */}
                    <Route path="/customer" element={
                        <ProtectedRoute roles={['customer']}>
                            <Layout role="customer" />
                        </ProtectedRoute>
                    }>
                        <Route index element={<CustomerDashboard />} />
                        <Route path="tickets" element={<MyTickets />} />
                        <Route path="tickets/new" element={<CreateTicket />} />
                        <Route path="tickets/:id" element={<TicketDetail />} />
                    </Route>

                    {/* Agent */}
                    <Route path="/agent" element={
                        <ProtectedRoute roles={['agent']}>
                            <Layout role="agent" />
                        </ProtectedRoute>
                    }>
                        <Route index element={<AgentDashboard />} />
                        <Route path="tickets" element={<AgentTickets />} />
                        <Route path="tickets/:id" element={<TicketDetail />} />
                    </Route>

                    {/* Admin */}
                    <Route path="/admin" element={
                        <ProtectedRoute roles={['admin']}>
                            <Layout role="admin" />
                        </ProtectedRoute>
                    }>
                        <Route index element={<AdminDashboard />} />
                        <Route path="tickets" element={<AgentTickets />} />
                        <Route path="tickets/:id" element={<TicketDetail />} />
                        <Route path="users" element={<AdminUsers />} />
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    )
}
