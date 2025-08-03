import React, { useState, useEffect } from 'react';
import Timeline, { TimelineHeaders, SidebarHeader, DateHeader } from 'react-calendar-timeline';
import 'react-calendar-timeline/style.css';
import axios from 'axios';
import moment from 'moment';
import { jsPDF } from 'jspdf'; // 引入 jsPDF 库
import { useNavigate } from 'react-router-dom'; // 导入 useNavigate
import '../style/TimelineComponent.css'; 

const keys = {
  groupIdKey: "id",
  groupTitleKey: "title",
  groupRightTitleKey: "rightTitle",
  itemIdKey: "id",
  itemTitleKey: "title",
  itemDivTitleKey: "title",
  itemGroupKey: "group",
  itemTimeStartKey: "start",
  itemTimeEndKey: "end",
  groupLabelKey: "title"
};

// urlToBase64 函数
const urlToBase64 = async (url) => {
  try {
    const response = await axios.get(url, { responseType: 'arraybuffer' });
    const base64Image = Buffer.from(response.data, 'binary').toString('base64');
    return `data:image/jpeg;base64,${base64Image}`;
  } catch (error) {
    console.error('Error converting image to base64', error);
    return null;
  }
};

const groups = [{ id: 1, title: 'User Memories' }];

function TimelineComponent() {
  const [items, setItems] = useState([]);
  const [userId] = useState(localStorage.getItem('userId'));
  const [selectedItem, setSelectedItem] = useState(null); // 保存选中的事件
  const [newStart, setNewStart] = useState(moment().valueOf()); // 新事件开始时间
  const [newEnd, setNewEnd] = useState(moment().valueOf());   // 新事件结束时间
  const [emotionColor, setEmotionColor] = useState('black');  // 存储情感颜色
  const navigate = useNavigate(); // 初始化导航器

  useEffect(() => {
    const fetchMemories = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/memory', {
          params: { userId },
        });

        const memories = response.data.map(memory => {
          const startDate = moment(memory.start_time).valueOf();
          const endDate = moment(memory.end_time).valueOf();

          const startValue = Math.floor(startDate / 10000000) * 10000000;
          const endValue = Math.floor(endDate / 10000000) * 10000000;

          return {
            id: memory._id,
            group: 1,
            title: memory.description,
            start: startValue,
            end: endValue,
            imageUrl: memory.imageUrl || '',  // 添加图片 URL 字段
          };
        });

        setItems(memories);
      } catch (error) {
        console.error('Error fetching memories', error);
      }
    };

    fetchMemories();
  }, [userId]);

  // 点击事件，显示详细信息
  const handleItemClick = async (itemId) => {
    const selected = items.find(item => item.id === itemId);
    setSelectedItem(selected);
    setNewStart(moment(selected.start).valueOf());  // 更新开始时间
    setNewEnd(moment(selected.end).valueOf());  // 更新结束时间

    // 获取情感分析结果
    const emotion = await handleEmotionFeedback(selected.title);
    setEmotionColor(emotion);  // 设置回忆颜色
  };

  // 根据描述进行情感反馈
  const handleEmotionFeedback = async (description) => {
    try {
      const response = await axios.post('http://localhost:5000/api/analyze-emotion', { text: description });
      const sentiment = response.data.sentiment; // 返回情感分析的结果

      let emotionColor = 'black'; // 默认颜色

      switch (sentiment) {
        case 'POSITIVE':
          emotionColor = 'green';  // 积极情感
          break;
        case 'NEGATIVE':
          emotionColor = 'red';  // 消极情感
          break;
        case 'NEUTRAL':
          emotionColor = 'gray';  // 中立情感
          break;
        default:
          break;
      }

      return emotionColor;
    } catch (error) {
      console.error('Error analyzing sentiment', error);
      return 'black'; // 出现错误时，使用默认颜色
    }
  };

  // 删除事件
  const handleDeleteItem = async (itemId) => {
    try {
      const updatedItems = items.filter(item => item.id !== itemId);
      setItems(updatedItems);
      setSelectedItem(null); // 删除后清除选中的事件

      // 同步删除到后端
      await axios.delete(`http://localhost:5000/api/memory/delete/${itemId}`);
      console.log('Memory deleted successfully');
    } catch (error) {
      console.error('Error deleting memory', error);
    }
  };

  // 修改事件时间
  const handleUpdateTime = async () => {
    if (newEnd < newStart) {
      alert("End time must be later than start time!");
      return;
    }

    if (selectedItem) {
      const updatedItem = {
        ...selectedItem,
        start: newStart,
        end: newEnd,
      };

      try {
        // 更新事件时间到后端
        await axios.put(`http://localhost:5000/api/memory/update/${selectedItem.id}`, {
          startTime: updatedItem.start,
          endTime: updatedItem.end,
        });

        const updatedItems = items.map(item =>
          item.id === selectedItem.id ? updatedItem : item
        );
        setItems(updatedItems);
        setSelectedItem(updatedItem); // 更新选中的项
        console.log('Memory time updated successfully');
      } catch (error) {
        console.error('Error updating memory time', error);
      }
    }
  };

  // 跳转回地图页面
  const handleGoToMap = () => {
    navigate('/map');  // 使用 useNavigate 跳转
  };

  // 生成 PDF
  const generatePDF = async () => {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text("User Timeline", 10, 10);  // PDF 标题

    let yPosition = 20;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const start = moment(item.start).format('YYYY-MM-DD HH:mm:ss');
      const end = moment(item.end).format('YYYY-MM-DD HH:mm:ss');
      const title = item.title;

      doc.setFontSize(12);
      doc.text(`${i + 1}. ${title}`, 10, yPosition);
      doc.text(`Start: ${start}`, 10, yPosition + 5);
      doc.text(`End: ${end}`, 10, yPosition + 10);

      // 如果事件包含图片 URL，插入图片
      if (item.imageUrl) {
        const base64Image = await urlToBase64(item.imageUrl);
        if (base64Image) {
          doc.addImage(base64Image, 'JPEG', 10, yPosition + 15, 50, 50); // 将 Base64 图片插入到 PDF
          yPosition += 70;
          doc.text('Image included in PDF', 10, yPosition);
        } else {
          doc.text('Image could not be loaded', 10, yPosition + 15);  // 图片加载失败的提示
          yPosition += 20;
        }
      } else {
        doc.text('No image available', 10, yPosition + 15);  // 如果没有图片 URL，显示占位符文本
        yPosition += 30;  // 增加行距
      }

      yPosition += 20; // 每个事件占用的高度

      // 判断是否需要分页
      if (yPosition > 270) {
        doc.addPage();
        yPosition = 20;  // 重置 y 坐标
      }
    }

    doc.save('timeline_' + Date.now() + '.pdf');
  };

  return (
    <div>
      <h2>Your Timeline</h2>
      {items.length === 0 ? (
        <p>No memories available.</p>
      ) : (
        <Timeline
          groups={groups}
          items={items}
          keys={keys}
          sidebarContent={<div>Above The Left</div>}
          itemsSorted
          itemTouchSendsClick={false}
          stackItems
          itemHeightRatio={0.75}
          showCursorLine
          canMove={false}
          canResize={false}
          defaultTimeStart={moment().add(-12, 'hours').toDate()}  // Start time
          defaultTimeEnd={moment().add(12, 'hours').toDate()}  // End time
          onItemClick={handleItemClick} // 事件点击
        >
          <TimelineHeaders className="sticky">
            <SidebarHeader>
              {({ getRootProps }) => <div {...getRootProps()}>Left</div>}
            </SidebarHeader>
            <DateHeader unit="primaryHeader" />
            <DateHeader />
          </TimelineHeaders>
        </Timeline>
      )}

      {/* 选中事件后显示详情 */}
      {selectedItem && (
        <div className="event-details" style={{ color: emotionColor }}>
          <h3>Event Details</h3>
          <p><strong>Title:</strong> {selectedItem.title}</p>
          <p><strong>Emotion:</strong> {emotionColor === 'green' ? 'Positive' : emotionColor === 'red' ? 'Negative' : 'Neutral'}</p>
          <p><strong>Start:</strong> {moment(selectedItem.start).format('YYYY-MM-DD HH:mm:ss')}</p>
          <p><strong>End:</strong> {moment(selectedItem.end).format('YYYY-MM-DD HH:mm:ss')}</p>
          <button onClick={() => handleDeleteItem(selectedItem.id)}>Delete</button>
          <div>
            <h4>Update Event Time</h4>
            <label>Start Time:</label>
            <input
              type="datetime-local"
              value={moment(newStart).format('YYYY-MM-DDTHH:mm')}
              onChange={(e) => setNewStart(moment(e.target.value).valueOf())}
            />
            <label>End Time:</label>
            <input
              type="datetime-local"
              value={moment(newEnd).format('YYYY-MM-DDTHH:mm')}
              onChange={(e) => setNewEnd(moment(e.target.value).valueOf())}
            />
            <button onClick={handleUpdateTime}>Update Time</button>
          </div>
        </div>
      )}

      {/* 返回地图页面的按钮 */}
      <button onClick={handleGoToMap} className="generate-pdf-button">
        Go to Map
      </button>

      {/* PDF 生成按钮 */}
      <button onClick={generatePDF} className="generate-pdf-button">
        Generate PDF
      </button>
    </div>
  );
}

export default TimelineComponent;
