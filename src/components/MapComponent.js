import React, { useState, useEffect } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import axios from 'axios';
import { useNavigate } from 'react-router-dom'; // 导入 useNavigate
import localIcon from '../local.png';
import '../style/MapComponent.css'; 

function MapComponent() {
  const [memories, setMemories] = useState([]);  // 用来存储从后端获取的回忆地点
  const [description, setDescription] = useState('');  // 用来存储用户输入的描述
  const [imageUrl, setImageUrl] = useState(''); // 用来存储回忆的图片路径
  const [isImageLoaded, setIsImageLoaded] = useState(false); // 用来判断图片是否加载成功
  const navigate = useNavigate(); // 初始化导航器

  useEffect(() => {
    const fetchMemories = async () => {
      try {
        const userId = localStorage.getItem('userId');
        const response = await axios.get('http://localhost:5000/api/memory', {
          params: { userId }
        });
        console.log(response.data);
        setMemories(response.data);  // 将回忆地点存入 state

        // 初始化地图
        const map = L.map('map').setView([51.505, -0.09], 13);  // 设置默认中心和缩放级别

        // 使用 OpenStreetMap 图层
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);

        // 自定义图标
        const defaultIcon = L.icon({
          iconUrl: localIcon,  // 设置默认的图标
          iconSize: [25, 25],  // 设置图标大小
          iconAnchor: [12, 41],  // 设置图标的锚点
          popupAnchor: [1, -34],  // 设置弹出窗口的位置
          shadowSize: [41, 41]  // 可选：设置阴影图标的大小
        });
        L.Marker.prototype.options.icon = defaultIcon;  // 全局修改默认图标

        // 为每个回忆添加标记
        response.data.forEach(memory => {
          const fullImageUrl = `http://localhost:5000${memory.imageUrl}`;  // 组合完整的图片 URL
          console.log(fullImageUrl)

          const marker = L.marker([memory.lat, memory.lng])
            .addTo(map)
            .bindPopup(`
              <b>${memory.description}</b>
              <br/>
              ${fullImageUrl ? 
                `<div class="memory-image-container">
                  <img class="memory-image" src="${fullImageUrl}" alt="Memory" />
                </div>` 
                : ''
              }
              <br/>
              <button class="delete-btn">Delete</button>
            `);

          // 点击标记时，删除回忆功能
          marker.on('popupopen', () => {
            // 获取弹出窗口中的删除按钮
            const deleteButton = document.querySelector('.delete-btn');
            if (deleteButton) {
              deleteButton.onclick = async () => {
                await deleteMemory(memory._id, marker); // 调用删除回忆的方法，并传递 marker 进行移除
              };
            }
          });
        });

        // 添加点击地图事件，并确保这里是 async 函数
        map.on('click', async function (e) {  // 确保这里是 async 函数
          const lat = e.latlng.lat;
          const lng = e.latlng.lng;

          // 显示用户输入框，输入回忆描述
          const description = prompt("Enter description for this memory:");
          
          if (description !== null) {  // 如果用户点击了"取消"，不做任何操作
            const imageUrl = await handleImageUpload();  // 调用上传图片方法
            const fullImageUrl = `http://localhost:5000${imageUrl}`;  // 组合完整的图片 URL
        
            // 在地图上添加标记
            const marker = L.marker([lat, lng])
              .addTo(map)
              .bindPopup(`
                <b>${description}</b>
                <br/>
                ${fullImageUrl ? 
                  `<div class="memory-image-container">
                    <img class="memory-image" src="${fullImageUrl}" alt="Memory" />
                  </div>`
                  : ''
                }
                <br/>
                <button class="delete-btn">Delete</button>
              `)
              .openPopup();

            // 保存到后端，计算并传递 endTime
            const startTime = new Date();
            const endTime = new Date(startTime);
            endTime.setHours(endTime.getHours() + 24); // 设置 endTime 为 1 小时后
            
            saveMemory(lat, lng, description, imageUrl, startTime, endTime);
          }
        });
      } catch (error) {
        console.error('Error fetching memories', error);
      }
    };

    fetchMemories();
  }, []);

  // 处理图片上传
  const handleImageUpload = async () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    
    return new Promise((resolve, reject) => {
      fileInput.onchange = async () => {
        const file = fileInput.files[0];
        if (file) {
          const formData = new FormData();
          formData.append('image', file);
      
          try {
            // 上传图片到后端
            const response = await axios.post('http://localhost:5000/api/upload-image', formData, {
              headers: {
                'Content-Type': 'multipart/form-data'
              }
            });
            console.log(response.data.imageUrl)
            resolve(response.data.imageUrl); // 返回图片 URL
          } catch (error) {
            console.error('Error uploading image', error);
            reject('Error uploading image');
          }
        } else {
          resolve('');  // 如果没有选择文件，返回空字符串
        }
      };
      
      fileInput.click();  // 自动触发文件选择框
    });
  };

  // 保存回忆到数据库
  const saveMemory = async (lat, lng, description, imageUrl, startTime, endTime) => {
    try {
      const userId = localStorage.getItem('userId');
      await axios.post('http://localhost:5000/api/memory/add', {
        userId,
        lat,
        lng,
        description,
        imageUrl,  // 保存图片 URL
        start_time: startTime,  // 保存开始时间
        end_time: endTime,    // 保存结束时间
      });
      console.log('Memory saved successfully');
    } catch (error) {
      console.error('Error saving memory', error);
    }
  };

  // 删除回忆
  const deleteMemory = async (memoryId, marker) => {
    try {
      const response = await axios.delete(`http://localhost:5000/api/memory/delete/${memoryId}`);
      console.log('Memory deleted successfully:', response.data);
      
      // 删除标记
      marker.remove(); // 从地图中移除标记

      // 可选：刷新回忆列表
      setMemories(memories.filter(mem => mem._id !== memoryId));
    } catch (error) {
      console.error('Error deleting memory', error);
    }
  };

 // 检查 URL 是否有效
const isValidUrl = (url) => {
  // 如果是相对路径，直接返回 true
  if (url.startsWith('/uploads/')) {
    return true;
  }

  // 使用正则表达式检查完整 URL（http:// 或 https:// 开头）
  const pattern = new RegExp('^(http?:\\/\\/)?([a-zA-Z0-9\\-]+\\.)+[a-zA-Z]{2,6}(\\/[^\\s]*)?$', 'i');
  return pattern.test(url);  // 返回 URL 是否有效
};

  // 跳转到时间轴页面
  const handleGoToTimeline = () => {
    navigate('/timeline'); // 使用 useNavigate 跳转
  };

  return (
    <div>
      <h2>Your Memories</h2>
      <div id="map" style={{ height: '500px', width: '100%' }}></div> {/* 地图容器 */}
      
      {/* 跳转到时间轴页面的按钮 */}
      <button onClick={handleGoToTimeline} style={{ marginTop: '20px', padding: '10px 20px', backgroundColor: '#4CAF50', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
        Go to Timeline
      </button>
    </div>
  );
}

export default MapComponent;
