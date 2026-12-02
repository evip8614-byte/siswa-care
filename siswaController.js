
const db = require('../config/db');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Folder penyimpanan foto
const uploadDir = path.join(__dirname, '../uploads');

// Memeriksa dan menyimpan foto
async function simpanFoto(dataFoto) {
    if (!dataFoto) return null;

    const cocok = dataFoto.match(
        /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/]+={0,2})$/
    );

    if (!cocok) {
        throw new Error('Format foto harus JPG atau PNG.');
    }

    const ekstensi = cocok[1] === 'jpeg' ? 'jpg' : 'png';
    const buffer = Buffer.from(cocok[2], 'base64');

    if (buffer.length > 2 * 1024 * 1024) {
        throw new Error('Ukuran foto maksimal 2 MB.');
    }

    // Memeriksa isi file, bukan hanya nama atau tipe dari browser
    const jpegValid =
        buffer[0] === 0xFF && buffer[1] === 0xD8 &&
        buffer[2] === 0xFF;

    const pngValid =
        buffer.subarray(0, 8).equals(
            Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        );

    if (
        (ekstensi === 'jpg' && !jpegValid) ||
        (ekstensi === 'png' && !pngValid)
    ) {
        throw new Error('Isi file bukan gambar JPG atau PNG yang valid.');
    }

    await fs.promises.mkdir(uploadDir, { recursive: true });

    const namaFile = crypto.randomUUID() + '.' + ekstensi;

    await fs.promises.writeFile(
        path.join(uploadDir, namaFile),
        buffer,
        { flag: 'wx' }
    );

    return namaFile;
}

// Menampilkan dashboard siswa
exports.dashboard = async (req, res) => {
    try {
        const userId = req.session.user.id;

        const [pengajuan] = await db.execute(
            `SELECT id, status, pesan_siswa, updated_at
             FROM pengajuan
             WHERE user_id = ?`,
            [userId]
        );

        res.render('siswa/dashboard', {
            user: req.session.user,
            pengajuan: pengajuan[0] || null
        });

    } catch (error) {
        console.error('Error dashboard siswa:', error);
        res.status(500).send('Terjadi kesalahan pada server');
    }
};


// Menampilkan formulir pengajuan
exports.showForm = async (req, res) => {
    try {
        const userId = req.session.user.id;

        const [pengajuan] = await db.execute(
            `SELECT id, alamat, status_tinggal, kondisi_hunian,
            kondisi_keluarga, kendala, foto, status, pesan_siswa, updated_at
     FROM pengajuan
     WHERE user_id = ?`,
            [userId]
        );

        res.render('siswa/formPengajuan', {
            user: req.session.user,
            pengajuan: pengajuan[0] || null,
            error: null
        });

    } catch (error) {
        console.error('Error menampilkan form:', error);
        res.status(500).send('Terjadi kesalahan pada server');
    }
};


