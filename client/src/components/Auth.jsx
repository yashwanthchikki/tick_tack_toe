import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function Auth({ setToken }) {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ login: '', username: '', password: '' });
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';

        const payload = isLogin
            ? { login: formData.login, password: formData.password }
            : { username: formData.username, password: formData.password };

        try {
            const res = await axios.post(endpoint, payload);

            if (isLogin) {
                // Login Success
                setToken(res.data.token);
                localStorage.setItem('token', res.data.token);
                navigate('/profile');
            } else {
                // Register Success -> Switch to Login
                alert('Registration successful! Please login.');
                setIsLogin(true);
                setFormData({ login: '', username: '', password: '' });
            }
        } catch (err) {
            alert(err.response?.data?.msg || 'Error');
        }
    };

    return (
        <div className="card w-full" style={{ maxWidth: '400px' }}>
            <h2 className="text-center mb-6" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{isLogin ? 'Login' : 'Register'}</h2>
            <form onSubmit={handleSubmit} className="flex-col">
                {isLogin ? (
                    <input
                        className="input"
                        placeholder="Username or Email"
                        value={formData.login}
                        onChange={e => setFormData({ ...formData, login: e.target.value })}
                    />
                ) : (
                    <input
                        className="input"
                        placeholder="Username"
                        value={formData.username}
                        onChange={e => setFormData({ ...formData, username: e.target.value })}
                    />
                )}

                <input
                    className="input"
                    type="password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                />
                <button className="btn w-full" type="submit">
                    {isLogin ? 'Login' : 'Register'}
                </button>
            </form>
            <p className="mt-4 text-center text-sm text-gray">
                {isLogin ? "Don't have an account? " : "Already have an account? "}
                <button className="link" onClick={() => setIsLogin(!isLogin)}>
                    {isLogin ? 'Sign up' : 'Login'}
                </button>
            </p>
        </div>
    );
}
