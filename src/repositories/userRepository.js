function userRepository(db) {
  function findByPhone(phone) {
    const row = db
      .prepare(
        "SELECT id, phone, password_hash, role FROM users WHERE phone = ?",
      )
      .get(phone);
    if (!row) return null;
    return {
      id: row.id,
      phone: row.phone,
      passwordHash: row.password_hash,
      role: row.role,
    };
  }

  function insert({ phone, passwordHash, role }) {
    db.prepare(
      "INSERT INTO users (phone, password_hash, role) VALUES (?, ?, ?)",
    ).run(phone, passwordHash, role);
    return findByPhone(phone);
  }

  return { findByPhone, insert };
}

module.exports = { userRepository };
