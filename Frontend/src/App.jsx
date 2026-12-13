import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LoadingScreen from './components/LoadingScreen';
import Hero from './components/Hero';
import Testimonials from './components/Testimonials';
import Footer from './components/Footer';
import { Login, Signup } from './pages/Auth';
import GuestDashboard from './pages/GuestDashboard';
import HostDashboard from './pages/HostDashboard';
import Properties from './pages/Properties';
import PropertyDetails from './pages/PropertyDetails';

import CompleteProfile from './pages/CompleteProfile';

const Home = () => (
  <>
    <Hero />
    <Testimonials />
  </>
);

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null; // or a spinner
  if (!user) return <Navigate to="/login" />;
  return children;
};

function App() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading time (e.g., waiting for assets)
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2500); // 2.5 seconds loading screen
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="bg-[#FDFCF8] min-h-screen font-sans text-gray-900 overflow-x-hidden selection:bg-green-200 selection:text-green-900">
      <AuthProvider>
        <Router>
          <LoadingScreen isLoading={loading} />

          {!loading && (
            <>
              <Navbar />
              <main>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route
                    path="/guest-dashboard"
                    element={
                      <ProtectedRoute>
                        <GuestDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/host-dashboard"
                    element={
                      <ProtectedRoute>
                        <HostDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/complete-profile"
                    element={
                      <ProtectedRoute>
                        <CompleteProfile />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/properties" element={<Properties />} />
                  <Route path="/properties/:id" element={<PropertyDetails />} />
                </Routes>
              </main>
              <Footer />
            </>
          )}
        </Router>
      </AuthProvider>
    </div>
  );
}

export default App;
