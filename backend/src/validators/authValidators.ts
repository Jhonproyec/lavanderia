import Joi from "joi";

export const registerCompanySchema = Joi.object({
    companyName: Joi.string().min(2).max(255).required(),
    companyPhoe: Joi.string().max(30).optional().allow(''),
    companyEmail: Joi.string().email().max(255).optional().allow(''),
    companyAddress: Joi.string().max(500).optional().allow(''),

    branchName: Joi.string().min(2).max(255).required(),
    branchAddress: Joi.string().max(500).optional().allow(''),
    branchPhone: Joi.string().max(30).optional().allow(''),

    ownerName: Joi.string().min(2).max(150).required(),
    ownerEmail: Joi.string().email().max(255).required(),
    ownerPassword: Joi.string().min(8).pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
                    .required().messages({ 
                        'string.min': 'La contraseña debe tener al menos 8 caracteres',
                        'string.patter.base': 'La contraseña debe incluir mayúscula, minúscula y número'
                    }),
    ownerPhone: Joi.string().max(30).optional().allow(),
});