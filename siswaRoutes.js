
const express = require('express');
const router = express.Router();

const siswaController = require('../controllers/siswaController');
const {
    isAuthenticated,
    isSiswa
} = require('../middleware/authMiddleware');

// Dashboard siswa
router.get(
    '/dashboard',
    isAuthenticated,
    isSiswa,
    siswaController.dashboard
);

// Menampilkan foto milik siswa
router.get(
    '/foto/:namaFile',
    isAuthenticated,
    isSiswa,
    siswaController.lihatFoto
);

// Menampilkan formulir pengajuan
router.get(
    '/pengajuan',
    isAuthenticated,
    isSiswa,
    siswaController.showForm
);

// Menyimpan atau mengedit pengajuan
router.post(
    '/pengajuan',
    isAuthenticated,
    isSiswa,
    siswaController.saveForm
);

// Menampilkan status pengajuan
router.get(
    '/status',
    isAuthenticated,
    isSiswa,
    siswaController.status
);

module.exports = router;
