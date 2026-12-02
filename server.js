require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db');
const Student = require('./models/Student');
const studentRoutes = require('./routes/studentRoutes');
const authRoutes = require('./routes/authRoutes');

const app = express();
const PORT = process.env.PORT || 3443;

app.set('view engine', 'ejs');

// Custom middleware
const logRequests = require('./middleware/logger');
const authenticateUser = require('./middleware/auth');
const checkRole = require('./middleware/role');
const errorHandler = require('./middleware/errorHandler');

// Security & Performance Middleware (Worksheets 5, 6 & 7)
app.use(helmet());
app.use(compression());
app.use(express.json());
app.use(logRequests);

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { message: 'Too many requests, please try again later.' }
});

// Public Health-Check & DB Test Endpoints (MUST be before /students)
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        message: 'Student Management API is running.'
    });
});

app.get('/test-db', (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({
        database: mongoose.connection.name || null,
        connected
    });
});

// Auth & JWT Profile Routes (Worksheet 5)
app.use('/', authRoutes);

// EJS Views (MUST stay ABOVE app.use('/students', studentRoutes))
app.get('/', (req, res) => {
    const student = {
        name: 'Juan Dela Cruz',
        course: 'BSIT',
        year: 1
    };
    res.render('index', { student });
});

app.get('/students/view', async (req, res, next) => {
    try {
        const students = await Student.find().lean();
        res.render('students', { students });
    } catch (error) {
        next(error);
    }
});

app.get('/dashboard/view', async (req, res, next) => {
    try {
        const totalStudents = await Student.countDocuments();
        const currentStudent = {
            name: 'John Paul',
            course: 'BSIT',
            year: 1
        };

        res.render('dashboard', {
            student: currentStudent,
            totalStudents
        });
    } catch (error) {
        next(error);
    }
});

// Student CRUD API Routes (Worksheets 4, 5, 6 & 7)
app.use('/students', apiLimiter, studentRoutes);

// Existing Escape Library routes (preserved)
let books = [
    { id: 1, title: 'Dune', author: 'Frank Herbert', category: 'Science Fiction', publicationYear: 1965, availability: true },
    { id: 2, title: '1984', author: 'George Orwell', category: 'Dystopian', publicationYear: 1949, availability: false },
    { id: 3, title: 'The Hobbit', author: 'J.R.R. Tolkien', category: 'Fantasy', publicationYear: 1937, availability: true },
    { id: 4, title: 'Sapiens: A Brief History of Humankind', author: 'Yuval Noah Harari', category: 'Non-Fiction', publicationYear: 2011, availability: true },
    { id: 5, title: 'The Silent Patient', author: 'Alex Michaelides', category: 'Psychological Thriller', publicationYear: 2019, availability: false }
];

app.get('/books', authenticateUser, checkRole, (req, res) => res.json(books));

app.get('/books/:id', (req, res) => {
    const book = books.find(b => b.id === parseInt(req.params.id));
    if (!book) return res.status(404).json({ message: 'Book not found' });
    res.json(book);
});

app.post('/books', (req, res) => {
    const { title, author, category, publicationYear, availability } = req.body;
    const newBook = {
        id: books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1,
        title, author, category, publicationYear, availability
    };
    books.push(newBook);
    res.status(201).json({ message: 'Book added successfully', book: newBook });
});

app.put('/books/:id', (req, res) => {
    const book = books.find(b => b.id === parseInt(req.params.id));
    if (!book) return res.status(404).json({ message: 'Book not found' });
    Object.assign(book, req.body);
    res.json({ message: 'Book updated successfully', book });
});

app.delete('/books/:id', (req, res) => {
    const bookIndex = books.findIndex(b => b.id === parseInt(req.params.id));
    if (bookIndex === -1) return res.status(404).json({ message: 'Book not found' });
    const deletedBook = books.splice(bookIndex, 1);
    res.json({ message: 'Book deleted successfully', book: deletedBook[0] });
});

app.get('/authors', (req, res) => res.json([...new Set(books.map(book => book.author))]));
app.get('/about', (req, res) => res.send('This is the Escape Library Management System.'));
app.get('/contact', (req, res) => res.send('Contact the Library Management System at escapelibrary@gmail.com'));
app.get('/test-error', (req, res, next) => next(new Error('Test Error')));

app.use(errorHandler);

const startServer = async () => {
    try {
        await connectDB();
        await Student.init();
        app.listen(PORT, () => {
            console.log('Escape Library Management System!');
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Startup failed:', error.message);
        process.exit(1);
    }
};

startServer();