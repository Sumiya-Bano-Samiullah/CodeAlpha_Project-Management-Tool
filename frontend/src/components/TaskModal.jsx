import { useState, useEffect } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const TaskModal = ({ task, onClose }) => {
  const { socket } = useAuth();
  const [comments, setComments] = useState([]);
  const [message, setMessage] = useState('');

  const fetchComments = async () => {
    try {
      const res = await api.get(`/comments/task/${task.task_id}`);
      setComments(res.data);
    } catch (err) {
      console.error('Error fetching comments', err);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [task.task_id]);

  useEffect(() => {
    if (socket) {
      const handleNewComment = (newComment) => {
        if (newComment.comment_task_id === task.task_id) {
          setComments((prev) => {
            if (prev.some((c) => c.comment_id === newComment.comment_id)) return prev;
            return [...prev, newComment];
          });
        }
      };

      socket.on('commentAdded', handleNewComment);
      return () => socket.off('commentAdded', handleNewComment);
    }
  }, [socket, task.task_id]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    try {
      await api.post('/comments', {
        comment_task_id: task.task_id,
        comment_message: message,
      });
      setMessage('');
    } catch (err) {
      console.error('Error adding comment', err);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>{task.task_title}</h3>
          <button className="btn btn-secondary" onClick={onClose}>
            X
          </button>
        </div>

        <p style={{ margin: '12px 0', color: '#42526e', fontSize: '14px' }}>
          {task.task_description || 'No description provided.'}
        </p>

        <div style={{ fontSize: '13px', marginBottom: '15px', color: '#5e6c84' }}>
          <span>Status: <strong>{task.task_status.toUpperCase()}</strong></span> |{' '}
          <span>Priority: <strong>{task.task_priority.toUpperCase()}</strong></span> |{' '}
          <span>Assigned: <strong>{task.assigned_user_name || 'Unassigned'}</strong></span>
        </div>

        <hr style={{ margin: '15px 0', border: 'none', borderTop: '1px solid #eee' }} />

        <h4>Team Comments</h4>
        <div className="comments-list">
          {comments.length === 0 ? (
            <p style={{ fontSize: '13px', color: '#666' }}>No comments yet. Start the discussion!</p>
          ) : (
            comments.map((c) => (
              <div key={c.comment_id} className="comment-item">
                <strong>{c.user_name}: </strong>
                <span>{c.comment_message}</span>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            placeholder="Write a comment..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            style={{ flex: 1, padding: '8px', border: '1px solid #dfe1e6', borderRadius: '4px' }}
          />
          <button type="submit" className="btn">
            Send
          </button>
        </form>
      </div>
    </div>
  );
};

export default TaskModal;
