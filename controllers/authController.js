const jwt = require('jsonwebtoken');

const login = (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({
            message: 'Username and password are required.'
        });
    }

    if (username !== 'admin' || password !== 'admin123') {
        return res.status(401).json({
            message: 'Invalid username or password.'
        });
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).json({
            message: 'JWT_SECRET is missing in .env.'
        });
    }

    const payload = {
        username: 'admin',
        role: 'admin'
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: '1h'
    });

    return res.status(200).json({
        message: 'Login successful',
        token
    });
};

module.exports = { login };