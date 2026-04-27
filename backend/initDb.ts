import pool from './db.js';
import mysql from 'mysql2/promise';

export const initDatabase = async () => {
  const migrateTable = async (tableName: string) => {
    const isMySQL = (pool as any).type === 'mysql';
    const [columns]: any = isMySQL 
      ? await pool.execute(`SHOW COLUMNS FROM ${tableName}`)
      : await pool.execute(`PRAGMA table_info(${tableName})`);
    const columnNames = columns.map((c: any) => isMySQL ? c.Field : c.name);
    
    if (!columnNames.includes('image')) {
      console.log(`⚡ Migration : Ajout de la colonne "image" à la table ${tableName}`);
      await pool.execute(`ALTER TABLE ${tableName} ADD COLUMN image varchar(191) DEFAULT NULL`);
    }
    if (!columnNames.includes('images')) {
      console.log(`⚡ Migration : Ajout de la colonne "images" à la table ${tableName}`);
      await pool.execute(`ALTER TABLE ${tableName} ADD COLUMN images text DEFAULT NULL`);
    }
    if (tableName === 'users' && !columnNames.includes('ifu')) {
      console.log('⚡ Migration : Ajout de la colonne "ifu" à la table users');
      await pool.execute("ALTER TABLE users ADD COLUMN ifu varchar(50) DEFAULT NULL");
    }
    if (tableName === 'users' && !columnNames.includes('verification_status')) {
      console.log('⚡ Migration : Ajout de la colonne "verification_status" à la table users');
      const isMySQL = (pool as any).type === 'mysql';
      const statusType = isMySQL 
        ? "enum('pending','verified','rejected') NOT NULL DEFAULT 'verified'" 
        : "text CHECK(verification_status IN ('pending','verified','rejected')) NOT NULL DEFAULT 'verified'";
      await pool.execute(`ALTER TABLE users ADD COLUMN verification_status ${statusType}`);
    }
    if (tableName === 'users' && !columnNames.includes('kyc_doc')) {
      console.log('⚡ Migration : Ajout de la colonne "kyc_doc" à la table users');
      await pool.execute("ALTER TABLE users ADD COLUMN kyc_doc varchar(255) DEFAULT NULL");
    }
    if (tableName === 'users' && !columnNames.includes('kyc_doc_recto')) {
      console.log('⚡ Migration : Ajout de la colonne "kyc_doc_recto" à la table users');
      await pool.execute("ALTER TABLE users ADD COLUMN kyc_doc_recto varchar(255) DEFAULT NULL");
    }
    if (tableName === 'users' && !columnNames.includes('kyc_doc_verso')) {
      console.log('⚡ Migration : Ajout de la colonne "kyc_doc_verso" à la table users');
      await pool.execute("ALTER TABLE users ADD COLUMN kyc_doc_verso varchar(255) DEFAULT NULL");
    }
    if (tableName === 'hotels' && !columnNames.includes('stars')) {
      console.log('⚡ Migration : Ajout de la colonne "stars" à la table hotels');
      await pool.execute("ALTER TABLE hotels ADD COLUMN stars int DEFAULT 3");
    }
  };

  try {
    const isMySQL = (pool as any).type === 'mysql';
    
    if (isMySQL) {
      console.log('⏳ Configuration du serveur MySQL...');
      // Ensure database exists
      const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '3306'),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASS || '',
      });
      await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'reservehotel'}\`;`);
      await connection.end();
    }

    console.log(`⏳ Initialisation des tables (${isMySQL ? 'MySQL' : 'SQLite'})...`);

    const schemaSuffix = isMySQL ? " ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci" : "";
    const idType = isMySQL ? "bigint UNSIGNED NOT NULL AUTO_INCREMENT" : "INTEGER PRIMARY KEY AUTOINCREMENT";
    const primaryKey = isMySQL ? ", PRIMARY KEY (id)" : "";
    const uniqueKey = (name: string, col: string) => isMySQL ? `, UNIQUE KEY ${name} (${col})` : `, UNIQUE(${col})`;
    const indexKey = (name: string, col: string) => isMySQL ? `, KEY ${name} (${col})` : "";
    const enumType = (name: string, values: string[], def: string) => 
      isMySQL ? `enum(${values.map(v => `'${v}'`).join(',')}) NOT NULL DEFAULT '${def}'` 
              : `text CHECK(${name} IN (${values.map(v => `'${v}'`).join(',')})) NOT NULL DEFAULT '${def}'`;

    const createTable = async (name: string, sql: string) => {
      try {
        await pool.execute(sql);
        console.log(`✅ Table "${name}" prête`);
      } catch (err: any) {
        console.error(`❌ Erreur table "${name}":`, err.message);
      }
    };

    // Users Table
    await createTable('users', `
      CREATE TABLE IF NOT EXISTS users (
        id ${idType},
        nom varchar(191) NOT NULL,
        prenom varchar(191) NOT NULL,
        email varchar(191) NOT NULL,
        phone varchar(20) DEFAULT NULL,
        password varchar(191) NOT NULL,
        role ${enumType('role', ['admin','gerant','client'], 'client')},
        ifu varchar(50) DEFAULT NULL,
        kyc_doc varchar(255) DEFAULT NULL,
        kyc_doc_recto varchar(255) DEFAULT NULL,
        kyc_doc_verso varchar(255) DEFAULT NULL,
        verification_status ${enumType('verification_status', ['pending', 'verified', 'rejected'], 'verified')},
        email_verified_at timestamp NULL DEFAULT NULL,
        remember_token varchar(100) DEFAULT NULL,
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${uniqueKey('users_email_unique', 'email')}
      )${schemaSuffix}
    `);

    // Hotels Table
    await createTable('hotels', `
      CREATE TABLE IF NOT EXISTS hotels (
        id ${idType},
        nom varchar(191) NOT NULL,
        adresse text NOT NULL,
        latitude decimal(10,7) NOT NULL,
        longitude decimal(10,7) NOT NULL,
        image varchar(191) DEFAULT NULL,
        description text,
        stars int DEFAULT 3,
        gerant_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        images text DEFAULT NULL,
        instructions_ia text DEFAULT NULL,
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${indexKey('hotels_gerant_id_foreign', 'gerant_id')}
        ${isMySQL ? ', CONSTRAINT hotels_gerant_id_fk FOREIGN KEY (gerant_id) REFERENCES users(id) ON DELETE CASCADE' : ''}
      )${schemaSuffix}
    `);

    // Chambres Table (Rooms)
    await createTable('chambres', `
      CREATE TABLE IF NOT EXISTS chambres (
        id ${idType},
        hotel_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        numero varchar(50) NOT NULL,
        type varchar(100) NOT NULL,
        prix decimal(10,2) NOT NULL,
        capacite int NOT NULL,
        statut ${enumType('statut', ['libre','occupée','maintenance'], 'libre')},
        description text,
        image varchar(191) DEFAULT NULL,
        images text DEFAULT NULL,
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${uniqueKey('chambres_numero_unique', 'hotel_id, numero')}
        ${indexKey('chambres_hotel_id_foreign', 'hotel_id')}
        ${isMySQL ? ', CONSTRAINT chambres_hotel_id_fk FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE' : ''}
      )${schemaSuffix}
    `);

    // Reservations Table
    await createTable('reservations', `
      CREATE TABLE IF NOT EXISTS reservations (
        id ${idType},
        user_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        chambre_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        date_arrivee date NOT NULL,
        date_depart date NOT NULL,
        statut ${enumType('statut', ['en_attente','confirmee','annulee', 'refusee', 'terminee'], 'en_attente')},
        demande_speciale text,
        rejection_reason text DEFAULT NULL,
        prix_total decimal(10,2) DEFAULT NULL,
        nb_personnes int DEFAULT 1,
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${indexKey('reservations_user_id_foreign', 'user_id')}
        ${indexKey('reservations_chambre_id_foreign', 'chambre_id')}
        ${isMySQL ? ', CONSTRAINT reservations_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE' : ''}
        ${isMySQL ? ', CONSTRAINT reservations_chambre_id_fk FOREIGN KEY (chambre_id) REFERENCES chambres(id) ON DELETE CASCADE' : ''}
      )${schemaSuffix}
    `);

    // Avis Table (Reviews)
    await createTable('avis', `
      CREATE TABLE IF NOT EXISTS avis (
        id ${idType},
        user_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        chambre_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        note int NOT NULL,
        commentaire text,
        visible tinyint(1) NOT NULL DEFAULT '1',
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${indexKey('avis_user_id_foreign', 'user_id')}
        ${indexKey('avis_chambre_id_foreign', 'chambre_id')}
        ${isMySQL ? ', CONSTRAINT avis_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE' : ''}
        ${isMySQL ? ', CONSTRAINT avis_chambre_id_fk FOREIGN KEY (chambre_id) REFERENCES chambres(id) ON DELETE CASCADE' : ''}
      )${schemaSuffix}
    `);

    // Cache Table
    await createTable('cache', `
      CREATE TABLE IF NOT EXISTS cache (
        \`key\` varchar(191) NOT NULL,
        value mediumtext NOT NULL,
        expiration bigint NOT NULL,
        PRIMARY KEY (\`key\`)
        ${indexKey('cache_expiration_index', 'expiration')}
      )${schemaSuffix}
    `);

    // Cache Locks Table
    await createTable('cache_locks', `
      CREATE TABLE IF NOT EXISTS cache_locks (
        \`key\` varchar(191) NOT NULL,
        owner varchar(191) NOT NULL,
        expiration bigint NOT NULL,
        PRIMARY KEY (\`key\`)
        ${indexKey('cache_locks_expiration_index', 'expiration')}
      )${schemaSuffix}
    `);

    // Failed Jobs Table
    await createTable('failed_jobs', `
      CREATE TABLE IF NOT EXISTS failed_jobs (
        id ${idType},
        uuid varchar(191) NOT NULL,
        connection text NOT NULL,
        queue text NOT NULL,
        payload longtext NOT NULL,
        exception longtext NOT NULL,
        failed_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
        ${primaryKey}
        ${uniqueKey('failed_jobs_uuid_unique', 'uuid')}
      )${schemaSuffix}
    `);

    // Jobs Table
    await createTable('jobs', `
      CREATE TABLE IF NOT EXISTS jobs (
        id ${idType},
        queue varchar(191) NOT NULL,
        payload longtext NOT NULL,
        attempts tinyint ${isMySQL ? 'UNSIGNED' : ''} NOT NULL,
        reserved_at int ${isMySQL ? 'UNSIGNED' : ''} DEFAULT NULL,
        available_at int ${isMySQL ? 'UNSIGNED' : ''} NOT NULL,
        created_at int ${isMySQL ? 'UNSIGNED' : ''} NOT NULL
        ${primaryKey}
        ${indexKey('jobs_queue_index', 'queue')}
      )${schemaSuffix}
    `);

    // Job Batches Table
    await createTable('job_batches', `
      CREATE TABLE IF NOT EXISTS job_batches (
        id varchar(191) NOT NULL,
        name varchar(191) NOT NULL,
        total_jobs int NOT NULL,
        pending_jobs int NOT NULL,
        failed_jobs int NOT NULL,
        failed_job_ids longtext NOT NULL,
        options mediumtext,
        cancelled_at int DEFAULT NULL,
        created_at int NOT NULL,
        finished_at int DEFAULT NULL,
        PRIMARY KEY (id)
      )${schemaSuffix}
    `);

    // Messages Table
    await createTable('messages', `
      CREATE TABLE IF NOT EXISTS messages (
        id ${idType},
        sender_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        receiver_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        hotel_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        content text NOT NULL,
        is_read tinyint(1) NOT NULL DEFAULT '0',
        created_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${indexKey('messages_sender_id_foreign', 'sender_id')}
        ${indexKey('messages_receiver_id_foreign', 'receiver_id')}
        ${indexKey('messages_hotel_id_foreign', 'hotel_id')}
        ${isMySQL ? ', CONSTRAINT messages_sender_id_fk FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE' : ''}
        ${isMySQL ? ', CONSTRAINT messages_receiver_id_fk FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE' : ''}
        ${isMySQL ? ', CONSTRAINT messages_hotel_id_fk FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE' : ''}
      )${schemaSuffix}
    `);

    // Migrations Table
    await createTable('migrations', `
      CREATE TABLE IF NOT EXISTS migrations (
        id INTEGER PRIMARY KEY ${isMySQL ? 'AUTO_INCREMENT' : 'AUTOINCREMENT'},
        migration varchar(191) NOT NULL,
        batch int NOT NULL
      )${schemaSuffix}
    `);

    // Options Table
    await createTable('options', `
      CREATE TABLE IF NOT EXISTS options (
        id ${idType},
        nom varchar(255) NOT NULL,
        prix decimal(10,2) NOT NULL,
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL
        ${primaryKey}
      )${schemaSuffix}
    `);

    // Paiements Table
    await createTable('paiements', `
      CREATE TABLE IF NOT EXISTS paiements (
        id ${idType},
        reservation_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        montant decimal(10,2) NOT NULL,
        methode ${enumType('methode', ['cash','mobile_money','carte'], 'cash')},
        statut ${enumType('statut', ['en_attente','paye','echoue','rembourse'], 'en_attente')},
        transaction_id varchar(191) DEFAULT NULL,
        provider varchar(50) DEFAULT 'fedapay',
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${indexKey('paiements_reservation_id_foreign', 'reservation_id')}
        ${indexKey('paiements_transaction_id_index', 'transaction_id')}
      )${schemaSuffix}
    `);

    // Password Reset Tokens Table
    await createTable('password_reset_tokens', `
      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        email varchar(191) NOT NULL,
        token varchar(191) NOT NULL,
        created_at timestamp NULL DEFAULT NULL,
        PRIMARY KEY (email)
      )${schemaSuffix}
    `);

    // Reservation Option Table
    await createTable('reservation_option', `
      CREATE TABLE IF NOT EXISTS reservation_option (
        reservation_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        option_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        quantite int NOT NULL DEFAULT '1',
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL,
        PRIMARY KEY (reservation_id, option_id)
        ${indexKey('reservation_option_option_id_foreign', 'option_id')}
      )${schemaSuffix}
    `);

    // Notifications Table
    await createTable('notifications', `
      CREATE TABLE IF NOT EXISTS notifications (
        id ${idType},
        user_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        title varchar(191) NOT NULL,
        message text NOT NULL,
        type ${enumType('type', ['info', 'success', 'warning', 'error'], 'info')},
        is_read tinyint(1) NOT NULL DEFAULT '0',
        created_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${indexKey('notifications_user_id_foreign', 'user_id')}
        ${isMySQL ? ', CONSTRAINT notifications_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE' : ''}
      )${schemaSuffix}
    `);

    // Favoris Table
    await createTable('favoris', `
      CREATE TABLE IF NOT EXISTS favoris (
        id ${idType},
        user_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        hotel_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        created_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${indexKey('favoris_user_id_foreign', 'user_id')}
        ${indexKey('favoris_hotel_id_foreign', 'hotel_id')}
        ${isMySQL ? ', CONSTRAINT favoris_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE' : ''}
        ${isMySQL ? ', CONSTRAINT favoris_hotel_id_fk FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE' : ''}
      )${schemaSuffix}
    `);

    // Migrations Sync
    const migratePaiements = async () => {
      const isMySQL = (pool as any).type === 'mysql';
      const [columns]: any = isMySQL 
        ? await pool.execute('SHOW COLUMNS FROM paiements')
        : await pool.execute('PRAGMA table_info(paiements)');
      const columnNames = columns.map((c: any) => isMySQL ? c.Field : c.name);
      
      if (!columnNames.includes('transaction_id')) {
        console.log('⚡ Migration : Ajout de la colonne "transaction_id" à la table paiements');
        await pool.execute('ALTER TABLE paiements ADD COLUMN transaction_id varchar(191) DEFAULT NULL');
      }
      if (!columnNames.includes('provider')) {
        console.log('⚡ Migration : Ajout de la colonne "provider" à la table paiements');
        await pool.execute("ALTER TABLE paiements ADD COLUMN provider varchar(50) DEFAULT 'fedapay'");
      }
    };
    await migratePaiements();

    await migrateTable('users');
    await migrateTable('hotels');
    await migrateTable('chambres');

    // Yield Management: Tarifs Spéciaux
    await createTable('tarifs_speciaux', `
      CREATE TABLE IF NOT EXISTS tarifs_speciaux (
        id ${idType},
        chambre_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        date_debut date NOT NULL,
        date_fin date NOT NULL,
        prix_nuit decimal(10,2) NOT NULL,
        priorite int DEFAULT 1,
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${isMySQL ? ', CONSTRAINT tarifs_speciaux_chambre_id_fk FOREIGN KEY (chambre_id) REFERENCES chambres(id) ON DELETE CASCADE' : ', FOREIGN KEY (chambre_id) REFERENCES chambres(id) ON DELETE CASCADE'}
      )${schemaSuffix}
    `);

    // Feedback & Reputation Review
    await createTable('reviews', `
      CREATE TABLE IF NOT EXISTS reviews (
        id ${idType},
        reservation_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        user_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        hotel_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} NOT NULL,
        rating int NOT NULL,
        comment text,
        reponse_gerant text,
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${indexKey('reviews_reservation_id_foreign', 'reservation_id')}
        ${indexKey('reviews_user_id_foreign', 'user_id')}
        ${indexKey('reviews_hotel_id_foreign', 'hotel_id')}
        ${isMySQL ? ', CONSTRAINT reviews_reservation_id_fk FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE' : ', FOREIGN KEY (reservation_id) REFERENCES reservations(id) ON DELETE CASCADE'}
        ${isMySQL ? ', CONSTRAINT reviews_user_id_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE' : ', FOREIGN KEY (user_id) REFERENCES users(id)'}
        ${isMySQL ? ', CONSTRAINT reviews_hotel_id_fk FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE' : ', FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE'}
      )${schemaSuffix}
    `);

    // Sessions Table
    await createTable('sessions', `
      CREATE TABLE IF NOT EXISTS sessions (
        id varchar(191) NOT NULL,
        user_id ${isMySQL ? 'bigint UNSIGNED' : 'INTEGER'} DEFAULT NULL,
        ip_address varchar(45) DEFAULT NULL,
        user_agent text,
        payload longtext NOT NULL,
        last_activity int NOT NULL,
        PRIMARY KEY (id)
        ${indexKey('sessions_user_id_index', 'user_id')}
        ${indexKey('sessions_last_activity_index', 'last_activity')}
      )${schemaSuffix}
    `);

    // Settings Table
    await createTable('settings', `
      CREATE TABLE IF NOT EXISTS settings (
        id ${idType},
        \`key\` varchar(191) NOT NULL,
        value text NOT NULL,
        description text,
        created_at timestamp NULL DEFAULT NULL,
        updated_at timestamp NULL DEFAULT NULL
        ${primaryKey}
        ${uniqueKey('settings_key_unique', '`key`')}
      )${schemaSuffix}
    `);

    // --- SEED DATA ---
    const [[userCount]]: any = await pool.execute('SELECT COUNT(*) as count FROM users');
    if (userCount.count === 0) {
      console.log('🌱 Ajout des données de test...');
      
      // Default settings
      await pool.execute(
        "INSERT INTO settings (\`key\`, value, description) VALUES (?, ?, ?)",
        ["commission_rate", "0.15", "Taux de commission plateforme (0.15 = 15%)"]
      );
      await pool.execute(
        "INSERT INTO settings (\`key\`, value, description) VALUES (?, ?, ?)",
        ["platform_name", "GuestHouse", "Nom officiel de la plateforme"]
      );
      await pool.execute(
        "INSERT INTO settings (\`key\`, value, description) VALUES (?, ?, ?)",
        ["contact_email", "contact@guesthouse.bj", "Email de support"]
      );
      
      // Admin
      await pool.execute(
        "INSERT INTO users (nom, prenom, email, password, role) VALUES (?, ?, ?, ?, ?)",
        ["DOSSOU", "Bradley", "admin01@gmail.com", "$2b$10$Go/mMpmjlOMI96/IXzK9PegZmh.KfYXXSZVVwPpyStVY0rRymYyv2", "admin"]
      );

      // Gérant
      await pool.execute(
        "INSERT INTO users (nom, prenom, email, password, role) VALUES (?, ?, ?, ?, ?)",
        ["Dossou", "Elie", "gerant@hotease.com", "$2a$10$X8pYI4N1D.E6f7I1qX8pYe.X1D.E6f7I1qX8pYe", "gerant"]
      );

      // Hôtels
      await pool.execute(
        "INSERT INTO hotels (nom, adresse, latitude, longitude, description, stars, gerant_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
        ["Hotel Azalaï", "Plage de Cotonou, Bénin", 6.347, 2.433, "Un hôtel de luxe face à l'océan Atlantique.", 5, 2]
      );
      await pool.execute(
        "INSERT INTO hotels (nom, adresse, latitude, longitude, description, stars, gerant_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
        ["Novotel Orisha", "Route de l'Aéroport, Cotonou", 6.355, 2.422, "Confort moderne et service impeccable.", 4, 2]
      );

      // Chambres
      await pool.execute(
        "INSERT INTO chambres (hotel_id, numero, type, prix, capacite, description) VALUES (?, ?, ?, ?, ?, ?)",
        [1, "101", "Suite Royale", 120000, 2, "Lit King Size, vue mer, jacuzzi privé."]
      );
      await pool.execute(
        "INSERT INTO chambres (hotel_id, numero, type, prix, capacite, description) VALUES (?, ?, ?, ?, ?, ?)",
        [1, "102", "Chambre Deluxe", 75000, 2, "Confortable avec balcon et Wi-Fi haut débit."]
      );
      await pool.execute(
        "INSERT INTO chambres (hotel_id, numero, type, prix, capacite, description) VALUES (?, ?, ?, ?, ?, ?)",
        [2, "N201", "Chambre Business", 85000, 1, "Idéal pour les voyages d'affaires à Cotonou."]
      );
    }
    console.log(`✅ Base de données ${isMySQL ? 'MySQL' : 'SQLite'} initialisée avec succès`);
  } catch (err) {
    console.error('❌ Erreur lors de l\'initialisation de la base de données:', err);
  }
};
