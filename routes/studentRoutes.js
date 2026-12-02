const express = require('express');
const router = express.Router();

const {
    createStudent,
    getStudents,
    getStudentById,
    updateStudent,
    deleteStudent
} = require('../controllers/studentController');

const validateStudent = require('../middleware/validateStudent');
const verifyToken = require('../middleware/verifyToken');
const { cacheStudents, clearStudentCache } = require('../middleware/studentCache');

router.param('id', (req, res, next, id) => {
    if (!/^[a-fA-F0-9]{24}$/.test(id)) {
        return res.status(400).json({ message: 'Invalid student ID' });
    }
    next();
});

// Public read routes (cached list)
router.get('/', cacheStudents, getStudents);
router.get('/:id', getStudentById);

// Protected write routes (JWT required + cache invalidation)
router.post('/', verifyToken, validateStudent, clearStudentCache, createStudent);
router.put('/:id', verifyToken, validateStudent, clearStudentCache, updateStudent);
router.delete('/:id', verifyToken, clearStudentCache, deleteStudent);

module.exports = router;