// Menyimpan dan mengedit pengajuan siswa
exports.saveForm = async (req, res) => {
    try {
        const userId = req.session.user.id;

        const {
            alamat,
            status_tinggal,
            kondisi_hunian,
            kondisi_keluarga,
            kendala
        } = req.body;
        const dataFoto = req.body.foto;
        console.log('DATA FOTO:', dataFoto ? 'ADA' : 'KOSONG');

        // Validasi data
        const statusTinggalValid = [
            'bersama_orang_tua',
            'wali_keluarga',
            'kos',
            'lainnya',
            'tidak_ingin_menjawab'
        ];

        const kondisiHunianValid = [
            'layak',
            'cukup',
            'perlu_perbaikan',
            'tidak_ingin_menjawab'
        ];

        const kondisiKeluargaValid = [
            'tinggal_dengan_orang_tua',
            'salah_satu_orang_tua',
            'wali_keluarga',
            'lainnya',
            'tidak_ingin_menjawab'
        ];

        if (
            typeof alamat !== 'string' ||
            !alamat.trim() ||
            alamat.trim().length > 255 ||
            typeof status_tinggal !== 'string' ||
            !statusTinggalValid.includes(status_tinggal) ||
            typeof kondisi_hunian !== 'string' ||
            !kondisiHunianValid.includes(kondisi_hunian) ||
            typeof kondisi_keluarga !== 'string' ||
            !kondisiKeluargaValid.includes(kondisi_keluarga) ||
            (kendala !== undefined && typeof kendala !== 'string')
        ) {
            return res.status(400).send('Data formulir tidak valid.');
        }

        if (kendala && kendala.length > 5000) {
            return res.status(400).send('Kendala terlalu panjang.');
        }

        // Ambil foto lama milik siswa
const [pengajuanLama] = await db.execute(
    'SELECT foto FROM pengajuan WHERE user_id = ?',
    [userId]
);

// Pertahankan foto lama jika tidak mengunggah foto baru
let fotoSimpan = pengajuanLama[0]?.foto || null;

// Jika ada foto baru, simpan foto tersebut
if (dataFoto) {
    try {
        fotoSimpan = await simpanFoto(dataFoto);
    } catch (error) {
        return res.status(400).send(error.message);
    }
}

        // Simpan pengajuan atau perbarui data milik siswa
        await db.execute(
    `INSERT INTO pengajuan
        (user_id, alamat, status_tinggal, kondisi_hunian,
         kondisi_keluarga, kendala, foto)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
        alamat = VALUES(alamat),
        status_tinggal = VALUES(status_tinggal),
        kondisi_hunian = VALUES(kondisi_hunian),
        kondisi_keluarga = VALUES(kondisi_keluarga),
        kendala = VALUES(kendala),
        foto = VALUES(foto)`,
    [
        userId,
        alamat.trim(),
        status_tinggal,
        kondisi_hunian,
        kondisi_keluarga,
        kendala ? kendala.trim() : null,
        fotoSimpan
    ]
);

        // Catat aktivitas siswa
        const [dataPengajuan] = await db.execute(
            'SELECT id FROM pengajuan WHERE user_id = ?',
            [userId]
        );

        await db.execute(
            `INSERT INTO audit_log (user_id, aksi, pengajuan_id)
             VALUES (?, 'ubah', ?)`,
            [userId, dataPengajuan[0].id]
        );

        res.redirect('/siswa/dashboard');

    } catch (error) {
        console.error('Error menyimpan pengajuan:', error);
        res.status(500).send('Terjadi kesalahan saat menyimpan pengajuan.');
    }
};

// Menampilkan foto milik siswa
exports.lihatFoto = async (req, res) => {
    try {
        const userId = req.session.user.id;
        const namaFile = req.params.namaFile;

        // Pastikan nama file sesuai format nama yang dibuat server
        if (!/^[a-f0-9-]{36}\.(jpg|png)$/i.test(namaFile)) {
            return res.sendStatus(404);
        }

        // Periksa apakah foto benar-benar milik siswa yang login
        const [foto] = await db.execute(
            'SELECT foto FROM pengajuan WHERE user_id = ? AND foto = ?',
            [userId, namaFile]
        );

        if (foto.length === 0) {
            return res.sendStatus(404);
        }

        const lokasiFoto = path.join(uploadDir, namaFile);

        res.sendFile(lokasiFoto, (error) => {
            if (error && !res.headersSent) {
                res.sendStatus(404);
            }
        });

    } catch (error) {
        console.error('Error menampilkan foto:', error);

        if (!res.headersSent) {
            res.sendStatus(500);
        }
    }
};

// Menampilkan status pengajuan siswa
exports.status = async (req, res) => {
    try {
        const userId = req.session.user.id;

        const [pengajuan] = await db.execute(
            `SELECT id, status, pesan_siswa, updated_at
             FROM pengajuan
             WHERE user_id = ?`,
            [userId]
        );

        // Catat aktivitas melihat status
        if (pengajuan.length > 0) {
            await db.execute(
                `INSERT INTO audit_log (user_id, aksi, pengajuan_id)
                 VALUES (?, 'lihat', ?)`,
                [userId, pengajuan[0].id]
            );
        }

        res.render('siswa/status', {
            user: req.session.user,
            pengajuan: pengajuan[0] || null
        });

    } catch (error) {
        console.error('Error status pengajuan:', error);
        res.status(500).send('Terjadi kesalahan pada server');
    }
};