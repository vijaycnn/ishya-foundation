const moment = require('moment');

let JoinUsUserDataProvider = {

  /**
   * Saves a Join Us submission unless one already exists for the same
   * userType + email + donationPurpose (donationPurpose is set for donors only), so one email can be
   * e.g. a volunteer and a teacher, or a donor for school and for healthcare.
   * Requests for the same combination run one after another (Postgres advisory lock), so parallel
   * double submits cannot both pass the check; the DB unique index is the last line of defence.
   *
   * @returns {Promise<{ created: boolean, record: object }>}
   *   created = false: record is the earlier submission for the same combination
   */
  createUnlessDuplicate: async (data) => {
    const donationPurpose = data.donationPurpose || null;

    return conn.sequelize.transaction(async (transaction) => {
      await conn.sequelize.query('SELECT pg_advisory_xact_lock(hashtext(:lockKey))', {
        replacements: { lockKey: `joinus:${data.userType}:${data.email}:${donationPurpose || ''}` },
        transaction: transaction,
      });

      const existing = await conn.JoinUsUsers.findOne({
        where: { userType: data.userType, email: data.email, donationPurpose: donationPurpose },
        order: [['id', 'DESC']],
        transaction: transaction,
      });
      if (existing) {
        return { created: false, record: existing };
      }

      const record = await conn.JoinUsUsers.create(data, { transaction: transaction });
      return { created: true, record: record };
    });
  },

  getById: async (id) => {
    return conn.JoinUsUsers.findOne({ where: { id: id } });
  },

  changeStatus: async (id, status, updatedBy) => {
    const [affectedRows] = await conn.JoinUsUsers.update(
      { status: status, updatedBy: updatedBy || null, updatedAt: new Date() },
      { where: { id: id } }
    );
    return affectedRows;
  },

  getJoinUsUserListByFilter: async (req, userTypes) => {
    const offset = parseInt(req.query.offset, 10) || 0;
    const limit = parseInt(req.query.perPage, 10);
    const filterKeyword = req.query.filterKeyword ? String(req.query.filterKeyword).trim() : '';
    const userType = req.query.userType ? String(req.query.userType).trim() : '';
    const status = (req.query.status !== undefined && req.query.status !== '') ? String(req.query.status) : '';
    let startDate = req.query.startDate ? String(req.query.startDate).trim() : '';
    let endDate = req.query.endDate ? String(req.query.endDate).trim() : '';

    let whereCondition = {};

    if (filterKeyword !== '') {
      const like = { [Op.iLike]: '%' + filterKeyword + '%' };
      whereCondition[Op.or] = [
        { fullName: like },
        { email: like },
        { phoneNumber: like },
        { organizationName: like },
      ];
    }
    if (userTypes.indexOf(userType) !== -1) {
      whereCondition.userType = userType;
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
    const result = await conn.JoinUsUsers.findAndCountAll(query);
    return { totalRecord: result.count, list: result.rows };
  },
};

module.exports = JoinUsUserDataProvider;
