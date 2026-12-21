import { body } from 'express-validator';

export const registerValidator = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Please enter your full name.'),
  body('email').isEmail().withMessage('Please enter a valid email address.'),
  body('phone').optional().trim().isLength({ max: 20 }).withMessage('Phone number is too long.'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.'),
];

export const loginValidator = [
  body('email').isEmail().withMessage('Please enter a valid email address.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

export const productSubmissionValidator = [
  body('name').trim().isLength({ min: 3, max: 180 }).withMessage('Product name must be 3–180 characters.'),
  body('sku').optional({ values: 'falsy' }).trim().isLength({ min: 2, max: 40 }).withMessage('SKU must be 2–40 characters when provided.'),
  body('description').trim().isLength({ min: 15 }).withMessage('Please enter a detailed saree description (at least 15 characters).'),
  body('category').notEmpty().withMessage('Please select a saree category.'),
  body('originalPrice').isFloat({ min: 100 }).withMessage('Original price must be at least ₹100.'),
  body('sellingPrice').isFloat({ min: 100 }).withMessage('Selling price must be at least ₹100.'),
  body('fabric').trim().notEmpty().withMessage('Fabric information is required.'),
  body('color').trim().notEmpty().withMessage('Color is required.'),
  body('occasion').trim().notEmpty().withMessage('Occasion is required.'),
];

export const orderCheckoutValidator = [
  body('shippingAddress.fullName').trim().notEmpty().withMessage('Recipient full name is required.'),
  body('shippingAddress.phone')
    .trim()
    .isLength({ min: 8, max: 16 })
    .withMessage('Please enter a valid contact phone number.'),
  body('shippingAddress.line1').trim().notEmpty().withMessage('Street address is required.'),
  body('shippingAddress.city').trim().notEmpty().withMessage('City is required.'),
  body('shippingAddress.state').trim().notEmpty().withMessage('State is required.'),
  body('shippingAddress.postalCode')
    .trim()
    .matches(/^[0-9]{6}$/)
    .withMessage('Please enter a valid 6-digit Indian PIN code.'),
];

export const addressValidator = [
  body('fullName').trim().notEmpty().withMessage('Full name is required.'),
  body('phone').trim().isLength({ min: 8, max: 16 }).withMessage('Valid phone number is required.'),
  body('line1').trim().notEmpty().withMessage('Address line 1 is required.'),
  body('city').trim().notEmpty().withMessage('City is required.'),
  body('state').trim().notEmpty().withMessage('State is required.'),
  body('postalCode')
    .trim()
    .matches(/^[0-9]{6}$/)
    .withMessage('Please enter a valid 6-digit PIN code.'),
];

export const reviewValidator = [
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
  body('comment').trim().isLength({ min: 5, max: 1500 }).withMessage('Please write at least 5 characters for your review.'),
];

export const contactValidator = [
  body('name').trim().isLength({ min: 2 }).withMessage('Name is required.'),
  body('email').isEmail().withMessage('Valid email is required.'),
  body('subject').trim().isLength({ min: 3 }).withMessage('Subject is required.'),
  body('message').trim().isLength({ min: 10 }).withMessage('Message must be at least 10 characters.'),
];
