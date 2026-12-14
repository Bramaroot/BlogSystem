const express = require('express');
const db = require('../config/db');
const auth = require('../middlewares/auth');

const router = express.Router();

// 1. Liste publique : uniquement les billets publiés
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT b.id, b.titre, b.slug, b.contenu, b.media_url, b.date_publication,
             u.identifiant AS auteur
      FROM billets b
      JOIN utilisateurs u ON b.auteur_id = u.id
      WHERE b.statut = 'publie'
      ORDER BY b.date_publication DESC
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Mes billets (auteur/admin connecté : inclut les brouillons)
router.get('/mes-billets', auth, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM billets WHERE auteur_id = ? ORDER BY date_creation DESC',
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Lire un billet public par son slug
router.get('/:slug', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT b.*, u.identifiant AS auteur
      FROM billets b
      JOIN utilisateurs u ON b.auteur_id = u.id
      WHERE b.slug = ? AND b.statut = 'publie'
    `, [req.params.slug]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Billet introuvable ou non publié.' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Créer un billet (protégé : auteur ou admin)
router.post('/', auth, async (req, res) => {
  try {
    const { titre, contenu, media_url = null, statut = 'publie' } = req.body;
    if (!titre || !contenu) {
      return res.status(400).json({ error: 'Titre et contenu requis.' });
    }

    const slug = titre
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') + '-' + Date.now();

    const date_publication = statut === 'publie' ? new Date() : null;

    const [result] = await db.query(
      `INSERT INTO billets (titre, slug, contenu, media_url, statut, date_publication, auteur_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [titre, slug, contenu, media_url, statut, date_publication, req.user.id]
    );

    res.status(201).json({
      message: 'Billet créé avec succès',
      id: result.insertId,
      slug,
      statut
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Modifier un billet (protégé : auteur du billet ou admin)
router.put('/:id', auth, async (req, res) => {
  try {
    const { titre, contenu, media_url = null, statut } = req.body;
    const [rows] = await db.query('SELECT * FROM billets WHERE id = ?', [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Billet introuvable.' });
    }

    const billet = rows[0];
    if (billet.auteur_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès interdit.' });
    }

    const nouveauStatut = statut || billet.statut;
    const date_publication =
      nouveauStatut === 'publie' && !billet.date_publication ? new Date() : billet.date_publication;

    await db.query(
      `UPDATE billets
       SET titre = ?, contenu = ?, media_url = ?, statut = ?, date_publication = ?, date_modification = NOW()
       WHERE id = ?`,
      [titre || billet.titre, contenu || billet.contenu, media_url, nouveauStatut, date_publication, req.params.id]
    );

    res.json({ message: 'Billet mis à jour avec succès' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Supprimer un billet (protégé : auteur du billet ou admin)
router.delete('/:id', auth, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT auteur_id FROM billets WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Billet introuvable.' });
    }

    if (rows[0].auteur_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès interdit.' });
    }

    await db.query('DELETE FROM billets WHERE id = ?', [req.params.id]);
    res.json({ message: 'Billet supprimé avec succès' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
