const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const projectRoutes = require('./routes/projectRoutes');
const taskRoutes = require('./routes/taskRoutes');
const commentRoutes = require('./routes/commentRoutes');

const app = express();
const server = http.createServer(app);

// Socket.io Setup
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

app.set('io', io);

io.on('connection', (socket) => {
  // User apne personal notification room mein join karega
  socket.on('joinUser', (userId) => {
    socket.join(`user_${userId}`);
  });

  // User jab koi project board kholega to us project ke room mein join karega
  socket.on('joinProject', (projectId) => {
    socket.join(`project_${projectId}`);
  });

  socket.on('leaveProject', (projectId) => {
    socket.leave(`project_${projectId}`);
  });
});

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/comments', commentRoutes);

// Test Route
app.get('/', (req, res) => {
  res.send('Project Management API is running...');
});

const PORT = process.env.PORT || 5000;

// Database connection check aur Server start
db.query('SELECT 1')
  .then(() => {
    console.log('MySQL Database Connected Successfully');
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database Connection Failed:', err.message);
  });
