const express = require('express');
const session = require('express-session');
const path = require('path');

require('dotenv').config();

const app = express();

// Konfigurasi EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.urlencoded({
    extended: true,
    limit: '3mb'
}));
app.use(express.json({ limit: '3mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Session
app.use(session({
    secret: process.env.SESSION_SECRET || 'siswacare_secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60
    }
}));

// Routes
const authRoutes = require('./routes/authRoutes');
const siswaRoutes = require('./routes/siswaRoutes');
const petugasRoutes = require('./routes/petugasRoutes');

app.use('/', authRoutes);
console.log('AUTH ROUTES SUDAH DIPASANG');
app.use('/siswa', siswaRoutes);
app.use('/petugas', petugasRoutes);

// Halaman utama - Cover SISWA CARE
app.get('/', (req, res) => {
    res.render('landing');
});

// Jalankan server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`SISWACARE aktif di http://localhost:${PORT}`);
});
console.log('PROSES NODE MASIH AKTIF');

setInterval(() => {
    console.log('SERVER MASIH BERJALAN');
}, 5000);
