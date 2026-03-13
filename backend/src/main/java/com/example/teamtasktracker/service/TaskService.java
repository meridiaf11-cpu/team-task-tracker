package com.example.teamtasktracker.service;

import com.example.teamtasktracker.model.Task;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class TaskService {

    private final Map<Long, Task> tasks = new ConcurrentHashMap<>();
    private final AtomicLong idGenerator = new AtomicLong(1);

    public List<Task> getAllTasks() {
        return new ArrayList<>(tasks.values());
    }

    public List<Task> getTasksByStatus(String status) {
        return tasks.values().stream()
                .filter(task -> status.equalsIgnoreCase(task.getStatus()))
                .toList();
    }

    public Task addTask(Task task) {
        Long id = idGenerator.getAndIncrement();
        task.setId(id);
        tasks.put(id, task);
        return task;
    }

    public Optional<Task> updateTaskStatus(Long id, String status) {
        Task existing = tasks.get(id);
        if (existing == null) {
            return Optional.empty();
        }
        existing.setStatus(status);
        return Optional.of(existing);
    }
}

