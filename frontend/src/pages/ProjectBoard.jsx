import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';

const ProjectBoard = () => {
  const { projectId } = useParams();
  const { socket } = useAuth();

  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedTask, setSelectedTask] = useState(null);

  // Add Member State
  const [memberEmail, setMemberEmail] = useState('');
  const [memberMsg, setMemberMsg] = useState('');

  // Create Task State
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [assignedTo, setAssignedTo] = useState('');
  const [dueDate, setDueDate] = useState('');

  const fetchBoardData = async () => {
    try {
      const [tasksRes, membersRes] = await Promise.all([
        api.get(`/tasks/project/${projectId}`),
        api.get(`/projects/${projectId}/members`),
      ]);
      setTasks(tasksRes.data);
      setMembers(membersRes.data);
    } catch (err) {
      console.error('Error fetching board data', err);
    }
  };

  useEffect(() => {
    fetchBoardData();
  }, [projectId]);

  // Real-time Socket.io Room Join & Events
  useEffect(() => {
    if (socket) {
      socket.emit('joinProject', projectId);

      socket.on('taskCreated', (newTask) => {
        setTasks((prev) => {
          if (prev.some((t) => t.task_id === newTask.task_id)) return prev;
          return [newTask, ...prev];
        });
      });

      socket.on('taskUpdated', (updatedTask) => {
        setTasks((prev) =>
          prev.map((t) => (t.task_id === updatedTask.task_id ? updatedTask : t))
        );
      });

      socket.on('taskDeleted', (deletedId) => {
        setTasks((prev) => prev.filter((t) => t.task_id !== deletedId));
      });

      return () => {
        socket.emit('leaveProject', projectId);
        socket.off('taskCreated');
        socket.off('taskUpdated');
        socket.off('taskDeleted');
      };
    }
  }, [socket, projectId]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setMemberMsg('');
    try {
      const res = await api.post(`/projects/${projectId}/members`, {
        user_email: memberEmail,
      });
      setMemberMsg(res.data.message);
      setMemberEmail('');
      fetchBoardData();
    } catch (err) {
      setMemberMsg(err.response?.data?.message || 'Error adding member');
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.post('/tasks', {
        task_project_id: projectId,
        task_title: taskTitle,
        task_description: taskDesc,
        task_priority: taskPriority,
        task_assigned_to: assignedTo || null,
        task_due_date: dueDate || null,
      });
      setTaskTitle('');
      setTaskDesc('');
      setTaskPriority('medium');
      setAssignedTo('');
      setDueDate('');
      setShowTaskForm(false);
    } catch (err) {
      console.error('Error creating task', err);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.put(`/tasks/${taskId}`, { task_status: newStatus });
    } catch (err) {
      console.error('Error updating task status', err);
    }
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
    } catch (err) {
      console.error('Error deleting task', err);
    }
  };

  const renderColumn = (statusKey, label) => {
    const columnTasks = tasks.filter((t) => t.task_status === statusKey);
    return (
      <div className="kanban-column">
        <h3>
          <span>{label}</span>
          <span>({columnTasks.length})</span>
        </h3>
        {columnTasks.map((task) => (
          <TaskCard
            key={task.task_id}
            task={task}
            onSelectTask={setSelectedTask}
            onStatusChange={handleStatusChange}
            onDeleteTask={handleDeleteTask}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="container">
      <div className="board-header">
        <div>
          <Link to="/" style={{ fontSize: '13px', color: '#0052cc', textDecoration: 'none' }}>
            &larr; Back to Projects
          </Link>
          <h2 style={{ marginTop: '4px' }}>Project Board #{projectId}</h2>
          <p style={{ fontSize: '13px', color: '#5e6c84', marginTop: '4px' }}>
            Team: {members.map((m) => m.user_name).join(', ')}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <form onSubmit={handleAddMember} style={{ display: 'flex', gap: '6px' }}>
            <input
              type="email"
              placeholder="Add member by email..."
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              required
              style={{ padding: '7px', border: '1px solid #dfe1e6', borderRadius: '4px' }}
            />
            <button type="submit" className="btn btn-secondary">
              Add Member
            </button>
          </form>

          <button className="btn" onClick={() => setShowTaskForm(!showTaskForm)}>
            {showTaskForm ? 'Close' : '+ Add Task'}
          </button>
        </div>
      </div>

      {memberMsg && (
        <p style={{ marginBottom: '12px', fontSize: '13px', color: '#0052cc' }}>{memberMsg}</p>
      )}

      {showTaskForm && (
        <form
          onSubmit={handleCreateTask}
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '8px',
            marginBottom: '20px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
          }}
        >
          <h4 style={{ marginBottom: '12px' }}>Create New Task Card</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label>Task Title</label>
              <input
                type="text"
                required
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Assign To</label>
              <select value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.user_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Priority</label>
              <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="form-group">
              <label>Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              rows="2"
              value={taskDesc}
              onChange={(e) => setTaskDesc(e.target.value)}
            />
          </div>

          <button type="submit" className="btn">
            Save Task
          </button>
        </form>
      )}

      <div className="kanban-columns">
        {renderColumn('todo', 'To Do')}
        {renderColumn('in_progress', 'In Progress')}
        {renderColumn('done', 'Done')}
      </div>

      {selectedTask && (
        <TaskModal task={selectedTask} onClose={() => setSelectedTask(null)} />
      )}
    </div>
  );
};

export default ProjectBoard;
