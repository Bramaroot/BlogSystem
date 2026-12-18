const express = require('express');
const db = require('../config/db');
const auth = require('../middlewares/auth');
const {
  listCommentsForBillet,
  createCommentForBillet,
  moderateComment,
} = require('../services/commentaires.service');

const router = express.Router();

// 1. Lire les commentaires d'un billet (validés pour le public, tous si admin)
router.get('/billet/:billetId', auth.optionalAuth, async (req, res) => {
  try {
    const includeAll = req.user?.role === 'admin';
    const result = await listCommentsForBillet(req.params.billetId, { includeAll });
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    res.status(result.status).json(result.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Poster un commentaire (public : passe en 'en_attente' pour modération)
router.post('/billet/:billetId', async (req, res) => {
  try {
    const result = await createCommentForBillet(req.params.billetId, req.body);
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    res.status(result.status).json(result.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Lister tous les commentaires en attente de modération (admin uniquement)
router.get('/en-attente', auth, auth.requireAdmin, async (req, res) => {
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

async function handleModeration(req, res) {
  try {
    const result = await moderateComment(req.params.id, req.body?.statut);
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    res.status(result.status).json(result.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// 4. Valider ou rejeter un commentaire (admin uniquement)
router.put('/:id', auth, auth.requireAdmin, handleModeration);
router.patch('/:id/moderer', auth, auth.requireAdmin, handleModeration);

module.exports = router;
