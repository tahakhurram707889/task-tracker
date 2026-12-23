import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, CheckCheck, Circle, ClipboardList, Plus, RotateCw } from 'lucide-react';
import { tasksApi } from './api.js';

const blank = () => ({ title: '', description: '', priority: 'Medium', dueDate: '' });
const dateValue = (value) => value ? new Date(value).toISOString().slice(0, 10) : '';
const taskPayload = (task, status = task.status) => ({ title: task.title, description: task.description, priority: task.priority, dueDate: task.dueDate, status });

function Header({ pending }) {
  return <header className="topbar"><div className="brand"><span className="brand-mark"><CheckCheck size={20}/></span><span>task<span className="brand-accent">flow</span></span></div><div className="topbar-meta"><span className="live-dot"/> YOUR PERSONAL WORKSPACE <span className="meta-divider"/> <span className="pending-top">{pending} pending</span></div></header>;
}

function TaskForm({ initial, onSave, onCancel, busy, error }) {
  const [form, setForm] = useState(() => initial ? { title: initial.title, description: initial.description, priority: initial.priority, dueDate: dateValue(initial.dueDate) } : blank());
  const [errors, setErrors] = useState({});
  const set = (key, value) => { setForm((old) => ({ ...old, [key]: value })); setErrors((old) => ({ ...old, [key]: '' })); };
  function submit(event) {
    event.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = 'Give your task a title.';
    else if (form.title.trim().length > 120) next.title = 'Title must be 120 characters or fewer.';
    if (!form.description.trim()) next.description = 'Add a short description.';
    else if (form.description.trim().length > 1000) next.description = 'Description must be 1000 characters or fewer.';
    if (!['Low', 'Medium', 'High'].includes(form.priority)) next.priority = 'Choose a valid priority.';
    if (!form.dueDate) next.dueDate = 'Choose a due date.';
    else if (Number.isNaN(new Date(`${form.dueDate}T00:00:00`).getTime())) next.dueDate = 'Choose a valid date.';
    setErrors(next);
    if (!Object.keys(next).length) onSave({ ...form, title: form.title.trim(), description: form.description.trim() });
  }
  return <form className="task-form" onSubmit={submit} noValidate>
    <div className="form-heading"><div><p className="eyebrow">{initial ? 'MAKE IT BETTER' : 'A FRESH START'}</p><h2>{initial ? 'Edit task' : 'New task'}</h2></div><span className="form-step">01 <i/> 04</span></div>
    <label className="field"><span>Task title <b>*</b></span><input autoFocus value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Finish research paper" maxLength={121} aria-invalid={!!errors.title}/>{errors.title && <small className="field-error">{errors.title}</small>}</label>
    <label className="field"><span>Description <b>*</b></span><textarea value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="What needs to get done?" rows="3" maxLength={1001} aria-invalid={!!errors.description}/>{errors.description && <small className="field-error">{errors.description}</small>}</label>
    <div className="field-row"><label className="field"><span>Priority</span><select value={form.priority} onChange={(e) => set('priority', e.target.value)}><option>Low</option><option>Medium</option><option>High</option></select>{errors.priority && <small className="field-error">{errors.priority}</small>}</label><label className="field"><span>Due date <b>*</b></span><input type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} aria-invalid={!!errors.dueDate}/>{errors.dueDate && <small className="field-error">{errors.dueDate}</small>}</label></div>
    {error && <div className="form-api-error" role="alert">{error}</div>}
    <div className="form-actions">{onCancel && <button className="button button-quiet" type="button" onClick={onCancel}>Cancel</button>}<button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : <>{initial ? 'Save changes' : 'Add task'} <span>↗</span></>}</button></div>
  </form>;
}

