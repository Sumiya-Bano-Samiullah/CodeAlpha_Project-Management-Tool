const TaskCard = ({ task, onSelectTask, onStatusChange, onDeleteTask }) => {
  return (
    <div className="task-card" onClick={() => onSelectTask(task)}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
        <span className={`priority-badge priority-${task.task_priority}`}>
          {task.task_priority}
        </span>
        {task.task_due_date && (
          <span style={{ fontSize: '11px', color: '#5e6c84' }}>
            Due: {new Date(task.task_due_date).toLocaleDateString()}
          </span>
        )}
      </div>

      <h4 style={{ fontSize: '15px', marginBottom: '6px' }}>{task.task_title}</h4>

      {task.assigned_user_name && (
        <p style={{ fontSize: '12px', color: '#0052cc', marginBottom: '8px' }}>
          Assigned to: <strong>{task.assigned_user_name}</strong>
        </p>
      )}

      <div className="task-actions" onClick={(e) => e.stopPropagation()}>
        <select
          value={task.task_status}
          onChange={(e) => onStatusChange(task.task_id, e.target.value)}
          style={{ padding: '4px', borderRadius: '4px', fontSize: '12px' }}
        >
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="done">Done</option>
        </select>

        <button
          className="btn btn-danger"
          style={{ padding: '4px 8px', fontSize: '11px' }}
          onClick={() => onDeleteTask(task.task_id)}
        >
          Delete
        </button>
      </div>
    </div>
  );
};

export default TaskCard;
