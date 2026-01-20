const { sendSuccess } = require('../../../utils/response');

const createOrder = (req, res) => {
  sendSuccess(res, { msg: 'create-order placeholder' });
};

const verifyPayment = (req, res) => {
  sendSuccess(res, { msg: 'verify placeholder' });
};

module.exports = {
  createOrder,
  verifyPayment
};