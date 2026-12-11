const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: 'http://localhost:5182', methods: ['GET', 'POST', 'PUT'] }
});

app.use(cors());
app.use(express.json());

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Get all tasks for a project
app.get('/api/tasks', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM tasks ORDER BY id ASC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update a task (with Optimistic Concurrency Control)
app.put('/api/tasks/:id', async (req, res) => {
    const { id } = req.params;
    const { status, title, version } = req.body;
    const client = await pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Update ONLY if the version matches (prevents concurrent overwrites)
        const result = await client.query(
            'UPDATE tasks SET status = COALESCE($1, status), title = COALESCE($2, title), version = version + 1, updated_at = NOW() WHERE id = $3 AND version = $4 RETURNING *',
            [status, title, id, version]
        );
        
        if (result.rowCount === 0) {
            await client.query('ROLLBACK');
            return res.status(409).json({ error: 'Conflict: Task was modified by another user. Please refresh.' });
        }
        
        const updatedTask = result.rows[0];
        
        // Log history
        await client.query(
            'INSERT INTO task_history (task_id, action, details) VALUES ($1, $2, $3)',
            [id, 'UPDATE_TASK', JSON.stringify({ status, title })]
        );
        
        await client.query('COMMIT');
        
        // Broadcast to all other connected clients
        io.emit('task_updated', updatedTask);
        
        res.json(updatedTask);
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: err.message });
    } finally {
        client.release();
    }
});

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  socket.on('disconnect', () => console.log('User disconnected:', socket.id));
});

const PORT = 8006;
server.listen(PORT, () => console.log(`Collaborative API running on port ${PORT}`));
