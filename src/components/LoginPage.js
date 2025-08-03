// LoginPage.js
import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom'; // 导入 useNavigate
import "../style/LoginPage.css";  // 确保正确导入了样式

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');  // 用于存储提示信息
  const [isLoading, setIsLoading] = useState(false);  // 加载状态
  const navigate = useNavigate();  // 初始化导航器

  // 登录函数
  const handleLogin = async (e) => {
    e.preventDefault();

    // 简单的表单验证
    if (!email || !password) {
      setMessage('Please enter both email and password');
      return;
    }

    setIsLoading(true);  // 显示加载状态
    try {
      const response = await axios.post('http://localhost:5000/api/auth/login', { email, password });
      
      // 存储 JWT 和 userId 到 localStorage
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('userId', response.data.userId);  // 假设后端返回了 userId

      setMessage('Login successful!');
      // 登录成功后跳转到地图页面
      navigate('/map');
    } catch (err) {
      console.error('Login failed', err);
      setMessage('Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);  // 隐藏加载状态
    }
  };

  // 跳转到注册页面
  const handleGoToRegister = () => {
    navigate('/register');
  };

  return (
    <div className="auth-page">
      <div className="auth-section">
        <h2>Login</h2>
        <form onSubmit={handleLogin} className="auth-form">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="auth-input"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="auth-input"
          />
          <button type="submit" disabled={isLoading} className="auth-btn">
            {isLoading ? 'Logging in...' : 'Login'}
          </button>
        </form>

        {/* 显示提示信息 */}
        {message && <p className={`message ${message.includes('failed') ? 'error' : 'success'}`}>{message}</p>}

        {/* 跳转到注册页面的按钮 */}
        <button onClick={handleGoToRegister} className="auth-btn" style={{ marginTop: '10px' }}>
          Don't have an account? Register here.
        </button>
      </div>
    </div>
  );
}

export default LoginPage;
