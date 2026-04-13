import apiClient from '../config/api';

const taskService = {
  getTasksByProject: (projectId) => apiClient.get(`/tasks/project/${projectId}`).then(r => r.data),
  createTask: (data) => apiClient.post('/tasks', data).then(r => r.data),
  updateTask: (id, data) => apiClient.put(`/tasks/${id}`, data).then(r => r.data),
  deleteTask: (id) => apiClient.delete(`/tasks/${id}`).then(r => r.data),
};

export default taskService;