function FilterBar({ filter, setFilter, count }) {
  return <div className="filter-row"><div className="filters" role="tablist" aria-label="Filter tasks">{['All', 'Pending', 'Done'].map((item) => <button key={item} role="tab" aria-selected={filter === item} className={`filter ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)}>{item}<span className="filter-count">{count[item]}</span></button>)}</div><span className="sort-hint">LATEST FIRST <ArrowDown size={12}/></span></div>;
}

function TaskCard({ task, onEdit, onDelete, onToggle }) {
  const done = task.status === 'Done';
  const due = new Date(`${dateValue(task.dueDate)}T00:00:00`);
  const overdue = !done && due < new Date(new Date().toDateString());
  return <article className={`task-card ${done ? 'is-done' : ''}`}>
    <button className={`status-button ${done ? 'checked' : ''}`} onClick={() => onToggle(task)} aria-label={`Mark task ${done ? 'pending' : 'done'}`} title={`Mark ${done ? 'pending' : 'done'}`}>{done ? <Check size={16}/> : <Circle size={19}/>}</button>
    <div className="task-main"><div className="task-title-row"><h3>{task.title}</h3><span className={`priority priority-${task.priority.toLowerCase()}`}><i/>{task.priority}</span></div><p className="task-description">{task.description}</p><div className="task-bottom"><span className={`due ${overdue ? 'overdue' : ''}`}>{overdue && <span className="overdue-mark">!</span>}<span className="due-label">DUE</span>{due.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</span><span className={`status-label ${done ? 'done' : ''}`}>{done ? 'Completed' : 'In progress'}</span></div></div>
    <div className="card-actions"><button onClick={() => onEdit(task)} aria-label="Edit task" title="Edit task"><span>✎</span></button><button className="delete-action" onClick={() => onDelete(task)} aria-label="Delete task" title="Delete task">×</button></div>
  </article>;
}

function TaskList({ tasks, loading, error, onRetry, ...actions }) {
  if (loading) return <div className="state-panel"><span className="loader"/><p>Loading your tasks…</p></div>;
  if (error) return <div className="state-panel error-state"><span className="state-icon">!</span><h3>We couldn’t load your tasks</h3><p>{error}</p><button className="button button-quiet" onClick={onRetry}><RotateCw size={14}/> Try again</button></div>;
  if (!tasks.length) return <div className="empty-state"><span className="empty-icon"><ClipboardList size={24}/></span><p className="eyebrow">A CLEAR DESK</p><h3>Nothing on the list</h3><p>No tasks here right now. Add one when you’re ready.</p></div>;
  return <div className="task-list">{tasks.map((task) => <TaskCard key={task._id} task={task} {...actions}/>)}</div>;
}

export default function App() {
  const [tasks, setTasks] = useState([]); const [filter, setFilter] = useState('All'); const [loading, setLoading] = useState(true); const [listError, setListError] = useState(''); const [formError, setFormError] = useState(''); const [busy, setBusy] = useState(false); const [editing, setEditing] = useState(null);
  const load = useCallback(async () => { setLoading(true); setListError(''); try { const data = await tasksApi.list(); if (!Array.isArray(data)) throw new Error('The server returned an unexpected response.'); setTasks(data); } catch (error) { setListError(error.message); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  const counts = useMemo(() => ({ All: tasks.length, Pending: tasks.filter((t) => t.status === 'Pending').length, Done: tasks.filter((t) => t.status === 'Done').length }), [tasks]);
  const visibleTasks = filter === 'All' ? tasks : tasks.filter((task) => task.status === filter);
  async function save(data) { setBusy(true); setFormError(''); try { if (editing) { const updated = await tasksApi.update(editing._id, { ...editing, ...data }); setTasks((all) => all.map((task) => task._id === updated._id ? updated : task)); setEditing(null); } else { const added = await tasksApi.create(data); setTasks((all) => [added, ...all]); } } catch (error) { setFormError(error.message); } finally { setBusy(false); } }
  async function toggle(task) { try { const updated = await tasksApi.update(task._id, taskPayload(task, task.status === 'Done' ? 'Pending' : 'Done')); setTasks((all) => all.map((item) => item._id === updated._id ? updated : item)); } catch (error) { window.alert(error.message); } }
  async function remove(task) { if (!window.confirm(`Delete “${task.title}”? This action can’t be undone.`)) return; try { await tasksApi.remove(task._id); setTasks((all) => all.filter((item) => item._id !== task._id)); } catch (error) { window.alert(error.message); } }
  return <><Header pending={counts.Pending}/><main className="page-shell"><section className="intro"><div><p className="eyebrow">YOUR DAY, WITH INTENTION</p><h1>Make room for<br/><em>what matters.</em></h1><p className="intro-copy">A little clarity goes a long way. Keep your tasks close and your focus closer.</p></div><div className="intro-art" aria-hidden="true"><span className="art-ring ring-one"/><span className="art-ring ring-two"/><span className="art-sun"/><span className="art-spark">✳</span><span className="art-note">one thing<br/>at a time</span></div></section>
    <section className="workspace"><div className="form-column"><TaskForm key={editing?._id || 'new'} initial={editing} onSave={save} onCancel={editing ? () => { setEditing(null); setFormError(''); } : null} busy={busy} error={formError}/><div className="note-card"><span className="note-mark"><ArrowUp size={15}/></span><p><strong>Small steps count.</strong><br/>You don’t have to do it all at once.</p></div></div>
      <div className="list-column"><div className="list-heading"><div><p className="eyebrow">THE OVERVIEW</p><h2>Your tasks <span>{tasks.length.toString().padStart(2, '0')}</span></h2></div><span className="pending-badge"><i/>{counts.Pending} pending</span></div><FilterBar filter={filter} setFilter={setFilter} count={counts}/><TaskList tasks={visibleTasks} loading={loading} error={listError} onRetry={load} onEdit={(task) => { setEditing(task); setFormError(''); }} onDelete={remove} onToggle={toggle}/><div className="list-footer"><span>SHOWING {visibleTasks.length} OF {tasks.length} TASKS</span><span>MADE FOR MOMENTUM <span className="footer-star">✳</span></span></div></div></section>
    <footer className="page-footer"><span>© {new Date().getFullYear()} TASKFLOW</span><span>PLAN A LITTLE. DO A LOT.</span></footer></main></>;
}
