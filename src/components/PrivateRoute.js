import React from 'react';
import { Navigate } from 'react-router-dom';

// 保护路由组件
const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token'); // 从 localStorage 获取 token

  if (!token) {
    return <Navigate to="/auth" />;  // 没有 token 时，重定向到登录页面
  }

  return children;  // 如果有 token，渲染子组件
};

export default PrivateRoute;
