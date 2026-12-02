
const db = require('../config/db');
const fs = require('fs');
const path = require('path');

const uploadDir = path.join(__dirname, '../uploads');

exports.dashboard = async (req, res) => {
    try {
        const [totalRows] = await db.execute(
            'SELECT COUNT(*) AS total FROM pengajuan'
        );

        const [statusRows] = await db.execute(
            'SELECT status, COUNT(*) AS jumlah FROM pengajuan GROUP BY status'
        );

        const jumlahStatus = {
            belum_ditinjau: 0,
            perlu_komunikasi: 0,
            dirujuk_bk: 0,
            dalam_pendampingan: 0,
            selesai: 0
        };

        statusRows.forEach(row => {
            jumlahStatus[row.status] = row.jumlah;
        });

        res.render('petugas/dashboard', {
            user: req.session.user,
            totalPengajuan: totalRows[0].total,
            jumlahStatus
        });

    } catch (error) {
        console.error('Error dashboard petugas:', error);
        res.status(500).send('Terjadi kesalahan pada dashboard petugas');
    }
};

// Menampilkan daftar pengajuan siswa dari database
exports.daftarPengajuan = async (req, res) => {
    try {
        const [pengajuan] = await db.execute(`
            SELECT
                pengajuan.id,
                users.nama,
                users.kelas,
                pengajuan.alamat,
                pengajuan.status,
                pengajuan.updated_at
            FROM pengajuan
            JOIN users ON pengajuan.user_id = users.id
            ORDER BY pengajuan.updated_at DESC
        `);

        res.render('petugas/pengajuan', {
            user: req.session.user,
            pengajuan
        });

    } catch (error) {
        console.error('Error daftar pengajuan:', error);
        res.status(500).send('Terjadi kesalahan saat mengambil data pengajuan');
    }
};

// Menampilkan detail pengajuan siswa berdasarkan ID
exports.detailPengajuan = async (req, res) => {
    try {
        const id = req.params.id;

        const [rows] = await db.execute(`
            SELECT
                p.*,
                u.nama,
                u.username,
                u.kelas
            FROM pengajuan p
            JOIN users u ON p.user_id = u.id
            WHERE p.id = ?
        `, [id]);

        if (rows.length === 0) {
            return res.status(404).send('Pengajuan tidak ditemukan');
        }

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, pengajuan_id)
             VALUES (?, 'lihat', ?)`,
            [req.session.user.id, id]
        );

        res.render('petugas/detailPengajuan', {
            user: req.session.user,
            data: rows[0]
        });

    } catch (error) {
        console.error('Error detail pengajuan:', error);
        res.status(500).send('Terjadi kesalahan saat membuka detail pengajuan');
    }
};


exports.updatePengajuan = async (req, res) => {
    try {
        const id = req.params.id;

        const {
            status,
            pesan_siswa,
            catatan_internal
        } = req.body;

        console.log('ID PENGAJUAN:', id);
        console.log('DATA FORM:', req.body);

        const statusValid = [
            'belum_ditinjau',
            'perlu_komunikasi',
            'dirujuk_bk',
            'dalam_pendampingan',
            'selesai'
        ];

        if (!statusValid.includes(status)) {
            return res.status(400).send('Status pengajuan tidak valid');
        }

        const [result] = await db.execute(
            `UPDATE pengajuan
             SET status = ?,
                 pesan_siswa = ?,
                 catatan_internal = ?
             WHERE id = ?`,
            [
                status,
                pesan_siswa || null,
                catatan_internal || null,
                id
            ]
        );

        console.log('HASIL UPDATE:', result);

        if (result.affectedRows === 0) {
            return res.status(404).send('Pengajuan tidak ditemukan');
        }

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, pengajuan_id)
             VALUES (?, 'ubah', ?)`,
            [req.session.user.id, id]
        );

        console.log('PENGAJUAN BERHASIL DIPERBARUI');

        res.redirect(`/petugas/pengajuan/${id}`);

    } catch (error) {
        console.error('ERROR UPDATE:', error);
        res.status(500).send('Gagal memperbarui pengajuan');
    }
};



// Menampilkan riwayat aktivitas (Audit Log)
exports.auditLog = async (req, res) => {
    try {
        const [logs] = await db.execute(`
            SELECT
                audit_log.id,
                users.nama,
                users.role,
                audit_log.aksi,
                audit_log.pengajuan_id,
                audit_log.waktu
            FROM audit_log
            JOIN users ON audit_log.user_id = users.id
            ORDER BY audit_log.waktu DESC
        `);

        res.render('petugas/auditLog', {
            user: req.session.user,
            logs
        });

    } catch (error) {
        console.error('Error audit log:', error);
        res.status(500).send('Gagal mengambil data audit log');
    }
};

// Export laporan jumlah pengajuan ke PDF
exports.exportPDF = async (req, res) => {
    try {
        const PDFDocument = require('pdfkit');

        const [data] = await db.execute(`
            SELECT status, COUNT(*) AS jumlah
            FROM pengajuan
            GROUP BY status
        `);

        // Catat aktivitas ekspor ke audit log
        await db.execute(
            'INSERT INTO audit_log (user_id, aksi) VALUES (?, ?)',
            [req.session.user.id, 'ekspor']
        );

        const statusList = {
            belum_ditinjau: 0,
            perlu_komunikasi: 0,
            dirujuk_bk: 0,
            dalam_pendampingan: 0,
            selesai: 0
        };

        data.forEach(item => {
            statusList[item.status] = item.jumlah;
        });

        const total = Object.values(statusList)
            .reduce((a, b) => a + b, 0);

        const doc = new PDFDocument({
            margin: 40,
            size: 'A4'
        });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            'attachment; filename="laporan-siswacare.pdf"'
        );

        doc.pipe(res);

        doc.fontSize(18).text(
            'LAPORAN DASHBOARD SISWACARE',
            { align: 'center' }
        );

        doc.moveDown();
        doc.fontSize(10).text(
            `Tanggal Cetak: ${new Date().toLocaleString('id-ID')}`
        );

        doc.moveDown();
        doc.fontSize(13).text(`Total Pengajuan: ${total}`);
        doc.moveDown();

        doc.fontSize(12).text('Rincian Pengajuan Berdasarkan Status');
        doc.moveDown();

        Object.entries(statusList).forEach(([status, jumlah]) => {
            const namaStatus = status.replace(/_/g, ' ');
            doc.fontSize(11).text(
                `${namaStatus}: ${jumlah} pengajuan`
            );
        });

        doc.end();

    } catch (error) {
        console.error('Error export PDF:', error);
        res.status(500).send('Gagal membuat laporan PDF');
    }
};

// Menampilkan foto pendukung untuk petugas
exports.lihatFoto = async (req, res) => {
    try {
        const namaFile = req.params.namaFile;

        // Validasi nama file
        if (!/^[0-9a-f-]{36}\.(jpg|png)$/i.test(namaFile)) {
            return res.status(400).send('Nama file tidak valid');
        }

        // Pastikan foto terdaftar di database
        const [rows] = await db.execute(
            'SELECT id FROM pengajuan WHERE foto = ?',
            [namaFile]
        );

        if (rows.length === 0) {
            return res.status(404).send('Foto tidak ditemukan');
        }

        const lokasiFoto = path.join(uploadDir, namaFile);

        if (!fs.existsSync(lokasiFoto)) {
            return res.status(404).send('File foto tidak ditemukan');
        }

        res.sendFile(lokasiFoto);

    } catch (error) {
        console.error('Error melihat foto:', error);
        res.status(500).send('Gagal menampilkan foto');
    }
};