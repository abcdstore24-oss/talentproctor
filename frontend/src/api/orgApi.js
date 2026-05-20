import axios from './axiosConfig';

export const getMyOrg       = ()       => axios.get('/org/me').then(r => r.data);
export const getTeam        = ()       => axios.get('/org/team').then(r => r.data);
export const inviteRecruiter = (email) => axios.post('/org/invite', { email }).then(r => r.data);
export const removeRecruiter = (userId) => axios.delete(`/org/team/${userId}`).then(r => r.data);