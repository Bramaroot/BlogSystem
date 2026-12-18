const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../config/db');
const auth = require('../middlewares/auth');

const router = express.Router();
const VALID_ROLES = ['auteur', 'admin'];

// Toutes les routes utilisateurs sont réservées aux administrateurs
router.use(auth, auth.requireAdmin);

// 1. Lister tous les utilisateurs
router.get('/', async (_req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, identifiant, role, date_creation
       FROM utilisateurs
       ORDER BY date_creation DESC, id DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Créer un utilisateur
router.post('/', async (req, res) => {
  try {
    const identifiant =
      typeof req.body?.identifiant === 'string' ? req.body.identifiant.trim() : '';
    const motDePasse =
      typeof req.body?.mot_de_passe === 'string' ? req.body.mot_de_passe : '';
    const role = typeof req.body?.role === 'string' ? req.body.role : 'auteur';

    if (!identifiant || !motDePasse) {
      return res.status(400).json({ error: 'Identifiant et mot de passe requis.' });
    }
    if (identifiant.length > 50) {
      return res.status(400).json({ error: 'Identifiant trop long (50 caractères max).' });
    }
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ error: "Rôle invalide ('auteur' ou 'admin' attendu)." });
    }

    const hash = await bcrypt.hash(motDePasse, 10);
    const [result] = await db.query(
      'INSERT INTO utilisateurs (identifiant, mot_de_passe, role) VALUES (?, ?, ?)',
      [identifiant, hash, role]
    );

    const [created] = await db.query(
      'SELECT id, identifiant, role, date_creation FROM utilisateurs WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      message: 'Utilisateur créé avec succès.',
      utilisateur: created[0],
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Cet identifiant existe déjà.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// 3. Modifier le rôle (ou le mot de passe) d'un utilisateur
async function handleUpdateUser(req, res) {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Identifiant utilisateur invalide.' });
    }

    const [rows] = await db.query(
      'SELECT id, identifiant, role, date_creation FROM utilisateurs WHERE id = ?',
      [userId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Utilisateur introuvable.' });
    }

    const current = rows[0];
    const nextRole = req.body?.role !== undefined ? req.body.role : current.role;
    const nextPassword =
      typeof req.body?.mot_de_passe === 'string' && req.body.mot_de_passe.length > 0
        ? req.body.mot_de_passe
        : null;

    if (!VALID_ROLES.includes(nextRole)) {
      return res.status(400).json({ error: "Rôle invalide ('auteur' ou 'admin' attendu)." });
    }
    if (userId === req.user.id && nextRole !== 'admin') {
      return res
        .status(400)
        .json({ error: 'Vous ne pouvez pas retirer votre propre rôle administrateur.' });
    }

    if (nextPassword) {
      const hash = await bcrypt.hash(nextPassword, 10);
      await db.query('UPDATE utilisateurs SET role = ?, mot_de_passe = ? WHERE id = ?', [
        nextRole,
        hash,
        userId,
      ]);
    } else {
      await db.query('UPDATE utilisateurs SET role = ? WHERE id = ?', [nextRole, userId]);
    }

    const [updated] = await db.query(
      'SELECT id, identifiant, role, date_creation FROM utilisateurs WHERE id = ?',
      [userId]
    );

    res.json({
      message: 'Utilisateur mis à jour avec succès.',
      utilisateur: updated[0],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

router.patch('/:id', handleUpdateUser);
router.put('/:id', handleUpdateUser);

// 4. Supprimer un utilisateur
router.delete('/:id', async (req, res) => {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Identifiant utilisateur invalide.' });
    }
    if (userId === req.user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte.' });
    }

    const [result] = await db.query('DELETE FROM utilisateurs WHERE id = ?', [userId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Utilisateur introuvable.' });
    }

    res.json({ message: 'Utilisateur supprimé avec succès.' });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        error: 'Impossible de supprimer cet utilisateur car il possède des billets.',
      });
    }
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
