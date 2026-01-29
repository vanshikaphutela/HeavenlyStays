import React, { createContext, useState, useContext, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  // Sync current user to localStorage whenever it changes
  useEffect(() => {
    if (user) {
      localStorage.setItem('currentUser', JSON.stringify(user));
    } else {
      localStorage.removeItem('currentUser');
    }
  }, [user]);

  // Login: Validates against 'users' in localStorage
  const login = (email) => {
    setLoading(true);
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const users = JSON.parse(localStorage.getItem('heavenly_users') || '[]');
            const foundUser = users.find(u => u.email === email);
            
            if (foundUser) {
                setUser(foundUser);
                resolve(foundUser);
            } else {
                reject("User not found. Please sign up.");
            }
            setLoading(false);
        }, 1000);
    });
  };

  // Register: Creates new user with minimal data (NO dummy profile info)
  const register = (email, role) => {
      setLoading(true);
      return new Promise((resolve, reject) => {
          setTimeout(() => {
              const users = JSON.parse(localStorage.getItem('heavenly_users') || '[]');
              if (users.find(u => u.email === email)) {
                  setLoading(false);
                  reject("User already exists. Please log in.");
                  return;
              }

              // Initialize NEW user with empty profile details
              const newUser = {
                  email,
                  name: email.split('@')[0], // Default name from email, can be updated
                  role,
                  phone: "",
                  address: "",
                  memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
                  listings: [],
                  reviews: [],
                  upcomingBookings: [],
                  pastBookings: [],
                  rewards: 0
              };

              // Save to "DB"
              users.push(newUser);
              localStorage.setItem('heavenly_users', JSON.stringify(users));
              
              setUser(newUser);
              resolve(newUser);
              setLoading(false);
          }, 1000);
      });
  };

  const logout = () => {
    setUser(null);
  };

  const updateUser = (data) => {
      setUser(prev => {
          if (!prev) return null;
          const updated = { ...prev, ...data };
          
          // Update in "DB" as well
          const users = JSON.parse(localStorage.getItem('heavenly_users') || '[]');
          const index = users.findIndex(u => u.email === prev.email);
          if (index !== -1) {
              users[index] = updated;
              localStorage.setItem('heavenly_users', JSON.stringify(users));
          }
          
          return updated;
      });
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, updateUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
