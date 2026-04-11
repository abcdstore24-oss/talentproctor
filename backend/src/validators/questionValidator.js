/**
 * Question Validators
 * Request validation schemas for question management
 */

const { body, param } = require('express-validator');

/**
 * Create MCQ question validation
 */
const createMCQValidation = [
  body('question_text')
    .notEmpty()
    .withMessage('Question text is required')
    .isLength({ min: 10 })
    .withMessage('Question text must be at least 10 characters')
    .trim(),
  
  body('option_a')
    .notEmpty()
    .withMessage('Option A is required')
    .isLength({ max: 500 })
    .withMessage('Option A must not exceed 500 characters')
    .trim(),
  
  body('option_b')
    .notEmpty()
    .withMessage('Option B is required')
    .isLength({ max: 500 })
    .withMessage('Option B must not exceed 500 characters')
    .trim(),
  
  body('option_c')
    .notEmpty()
    .withMessage('Option C is required')
    .isLength({ max: 500 })
    .withMessage('Option C must not exceed 500 characters')
    .trim(),
  
  body('option_d')
    .notEmpty()
    .withMessage('Option D is required')
    .isLength({ max: 500 })
    .withMessage('Option D must not exceed 500 characters')
    .trim(),
  
  body('correct_option')
    .isIn(['a', 'b', 'c', 'd'])
    .withMessage('Correct option must be a, b, c, or d'),
  
  body('marks')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Marks must be between 1 and 100'),
  
  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard'])
    .withMessage('Difficulty must be easy, medium, or hard'),
];

/**
 * Create coding question validation
 */
const createCodingValidation = [
  body('question_text')
    .notEmpty()
    .withMessage('Question text is required')
    .isLength({ min: 10 })
    .withMessage('Question text must be at least 10 characters')
    .trim(),
    
  body('supported_languages')
    .isArray({ min: 1 })
    .withMessage('At least one supported language is required'),

  body('supported_languages.*')
    .isIn(['javascript', 'python', 'java', 'cpp', 'c'])
    .withMessage('Invalid language. Must be javascript, python, java, cpp, or c'),

  body('initial_codes')
    .optional()
    .isObject()
    .withMessage('initial_codes must be an object'),

  body('test_cases')
    .isArray({ min: 1 })
    .withMessage('At least one test case is required'),

  body('test_cases.*.input')
    .notEmpty()
    .withMessage('Test case input is required'),

  body('test_cases.*.expected_output')
    .notEmpty()
    .withMessage('Test case expected output is required'),

  body('marks')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Marks must be between 1 and 100'),

  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard'])
    .withMessage('Difficulty must be easy, medium, or hard'),
];

/**
 * Update question validation
 */
const updateQuestionValidation = [
  param('id')
    .isInt()
    .withMessage('Question ID must be a number'),

  body('question_text')
    .optional()
    .isLength({ min: 10 })
    .withMessage('Question text must be at least 10 characters')
    .trim(),

  body('supported_languages')
    .optional()
    .isArray({ min: 1 })
    .withMessage('supported_languages must be a non-empty array'),

  body('supported_languages.*')
    .optional()
    .isIn(['javascript', 'python', 'java', 'cpp', 'c'])
    .withMessage('Invalid language'),

  body('initial_codes')
    .optional()
    .isObject()
    .withMessage('initial_codes must be an object'),

  body('marks')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Marks must be between 1 and 100'),

  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard'])
    .withMessage('Difficulty must be easy, medium, or hard'),
];

/**
 * Question ID validation
 */
const questionIdValidation = [
  param('id')
    .isInt()
    .withMessage('Question ID must be a number'),
];

module.exports = {
  createMCQValidation,
  createCodingValidation,
  updateQuestionValidation,
  questionIdValidation,
};