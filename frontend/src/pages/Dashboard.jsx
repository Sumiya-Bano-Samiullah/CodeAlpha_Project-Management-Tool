import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const Dashboard = () => {
  const [projects, setProjects] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [showForm, setShowForm] = useState(false);
  const navigate = useNavigate();

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (err) {
      console.error('Error fetching projects', err);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      await api.post('/projects', {
        project_title: title,
        project_description: description,
      });
      setTitle('');
      setDescription('');
      setShowForm(false);
      fetchProjects();
    } catch (err) {
      console.error('Error creating project', err);
    }
  };

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>My Group Projects</h2>
        <button className="btn" onClick={() => setShowForm(!showForm)}>
          {showForm ? 'Cancel' : '+ New Project'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreateProject}
          style={{
            background: 'white',
            padding: '20px',
            borderRadius: '8px',
            marginTop: '15px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
          }}
        >
          <div className="form-group">
            <label>Project Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Website Redesign"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              rows="2"
              placeholder="Short project details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <button type="submit" className="btn">
            Create Board
          </button>
        </form>
      )}

      <div className="projects-grid">
        {projects.length === 0 ? (
          <p style={{ color: '#5e6c84' }}>No projects found. Create your first project board!</p>
        ) : (
          projects.map((p) => (
            <div
              key={p.project_id}
              className="project-card"
              onClick={() => navigate(`/project/${p.project_id}`)}
            >
              <h3>{p.project_title}</h3>
              <p style={{ fontSize: '14px', color: '#5e6c84', margin: '8px 0' }}>
                {p.project_description || 'No description'}
              </p>
              <small style={{ color: '#0052cc' }}>Owner: {p.owner_name}</small>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Dashboard;
