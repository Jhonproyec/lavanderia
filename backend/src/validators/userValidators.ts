import Joi from 'joi';

const baseFields = {
  phone: Joi.string().max(30).optional().allow(''),
  dni: Joi.string().max(30).optional().allow(''),
  birthDate: Joi.date().iso().optional().allow(null),
  gender: Joi.string().valid('MALE', 'FEMALE', 'OTHER').optional(),
  address: Joi.string().max(500).optional().allow(''),
  hireDate: Joi.date().iso().optional().allow(null),
  salary: Joi.number().min(0).optional().allow(null),
  shift: Joi.string().max(100).optional().allow(''),
  emergencyContact: Joi.string().max(150).optional().allow(''),
  emergencyPhone: Joi.string().max(30).optional().allow(''),
  emergencyRelation: Joi.string().max(50).optional().allow(''),
  vehicleType: Joi.string().max(50).optional().allow(''),
  vehiclePlate: Joi.string().max(20).optional().allow(''),
  licenseNumber: Joi.string().max(50).optional().allow(''),
  licenseExpiry: Joi.date().iso().optional().allow(null),
  notes: Joi.string().max(1000).optional().allow(''),
  branchUuids: Joi.array().items(Joi.string().uuid()).optional(),
  boardStationUuids: Joi.array().items(Joi.string().uuid()).optional(),
};

export const createUserSchema = Joi.object({
  name: Joi.string().min(2).max(150).required(),
  email: Joi.string().email().max(255).required(),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .required()
    .messages({
      'string.min': 'La contraseña debe tener al menos 8 caracteres',
      'string.pattern.base': 'La contraseña debe incluir mayúscula, minúscula y número',
    }),
  type: Joi.string().valid('STAFF', 'DRIVER').required(),
  roleUuid: Joi.when('type', {
    is: 'STAFF',
    then: Joi.string().uuid().required(),
    otherwise: Joi.forbidden(),
  }),
  ...baseFields,
});

export const updateUserSchema = Joi.object({
  name: Joi.string().min(2).max(150).optional(),
  roleUuid: Joi.string().uuid().optional(),
  isActive: Joi.boolean().optional(),
  ...baseFields,
});