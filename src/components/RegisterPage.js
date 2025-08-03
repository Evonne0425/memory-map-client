// RegisterPage.js
import React, { useState } from 'react';
import axios from 'axios';
import "../style/RegisterPage.css";  // 确保你正确导入了样式
import { useNavigate } from 'react-router-dom'; // 导入 useNavigate

function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');  // 用于存储提示信息
  const [isLoading, setIsLoading] = useState(false);  // 加载状态
  const navigate = useNavigate();  // 初始化导航器

  // 注册函数
  const handleRegister = async (e) => {
    e.preventDefault();

    // 简单的表单验证
    if (!email || !password) {
      setMessage('Please enter both email and password');
      return;
    }

    setIsLoading(true);  // 显示加载状态
    try {
      const response = await axios.post('http://localhost:5000/api/auth/register', { email, password });
      
      // 存储 JWT 和 userId 到 localStorage
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('userId', response.data.userId);  // 假设后端返回了 userId

      setMessage('Registration successful!');
    } catch (err) {
      console.error('Registration failed', err);
      setMessage('Registration failed. Please try again.');
    } finally {
      setIsLoading(false);  // 隐藏加载状态
    }
  };

  // 跳转到登录页面
  const handleGoToLogin = () => {
    navigate('/login');
  };

  return (
    <div className="auth-page">
      <div className="auth-section">
        <h2>Register</h2>
        <form onSubmit={handleRegister} className="auth-form">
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
            {isLoading ? 'Registering...' : 'Register'}
          </button>
        </form>

        {/* 显示提示信息 */}
        {message && <p className={`message ${message.includes('failed') ? 'error' : 'success'}`}>{message}</p>}

        {/* 跳转到登录页面的按钮 */}
        <button onClick={handleGoToLogin} className="auth-btn" style={{ marginTop: '10px' }}>
          Already have an account? Login here.
        </button>
      </div>
    </div>
  );
}

export default RegisterPage;
