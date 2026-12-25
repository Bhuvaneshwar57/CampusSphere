function parsePagination(query = {}, defaultLimit = 20, maxLimit = 100) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function buildPageMeta(total, page, limit) {
  return {
    total: Number(total || 0),
    page,
    limit,
    totalPages: Math.max(1, Math.ceil((total || 0) / limit)),
  };
}

module.exports = {
  parsePagination,
  buildPageMeta,
};
