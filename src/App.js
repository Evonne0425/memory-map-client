import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import MapComponent from './components/MapComponent';
import Timeline from './components/Timeline';
import PrivateRoute from './components/PrivateRoute';  // 导入 PrivateRoute 组件



function App() {
  return (
    <Router>
      <Routes>
        {/* LoginPage */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        
        <Route 
          path="/map" 
          element={
            <PrivateRoute>
              <MapComponent />
            </PrivateRoute>
          } 
        />

        <Route 
          path="/timeline" 
          element={
            <PrivateRoute>
              <Timeline />
            </PrivateRoute>
          } 
        />

        {/* 默认重定向到 AuthPage */}
        <Route path="/" element={<LoginPage />} />
      </Routes>
    </Router>
  );
}

export default App;
