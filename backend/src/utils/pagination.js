// Pagination for admin list APIs.
// Reads ?offset=&perPage= (sent by the admin list pages) and returns Sequelize { limit, offset }.
// No perPage, or perPage = 0, returns {} (all records), so website calls, dropdowns and
// exports that do not page keep working as before.
const MAX_PER_PAGE = 100;

const getPagination = (query = {}) => {
  const perPage = parseInt(query.perPage, 10);
  if (isNaN(perPage) || perPage <= 0) {
    return {};
  }
  const offset = parseInt(query.offset, 10);
  return {
    limit: Math.min(perPage, MAX_PER_PAGE),
    offset: isNaN(offset) || offset < 0 ? 0 : offset,
  };
};

module.exports = { getPagination };
