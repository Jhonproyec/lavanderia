import Joi from 'joi';

const serviceSchema = Joi.object({
  name: Joi.string().min(2).max(150).required(),
  price: Joi.number().min(0).required(),
});

const scheduleDaySchema = Joi.object({
  weekday: Joi.number().integer().min(0).max(6).required(),
  isClosed: Joi.boolean().required(),
  openTime: Joi.string().pattern(/^\d{2}:\d{2}$/).allow(null).optional(),
  closeTime: Joi.string().pattern(/^\d{2}:\d{2}$/).allow(null).optional(),
});

export const completeOnboardingSchema = Joi.object({
  services: Joi.array().items(serviceSchema).min(1).required().messages({
    'array.min': 'Agrega al menos un servicio',
  }),
  schedule: Joi.array().items(scheduleDaySchema).length(7).required().messages({
    'array.length': 'El horario debe incluir los 7 días de la semana',
  }),
});