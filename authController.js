const db = require('../config/db');
const bcrypt = require('bcrypt');

// Menampilkan halaman login
exports.showLogin = (req, res) => {
    res.render('auth/login');
};

// Memproses login
exports.login = async (req, res) => {
    try {
        const { username, password } = req.body;

        const [users] = await db.execute(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );

        if (users.length === 0) {
            return res.send('Username atau password salah');
        }

        const user = users[0];

        const cocok = await bcrypt.compare(password, user.password);

        if (!cocok) {
            return res.send('Username atau password salah');
        }

        req.session.user = {
            id: user.id,
            username: user.username,
            role: user.role
        };

            // Catat aktivitas login
            await db.execute(
            `INSERT INTO audit_log (user_id, aksi)
            VALUES (?, 'login')`,
            [user.id]
        );

       if (user.role === 'petugas') {
        return res.redirect('/petugas/dashboard');
}
        return res.redirect('/siswa/dashboard');

    } catch (error) {
        console.error(error);
        res.status(500).send('Terjadi kesalahan pada server');
    }
};

// Memproses logout
exports.logout = (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            return res.status(500).send('Gagal logout');
        }

        res.clearCookie('connect.sid');
        res.redirect('/login');
    });
};


// Menampilkan halaman registrasi
exports.showRegister = (req, res) => {
    res.render('auth/register');
};

// Memproses registrasi siswa
exports.register = async (req, res) => {
    try {
        const { nama, username, password, kelas } = req.body;

        if (!nama || !username || !password || !kelas) {
            return res.send('Semua data wajib diisi');
        }

        // Memeriksa username
        const [users] = await db.execute(
            'SELECT id FROM users WHERE username = ?',
            [username]
        );

        if (users.length > 0) {
            return res.send('Username sudah digunakan');
        }

        // Mengenkripsi password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Menyimpan akun siswa
        const [result] = await db.execute(
            `INSERT INTO users (nama, username, password, role, kelas)
             VALUES (?, ?, ?, 'siswa', ?)`,
            [nama.trim(), username.trim(), hashedPassword, kelas.trim()]
        );

        // Membuat sesi login otomatis
        req.session.user = {
            id: result.insertId,
            username: username.trim(),
            role: 'siswa'
        };

        // Mencatat aktivitas registrasi
        await db.execute(
            `INSERT INTO audit_log (user_id, aksi)
             VALUES (?, 'registrasi')`,
            [result.insertId]
        );

        return res.redirect('/siswa/dashboard');

    } catch (error) {
        console.error(error);
        res.status(500).send('Registrasi gagal. Silakan coba lagi.');
    }
};
