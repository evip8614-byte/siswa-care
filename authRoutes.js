const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const { isAuthenticated } = require('../middleware/authMiddleware');

console.log('ROUTE REGISTER:', typeof authController.showRegister);

// Menampilkan halaman login
router.get('/login', authController.showLogin);

// Memproses login
router.post('/login', authController.login);

// Menampilkan halaman registrasi
router.get('/register', authController.showRegister);
router.get('/cek-register', (req, res) => {
    res.send('ROUTE REGISTER BERHASIL');
});

// Memproses registrasi
router.post('/register', authController.register);

// Memproses logout
router.post('/logout', isAuthenticated, authController.logout);

module.exports = router;
