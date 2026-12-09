require('dotenv').config();
const express = require('express');
const db = require('./config/db');
const authRoutes = require('./routes/auth.routes');

const app = express();
app.use(express.json());

app.use('/api/auth', authRoutes);

app.get('/', (req, res) => {
    res.send('Hello World!');
});

 

const PORT = process.env.PORT;

app.listen(PORT, () => {
    console.log(`Server lancé sur le port ${PORT}`);
});
