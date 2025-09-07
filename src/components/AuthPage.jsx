import React, { useState } from 'react';
import axios from 'axios';

const AuthPage = ({ onLogin, authMessage, setAuthMessage }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'patient' });

    const handleFormChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleAuthSubmit = async (e) => {
        e.preventDefault();
        setAuthMessage('');
        try {
            let res;
            if (isLogin) {
                res = await axios.post('http://localhost:5000/api/auth/login', { email: formData.email, password: formData.password });
                if (res.data.token && res.data.role) {
                    onLogin(res.data.token, res.data.role);
                }
            } else {
                const endpoint = formData.role === 'admin' ? 'http://localhost:5000/api/auth/register/admin' : 'http://localhost:5000/api/auth/register';
                res = await axios.post(endpoint, formData);
                setAuthMessage(res.data.msg);
                setIsLogin(true); // Redirect to login after successful registration
            }
        } catch (err) {
            setAuthMessage(err.response?.data?.msg || 'An error occurred. Please try again.');
        }
    };

    return (
        <div className="card w-full max-w-md mx-auto">
            <h1 className="text-3xl font-bold text-center mb-6">{isLogin ? 'Login' : 'Register'}</h1>
            <p className="text-center text-red-500 mb-4">{authMessage}</p>
            <form onSubmit={handleAuthSubmit} className="space-y-4">
                {!isLogin && (
                    <input type="text" name="name" placeholder="Name" onChange={handleFormChange} required className="w-full px-4 py-2 border rounded-lg" />
                )}
                <input type="email" name="email" placeholder="Email" onChange={handleFormChange} required className="w-full px-4 py-2 border rounded-lg" />
                <input type="password" name="password" placeholder="Password" onChange={handleFormChange} required className="w-full px-4 py-2 border rounded-lg" />
                {!isLogin && (
                    <div>
                        <label className="block text-gray-700 font-semibold mb-2">Role</label>
                        <select name="role" onChange={handleFormChange} className="w-full px-4 py-2 border rounded-lg">
                            <option value="patient">Patient</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                )}
                <button type="submit" className="w-full bg-blue-600 text-white font-semibold py-2 rounded-lg">
                    {isLogin ? 'Login' : 'Register'}
                </button>
            </form>
            <button onClick={() => setIsLogin(!isLogin)} className="mt-4 w-full bg-gray-200 text-gray-800 font-semibold py-2 rounded-lg">
                {isLogin ? 'Switch to Register' : 'Switch to Login'}
            </button>
        </div>
    );
};

export default AuthPage;
