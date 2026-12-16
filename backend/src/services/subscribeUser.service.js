const moment = require('moment');

let SubscribeUserDataProvider = {

  // email is expected already trimmed + lower-cased (done by validation)
  findByEmail: async (email) => {
    return conn.SubscribeUsers.findOne({ where: { email: email } });
  },

  createSubscribeUser: async (body) => {
    return conn.SubscribeUsers.create(body);
  },

  getById: async (id) => {
    return conn.SubscribeUsers.findOne({ where: { id: id } });
  },

  changeStatus: async (id, status, updatedBy) => {
    const [affectedRows] = await conn.SubscribeUsers.update(
      { status: status, updatedBy: updatedBy || null, updatedAt: new Date() },
      { where: { id: id } }
    );
    return affectedRows;
  },

  getSubscribeUserListByFilter: async (req) => {
    const offset = parseInt(req.query.offset, 10) || 0;
    const limit = parseInt(req.query.perPage, 10);
    const filterKeyword = req.query.filterKeyword ? String(req.query.filterKeyword).trim() : '';
    const status = (req.query.status !== undefined && req.query.status !== '') ? String(req.query.status) : '';
    let startDate = req.query.startDate ? String(req.query.startDate).trim() : '';
    let endDate = req.query.endDate ? String(req.query.endDate).trim() : '';

    let whereCondition = {};

    if (filterKeyword !== '') {
      whereCondition.email = { [Op.iLike]: '%' + filterKeyword + '%' };
    }
    if (status === '0' || status === '1') {
      whereCondition.status = parseInt(status, 10);
    }
    if (startDate !== '' && endDate !== '') {
      startDate = `${moment(startDate).format('YYYY-MM-DD')} 00:00:00`;
      endDate = `${moment(endDate).format('YYYY-MM-DD')} 23:59:59`;
      whereCondition.createdAt = { [Op.between]: [startDate, endDate] };
    }

    const query = {
      where: whereCondition,
      order: [['id', 'DESC']],
    };
    if (!isNaN(limit) && limit > 0) {
      query.limit = limit;
      query.offset = offset;
    }
    const result = await conn.SubscribeUsers.findAndCountAll(query);
    return { totalRecord: result.count, list: result.rows };
  },
};

module.exports = SubscribeUserDataProvider;
