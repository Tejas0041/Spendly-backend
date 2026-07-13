const Joi = require('joi');
const { errorResponse } = require('../utils/response');

const validate = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    
    if (error) {
      const message = error.details.map(d => d.message).join(', ');
      return errorResponse(res, message, 400);
    }
    
    next();
  };
};

const schemas = {
  googleAuth: Joi.object({
    idToken: Joi.string().required()
  }),
  
  completeProfile: Joi.object({
    name: Joi.string().required().trim().min(2),
    currency: Joi.string().required(),
    phone: Joi.string().optional().allow('')
  }),
  
  createCollection: Joi.object({
    name: Joi.string().required().trim(),
    icon: Joi.string().optional(),
    color: Joi.string().optional(),
    budgetLimit: Joi.number().min(0).optional(),
    groupId: Joi.string().optional()
  }),
  
  createExpense: Joi.object({
    collectionId: Joi.string().required(),
    amount: Joi.number().required().min(0),
    title: Joi.string().required().trim(),
    category: Joi.string().required().trim(),
    note: Joi.string().optional().allow(''),
    date: Joi.date().optional(),
    paymentMode: Joi.string().valid('Cash', 'UPI', 'Card', 'Other').optional(),
    spentBy: Joi.string().optional().allow('')
  }),
  
  createGroup: Joi.object({
    name: Joi.string().required().trim(),
    description: Joi.string().optional().allow(''),
    icon: Joi.string().optional(),
    color: Joi.string().optional()
  }),
  
  joinGroup: Joi.object({
    code: Joi.string().required().length(8)
  })
};

module.exports = { validate, schemas };
