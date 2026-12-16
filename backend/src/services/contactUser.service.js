const moment = require('moment');

let ContactUserDataProvider = {

  createContactUser: async (body) => {
    return conn.ContactUsers.create(body);
  },

  getById: async (id) => {
    return conn.ContactUsers.findOne({ where: { id: id } });
  },

  changeStatus: async (id, status, updatedBy) => {
    const [affectedRows] = await conn.ContactUsers.update(
      { status: status, updatedBy: updatedBy || null, updatedAt: new Date() },
      { where: { id: id } }
    );
    return affectedRows;
  },

  getContactUserListByFilter: async (req) => {
    const offset = parseInt(req.query.offset, 10) || 0;
    const limit = parseInt(req.query.perPage, 10);
    const filterKeyword = req.query.filterKeyword ? String(req.query.filterKeyword).trim() : '';
    const status = (req.query.status !== undefined && req.query.status !== '') ? String(req.query.status) : '';
    let startDate = req.query.startDate ? String(req.query.startDate).trim() : '';
    let endDate = req.query.endDate ? String(req.query.endDate).trim() : '';

    let whereCondition = {};

    if (filterKeyword !== '') {
      const like = { [Op.iLike]: '%' + filterKeyword + '%' };
      whereCondition[Op.or] = [
        { firstName: like },
        { lastName: like },
        { email: like },
        { phoneNumber: like },
      ];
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
    // perPage = 0 returns all records (used for export), same as other list APIs
    if (!isNaN(limit) && limit > 0) {
      query.limit = limit;
      query.offset = offset;
    }
    const result = await conn.ContactUsers.findAndCountAll(query);
    return { totalRecord: result.count, list: result.rows };
  },
};

module.exports = ContactUserDataProvider;
