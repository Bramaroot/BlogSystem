const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const db = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const billetRoutes = require('./routes/billets.routes');
const commentaireRoutes = require('./routes/commentaires.routes');
const cors = require('cors');


const app = express();
app.use(express.json());
app.use(cors());


app.use('/api/auth', authRoutes);
app.use('/api/billets', billetRoutes);
app.use('/api/commentaires', commentaireRoutes);
 

const PORT = process.env.PORT;

app.listen(PORT, () => {
    console.log(`Server lancé sur le port ${PORT}`);
});
