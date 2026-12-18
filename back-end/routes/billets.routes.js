const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const db = require('../config/db');
const auth = require('../middlewares/auth');
const {
  listCommentsForBillet,
  createCommentForBillet,
} = require('../services/commentaires.service');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'uploads');
const allowedImageTypes = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(uploadDir, { recursive: true });
      cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
      const ext = allowedImageTypes.get(file.mimetype) || path.extname(file.originalname).toLowerCase() || '.jpg';
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
      cb(null, `billet-${unique}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (allowedImageTypes.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format d’image non supporté (JPG, PNG, WEBP ou GIF uniquement).'));
    }
  },
});

function normalizeMediaUrl(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

// 0. Upload d'une image de billet (protégé : auteur ou admin)
router.post('/upload', auth, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Téléversement impossible.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier image reçu.' });
    }
    const relativePath = `/uploads/${req.file.filename}`;
    const url = `${req.protocol}://${req.get('host')}${relativePath}`;
    res.status(201).json({ url, path: relativePath });
  });
});

// 1. Liste publique : uniquement les billets publiés
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT b.id, b.titre, b.slug, b.contenu, b.media_url, b.statut,
             b.date_creation, b.date_publication, b.auteur_id,
             u.identifiant AS auteur
      FROM billets b
      JOIN utilisateurs u ON b.auteur_id = u.id
      WHERE b.statut = 'publie'
      ORDER BY COALESCE(b.date_publication, b.date_creation) DESC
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
      `SELECT b.*, u.identifiant AS auteur
       FROM billets b
       JOIN utilisateurs u ON b.auteur_id = u.id
       WHERE b.auteur_id = ?
       ORDER BY b.date_creation DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Commentaires d'un billet (attendu par le front : /api/billets/:id/commentaires)
router.get('/:idOrSlug/commentaires', auth.optionalAuth, async (req, res) => {
  try {
    const includeAll = req.user?.role === 'admin';
    const result = await listCommentsForBillet(req.params.idOrSlug, { includeAll });
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    res.status(result.status).json(result.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/:idOrSlug/commentaires', async (req, res) => {
  try {
    const result = await createCommentForBillet(req.params.idOrSlug, req.body);
    if (result.error) {
      return res.status(result.status).json({ error: result.error });
    }
    res.status(result.status).json(result.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Lire un billet par son id ou son slug (brouillon autorisé pour son auteur ou admin)
router.get('/:idOrSlug', auth.optionalAuth, async (req, res) => {
  try {
    const isNumericId = /^\d+$/.test(req.params.idOrSlug);
    const whereClause = isNumericId ? 'b.id = ?' : 'b.slug = ?';
    const [rows] = await db.query(
      `SELECT b.*, u.identifiant AS auteur
       FROM billets b
       JOIN utilisateurs u ON b.auteur_id = u.id
       WHERE ${whereClause}`,
      [req.params.idOrSlug]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Billet introuvable ou non publié.' });
    }

    const billet = rows[0];
    const canViewDraft =
      req.user && (req.user.role === 'admin' || req.user.id === billet.auteur_id);

    if (billet.statut !== 'publie' && !canViewDraft) {
      return res.status(404).json({ error: 'Billet introuvable ou non publié.' });
    }

    res.json(billet);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Créer un billet (protégé : auteur ou admin)
router.post('/', auth, async (req, res) => {
  try {
    const { titre, contenu, media_url, statut = 'publie' } = req.body;
    if (!titre || !contenu) {
      return res.status(400).json({ error: 'Titre et contenu requis.' });
    }

    const cleanMediaUrl = normalizeMediaUrl(media_url);

    const slug = titre
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') + '-' + Date.now();

    const date_publication = statut === 'publie' ? new Date() : null;

    const [result] = await db.query(
      `INSERT INTO billets (titre, slug, contenu, media_url, statut, date_publication, auteur_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [titre, slug, contenu, cleanMediaUrl, statut, date_publication, req.user.id]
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

// 6. Modifier un billet (protégé : auteur du billet ou admin)
router.put('/:id', auth, async (req, res) => {
  try {
    const { titre, contenu, media_url, statut } = req.body;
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
    const nouvelleMediaUrl =
      media_url !== undefined ? normalizeMediaUrl(media_url) : billet.media_url;

    await db.query(
      `UPDATE billets
       SET titre = ?, contenu = ?, media_url = ?, statut = ?, date_publication = ?, date_modification = NOW()
       WHERE id = ?`,
      [titre || billet.titre, contenu || billet.contenu, nouvelleMediaUrl, nouveauStatut, date_publication, req.params.id]
    );

    res.json({ message: 'Billet mis à jour avec succès', id: billet.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Supprimer un billet (protégé : auteur du billet ou admin)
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
