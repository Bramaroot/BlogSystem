const express = require('express');
const db = require('../config/db');
const auth = require('../middlewares/auth');

const router = express.Router();

// 1. Lire les commentaires validés d'un billet (public)
router.get('/billet/:billetId', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, pseudo, contenu, date_creation
       FROM commentaires
       WHERE billet_id = ? AND statut = 'valide'
       ORDER BY date_creation ASC`,
      [req.params.billetId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Poster un commentaire (public : passe en 'en_attente' pour modération)
router.post('/billet/:billetId', async (req, res) => {
  try {
    const { pseudo, contenu } = req.body;
    if (!pseudo || !contenu) {
      return res.status(400).json({ error: 'Pseudo et contenu requis.' });
    }

    const [result] = await db.query(
      'INSERT INTO commentaires (billet_id, pseudo, contenu) VALUES (?, ?, ?)',
      [req.params.billetId, pseudo, contenu]
    );

    res.status(201).json({
      message: 'Commentaire envoyé, en attente de validation.',
      id: result.insertId
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Lister tous les commentaires en attente de modération (protégé)
router.get('/en-attente', auth, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*, b.titre AS billet_titre
      FROM commentaires c
      JOIN billets b ON c.billet_id = b.id
      WHERE c.statut = 'en_attente'
      ORDER BY c.date_creation ASC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Valider ou rejeter un commentaire (protégé)
router.patch('/:id/moderer', auth, async (req, res) => {
  try {
    const { statut } = req.body; // 'valide' ou 'rejete'
    if (!['valide', 'rejete'].includes(statut)) {
      return res.status(400).json({ error: "Statut invalide ('valide' ou 'rejete' attendu)." });
    }

    const [result] = await db.query(
      'UPDATE commentaires SET statut = ? WHERE id = ?',
      [statut, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Commentaire introuvable.' });
    }

    res.json({ message: `Commentaire marqué comme ${statut}.` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
