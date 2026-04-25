/**
 * sectionApi.js
 * Axios calls for section management (recruiter side)
 */

import axiosInstance from './axiosConfig';

/** Get all sections for a test */
export const getSections = (testId) =>
  axiosInstance.get(`/tests/${testId}/sections`);

/** Create a section */
export const createSection = (testId, data) =>
  axiosInstance.post(`/tests/${testId}/sections`, data);

/** Update a section */
export const updateSection = (sectionId, data) =>
  axiosInstance.put(`/sections/${sectionId}`, data);

/** Delete a section */
export const deleteSection = (sectionId) =>
  axiosInstance.delete(`/sections/${sectionId}`);