const express = require('express');
const router  = express.Router();

const OrgController = require('../controllers/orgController');
const { authenticate } = require('../middleware/authMiddleware');
const { orgOwnerOnly } = require('../middleware/roleMiddleware');

// All org routes require auth + org_owner role
router.use(authenticate, orgOwnerOnly);

router.get('/me',               OrgController.getMyOrg);
router.get('/team',             OrgController.getTeam);
router.post('/invite',          OrgController.inviteRecruiter);
router.delete('/team/:userId',  OrgController.removeRecruiter);

module.exports = router;