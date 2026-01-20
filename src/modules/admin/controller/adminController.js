const { sendSuccess } = require('../../../utils/response');

const healthCheck = (req, res) => {
  sendSuccess(res, { ok: true });
};

module.exports = {
  healthCheck
};