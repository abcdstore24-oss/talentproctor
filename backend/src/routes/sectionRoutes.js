/**
 * Section Routes
 *
 * Nested under tests for creation/listing:
 *   GET  /api/tests/:testId/sections
 *   POST /api/tests/:testId/sections
 *
 * Standalone for update/delete (no testId needed — sectionId is enough):
 *   PUT    /api/sections/:sectionId
 *   DELETE /api/sections/:sectionId
 *
 * Mount in app.js:
 *   app.use('/api/tests',    require('./routes/sectionRoutes').nested);
 *   app.use('/api/sections', require('./routes/sectionRoutes').standalone);
 */

const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const { adminOrRecruiter } = require('../middleware/roleMiddleware');
const SectionController = require('../controllers/sectionController');

// Routes nested under /api/tests/:testId
const nested = express.Router({ mergeParams: true });
nested.use(authenticate, adminOrRecruiter);

nested.get('/:testId/sections', SectionController.getSections);
nested.post('/:testId/sections', SectionController.createSection);

// Standalone routes at /api/sections/:sectionId
const standalone = express.Router();
standalone.use(authenticate, adminOrRecruiter);

standalone.put('/:sectionId', SectionController.updateSection);
standalone.delete('/:sectionId', SectionController.deleteSection);

module.exports = { nested, standalone };