import Joi from 'joi';

const serviceSchema = Joi.object({
  name: Joi.string().min(2).max(150).required(),
  price: Joi.number().min(0).required(),
});

const scheduleDaySchema = Joi.object({
  weekday: Joi.number().integer().min(0).max(6).required(),
  isClosed: Joi.boolean().required(),
  openTime: Joi.string().pattern(/^\d{2}:\d{2}$/).allow(null, '').optional(),
  closeTime: Joi.string().pattern(/^\d{2}:\d{2}$/).allow(null, '').optional(),
});

const stationSchema = Joi.object({
  key: Joi.string().min(1).max(50).required(),
  label: Joi.string().min(1).max(100).required(),
  icon: Joi.string().max(50).allow(null, '').optional(),
  color: Joi.string().max(20).allow(null, '').optional(),
  position: Joi.number().integer().min(0).required(),
  enabled: Joi.boolean().required(),
  expectedMinutes: Joi.number().integer().min(1).required(),
});

const branchBaseFields = {
  branchEmail: Joi.string().email().max(255).optional().allow(''),
  branchAddress: Joi.string().max(500).optional().allow(''),
  branchCity: Joi.string().max(150).optional().allow(''),
  branchZipCode: Joi.string().max(20).optional().allow(''),
  branchPhone: Joi.string().max(30).optional().allow(''),
  managerUuid: Joi.string().uuid().optional().allow(null, ''),
  services: Joi.array().items(serviceSchema).optional(),
  schedule: Joi.array().items(scheduleDaySchema).optional(),
  stations: Joi.array().items(stationSchema).optional(),
};

export const createBranchSchema = Joi.object({
  branchName: Joi.string().min(2).max(255).required(),
  ...branchBaseFields,
});

export const updateBranchSchema = Joi.object({
  branchName: Joi.string().min(2).max(255).optional(),
  ...branchBaseFields,
});

export const setActiveSchema = Joi.object({
  isActive: Joi.boolean().required(),
});