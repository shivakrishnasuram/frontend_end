import React, { useState, useEffect } from 'react';
import AuthPage from './components/AuthPage';
import AdminDashboard from './components/AdminDashboard';
import PatientDashboard from './components/PatientDashboard';
import axios from 'axios';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [token, setToken] = useState(null);
  const [authMessage, setAuthMessage] = useState('');

  // Check for existing token on app load
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedRole = localStorage.getItem('userRole');
    
    if (savedToken && savedRole) {
      setToken(savedToken);
      setUserRole(savedRole);
      setIsAuthenticated(true);
      
      // Set axios default header for authenticated requests
      axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
    }
  }, []);

  const handleLogin = (newToken, role) => {
    setToken(newToken);
    setUserRole(role);
    setIsAuthenticated(true);
    setAuthMessage('');
    
    // Save to localStorage
    localStorage.setItem('token', newToken);
    localStorage.setItem('userRole', role);
    
    // Set axios default header for authenticated requests
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
  };

  const handleLogout = () => {
    setToken(null);
    setUserRole(null);
    setIsAuthenticated(false);
    setAuthMessage('');
    
    // Clear localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    
    // Remove axios default header
    delete axios.defaults.headers.common['Authorization'];
  };

  const renderDashboard = () => {
    if (!isAuthenticated) {
      return (
        <AuthPage 
          onLogin={handleLogin}
          authMessage={authMessage}
          setAuthMessage={setAuthMessage}
        />
      );
    }

    switch (userRole) {
      case 'admin':
        return <AdminDashboard onLogout={handleLogout} />;
      case 'patient':
        return <PatientDashboard onLogout={handleLogout} />;
      default:
        return (
          <div className="card w-full max-w-md mx-auto">
            <h1 className="text-2xl font-bold text-center mb-4">Unknown Role</h1>
            <p className="text-center text-red-500 mb-4">Your role is not recognized. Please contact support.</p>
            <button onClick={handleLogout} className="w-full bg-red-500 text-white font-semibold py-2 rounded-lg">
              Logout
            </button>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="container mx-auto px-4">
        {renderDashboard()}
      </div>
    </div>
  );
}

export default App;


// import React from 'react'
// import PatientSubmissions from './components/PatientSubmissions'

// function App() {
//   return (
//     <div>
//       <PatientSubmissions/>
//     </div>
//   )
// }

// export default App