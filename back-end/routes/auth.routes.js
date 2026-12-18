const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const auth = require('../middlewares/auth');

const router = express.Router();

// Connexion
router.post('/login', async (req, res) => {
  try {
    const { identifiant, mot_de_passe } = req.body;
    if (!identifiant || !mot_de_passe) {
      return res.status(400).json({ error: 'Identifiant et mot de passe requis.' });
    }

    const [rows] = await db.query(
      'SELECT * FROM utilisateurs WHERE identifiant = ?',
      [identifiant]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(mot_de_passe, user.mot_de_passe);
    if (!valid) {
      return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect.' });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Connexion réussie',
      token,
      utilisateur: { id: user.id, identifiant: user.identifiant, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Vérification de la session courante
router.get('/me', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, identifiant, role, date_creation FROM utilisateurs WHERE id = ?',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Utilisateur introuvable.' });
    }

    res.json({ utilisateur: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
