import axios from "../api/axiosClient";

export const getWellnessPlan = async (weekStart) => {
  const response = await axios.get("/wellness-plan", { params: { weekStart } });
  return response.data;
};

export const createPlanActivity = async (activity) => {
  const response = await axios.post("/wellness-plan/activities", activity);
  return response.data.activity;
};

export const updatePlanActivity = async (activityId, updates) => {
  const response = await axios.patch(`/wellness-plan/activities/${activityId}`, updates);
  return response.data.activity;
};

export const deletePlanActivity = async (activityId) => {
  const response = await axios.delete(`/wellness-plan/activities/${activityId}`);
  return response.data;
};

export const completePlanActivity = async (activityId, scheduledDate) => {
  const response = await axios.post(
    `/wellness-plan/activities/${activityId}/complete`,
    { scheduledDate }
  );
  return response.data;
};

export const skipPlanActivity = async (activityId, scheduledDate) => {
  const response = await axios.post(
    `/wellness-plan/activities/${activityId}/skip`,
    { scheduledDate }
  );
  return response.data;
};

export const reschedulePlanActivity = async (activityId, scheduledDate, rescheduledTo) => {
  const response = await axios.post(
    `/wellness-plan/activities/${activityId}/reschedule`,
    { scheduledDate, rescheduledTo }
  );
  return response.data;
};
