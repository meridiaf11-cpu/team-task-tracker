import React, { useEffect, useMemo, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from 'react-beautiful-dnd';

const STATUSES = ['to do', 'in progress', 'done'];

const statusLabels = {
  'to do': 'To Do',
  'in progress': 'In Progress',
  done: 'Done'
};

function App() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState('');
  const [newStatus, setNewStatus] = useState('to do');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const storedFilter = window.localStorage.getItem('statusFilter');
    if (storedFilter) {
      setStatusFilter(storedFilter);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem('statusFilter', statusFilter);
  }, [statusFilter]);

  const fetchTasks = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/tasks');
      if (!res.ok) {
        throw new Error('Failed to load tasks');
      }
      const data = await res.json();
      setTasks(data);
    } catch (e) {
      setError(e.message || 'Error loading tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const tasksByStatus = useMemo(() => {
    const grouped = {
      'to do': [],
      'in progress': [],
      done: []
    };
    for (const task of tasks) {
      if (grouped[task.status]) {
        grouped[task.status].push(task);
      }
    }
    return grouped;
  }, [tasks]);

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!description.trim() || !assignee.trim()) {
      return;
    }
    try {
      const res = await fetch('/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: description.trim(),
          assignee: assignee.trim(),
          status: newStatus
        })
      });
      if (!res.ok) {
        throw new Error('Failed to add task');
      }
      const created = await res.json();
      setTasks((prev) => [...prev, created]);
      setDescription('');
      setAssignee('');
      setNewStatus('to do');
    } catch (e) {
      setError(e.message || 'Error adding task');
    }
  };

  const updateTaskStatus = async (taskId, status) => {
    try {
      const res = await fetch(`/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (!res.ok) {
        throw new Error('Failed to update status');
      }
      const updated = await res.json();
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (e) {
      setError(e.message || 'Error updating task status');
    }
  };

  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) {
      return;
    }
    const sourceStatus = source.droppableId;
    const destStatus = destination.droppableId;
    if (sourceStatus === destStatus) {
      return;
    }
    const taskId = Number(draggableId);
    updateTaskStatus(taskId, destStatus);
  };

  const visibleStatuses =
    statusFilter === 'all' ? STATUSES : STATUSES.filter((s) => s === statusFilter);

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Team Task Tracker</h1>
      </header>

      <section className="controls">
        <form className="task-form" onSubmit={handleAddTask}>
          <input
            type="text"
            placeholder="Task description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <input
            type="text"
            placeholder="Assignee"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          />
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
          <button type="submit">Add Task</button>
        </form>

        <div className="filter-bar">
          <span>Filter by status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
        </div>
      </section>

      {loading && <p className="info-text">Loading tasks...</p>}
      {error && <p className="error-text">{error}</p>}

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="board">
          {visibleStatuses.map((status) => (
            <Droppable droppableId={status} key={status}>
              {(provided, snapshot) => (
                <div
                  className={`column ${
                    snapshot.isDraggingOver ? 'column-drag-over' : ''
                  }`}
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                >
                  <h2>{statusLabels[status]}</h2>
                  {tasksByStatus[status].map((task, index) => (
                    <Draggable
                      key={task.id}
                      draggableId={String(task.id)}
                      index={index}
                    >
                      {(dragProvided, dragSnapshot) => (
                        <div
                          className={`task-card ${
                            dragSnapshot.isDragging ? 'task-card-dragging' : ''
                          }`}
                          ref={dragProvided.innerRef}
                          {...dragProvided.draggableProps}
                          {...dragProvided.dragHandleProps}
                        >
                          <div className="task-main">
                            <div className="task-title">{task.description}</div>
                            <div className="task-assignee">
                              Assigned to: <strong>{task.assignee}</strong>
                            </div>
                          </div>
                          <div className="task-actions">
                            {STATUSES.map((s) => (
                              <button
                                key={s}
                                type="button"
                                className={
                                  s === task.status ? 'status-button active' : 'status-button'
                                }
                                onClick={() => updateTaskStatus(task.id, s)}
                              >
                                {statusLabels[s]}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>
    </div>
  );
}

export default App;

