const { query } = require('../config/db');

async function createNotification({ userId, category = 'system', title, message, link = null }) {
  if (!userId) return;
  await query(
    `INSERT INTO notifications (user_id, category, title, message, link) VALUES (?, ?, ?, ?, ?)`,
    [userId, category, title, message, link]
  );
}

async function createBulkNotifications(userIds, { category = 'system', title, message, link = null }) {
  const uniqueIds = [...new Set((userIds || []).filter(Boolean))];
  if (uniqueIds.length === 0) return;

  const placeholders = uniqueIds.map(() => '(?, ?, ?, ?, ?)').join(', ');
  const values = [];
  for (const uid of uniqueIds) {
    values.push(uid, category, title, message, link);
  }
  await query(
    `INSERT INTO notifications (user_id, category, title, message, link) VALUES ${placeholders}`,
    values
  );
}

module.exports = {
  createNotification,
  createBulkNotifications,
};
