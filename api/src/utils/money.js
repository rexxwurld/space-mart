exports.isKobo = (n) => Number.isInteger(n) && n >= 0;
exports.formatNGN = (kobo) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(kobo / 100);
