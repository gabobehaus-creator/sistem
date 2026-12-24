// server.js (CORREGIDO PARA RAILWAY)
require('dotenv').config(); // Load environment variables at the very beginning
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const app = express();


// const db = require('./src/database'); // ELIMINAR
const seedDatabase = require('./src/utils/seeder'); // Importamos el seeder
const { authenticateMiddleware, handleLogin, handleLogout } = require('./src/auth'); 
const apiRoutes = require('./src/routes/api'); 
const chatbotRoutes = require('./src/routes/chatbot');
const reportsRoutes = require('./src/routes/reports');

app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));


// --- Rutas de Autenticación (Login/Logout no usan el API router) ---
app.post('/api/login', handleLogin);
app.post('/api/logout', handleLogout);


// --- Rutas de Frontend ---
// ... (Estas rutas no cambian, déjalas como estaban) ...

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/dashboard', authenticateMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});
app.get('/clients.html', authenticateMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'clients.html'));
});
app.get('/users-abm.html', authenticateMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'clients.html'));
});

app.get('/minibar.html', authenticateMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'minibar.html'));
});

// Nuevas rutas para el módulo de asistencia
app.get('/qr-point.html', authenticateMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'qr-point.html'));
});

app.get('/fichar.html', authenticateMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'fichar.html'));
});

app.get('/attendance-reports.html', authenticateMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'attendance-report.html'));
});

app.get('/attendance-report.html', authenticateMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'attendance-report.html'));
});

// ----------------------------------------
app.use('/api', apiRoutes);
app.use('/api/chatbot', authenticateMiddleware, chatbotRoutes);
app.use('/api/reports', authenticateMiddleware, reportsRoutes);


// --- Iniciar DB y Servidor ---
seedDatabase().then(() => {
    console.log("Base de datos sincronizada y sembrada.");
    
    // --- CAMBIO CLAVE EN app.listen() ---
    app.listen(3000, () => {
        console.log(`Servidor corriendo`);
    });
    // ------------------------------------

}).catch(err => {
    console.error("Error al iniciar la base de datos:", err);
});
