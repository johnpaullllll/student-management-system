const express = require('express');
const router = express.Router();
const { login } = require('../controllers/authController');
const verifyToken = require('../middleware/verifyToken');

router.post('/login', login);

router.get('/profile', verifyToken, (req, res) => {
    res.status(200).json({
        message: 'Protected profile accessed successfully',
        user: req.user
    });
});

module.exports = router;