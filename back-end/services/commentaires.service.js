const db = require('../config/db');

async function resolveBilletId(idOrSlug) {
  const isNumericId = /^\d+$/.test(String(idOrSlug));
  const sql = isNumericId
    ? 'SELECT id FROM billets WHERE id = ?'
    : 'SELECT id FROM billets WHERE slug = ?';
  const [rows] = await db.query(sql, [idOrSlug]);
  return rows.length > 0 ? rows[0].id : null;
}

async function listCommentsForBillet(idOrSlug, { includeAll = false } = {}) {
  const billetId = await resolveBilletId(idOrSlug);
  if (!billetId) {
    return { status: 404, error: 'Billet introuvable.' };
  }

  const sql = includeAll
    ? `SELECT id, billet_id, pseudo, contenu, statut, date_creation
       FROM commentaires
       WHERE billet_id = ?
       ORDER BY date_creation ASC`
    : `SELECT id, billet_id, pseudo, contenu, date_creation
       FROM commentaires
       WHERE billet_id = ? AND statut = 'valide'
       ORDER BY date_creation ASC`;

  const [rows] = await db.query(sql, [billetId]);
  return { status: 200, data: rows };
}

async function createCommentForBillet(idOrSlug, body = {}) {
  const pseudo = typeof body.pseudo === 'string' ? body.pseudo.trim() : '';
  const contenu = typeof body.contenu === 'string' ? body.contenu.trim() : '';
  if (!pseudo || !contenu) {
    return { status: 400, error: 'Pseudo et contenu requis.' };
  }

  const billetId = await resolveBilletId(idOrSlug);
  if (!billetId) {
    return { status: 404, error: 'Billet introuvable.' };
  }

  const [result] = await db.query(
    'INSERT INTO commentaires (billet_id, pseudo, contenu) VALUES (?, ?, ?)',
    [billetId, pseudo, contenu]
  );

  return {
    status: 201,
    data: {
      message: 'Commentaire envoyé, en attente de validation.',
      id: result.insertId,
      statut: 'en_attente',
    },
  };
}

async function moderateComment(commentId, statut) {
  if (!['valide', 'rejete'].includes(statut)) {
    return { status: 400, error: "Statut invalide ('valide' ou 'rejete' attendu)." };
  }

  const [result] = await db.query(
    'UPDATE commentaires SET statut = ? WHERE id = ?',
    [statut, commentId]
  );

  if (result.affectedRows === 0) {
    return { status: 404, error: 'Commentaire introuvable.' };
  }

  return { status: 200, data: { message: `Commentaire marqué comme ${statut}.` } };
}

module.exports = {
  resolveBilletId,
  listCommentsForBillet,
  createCommentForBillet,
  moderateComment,
};
