
const db = require('./config/db');
const bcrypt = require('bcrypt');

const users = [
    {
        nama: 'Petugas Demo',
        username: 'petugas',
        password: 'Petugas123',
        role: 'petugas',
        kelas: null
    },
    {
        nama: 'Andi Pratama',
        username: 'andi',
        password: 'andi123',
        role: 'siswa',
        kelas: 'XII RPL 1'
    },
    {
        nama: 'Siti Nurhaliza',
        username: 'siti',
        password: 'siti123',
        role: 'siswa',
        kelas: 'XII RPL 1'
    }
];

async function seedUsers() {
    try {
        for (const user of users) {
            const [existing] = await db.execute(
                'SELECT id FROM users WHERE username = ?',
                [user.username]
            );

            if (existing.length > 0) {
                console.log(`Username ${user.username} sudah tersedia.`);
                continue;
            }

            const hashedPassword = await bcrypt.hash(user.password, 10);

            await db.execute(
                `INSERT INTO users
                (nama, username, password, role, kelas)
                VALUES (?, ?, ?, ?, ?)`,
                [
                    user.nama,
                    user.username,
                    hashedPassword,
                    user.role,
                    user.kelas
                ]
            );

            console.log(`Akun ${user.username} berhasil dibuat.`);
        }

        console.log('Proses seed selesai.');
    } catch (error) {
        console.error('Gagal menjalankan seed:', error);
    } finally {
        await db.end();
    }
}

seedUsers();
