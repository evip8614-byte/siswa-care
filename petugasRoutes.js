
const express = require('express');
const router = express.Router();
console.log('ROUTE PETUGAS BERHASIL DIMUAT');

const petugasController = require('../controllers/petugasController');

const {
    isAuthenticated,
    isPetugas
} = require('../middleware/authMiddleware');

// Halaman dashboard petugas
router.get(
    '/dashboard',
    isAuthenticated,
    isPetugas,
    petugasController.dashboard
);

router.get(
    '/pengajuan',
    isAuthenticated,
    isPetugas,
    petugasController.daftarPengajuan
);

router.get(
    '/export-pdf',
    isAuthenticated,
    isPetugas,
    petugasController.exportPDF
);

router.get(
    '/pengajuan/:id',
    isAuthenticated,
    isPetugas,
    petugasController.detailPengajuan
);

router.get(
    '/foto/:namaFile',
    isAuthenticated,
    isPetugas,
    petugasController.lihatFoto
);

router.post(
    '/pengajuan/:id/update',
    isAuthenticated,
    isPetugas,
    petugasController.updatePengajuan
);

router.get('/audit-log', isAuthenticated, isPetugas, petugasController.auditLog);
console.log('ROUTE AUDIT LOG TERDAFTAR');
module.exports = router;
