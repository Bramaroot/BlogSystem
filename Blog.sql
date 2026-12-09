-- Blog (Thème n°3) : schéma MySQL
 

CREATE DATABASE blog;

USE blog;

 -- Utilisateurs (auteurs / admin)
 CREATE TABLE utilisateurs (
 id INT NOT NULL AUTO_INCREMENT,
 identifiant VARCHAR(50) NOT NULL,
 mot_de_passe VARCHAR(255) NOT NULL, 
 role ENUM('auteur', 'admin') NOT NULL DEFAULT 'auteur',
 date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (id),
 UNIQUE KEY uq_utilisateurs_identifiant (identifiant)
);

 -- Billets (articles)
 CREATE TABLE billets (
 id INT NOT NULL AUTO_INCREMENT,
 titre VARCHAR(200) NOT NULL,
 slug VARCHAR(220) NOT NULL, 
 contenu TEXT NOT NULL,
 media_url VARCHAR(500) NULL,
 statut ENUM('brouillon', 'publie') NOT NULL DEFAULT 'brouillon',
 date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 date_modification DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 date_publication DATETIME NULL,
 auteur_id INT NOT NULL,
 PRIMARY KEY (id),
 UNIQUE KEY uq_billets_slug (slug),
 KEY idx_billets_statut_date (statut, date_publication),
 CONSTRAINT fk_billets_auteur
 FOREIGN KEY (auteur_id) REFERENCES utilisateurs (id)
 ON DELETE RESTRICT
);

 -- Commentaires (modérés)
 CREATE TABLE commentaires (
 id INT NOT NULL AUTO_INCREMENT,
 billet_id INT NOT NULL,
 pseudo VARCHAR(50) NOT NULL,
 contenu TEXT NOT NULL,
 statut ENUM('en_attente', 'valide', 'rejete') NOT NULL DEFAULT 'en_attente',
 date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY (id),
 KEY idx_commentaires_billet_statut (billet_id, statut),
 CONSTRAINT fk_commentaires_billet
 FOREIGN KEY (billet_id) REFERENCES billets (id)
 ON DELETE CASCADE
);





















-- =====================================================
-- Données de test (à adapter)
-- Générer d'abord le hash avec bcryptjs, par exemple :
-- node -e "console.log(require('bcryptjs').hashSync('MotDePasse123', 10))"
-- puis remplacer HASH_BCRYPT_ICI ci-dessous.
-- =====================================================

-- INSERT INTO utilisateurs (identifiant, mot_de_passe, role)
-- VALUES ('admin', 'HASH_BCRYPT_ICI', 'moderateur');

-- INSERT INTO billets (titre, slug, contenu, statut, date_publication, auteur_id)
-- VALUES
-- ('Bienvenue sur le blog', 'bienvenue-sur-le-blog', 'Premier billet de test.', 'publie', NOW(), 1),
-- ('Billet en préparation', 'billet-en-preparation', 'Ceci est un brouillon.', 'brouillon', NULL, 1);

-- =====================================================
-- Requêtes de référence pour l'API
-- =====================================================

-- Liste publique : billets publiés, du plus récent au plus ancien
-- SELECT id, titre, slug, contenu, media_url, date_publication
-- FROM billets
-- WHERE statut = 'publie'
-- ORDER BY date_publication DESC;

-- Un billet public par son slug
-- SELECT * FROM billets WHERE slug = ? AND statut = 'publie';

-- Commentaires visibles d'un billet
-- SELECT pseudo, contenu, date_creation
-- FROM commentaires
-- WHERE billet_id = ? AND statut = 'valide'
-- ORDER BY date_creation ASC;

-- Commentaires à modérer
-- SELECT * FROM commentaires WHERE statut = 'en_attente' ORDER BY date_creation ASC;