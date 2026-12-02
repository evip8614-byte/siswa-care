
// Memeriksa apakah pengguna sudah login
exports.isAuthenticated = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }

    next();
};

// Memeriksa apakah pengguna adalah siswa
exports.isSiswa = (req, res, next) => {
    if (!req.session.user || req.session.user.role !== 'siswa') {
        return res.redirect('/login');
    }

    next();
};

// Memeriksa apakah pengguna adalah petugas
exports.isPetugas = (req, res, next) => {
    if (!req.session.user || req.session.user.role !== 'petugas') {
        return res.redirect('/login');
    }

    next();
};
