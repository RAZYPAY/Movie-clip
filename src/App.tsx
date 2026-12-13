import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { HomePage } from './pages/HomePage';
import { AllClipsPage } from './pages/AllClipsPage';
import { ClipDetailsPage } from './pages/ClipDetailsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { TrendingPage } from './pages/TrendingPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { ClipFormPage } from './pages/ClipFormPage';
import { LegalPage } from './pages/LegalPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <div className="min-h-screen flex flex-col bg-[#050507] text-zinc-100">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/clips" element={<AllClipsPage />} />
                <Route path="/clips/:id" element={<ClipDetailsPage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/trending" element={<TrendingPage />} />
                <Route
                  path="/favorites"
                  element={
                    <ProtectedRoute>
                      <FavoritesPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/clips/new"
                  element={
                    <ProtectedRoute requireAdmin>
                      <ClipFormPage mode="create" />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/clips/:id/edit"
                  element={
                    <ProtectedRoute requireAdmin>
                      <ClipFormPage mode="edit" />
                    </ProtectedRoute>
                  }
                />
                <Route path="/legal/privacy" element={<LegalPage type="privacy" />} />
                <Route path="/legal/terms" element={<LegalPage type="terms" />} />
                <Route path="/legal/copyright" element={<LegalPage type="copyright" />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
