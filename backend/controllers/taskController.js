const getDatabase = require('../config/database');
const priorities = ['Low', 'Medium', 'High'];
const statuses = ['Pending', 'Done'];

function isValidDate(value) {
  return (typeof value === 'string' || value instanceof Date) && !Number.isNaN(new Date(value).getTime()) && /^\d{4}-\d{2}-\d{2}/.test(String(value));
}

function validateTask(body, creating = false) {
  const task = {};
  const errors = [];
  for (const key of ['title', 'description']) {
    if (typeof body[key] !== 'string' || !body[key].trim()) errors.push(`${key === 'title' ? 'Title' : 'Description'} is required`);
    else task[key] = body[key].trim();
  }
  if (body.priority === undefined && creating) task.priority = 'Medium';
  else if (!priorities.includes(body.priority)) errors.push('Priority must be Low, Medium, or High');
  else task.priority = body.priority;
  if (body.dueDate === undefined || body.dueDate === null || body.dueDate === '') errors.push('Due date is required');
  else if (!isValidDate(body.dueDate)) errors.push('dueDate is invalid');
  else task.dueDate = new Date(body.dueDate).toISOString();
  if (body.status === undefined && creating) task.status = 'Pending';
  else if (!statuses.includes(body.status)) errors.push('Status must be Pending or Done');
  else task.status = body.status;
  return { task, message: errors.length ? errors.join('; ') : null };
}

function isJsonObject(body) { return body && typeof body === 'object' && !Array.isArray(body); }
function isPossibleDocumentId(id) { return typeof id === 'string' && id.length > 0 && !id.includes('/'); }
function serialize(snapshot) { return { _id: snapshot.id, ...snapshot.data() }; }

async function getTasks(req, res) {
  try {
    const snapshot = await getDatabase().collection('tasks').get();
    const tasks = snapshot.docs.map(serialize).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    return res.status(200).json(tasks);
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function getTask(req, res) {
  if (!isPossibleDocumentId(req.params.id)) return res.status(404).json({ message: 'Task not found' });
  try {
    const snapshot = await getDatabase().collection('tasks').doc(req.params.id).get();
    if (!snapshot.exists) return res.status(404).json({ message: 'Task not found' });
    return res.status(200).json(serialize(snapshot));
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function createTask(req, res) {
  if (!isJsonObject(req.body)) return res.status(400).json({ message: 'Request body must be a JSON object' });
  const { task, message } = validateTask(req.body, true);
  if (message) return res.status(400).json({ message });
  try {
    const now = new Date().toISOString();
    const reference = await getDatabase().collection('tasks').add({ ...task, createdAt: now, updatedAt: now });
    return res.status(201).json(serialize(await reference.get()));
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function updateTask(req, res) {
  if (!isJsonObject(req.body)) return res.status(400).json({ message: 'Request body must be a JSON object' });
  if (!isPossibleDocumentId(req.params.id)) return res.status(404).json({ message: 'Task not found' });
  try {
    const reference = getDatabase().collection('tasks').doc(req.params.id);
    const snapshot = await reference.get();
    if (!snapshot.exists) return res.status(404).json({ message: 'Task not found' });
    const { task, message } = validateTask(req.body);
    if (message) return res.status(400).json({ message });
    await reference.set({ ...task, createdAt: snapshot.get('createdAt') || new Date().toISOString(), updatedAt: new Date().toISOString() });
    return res.status(200).json(serialize(await reference.get()));
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function deleteTask(req, res) {
  if (!isPossibleDocumentId(req.params.id)) return res.status(404).json({ message: 'Task not found' });
  try {
    const reference = getDatabase().collection('tasks').doc(req.params.id);
    const snapshot = await reference.get();
    if (!snapshot.exists) return res.status(404).json({ message: 'Task not found' });
    await reference.delete();
    return res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = { getTasks, getTask, createTask, updateTask, deleteTask };
