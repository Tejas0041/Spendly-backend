const { customAlphabet } = require('nanoid');
const Group = require('../models/Group');

const nanoid = customAlphabet('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 8);

const generateUniqueGroupCode = async () => {
  let code;
  let exists = true;
  
  while (exists) {
    code = nanoid();
    const existingGroup = await Group.findOne({ code });
    exists = !!existingGroup;
  }
  
  return code;
};

module.exports = { generateUniqueGroupCode };
