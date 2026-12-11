import { useState, useEffect } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';

const API_URL = 'http://localhost:8006';
const socket = io(API_URL);

const COLUMNS = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'REVIEW', 'COMPLETED'];

function App() {
  const [tasks, setTasks] = useState<any[]>([]);

  // Fetch tasks on load
  useEffect(() => {
    fetchTasks();
    
    // Listen for real-time updates from other users
    socket.on('task_updated', (updatedTask) => {
      setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
    });

    return () => { socket.off('task_updated'); };
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/tasks`);
      setTasks(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Drag and Drop logic
  const onDragStart = (e: any, taskId: number) => {
    e.dataTransfer.setData('taskId', taskId);
  };

  const onDrop = async (e: any, newStatus: string) => {
    const taskId = e.dataTransfer.getData('taskId');
    const task = tasks.find(t => t.id.toString() === taskId);
    if (!task || task.status === newStatus) return;

    // Optimistic UI update (update UI immediately)
    const oldTasks = [...tasks];
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));

    try {
      await axios.put(`${API_URL}/api/tasks/${task.id}`, {
        status: newStatus,
        version: task.version
      });
    } catch (err: any) {
      if (err.response?.status === 409) {
        alert('CONFLICT DETECTED: Someone else edited this task. Reverting your change.');
      } else {
        alert('Error updating task.');
      }
      // Revert UI on failure
      setTasks(oldTasks);
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', background: '#1e1e1e', color: 'white', minHeight: '100vh' }}>
      <h1>CollabPM Kanban Board</h1>
      <p style={{ color: '#aaa' }}>Open two browser tabs to test real-time collaboration!</p>
      
      <div style={{ display: 'flex', gap: '15px', marginTop: '20px', overflowX: 'auto' }}>
        {COLUMNS.map(col => (
          <div 
            key={col}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => onDrop(e, col)}
            style={{ flex: 1, minWidth: '250px', background: '#2d2d2d', padding: '15px', borderRadius: '8px' }}
          >
            <h3 style={{ textAlign: 'center', marginTop: 0 }}>{col.replace('_', ' ')}</h3>
            
            {tasks.filter(t => t.status === col).map(task => (
              <div
                key={task.id}
                draggable
                onDragStart={(e) => onDragStart(e, task.id)}
                style={{ background: '#3d3d3d', padding: '15px', marginBottom: '10px', borderRadius: '4px', cursor: 'grab' }}
              >
                <h4 style={{ margin: '0 0 10px 0' }}>{task.title}</h4>
                <div style={{ fontSize: '12px', color: '#aaa' }}>Version: {task.version}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;